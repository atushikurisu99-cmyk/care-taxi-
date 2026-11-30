/* 介護タクシー 試作v3 ― 元請け側・下請け側で共に使う土台
   データは「仮の接続」（caretaxi-sync-v3）でサーバーと連動します。サーバーが正です。
   この端末のブラウザの中にも控えを持ち、開いた直後や電波が無い時は控えで開きます。
   システムとデータは分けてあり、最初のデータは dummy-data.js /
   dummy-data-rich.js から読みます。サーバーが空の時だけ、デモ用の種データを送ります。 */
(function () {
  'use strict';

  var KEY = 'caretaxi-v3-state-1';
  var SEEDKEY = 'caretaxi-v3-seed-1';
  var SYNCKEY = 'caretaxi-v3-sync-1';
  var API_BASE = 'https://caretaxi-sync-v3.atushi-works.workers.dev';

  /* ---------- 日付の道具 ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function toStr(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return toStr(d); }
  function today() { return toStr(new Date()); }
  var WDAY = ['日', '月', '火', '水', '木', '金', '土'];
  function fmtDate(s) {
    if (!s) return '';
    var d = parse(s);
    return (d.getMonth() + 1) + '月' + d.getDate() + '日（' + WDAY[d.getDay()] + '）';
  }
  function fmtDateShort(s) {
    if (!s) return '';
    var d = parse(s);
    return (d.getMonth() + 1) + '/' + d.getDate() + '（' + WDAY[d.getDay()] + '）';
  }
  function monthOf(s) { return s ? s.slice(0, 7) : ''; }
  function fmtMonth(m) {
    if (!m) return '';
    var p = m.split('-');
    return (+p[0]) + '年' + (+p[1]) + '月';
  }
  function addMonths(m, n) {
    var p = m.split('-'); var d = new Date(+p[0], +p[1] - 1 + n, 1);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1);
  }
  function nowTime() { var d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function fmtMoney(n) {
    if (n === null || n === undefined || n === '') return '';
    return Number(n).toLocaleString('ja-JP') + '円';
  }
  function timeToMin(t) {
    if (!t) return 0;
    var p = String(t).split(':');
    if (isNaN(+p[0])) return 9999; /* 「未定」など時刻が決まっていない物は、その日の最後に並べる */
    return (+p[0]) * 60 + (+p[1] || 0);
  }
  function overlap(aStart, aDur, bStart, bDur) {
    var a0 = timeToMin(aStart), a1 = a0 + (aDur || 60);
    var b0 = timeToMin(bStart), b1 = b0 + (bDur || 60);
    return a0 < b1 && b0 < a1;
  }

  /* ---------- 状態の呼び名（画面に出す言葉） ---------- */
  var STAGE = {
    unrequested: 'まだ依頼していません',
    waiting: '返事待ち',
    fixed: '決まりました',
    doing: '業務中',
    done: '終わりました',
    cancelled: '取り消し'
  };
  var PAYPATTERN = {
    collect: '現地で集める',
    bill: '後で請求する',
    insurance: '介護保険の介助分あり',
    welfare: '生活保護の移送費の手続きあり'
  };
  /* 協力業者さんの「できる事」の選択肢（対応できる範囲。本人が選ぶ） */
  var CANDO_OPTS = ['車椅子', 'リクライニング車椅子', 'ストレッチャー', '酸素', '認知症', '階段の介助', '付き添い', '待機'];

  /* ---------- データの読み書き（この端末の控え） ---------- */
  function seedKind() {
    var want = null;
    try { want = new URLSearchParams(location.search).get('data'); } catch (e) {}
    if (want === 'rich' || want === 'light') {
      try {
        localStorage.setItem(SEEDKEY, want);
        localStorage.removeItem(KEY);
      } catch (e) {}
      return want;
    }
    var saved = null;
    try { saved = localStorage.getItem(SEEDKEY); } catch (e) {}
    return saved || 'rich'; /* 叩き台はデモ用データ（患者5名）が土台 */
  }
  function seedOf(kind) {
    var gen = (kind === 'rich' && window.CT_RICH_SEED) ? window.CT_RICH_SEED : window.CT_LIGHT_SEED;
    return gen();
  }
  function persist(st) {
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {}
  }
  function loadLocal() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) {}
    if (raw) { try { return JSON.parse(raw); } catch (e) {} }
    var st = seedOf(seedKind());
    persist(st);
    return st;
  }

  var state = loadLocal();
  var seq = 1000;
  function newId(prefix) { seq += 1; return prefix + '-' + Date.now().toString(36) + seq; }

  /* ---------- 仮の接続（サーバーとの連動） ---------- */
  var syncReady = false;   /* 起動時の読み合わせが終わるまで送信しない */
  var localDirty = false;  /* この端末に、まだ送っていない変更があるか */
  var conflict = false;    /* 他の端末が先に更新していた（次の取り込みでサーバーに合わせる） */
  var pushTimer = null, pushInFlight = false, pushPending = false;

  function syncMeta() {
    try { var m = JSON.parse(localStorage.getItem(SYNCKEY)); if (m && typeof m.rev === 'number') return m; } catch (e) {}
    return { rev: 0 };
  }
  function setRev(rev) {
    try { localStorage.setItem(SYNCKEY, JSON.stringify({ rev: rev })); } catch (e) {}
  }
  function apiFetch(path, method, bodyObj) {
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 9000) : null;
    var opt = { method: method || 'GET', headers: { 'Content-Type': 'application/json' }, cache: 'no-store' };
    if (bodyObj !== undefined) opt.body = JSON.stringify(bodyObj);
    if (ctrl) opt.signal = ctrl.signal;
    return fetch(API_BASE + path, opt).then(function (r) {
      if (timer) clearTimeout(timer);
      return r.json().catch(function () { return null; }).then(function (j) { return { status: r.status, json: j }; });
    });
  }
  function adoptRemote(remoteState, rev) {
    state = remoteState;
    persist(state);
    setRev(rev);
    /* サーバーを取り込んだ時点で、この端末はサーバーと一致している。
       未送信扱いを消し、古い内容で後から上書きしないようにする。 */
    localDirty = false;
    pushPending = false;
    conflict = false;
    if (pushTimer) { clearTimeout(pushTimer); pushTimer = null; }
  }
  function schedulePush() {
    if (pushTimer) return;
    pushTimer = setTimeout(doPush, 350);
  }
  function doPush() {
    pushTimer = null;
    if (!syncReady) { pushTimer = setTimeout(doPush, 600); return; }
    if (conflict) return; /* 競合中は黙って潰さない。取り込みでサーバーに合わせてから直す */
    if (!localDirty) return;
    if (pushInFlight) { pushPending = true; return; }
    localDirty = false; /* ここで送る分は送信対象。送信中の追加保存は save() が再び dirty にする */
    pushInFlight = true;
    apiFetch('/state', 'PUT', { baseRev: syncMeta().rev, state: state }).then(function (res) {
      pushInFlight = false;
      if (res.status === 200 && res.json && res.json.ok) {
        setRev(res.json.rev);
      } else if (res.status === 409) {
        conflict = true; /* 相手が先に更新していた。次の取り込みでサーバーに合わせる */
      } else {
        localDirty = true;
      }
      if (pushPending) { pushPending = false; schedulePush(); }
    }).catch(function () {
      pushInFlight = false;
      localDirty = true;
      if (pushPending) { pushPending = false; schedulePush(); }
    });
  }
  function forcePush(st, done) {
    apiFetch('/state', 'PUT', { force: true, state: st }).then(function (res) {
      if (res.status === 200 && res.json && res.json.ok) setRev(res.json.rev);
      if (done) done(res.status === 200);
    }).catch(function () { if (done) done(false); });
  }
  /* 起動時：サーバーが正。サーバーに状態が有れば取り込み、
     空の時だけデモ用の種データを送る（既に状態がある場合は絶対に上書きしない）。 */
  function initSync(done) {
    apiFetch('/state').then(function (res) {
      var j = res.json;
      if (res.status === 200 && j && j.exists && j.state) {
        adoptRemote(j.state, j.rev);
      } else if (res.status === 200 && j) {
        var seed = seedOf(seedKind());
        state = seed;
        persist(state);
        setRev(0);
        forcePush(seed, function () { syncReady = true; if (done) done(); });
        return;
      }
      syncReady = true;
      if (done) done();
    }).catch(function () {
      /* サーバーに届かない時は、この端末の控えで開く */
      syncReady = true;
      if (done) done();
    });
  }
  /* 相手の変更を取り込む。取り込めたら done(true)。 */
  function refreshFromServer(done) {
    if (localDirty && !conflict) { schedulePush(); if (done) done(false); return; }
    apiFetch('/state').then(function (res) {
      var j = res.json, changed = false;
      if (res.status === 200 && j && j.exists && j.state) {
        if (j.rev !== syncMeta().rev || conflict) { adoptRemote(j.state, j.rev); changed = true; }
      }
      if (done) done(changed);
    }).catch(function () { if (done) done(false); });
  }
  /* 開いている間は数秒ごとに取り直し、相手の変更が手操作なしで出るようにする。
     取り込めた時だけ onChanged を呼ぶ。描き直しの判断は各アプリ側（入力中は見送る等）。 */
  function startAutoRefresh(onChanged) {
    setInterval(function () {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      refreshFromServer(function (changed) { if (changed && onChanged) onChanged(); });
    }, 3000);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible') {
          refreshFromServer(function (changed) { if (changed && onChanged) onChanged(); });
        }
      });
    }
  }
  /* 協力業者さんの登録：デモ段階では照合なしで、本人の情報を書き込む。
     成功したら、登録済みの状態を取り込み直してから返す。 */
  function registerContractor(payload) {
    return apiFetch('/register', 'POST', payload).then(function (res) {
      var j = res.json || {};
      if (res.status === 200 && j.ok) {
        return apiFetch('/state').then(function (res2) {
          if (res2.status === 200 && res2.json && res2.json.exists) adoptRemote(res2.json.state, res2.json.rev);
          return { ok: true, contractor: j.contractor };
        });
      }
      return { ok: false, reason: j.reason || 'error' };
    }).catch(function () { return { ok: false, reason: 'offline' }; });
  }
  /* 登録済みの協力業者さんが、自分の情報（フリガナ・電話番号・できる事）を直す。
     成功したら、新しい状態を取り込み直してから返す。 */
  function updateContractorProfile(payload) {
    return apiFetch('/update-profile', 'POST', payload).then(function (res) {
      var j = res.json || {};
      if (res.status === 200 && j.ok) {
        return apiFetch('/state').then(function (res2) {
          if (res2.status === 200 && res2.json && res2.json.exists) adoptRemote(res2.json.state, res2.json.rev);
          return { ok: true, contractor: j.contractor };
        });
      }
      return { ok: false, reason: j.reason || 'error' };
    }).catch(function () { return { ok: false, reason: 'offline' }; });
  }
  /* 元請けが協力業者さんとの連携を外す。サーバー側で登録を消し、
     終わっていない仕事は「まだ依頼していない」に戻る。
     成功したら、新しい状態を取り込み直してから返す。 */
  function unlinkContractor(loginId) {
    return apiFetch('/unlink', 'POST', { loginId: loginId }).then(function (res) {
      var j = res.json || {};
      if (res.status === 200 && j.ok) {
        return apiFetch('/state').then(function (res2) {
          if (res2.status === 200 && res2.json && res2.json.exists) adoptRemote(res2.json.state, res2.json.rev);
          return { ok: true };
        });
      }
      return { ok: false, reason: j.reason || 'error' };
    }).catch(function () { return { ok: false, reason: 'offline' }; });
  }
  /* 登録済みの協力業者さんが入り直す時の照合（番号＋自分のパスワード）。 */
  function loginContractor(loginId, password) {
    return apiFetch('/login', 'POST', { loginId: loginId, password: password }).then(function (res) {
      var j = res.json || {};
      if (res.status === 200 && j.ok) {
        return apiFetch('/state').then(function (res2) {
          if (res2.status === 200 && res2.json && res2.json.exists) adoptRemote(res2.json.state, res2.json.rev);
          return { ok: true, contractor: j.contractor };
        });
      }
      return { ok: false, reason: j.reason || 'error' };
    }).catch(function () { return { ok: false, reason: 'offline' }; });
  }

  function save() {
    persist(state);
    localDirty = true;
    schedulePush();
  }
  /* 最初の状態に戻す・データを切り替える（画面のボタンからの明示の操作） */
  function reseed(kind) {
    try { localStorage.setItem(SEEDKEY, kind); } catch (e) {}
    state = seedOf(kind);
    persist(state);
    localDirty = false;
    conflict = false;
    if (syncReady) forcePush(state);
  }

  /* ---------- 探す道具 ---------- */
  function patient(id) {
    for (var i = 0; i < state.patients.length; i++) if (state.patients[i].id === id) return state.patients[i];
    return null;
  }
  function contractor(id) {
    if (id === 'self') return { id: 'self', name: '自社', person: '', self: true };
    for (var i = 0; i < state.contractors.length; i++) if (state.contractors[i].id === id) return state.contractors[i];
    return null;
  }
  function reservation(id) {
    for (var i = 0; i < state.reservations.length; i++) if (state.reservations[i].id === id) return state.reservations[i];
    return null;
  }
  function billTo(id) {
    for (var i = 0; i < state.billTos.length; i++) if (state.billTos[i].id === id) return state.billTos[i];
    return null;
  }
  function billToName(r) {
    if (r.payPattern === 'insurance') return '介護保険の介助分';
    if (r.payPattern === 'welfare') return '生活保護の移送費';
    var b = billTo(r.billToId);
    return b ? b.name : '本人';
  }

  /* ---------- 変更の道具 ---------- */
  function logHistory(r, text) {
    r.history = r.history || [];
    r.history.push({ at: today() + ' ' + nowTime(), text: text });
  }
  function setStage(r, stage, text) {
    r.stage = stage;
    if (text) logHistory(r, text);
    save();
  }

  /* その時間に、その業者さんの自分の予定と重なるか（中身は見ない） */
  function contractorBusy(contractorId, date, time, dur, exceptResId) {
    var i, p;
    for (i = 0; i < state.privatePlans.length; i++) {
      p = state.privatePlans[i];
      if (p.contractorId === contractorId && p.date === date &&
          overlap(time, dur, p.start, timeToMin(p.end) - timeToMin(p.start))) return true;
    }
    for (i = 0; i < state.reservations.length; i++) {
      var r = state.reservations[i];
      if (r.id === exceptResId) continue;
      if (r.contractorId === contractorId && r.date === date &&
          (r.stage === 'fixed' || r.stage === 'doing') &&
          overlap(time, dur, r.time, r.durationMin)) return true;
    }
    return false;
  }

  window.CT = {
    get state() { return state; },
    save: save,
    reseed: reseed,
    newId: newId,
    today: today,
    addDays: addDays,
    parse: parse,
    toStr: toStr,
    fmtDate: fmtDate,
    fmtDateShort: fmtDateShort,
    monthOf: monthOf,
    fmtMonth: fmtMonth,
    addMonths: addMonths,
    fmtMoney: fmtMoney,
    timeToMin: timeToMin,
    overlap: overlap,
    STAGE: STAGE,
    PAYPATTERN: PAYPATTERN,
    CANDO_OPTS: CANDO_OPTS,
    patient: patient,
    contractor: contractor,
    reservation: reservation,
    billTo: billTo,
    billToName: billToName,
    logHistory: logHistory,
    setStage: setStage,
    contractorBusy: contractorBusy,
    initSync: initSync,
    refreshFromServer: refreshFromServer,
    startAutoRefresh: startAutoRefresh,
    registerContractor: registerContractor,
    unlinkContractor: unlinkContractor,
    updateContractorProfile: updateContractorProfile,
    loginContractor: loginContractor
  };
})();
