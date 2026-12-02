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
  /* 予約の時刻の見せ方。目安（大凡）の時刻には「ごろ」を付ける。時刻そのものは r.time に入っている */
  function fmtTime(r) {
    if (!r || !r.time || r.time === '未定') return '未定';
    return r.time + (r.timeApprox ? 'ごろ' : '');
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
    collect: '当日現金払い',
    bill: '請求書払い',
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
  /* 請求先のうち、実名の宛先だけ。本人・家族は宛先の名前ではなく種類なので含めない。
     これまでのデータで請求先の中に残っている「本人」「家族」の項目も、ここでは除く。 */
  function payerBillTos() {
    return state.billTos.filter(function (b) { return b.name !== '本人' && b.name !== '家族'; });
  }
  /* 宛て先の種類を、これまでの持ち方（billToId が「本人」「家族」の項目を指す形）からも読み取る。 */
  function kindOfBillToId(id) {
    if (!id) return null;
    var b = billTo(id);
    if (b) {
      if (b.name === '本人') return 'self';
      if (b.name === '家族') return 'family';
      return 'payer';
    }
    if (id === 'bt-1') return 'self';
    if (id === 'bt-2') return 'family';
    return 'payer';
  }
  /* 患者さんの請求の宛て先。{ kind:'self'|'family'|'payer'|null, billToId, billName }
     新しい持ち方は billKind、古い持ち方は billToId から読み取る。 */
  function billDestOfPatient(p) {
    if (!p) return { kind: null, billToId: null, billName: '' };
    if (p.billKind) {
      return { kind: p.billKind, billToId: p.billKind === 'payer' ? (p.billToId || null) : null, billName: p.billName || '' };
    }
    var k = kindOfBillToId(p.billToId);
    if (k === 'payer') return { kind: 'payer', billToId: p.billToId, billName: '' };
    if (k) return { kind: k, billToId: null, billName: p.billName || '' };
    return { kind: null, billToId: null, billName: p.billName || '' };
  }
  /* 仕事の請求の宛て先。仕事に決めが無ければ、患者さんの決めを引き継ぐ。 */
  function billDestOfRes(r) {
    var p = r.patientId ? patient(r.patientId) : null;
    if (r.billKind) {
      return { kind: r.billKind, billToId: r.billKind === 'payer' ? (r.billToId || null) : null, billName: (p && p.billName) || '' };
    }
    var k = kindOfBillToId(r.billToId);
    if (k === 'payer') return { kind: 'payer', billToId: r.billToId, billName: '' };
    if (k) return { kind: k, billToId: null, billName: (p && p.billName) || '' };
    return billDestOfPatient(p);
  }
  /* 請求の宛名。種類の名前（本人・家族）ではなく、実際に請求する相手の名前を返す。
     本人あては患者さんの名前、家族あてはカルテで決めた家族の方の名前（billName）。 */
  function billToName(r) {
    if (r.payPattern === 'insurance') return '介護保険の介助分';
    if (r.payPattern === 'welfare') return '生活保護の移送費';
    var p = r.patientId ? patient(r.patientId) : null;
    var d = billDestOfRes(r);
    if (d.kind === 'family') return d.billName || '家族';
    if (d.kind === 'payer') { var b = billTo(d.billToId); if (b) return b.name; }
    return p ? p.name : '本人';
  }

  /* ---------- 場所の住所と座標（地図アプリで開くため） ---------- */
  /* 予約の場所は名前だけを持っているので、住所は患者さんの記録から引く。
     「自宅」は患者さんの住所そのもの。それ以外は「よく行く場所」のメモの
     先頭（／より前）が住所になっている。住所らしくないメモは住所として扱わない。 */
  function addressHead(note) {
    var head = String(note || '').split('／')[0].trim();
    if (!/(市|区|町|村|郡)/.test(head)) return '';
    return head;
  }
  function placeAddress(r, which) {
    if (!r) return '';
    var label = which === 'from' ? r.fromPlace : r.toPlace;
    if (!label) return '';
    var p = r.patientId ? patient(r.patientId) : null;
    if (label === '自宅') return p ? String(p.address || '') : '';
    if (p && p.usualPlaces) {
      for (var i = 0; i < p.usualPlaces.length; i++) {
        if (p.usualPlaces[i].label === label) return addressHead(p.usualPlaces[i].note);
      }
    }
    return '';
  }
  /* 住所から座標を引く（国土地理院の住所検索。キーは要らない）。取れなければ null。
     返ってくる座標は [経度, 緯度] の順なので、ここで並べ替える。 */
  function geocode(address) {
    var q = String(address || '').replace(/（[^）]*）/g, '').trim();
    if (!q) return Promise.resolve(null);
    return fetch('https://msearch.gsi.go.jp/address-search/AddressSearch?q=' + encodeURIComponent(q))
      .then(function (res) { return res.json(); })
      .then(function (list) {
        if (list && list.length && list[0].geometry && list[0].geometry.coordinates) {
          var c = list[0].geometry.coordinates;
          if (typeof c[0] === 'number' && typeof c[1] === 'number') return { lat: c[1], lng: c[0] };
        }
        return null;
      }).catch(function () { return null; });
  }
  /* 予約の場所の座標。記録にあればそれを使い、無ければ住所から引いて
     予約の記録に残す（fromLat/fromLng・toLat/toLng）。次からは引き直さない。 */
  function placeCoords(r, which) {
    var latKey = which === 'from' ? 'fromLat' : 'toLat';
    var lngKey = which === 'from' ? 'fromLng' : 'toLng';
    if (typeof r[latKey] === 'number' && typeof r[lngKey] === 'number') {
      return Promise.resolve({ lat: r[latKey], lng: r[lngKey] });
    }
    var addr = placeAddress(r, which);
    if (!addr) return Promise.resolve(null);
    return geocode(addr).then(function (c) {
      if (c) { r[latKey] = c.lat; r[lngKey] = c.lng; save(); }
      return c;
    });
  }

  /* ---------- 変更の道具 ---------- */
  /* kind は、相手側の画面で「知らせ」として出す節目だけに付ける
     （accept＝受任／arrive＝迎え先への到着／meet＝合流／arrive2＝行き先への到着／done＝完了）。
     付けない記録は、これまでどおり履歴にだけ残る。 */
  function logHistory(r, text, kind) {
    r.history = r.history || [];
    var entry = { at: today() + ' ' + nowTime(), text: text };
    if (kind) entry.kind = kind;
    r.history.push(entry);
  }
  function setStage(r, stage, text, kind) {
    r.stage = stage;
    if (text) logHistory(r, text, kind);
    save();
  }

  /* ---------- 距離の道具（到着の自動検知のため） ---------- */
  /* 2つの座標の間の距離（メートル）。座標は {lat, lng} でも
     位置情報の {latitude, longitude} でもよい */
  function distanceM(a, b) {
    function pt(x) {
      if (!x) return null;
      if (typeof x.lat === 'number' && typeof x.lng === 'number') return x;
      if (typeof x.latitude === 'number' && typeof x.longitude === 'number') return { lat: x.latitude, lng: x.longitude };
      return null;
    }
    var p = pt(a), q = pt(b);
    if (!p || !q) return null;
    var rad = Math.PI / 180;
    var dLat = (q.lat - p.lat) * rad;
    var dLng = (q.lng - p.lng) * rad;
    var s = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(p.lat * rad) * Math.cos(q.lat * rad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 6371000 * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
  }
  /* 距離の見せ方（平らな言葉）。例：「あと約300m」「あと約1.2km」 */
  function fmtDistance(m) {
    if (m === null || m === undefined || isNaN(m)) return '';
    if (m < 1000) return 'あと約' + Math.max(0, Math.round(m / 10) * 10) + 'm';
    return 'あと約' + (m / 1000).toFixed(1) + 'km';
  }

  /* ---------- 依頼できるかの判定（条件・時間の重なり・移動時間） ---------- */
  /* その仕事に必要な「できる事」。資機材と、状態・介助のうち「できる事」の
     選択肢に対応する物だけを数える。 */
  function jobRequirements(r) {
    var req = [];
    function add(x) { if (x && req.indexOf(x) < 0) req.push(x); }
    (r.equipment || []).forEach(function (e) { if (CANDO_OPTS.indexOf(e) >= 0) add(e); });
    (r.conditions || []).forEach(function (c) {
      if (c === '車椅子') add('車椅子');
      else if (c === '車椅子（リクライニング）') add('リクライニング車椅子');
      else if (c === 'ストレッチャーが必要') add('ストレッチャー');
      else if (c === '認知症') add('認知症');
      else if (c === '酸素を使っている') add('酸素');
    });
    if (r.attendant) add('付き添い');
    if (r.time === '未定') add('待機');
    return req;
  }
  /* その業者さんに足りない「できる事」 */
  function missingCanDo(r, ct) {
    var have = (ct && ct.canDo) || [];
    return jobRequirements(r).filter(function (x) { return have.indexOf(x) < 0; });
  }
  /* 場所の地域を取り出す（移動時間の目安のため）。「自宅」は患者さんの住所で見る */
  var AREA_TOKENS = ['廿日市', '安佐北区', '安佐南区', '安芸区', '佐伯区', '中区', '南区', '東区', '西区',
    '府中町', '海田町', '熊野町', '坂町', '東広島', '大竹', '安芸高田', '呉'];
  function areaOf(place, pat) {
    var s = String(place || '');
    if (s === '自宅' && pat) s = String(pat.address || '');
    if (s.indexOf('広島市民病院') >= 0) return '中区';
    if (s.indexOf('安佐市民病院') >= 0) return '安佐北区';
    if (s.indexOf('イオンモール広島府中') >= 0) return '府中町';
    for (var i = 0; i < AREA_TOKENS.length; i++) if (s.indexOf(AREA_TOKENS[i]) >= 0) return AREA_TOKENS[i];
    return null;
  }
  /* 地域同士の移動時間の目安（分）。試作用の概算で、
     明らかに間に合わない間隔を止めるための物 */
  var AREA_PAIRS = [
    ['中区', '南区', 10], ['中区', '東区', 15], ['中区', '西区', 15], ['中区', '安佐南区', 25],
    ['中区', '安佐北区', 35], ['中区', '安芸区', 20], ['中区', '佐伯区', 30], ['中区', '府中町', 15],
    ['中区', '海田町', 20], ['中区', '廿日市', 35], ['中区', '東広島', 45], ['中区', '呉', 50],
    ['南区', '東区', 15], ['南区', '西区', 20], ['南区', '安佐南区', 30], ['南区', '安佐北区', 40],
    ['南区', '安芸区', 15], ['南区', '佐伯区', 35], ['南区', '府中町', 15], ['南区', '海田町', 15], ['南区', '廿日市', 40],
    ['東区', '西区', 25], ['東区', '安佐南区', 20], ['東区', '安佐北区', 30], ['東区', '安芸区', 25],
    ['東区', '佐伯区', 40], ['東区', '府中町', 20], ['東区', '海田町', 25], ['東区', '廿日市', 45],
    ['西区', '安佐南区', 20], ['西区', '安佐北区', 35], ['西区', '安芸区', 30], ['西区', '佐伯区', 20],
    ['西区', '府中町', 25], ['西区', '海田町', 30], ['西区', '廿日市', 25],
    ['安佐南区', '安佐北区', 20], ['安佐南区', '安芸区', 35], ['安佐南区', '佐伯区', 30],
    ['安佐南区', '府中町', 30], ['安佐南区', '海田町', 35], ['安佐南区', '廿日市', 35],
    ['安佐北区', '安芸区', 40], ['安佐北区', '佐伯区', 40], ['安佐北区', '府中町', 35], ['安佐北区', '海田町', 40], ['安佐北区', '廿日市', 45],
    ['安芸区', '佐伯区', 45], ['安芸区', '府中町', 10], ['安芸区', '海田町', 10], ['安芸区', '廿日市', 50], ['安芸区', '呉', 35],
    ['佐伯区', '府中町', 40], ['佐伯区', '海田町', 45], ['佐伯区', '廿日市', 15],
    ['府中町', '海田町', 10], ['府中町', '廿日市', 45], ['府中町', '呉', 40],
    ['海田町', '廿日市', 50], ['海田町', '呉', 30],
    ['廿日市', '東広島', 60], ['廿日市', '呉', 60], ['廿日市', '大竹', 20]
  ];
  function travelMinutes(fromPlace, toPlace, fromPatient, toPatient) {
    var a = areaOf(fromPlace, fromPatient);
    var b = areaOf(toPlace, toPatient);
    if (!a || !b) return 30;
    if (a === b) return 10;
    for (var i = 0; i < AREA_PAIRS.length; i++) {
      var p = AREA_PAIRS[i];
      if ((p[0] === a && p[1] === b) || (p[0] === b && p[1] === a)) return p[2];
    }
    return 30;
  }
  /* 仕事の時間の幅（分）。時刻が決まっていない仕事は null */
  function slotOf(r) {
    if (!r.time || !/^\d{1,2}:\d{2}$/.test(r.time)) return null;
    var s = timeToMin(r.time);
    return { s: s, e: s + (r.durationMin || 60) };
  }
  /* 同じ日の2つの仕事の間の問題（重なり／移動が間に合わない）。無ければ null */
  function pairIssue(a, b) {
    var sa = slotOf(a), sb = slotOf(b);
    if (!sa || !sb) return null;
    if (sa.s < sb.e && sb.s < sa.e) return { kind: 'overlap' };
    var first = sa.s <= sb.s ? a : b;
    var second = first === a ? b : a;
    var gap = slotOf(second).s - slotOf(first).e;
    var need = travelMinutes(first.toPlace, second.fromPlace, patient(first.patientId), patient(second.patientId));
    if (gap < need) return { kind: 'travel', need: need, gap: gap, first: first, second: second };
    return null;
  }
  /* 同じ患者さんの別の仕事との問題。あれば、その仕事は誰にも依頼できない */
  function patientTimeIssues(r) {
    var out = [];
    if (!slotOf(r)) return out;
    for (var i = 0; i < state.reservations.length; i++) {
      var o = state.reservations[i];
      if (o.id === r.id || o.patientId !== r.patientId || o.date !== r.date) continue;
      if (o.stage === 'cancelled') continue;
      var iss = pairIssue(r, o);
      if (iss) out.push({ job: o, kind: iss.kind, need: iss.need, gap: iss.gap, first: iss.first, second: iss.second });
    }
    return out;
  }
  /* その業者さんに依頼できない時間の問題（自分の予定・別の仕事・移動） */
  function contractorTimeIssues(contractorId, r) {
    var out = [];
    var sr = slotOf(r);
    if (!sr) return out;
    var i, p;
    for (i = 0; i < state.privatePlans.length; i++) {
      p = state.privatePlans[i];
      if (p.contractorId !== contractorId || p.date !== r.date) continue;
      if (sr.s < timeToMin(p.end) && timeToMin(p.start) < sr.e) out.push({ kind: 'plan', plan: p });
    }
    for (i = 0; i < state.reservations.length; i++) {
      var o = state.reservations[i];
      if (o.id === r.id || o.contractorId !== contractorId || o.date !== r.date) continue;
      if (o.stage !== 'waiting' && o.stage !== 'fixed' && o.stage !== 'doing') continue;
      var iss = pairIssue(r, o);
      if (iss) out.push({ job: o, kind: iss.kind, need: iss.need, gap: iss.gap, first: iss.first, second: iss.second });
    }
    return out;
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
    fmtTime: fmtTime,
    overlap: overlap,
    STAGE: STAGE,
    PAYPATTERN: PAYPATTERN,
    CANDO_OPTS: CANDO_OPTS,
    patient: patient,
    contractor: contractor,
    reservation: reservation,
    billTo: billTo,
    billToName: billToName,
    placeAddress: placeAddress,
    geocode: geocode,
    placeCoords: placeCoords,
    distanceM: distanceM,
    fmtDistance: fmtDistance,
    payerBillTos: payerBillTos,
    billDestOfPatient: billDestOfPatient,
    billDestOfRes: billDestOfRes,
    logHistory: logHistory,
    setStage: setStage,
    contractorBusy: contractorBusy,
    jobRequirements: jobRequirements,
    missingCanDo: missingCanDo,
    travelMinutes: travelMinutes,
    patientTimeIssues: patientTimeIssues,
    contractorTimeIssues: contractorTimeIssues,
    initSync: initSync,
    refreshFromServer: refreshFromServer,
    startAutoRefresh: startAutoRefresh,
    registerContractor: registerContractor,
    unlinkContractor: unlinkContractor,
    updateContractorProfile: updateContractorProfile,
    loginContractor: loginContractor
  };
})();
