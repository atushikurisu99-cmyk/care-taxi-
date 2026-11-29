/* 介護タクシー 試作v3 ― 元請け側・下請け側で共に使う土台
   データはこの端末のブラウザの中だけに置きます（試作用）。
   システムとデータは分けてあり、最初のデータは dummy-data.js /
   dummy-data-rich.js から読みます。 */
(function () {
  'use strict';

  var KEY = 'caretaxi-v3-state-1';
  var SEEDKEY = 'caretaxi-v3-seed-1';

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

  /* ---------- データの読み書き ---------- */
  function seedKind() {
    var want = null;
    try { want = new URLSearchParams(location.search).get('data'); } catch (e) {}
    if (want === 'rich' || want === 'light') {
      localStorage.setItem(SEEDKEY, want);
      localStorage.removeItem(KEY);
      return want;
    }
    return localStorage.getItem(SEEDKEY) || 'light';
  }
  function loadState() {
    var kind = seedKind();
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) {}
    if (raw) { try { return JSON.parse(raw); } catch (e) {} }
    var gen = (kind === 'rich' && window.CT_RICH_SEED) ? window.CT_RICH_SEED : window.CT_LIGHT_SEED;
    var st = gen();
    persist(st);
    return st;
  }
  function persist(st) {
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {}
  }

  var state = loadState();
  var seq = 1000;
  function newId(prefix) { seq += 1; return prefix + '-' + Date.now().toString(36) + seq; }

  function save() { persist(state); }

  function reseed(kind) {
    localStorage.setItem(SEEDKEY, kind);
    localStorage.removeItem(KEY);
    state = loadState();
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
    patient: patient,
    contractor: contractor,
    reservation: reservation,
    billTo: billTo,
    billToName: billToName,
    logHistory: logHistory,
    setStage: setStage,
    contractorBusy: contractorBusy
  };
})();
