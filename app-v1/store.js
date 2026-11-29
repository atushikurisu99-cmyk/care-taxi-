/* 介護タクシーアプリ試作品 v1 — 共通データ層（システム側）
   このファイルは「仕組み」だけを持つ：データの読み書き・サーバー同期・傾向の計算。
   初期データ（ダミーデータ）の中身は dummy-data.js に分離してある。
   「仮の接続」：状態はサーバー（caretaxi-sync Worker）と同期し、端末間で共有される。
   localStorage はこの端末の控え（オフライン時・起動直後の表示用）。
   起動時はサーバーが正。保存はローカルへ即書き＋サーバーへ版数付きで送る。
   競合（他の端末が先に更新）したら黙って潰さず、状態を「conflict」にして再読み込みを促す。 */
'use strict';

var LS_KEY = 'caretaxi_v1_state_v1';
var WD_JA = ['日', '月', '火', '水', '木', '金', '土'];

/* ---------- 日付ユーティリティ（端末のローカル日付基準） ---------- */
function dStart(d) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); return x; }
function dToday() { return dStart(new Date()); }
function dAdd(d, n) { var x = dStart(d); x.setDate(x.getDate() + n); return x; }
function dFmt(d) {
  var x = dStart(d);
  var m = ('0' + (x.getMonth() + 1)).slice(-2), day = ('0' + x.getDate()).slice(-2);
  return x.getFullYear() + '-' + m + '-' + day;
}
function dParse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
function dLabel(s) { var d = dParse(s); return (d.getMonth() + 1) + '月' + d.getDate() + '日（' + WD_JA[d.getDay()] + '）'; }
function dShort(s) { var d = dParse(s); return (d.getMonth() + 1) + '/' + d.getDate() + '（' + WD_JA[d.getDay()] + '）'; }
function tNow() { var n = new Date(); return ('0' + n.getHours()).slice(-2) + ':' + ('0' + n.getMinutes()).slice(-2); }
function tAddMinutes(time, min) {
  var p = time.split(':'); var v = (+p[0]) * 60 + (+p[1]) + min;
  return ('0' + Math.floor(v / 60)).slice(-2) + ':' + ('0' + (v % 60)).slice(-2);
}
function modeOf(arr) {
  var c = {}, best = null, bn = -1;
  arr.forEach(function (v) { c[v] = (c[v] || 0) + 1; if (c[v] > bn) { bn = c[v]; best = v; } });
  return best;
}

/* ---------- 初期データ（ダミーデータ）について ---------- */
/* 初期データの中身は dummy-data.js に分離してある（システムとデータを分けるため）。
   サーバーにも端末にもデータが無い初回だけ、initialState() が dummy-data.js の
   buildSeed() を呼んで初期状態を作る。dummy-data.js が無い場合は空の状態で立ち上がる。 */
function initialState() {
  if (typeof buildSeed === 'function') return buildSeed();
  return { version: 2, seededAt: dFmt(dToday()), vendors: [], accounts: [], patients: [], bookings: [], chartItems: defaultChartItems(), privates: [], blocks: [], settings: { requireHandover: false } };
}
/* 状態の正規化：後から足した項目（下請けの私用・受けない時間・設定）が無い古い状態でも
   壊れないよう、読み込みのたびに欠けた分を初期値で補う。値は書き換えない。 */
function normalizeState(s) {
  if (!s) return s;
  if (!Array.isArray(s.privates)) s.privates = [];
  if (!Array.isArray(s.blocks)) s.blocks = [];
  if (!s.settings || typeof s.settings !== 'object') s.settings = {};
  if (typeof s.settings.requireHandover !== 'boolean') s.settings.requireHandover = false;
  return s;
}

/* ---------- 保存・読み込み（ローカル控え＋サーバー同期） ---------- */
function readLocalState() {
  try {
    var raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    var s = JSON.parse(raw);
    return (s && s.version === 2) ? normalizeState(s) : null;
  } catch (e) { return null; }
}
function writeLocalState(s) { try { localStorage.setItem(LS_KEY, JSON.stringify(s)); } catch (e) {} }
function loadState() {
  var s = readLocalState();
  if (s) return s;
  var seed = initialState();
  saveState(seed);
  return seed;
}
function saveState(s) { writeLocalState(s); localDirty = true; schedulePush(); }
function resetState() {
  try { localStorage.removeItem(LS_KEY); } catch (e) {}
  var seed = initialState();
  writeLocalState(seed);
  forcePush(seed);
  return seed;
}

/* ---------- 仮の接続（サーバー同期） ---------- */
var API_BASE = 'https://caretaxi-sync.atushi-works.workers.dev';
var SYNC_LS_KEY = 'caretaxi_v1_sync_v1';
var syncReady = false;      /* 起動時の読み合わせが終わるまで送信しない */
var localDirty = false;     /* ローカルに未送信の変更があるか（サーバー取り込み直後は false） */
var pushTimer = null, pushInFlight = false, pushPending = false;
var syncListeners = [];

function syncMeta() {
  try { var m = JSON.parse(localStorage.getItem(SYNC_LS_KEY)); if (m && typeof m.rev === 'number') return m; } catch (e) {}
  return { rev: 0, status: 'unknown' };
}
function setSyncMeta(m) { try { localStorage.setItem(SYNC_LS_KEY, JSON.stringify(m)); } catch (e) {} }
function setSyncStatus(status, rev) {
  var m = syncMeta();
  m.status = status;
  if (rev != null) m.rev = rev;
  m.lastAt = tNow();
  setSyncMeta(m);
  syncListeners.forEach(function (f) { try { f(m); } catch (e) {} });
}
function onSyncChange(fn) { syncListeners.push(fn); }
function syncStatusLabel(m) {
  m = m || syncMeta();
  if (m.status === 'online') return '接続中';
  if (m.status === 'offline') return '未接続（この端末の控えを表示中）';
  if (m.status === 'conflict') return '他の端末で更新されました（再読み込みしてください）';
  return '接続を確認中…';
}
function apiFetch(path, method, bodyObj) {
  var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
  var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 9000) : null;
  var opt = { method: method || 'GET', headers: { 'Content-Type': 'application/json' } };
  if (bodyObj !== undefined) opt.body = JSON.stringify(bodyObj);
  if (ctrl) opt.signal = ctrl.signal;
  return fetch(API_BASE + path, opt).then(function (r) {
    if (timer) clearTimeout(timer);
    return r.json().catch(function () { return null; }).then(function (j) { return { status: r.status, json: j }; });
  });
}
function adoptRemote(remoteState, rev) {
  writeLocalState(remoteState);
  var m = syncMeta(); m.rev = rev; setSyncMeta(m);
  /* サーバーを取り込んだ時点でローカルはサーバーと一致している。未送信扱いを消し、
     起動時の種データ保存などで予約された送信が、後からサーバーを古い内容で上書きしないようにする。 */
  localDirty = false;
  pushPending = false;
  if (pushTimer) { clearTimeout(pushTimer); pushTimer = null; }
}
function schedulePush() {
  if (pushTimer) return;
  pushTimer = setTimeout(doPush, 350);
}
function doPush() {
  pushTimer = null;
  if (!syncReady) { pushTimer = setTimeout(doPush, 600); return; }
  if (syncMeta().status === 'conflict') return; /* 競合中は黙って潰さない。再読み込みで解消する */
  if (!localDirty) return; /* サーバーと一致している時は送らない（無駄な版数増加と上書き事故の防止） */
  if (pushInFlight) { pushPending = true; return; }
  var s = readLocalState();
  if (!s) return;
  localDirty = false; /* ここで読んだ分は送信対象。送信中の追加保存は saveState が再び dirty にする */
  pushInFlight = true;
  apiFetch('/state', 'PUT', { baseRev: syncMeta().rev, state: s }).then(function (res) {
    pushInFlight = false;
    if (res.status === 200 && res.json && res.json.ok) setSyncStatus('online', res.json.rev);
    else if (res.status === 409) { localDirty = true; setSyncStatus('conflict', res.json ? res.json.rev : null); }
    else { localDirty = true; setSyncStatus('offline'); }
    if (pushPending) { pushPending = false; schedulePush(); }
  }).catch(function () {
    pushInFlight = false;
    localDirty = true;
    setSyncStatus('offline');
    if (pushPending) { pushPending = false; schedulePush(); }
  });
}
function forcePush(s) {
  localDirty = false;
  apiFetch('/state', 'PUT', { force: true, state: s }).then(function (res) {
    if (res.status === 200 && res.json && res.json.ok) setSyncStatus('online', res.json.rev);
    else setSyncStatus('offline');
  }).catch(function () { setSyncStatus('offline'); });
}
/* 起動時：サーバーが正。サーバーに有れば取り込み、空ならローカルを初回として送る。 */
function initSync(done) {
  apiFetch('/state').then(function (res) {
    var j = res.json;
    if (res.status === 200 && j && j.exists && j.state) {
      adoptRemote(j.state, j.rev);
      setSyncStatus('online', j.rev);
    } else if (res.status === 200 && j) {
      setSyncStatus('online', 0);
      syncReady = true;
      schedulePush();
      if (done) done();
      return;
    } else {
      setSyncStatus('offline');
    }
    syncReady = true;
    if (done) done();
  }).catch(function () {
    setSyncStatus('offline');
    syncReady = true;
    if (done) done();
  });
}
/* 再表示時などの取り直し。版が進んでいたらサーバーを取り込む。done(changed) を呼ぶ。 */
function refreshFromServer(done) {
  /* 未送信の変更がある時は、取り込みで消さないよう先に送信を試みて今回は取り込まない（競合中は例外：取り込みが解消手段） */
  if (localDirty && syncMeta().status !== 'conflict') { schedulePush(); if (done) done(false); return; }
  apiFetch('/state').then(function (res) {
    var j = res.json, changed = false;
    if (res.status === 200 && j && j.exists && j.state) {
      var m = syncMeta();
      if (j.rev !== m.rev || m.status === 'conflict') { adoptRemote(j.state, j.rev); changed = true; }
      setSyncStatus('online', j.rev);
    } else if (res.status === 200 && j) {
      setSyncStatus('online', syncMeta().rev);
    } else {
      setSyncStatus('offline');
    }
    if (done) done(changed);
  }).catch(function () { setSyncStatus('offline'); if (done) done(false); });
}
/* 連動：開いている間は一定間隔でサーバーを取り直す（相手側の変更が手操作なしで出るように）。
   取り込めた時だけ onChanged を呼ぶ。画面の描き直しは各アプリ側の判断に任せる
   （入力中のフォームがある時は描き直しを見送れるようにするため）。 */
function startAutoRefresh(onChanged) {
  setInterval(function () {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    refreshFromServer(function (changed) { if (changed && onChanged) onChanged(); });
  }, 20000);
}
/* ログイン照合：サーバー側の発行済みアカウントで照合する。
   サーバーに届かない時だけ、この端末の控えで照合する（未接続の表示は別途出る）。 */
function remoteLogin(loginId, password) {
  return apiFetch('/login', 'POST', { loginId: loginId, password: password }).then(function (res) {
    var j = res.json || {};
    if (res.status === 200 && j.ok) return { ok: true, account: j.account };
    if (res.status === 403) return { ok: false, reason: 'inactive' };
    if (res.status === 503) return { ok: false, reason: 'no-state' };
    return { ok: false, reason: 'bad-credentials' };
  }).catch(function () {
    var s = loadState();
    var a = s.accounts.filter(function (x) { return x.loginId === loginId; })[0];
    if (!a || a.password !== password) return { ok: false, reason: 'bad-credentials', offline: true };
    if (!a.active) return { ok: false, reason: 'inactive', offline: true };
    setSyncStatus('offline');
    return { ok: true, account: a, offline: true };
  });
}

/* ---------- 参照ヘルパー ---------- */
function vendorOf(state, vendorId) { return state.vendors.filter(function (v) { return v.id === vendorId; })[0] || null; }
function accountOf(state, accountId) { return state.accounts.filter(function (a) { return a.id === accountId; })[0] || null; }
function patientOf(state, patientId) { return state.patients.filter(function (p) { return p.id === patientId; })[0] || null; }
function assignLabel(state, b) {
  if (b.accountId === 'self') return '自社'; /* 自社担当：アカウントへの振り分けではなく、元請け自身が担当する扱い */
  if (!b.accountId) return '未定';
  var a = accountOf(state, b.accountId); if (!a) return '未定';
  var v = vendorOf(state, a.vendorId);
  return v ? v.name : '未定';
}

/* ---------- 空き状況（振り分け可否の判定） ---------- */
/* 予約1件が占める時間の目安。予約データに終了時刻が無いため、開始から60分を目安にする（仮置き）。 */
var BOOKING_SPAN_MIN = 60;
function tMin(time) { var p = String(time || '0:00').split(':'); return (+p[0]) * 60 + (+p[1] || 0); }
function rangesOverlap(s1, e1, s2, e2) { return s1 < e2 && s2 < e1; }
function bookingRange(b) { var s = tMin(b.time); return { start: s, end: s + BOOKING_SPAN_MIN }; }
/* その業者（アカウント）の、その日に埋まっている時間帯を「時刻の範囲だけ」で返す。
   元請け側はこの結果だけを見て「埋まっている」ことだけを知る。
   私用の中身（タイトル等）は、ここでも元請け側の表示でも一切扱わない・出さない。
   理由（私用／受けない設定／既に振られた予約）も区別して返さない。 */
function busyRangesFor(state, accountId, dateStr, excludeBookingId) {
  var out = [];
  (state.bookings || []).forEach(function (b) {
    if (b.accountId !== accountId || b.date !== dateStr || b.status === 'キャンセル') return;
    if (excludeBookingId && b.id === excludeBookingId) return;
    out.push(bookingRange(b));
  });
  (state.privates || []).forEach(function (pv) {
    if (pv.accountId !== accountId || pv.date !== dateStr) return;
    out.push({ start: tMin(pv.start), end: tMin(pv.end) });
  });
  (state.blocks || []).forEach(function (bl) {
    if (bl.accountId !== accountId || bl.date !== dateStr) return;
    out.push({ start: tMin(bl.start), end: tMin(bl.end) });
  });
  return out;
}
function accountBusyAt(state, accountId, dateStr, startTime, endTime, excludeBookingId) {
  var s = tMin(startTime), e = tMin(endTime);
  return busyRangesFor(state, accountId, dateStr, excludeBookingId).some(function (r) {
    return rangesOverlap(s, e, r.start, r.end);
  });
}
/* その予約をそのアカウントへ振れるか（予約の開始〜60分で判定し、自分自身の予約は除く） */
function canAssign(state, accountId, booking) {
  return !accountBusyAt(state, accountId, booking.date, booking.time, tAddMinutes(booking.time, BOOKING_SPAN_MIN), booking.id);
}

/* 申し送りのチップ（仮置き：項目名は現場の物なので元請けさんへの取材で決める。
   2026-11-29 指示機能の設計メモの仮置き） */
var HANDOVER_CHIPS = ['特になし', '体調に変化あり', '家族・施設へ連絡済み', '次回の注意あり'];
function instructionsOf(b) { return (b && Array.isArray(b.instructions)) ? b.instructions : []; }

/* ---------- 傾向の計算（履歴から都度計算する。決め打ちしない） ---------- */
function tendency(p) {
  var h = p.history || [];
  var wdCount = {};
  h.forEach(function (e) { var w = dParse(e.date).getDay(); wdCount[w] = (wdCount[w] || 0) + 1; });
  var weekdays = Object.keys(wdCount).map(Number).sort(function (a, b) { return wdCount[b] - wdCount[a] || a - b; });
  var times = {}; h.forEach(function (e) { times[e.time] = (times[e.time] || 0) + 1; });
  var timeList = Object.keys(times).sort(function (a, b) { return times[b] - times[a]; });
  var routeCount = {};
  h.forEach(function (e) { var k = e.from + '→' + e.to; routeCount[k] = (routeCount[k] || 0) + 1; });
  var routeList = Object.keys(routeCount).sort(function (a, b) { return routeCount[b] - routeCount[a]; });
  /* 履歴も定番（pattern）も無い新規患者でも壊れないよう、leg の無いケースをガードする */
  var leg0 = (p.pattern && p.pattern.legs && p.pattern.legs[0]) || { time: '', from: '', to: '' };
  return {
    weekdays: weekdays,
    weekdayTop: weekdays.slice(0, 3),
    time: timeList[0] || leg0.time,
    timeAlt: timeList[1] || tAddMinutes(timeList[0] || leg0.time || '09:00', 30),
    lead: +(modeOf(h.map(function (e) { return e.lead; })) || (p.pattern && p.pattern.lead) || 0),
    route: routeList[0] || (leg0.from + '→' + leg0.to),
    routes: routeList
  };
}
/* 次の定番の利用日（今日以降、定番の曜日に合う最初の日） */
function nextRideDate(p, fromDate) {
  var t = tendency(p);
  for (var i = 0; i < 21; i++) {
    var d = dAdd(fromDate, i);
    if (t.weekdayTop.indexOf(d.getDay()) >= 0) return d;
  }
  return dAdd(fromDate, 7);
}
function hasBookingOn(state, patientId, dateStr) {
  return state.bookings.some(function (b) { return b.patientId === patientId && b.date === dateStr && b.status !== 'キャンセル'; });
}
/* 「もしかして、この方ですか？」の候補（電話が来る日＝利用日−リード日数 が今日に近い人を上位に） */
function nameCandidates(state) {
  var today = dToday();
  var scored = state.patients.map(function (p) {
    var t = tendency(p);
    var ride = nextRideDate(p, today);
    var callDay = dAdd(ride, -t.lead);
    var diff = Math.round((callDay - today) / 86400000);
    var score = 0;
    if (diff === 0) score = 100; else if (Math.abs(diff) === 1) score = 60; else if (Math.abs(diff) === 2) score = 30;
    if (hasBookingOn(state, p.id, dFmt(ride))) score -= 80; /* もう予約が入っている人は電話が来にくい */
    score += Math.min((p.history || []).length, 10);
    return { patient: p, score: score, rideDate: ride, callDiff: diff };
  });
  scored.sort(function (a, b) { return b.score - a.score; });
  return scored.slice(0, 3);
}
/* ---------- カルテ項目の設定（表示する項目の選択と順番） ---------- */
/* カルテのセクション定義。全項目とも表示／非表示と順番を自由に選べる
   （どの項目が欠かせないかは、現場の元請けさんが決める）。 */
var CHART_SECTION_DEFS = [
  { id: 'basic', label: '基本情報' },
  { id: 'billing', label: '請求について' },
  { id: 'equip', label: '資機材' },
  { id: 'site', label: '現場情報' },
  { id: 'caution', label: '注意事項' },
  { id: 'memo', label: '申し送り' },
  { id: 'history', label: '搬送履歴' }
];
function chartSectionDef(id) { return CHART_SECTION_DEFS.filter(function (d) { return d.id === id; })[0] || null; }
function defaultChartItems() { return CHART_SECTION_DEFS.map(function (d) { return { id: d.id, visible: true }; }); }
/* 保存済みの設定を正規化して返す：未知の項目は捨て、定義にあって保存に無い項目は末尾に足す。
   表示／非表示は保存値をそのまま使う（旧版で locked 前提だった保存値でも壊れない）。 */
function chartItems(state) {
  var saved = (state && state.chartItems) || [];
  var out = [];
  saved.forEach(function (it) {
    if (!it) return;
    var def = chartSectionDef(it.id);
    if (!def) return;
    if (out.some(function (o) { return o.id === def.id; })) return;
    out.push({ id: def.id, visible: it.visible !== false });
  });
  CHART_SECTION_DEFS.forEach(function (d) {
    if (!out.some(function (o) { return o.id === d.id; })) out.push({ id: d.id, visible: true });
  });
  return out;
}

/* 日付候補（いつも○日前だから、の連鎖用） */
function dateCandidates(p, state) {
  var today = dToday();
  var t = tendency(p);
  var start = dAdd(today, t.lead);
  var out = [];
  for (var i = 0; i < 21 && out.length < 2; i++) {
    var d = dAdd(start, i);
    if (t.weekdayTop.indexOf(d.getDay()) < 0) continue;
    if (hasBookingOn(state, p.id, dFmt(d))) continue;
    out.push(d);
  }
  if (!out.length) out.push(dAdd(today, t.lead));
  return out;
}
