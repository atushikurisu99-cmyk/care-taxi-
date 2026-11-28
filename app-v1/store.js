/* 介護タクシーアプリ試作品 v1 — 共通データ層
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

/* ---------- 患者の種データ（傾向パターンの定義） ---------- */
function patientSeeds() {
  return [
    {
      id: 'PT-001', name: '田中 健一', short: '田中', kana: 'タナカ ケンイチ', age: '74歳・男性',
      tel: '082-123-4567', addr: '広島市中区基町6-10 マンション基町 305号', building: '集合住宅',
      equip: ['リクライニング車いす', '酸素ボンベ'],
      pickup: 'ご自宅（マンション基町 3階 305号）', parking: '建物前の来客用スペース',
      elevator: 'あり（奥側）', stairs: '玄関前に1段', keybox: '玄関右・暗証あり',
      caution: '透析後は血圧が下がりやすいので、声かけをしながら様子を見てください。移乗は2名対応です。',
      billing: { type: '生活保護（別請求）', to: '広島市（福祉事務所）', method: '別請求（本人負担なし）' },
      emergency: { name: '田中 美咲', tel: '090-1111-2222', rel: '長女' },
      pattern: { weekdays: [2, 4], lead: 2, note: 'いつも火・木の透析',
        legs: [{ time: '09:00', from: '自宅', to: '透析クリニック', fromAddr: '広島市中区基町（ご自宅）', toAddr: '広島市中区 透析クリニック' }] },
      memos: [
        { daysAgo: 3, author: '事務所', body: '透析のあと、少しふらつきがありました。次回は付き添いの方へ一声かけてください。' },
        { daysAgo: 10, author: 'あおば', body: 'キーボックスの暗証番号が新しくなっています。' }
      ]
    },
    {
      id: 'PT-002', name: '山田 花子', short: '山田', kana: 'ヤマダ ハナコ', age: '81歳・女性',
      tel: '082-234-5678', addr: '広島市南区皆実町2-5-8', building: '戸建て',
      equip: ['標準車いす'],
      pickup: 'ご自宅（玄関前）', parking: '自宅前の路地（短時間のみ可）',
      elevator: 'なし', stairs: '玄関に2段', keybox: 'なし（インターホンで呼ぶ）',
      caution: '耳が遠いので、大きな声でゆっくり声かけしてください。',
      billing: { type: '実費（現金）', to: '本人', method: '現金（降車時）' },
      emergency: { name: '山田 健', tel: '090-3333-4444', rel: '長男' },
      pattern: { weekdays: [1, 5], lead: 1, note: 'いつも月・金の市民病院',
        legs: [
          { time: '09:30', from: '自宅', to: '広島市民病院', fromAddr: '広島市南区皆実町（ご自宅）', toAddr: '広島市南区 広島市民病院' },
          { time: '13:30', from: '広島市民病院', to: '自宅', fromAddr: '広島市南区 広島市民病院', toAddr: '広島市南区皆実町（ご自宅）' }
        ] },
      memos: [
        { daysAgo: 4, author: '事務所', body: '帰りは診察の進み具合で前後します。病院から電話があってから出発で大丈夫です。' }
      ]
    },
    {
      id: 'PT-003', name: '佐藤 美代子', short: '佐藤', kana: 'サトウ ミヨコ', age: '78歳・女性',
      tel: '082-345-6789', addr: '広島市中区基町7-3 パークハイツ基町 502号', building: '集合住宅',
      equip: ['リクライニング車いす'],
      pickup: 'ご自宅（パークハイツ基町 5階 502号）', parking: '建物裏の来客用',
      elevator: 'あり（奥側）', stairs: '入口に2段', keybox: '玄関右・暗証あり',
      caution: '移乗は2名対応。声かけをしながら、ゆっくり行ってください。',
      billing: { type: '実費（現金）', to: '本人', method: '現金（降車時）' },
      emergency: { name: '佐藤 翔太', tel: '090-5555-6666', rel: '孫' },
      pattern: { weekdays: [3], lead: 2, note: 'いつも水曜の県立広島病院',
        legs: [{ time: '11:00', from: '自宅', to: '県立広島病院', fromAddr: '広島市中区基町（ご自宅）', toAddr: '広島市中区 県立広島病院' }] },
      memos: [
        { daysAgo: 6, author: '自社', body: '前回、到着後に気分が悪くなられました。様子を見ながら搬送してください。' }
      ]
    },
    {
      id: 'PT-004', name: '鈴木 一郎', short: '鈴木', kana: 'スズキ イチロウ', age: '69歳・男性',
      tel: '082-456-7890', addr: '広島市西区庚午北1-2-3', building: '戸建て',
      equip: ['ストレッチャー'],
      pickup: 'ご自宅（1階和室から）', parking: '自宅前ガレージ',
      elevator: 'なし', stairs: 'なし（フラット）', keybox: 'あり（家族が在宅）',
      caution: 'ストレッチャー搬送。室内の移動は家族と2名で対応してください。',
      billing: { type: '生活保護（別請求）', to: '広島市（福祉事務所）', method: '別請求（本人負担なし）' },
      emergency: { name: '鈴木 京子', tel: '090-7777-8888', rel: '妻' },
      pattern: { weekdays: [1, 3, 5], lead: 1, note: 'いつも月・水・金の透析',
        legs: [{ time: '14:00', from: '自宅', to: '透析クリニック', fromAddr: '広島市西区庚午北（ご自宅）', toAddr: '広島市西区 透析クリニック' }] },
      memos: [
        { daysAgo: 2, author: '事務所', body: '透析は月・水・金の週3回です。祝日も通常どおりあります。' }
      ]
    },
    {
      id: 'PT-005', name: '高橋 節子', short: '高橋', kana: 'タカハシ セツコ', age: '84歳・女性',
      tel: '082-567-8901', addr: '広島市東区牛田本町4-1-6', building: '戸建て',
      equip: ['標準車いす', '付き添い'],
      pickup: 'ご自宅（玄関前）', parking: '自宅横の空き地',
      elevator: 'なし', stairs: '玄関に3段（手すりあり）', keybox: 'なし',
      caution: '付き添いのご主人も一緒に乗られます。',
      billing: { type: '実費（現金）', to: '本人', method: '現金（降車時）' },
      emergency: { name: '高橋 茂', tel: '090-9999-0000', rel: '夫' },
      pattern: { weekdays: [2], lead: 3, note: 'いつも火曜の内科クリニック',
        legs: [{ time: '08:45', from: '自宅', to: '内科クリニック', fromAddr: '広島市東区牛田本町（ご自宅）', toAddr: '広島市東区 内科クリニック' }] },
      memos: []
    },
    {
      id: 'PT-006', name: '中村 正', short: '中村', kana: 'ナカムラ タダシ', age: '72歳・男性',
      tel: '082-678-9012', addr: '広島市安佐南区祇園3-8-2', building: '戸建て',
      equip: ['歩行器'],
      pickup: 'ご自宅（玄関前）', parking: '自宅前カーポート',
      elevator: 'なし', stairs: '玄関に1段', keybox: 'なし',
      caution: '歩行器使用。短い距離は歩行で移動できます。',
      billing: { type: '実費（現金）', to: '本人', method: '現金（降車時）' },
      emergency: { name: '中村 恵', tel: '090-1212-3434', rel: '妻' },
      pattern: { weekdays: [4], lead: 2, note: 'いつも木曜のリハビリ',
        legs: [{ time: '16:00', from: '自宅', to: 'リハビリ病院', fromAddr: '広島市安佐南区祇園（ご自宅）', toAddr: '広島市安佐南区 リハビリ病院' }] },
      memos: [
        { daysAgo: 7, author: 'みらい', body: 'リハビリは16時から。15時50分までに到着が目安です。' }
      ]
    }
  ];
}

/* ---------- 業者とアカウントの種データ ---------- */
/* 振り分けは業者そのものではなく、その業者の「アカウント」に紐付ける。 */
function vendorSeeds() {
  return [
    { id: 'self', name: '自社', full: '自社（広島ケア）', tel: '082-111-0000' },
    { id: 'aoba', name: 'あおば', full: 'あおば交通', tel: '082-222-1111' },
    { id: 'mirai', name: 'みらい', full: 'みらい介護タクシー', tel: '082-333-2222' },
    { id: 'sakura', name: 'さくら', full: 'さくらケア便', tel: '082-444-3333' },
    { id: 'chuo', name: '中央', full: '中央介護サービス', tel: '082-555-4444' }
  ];
}
function accountSeeds() {
  /* lineLinked：元請け用LINE公式アカウントを友だち追加済みかどうか（振り分け通知の届け先）。
     試作品では状態の記録だけ。LINEへの送信そのものはサーバー段階で実装する。
     password：アカウントごとのパスワード（試作品の初期値。発行時に元請けが決める形で、
     ここでは種データとして固定値を入れている）。 */
  return [
    { id: 'AC-01', loginId: 'jisha01', password: 'jisha-pass', vendorId: 'self', person: '事務所（元請け）', active: true, lineLinked: true },
    { id: 'AC-02', loginId: 'aoba01', password: 'aoba-pass1', vendorId: 'aoba', person: '青葉さん', active: true, lineLinked: true },
    { id: 'AC-03', loginId: 'aoba02', password: 'aoba-pass2', vendorId: 'aoba', person: '青葉（2号車）', active: true, lineLinked: false },
    { id: 'AC-04', loginId: 'mirai01', password: 'mirai-pass', vendorId: 'mirai', person: '未来さん', active: true, lineLinked: true },
    { id: 'AC-05', loginId: 'sakura01', password: 'sakura-pass', vendorId: 'sakura', person: '桜さん', active: true, lineLinked: false },
    { id: 'AC-06', loginId: 'chuo01', password: 'chuo-pass', vendorId: 'chuo', person: '中央さん', active: false, lineLinked: false }
  ];
}

/* ---------- 初期データの生成（今日を基準に組み立てる） ---------- */
function buildSeed() {
  var today = dToday();
  var vendors = vendorSeeds();
  var accounts = accountSeeds();
  var patients = patientSeeds();
  var activeAccounts = accounts.filter(function (a) { return a.active; });

  /* 搬送履歴：過去8週間、定番の曜日に合う日を新しい順に最大10件 */
  patients.forEach(function (p) {
    p.history = [];
    var rot = 0;
    for (var back = 1; back <= 56 && p.history.length < 10; back++) {
      var d = dAdd(today, -back);
      if (p.pattern.weekdays.indexOf(d.getDay()) < 0) continue;
      p.pattern.legs.forEach(function (leg, li) {
        if (p.history.length >= 10) return;
        var lead = p.pattern.lead + ((p.history.length === 3) ? 1 : 0); /* たまに1日ずれる実績も混ぜる */
        p.history.push({
          date: dFmt(d), time: leg.time, from: leg.from, to: leg.to,
          driver: vendors[rot % vendors.length].name, lead: lead, status: '完了'
        });
        rot++;
      });
    }
    p.history.sort(function (a, b) { return (a.date + a.time) < (b.date + b.time) ? 1 : -1; });
    p.memos = p.memos.map(function (m) {
      return { date: dFmt(dAdd(today, -m.daysAgo)), author: m.author, body: m.body };
    });
  });

  /* 予約：今日から13日先まで、定番の曜日に合う日に作る */
  var bookings = [];
  var seq = 0;
  function addBooking(patient, dateStr, leg, accountId) {
    seq++;
    bookings.push({
      id: 'B' + ('00' + seq).slice(-3), patientId: patient.id, date: dateStr, time: leg.time,
      from: leg.from, to: leg.to, fromAddr: leg.fromAddr, toAddr: leg.toAddr,
      accountId: accountId, status: '配車済', meetAt: null, departedAt: null
    });
  }
  var rotIdx = 0;
  function nextAccountId() {
    /* 3件に1件は未割当（振り分けの練習用） */
    if (seq % 3 === 2) return null;
    var a = activeAccounts[rotIdx % activeAccounts.length]; rotIdx++;
    return a.id;
  }
  /* 定番の予約は「予約の電話が来る日（利用日−リード日数）が過ぎた分」だけ入っている状態にする。
     電話がまだ来ていない分は未予約のまま残し、見込み表示と候補の連鎖が働くようにする。 */
  for (var off = 0; off <= 13; off++) {
    var d = dAdd(today, off), ds = dFmt(d);
    patients.forEach(function (p) {
      if (p.pattern.weekdays.indexOf(d.getDay()) < 0) return;
      if (off >= p.pattern.lead) return; /* まだ電話が来ていない分は入れない */
      p.pattern.legs.forEach(function (leg) { addBooking(p, ds, leg, nextAccountId()); });
    });
  }
  /* 今日・明日は最低3件を保証する（実機で開いた日に中身が見えるように）。
     足し分は、その日が定番でない人の飛び込み予約として作る（定番の人の次の予約は未予約のまま残す）。 */
  [0, 1].forEach(function (off2) {
    var d2 = dAdd(today, off2), ds2 = dFmt(d2);
    if (bookings.filter(function (b) { return b.date === ds2; }).length >= 3) return;
    var usedPatients = {};
    bookings.forEach(function (b) { if (b.date === ds2) usedPatients[b.patientId] = true; });
    var extraTimes = ['10:30', '13:00', '15:30'];
    var ei = 0;
    var ordered = patients.slice().sort(function (a, b) {
      var aPat = a.pattern.weekdays.indexOf(d2.getDay()) >= 0 ? 1 : 0;
      var bPat = b.pattern.weekdays.indexOf(d2.getDay()) >= 0 ? 1 : 0;
      return aPat - bPat;
    });
    ordered.forEach(function (p) {
      if (bookings.filter(function (b) { return b.date === ds2; }).length >= 3) return;
      if (usedPatients[p.id]) return;
      var leg = p.pattern.legs[0];
      var leg2 = { time: extraTimes[ei % extraTimes.length], from: leg.from, to: leg.to, fromAddr: leg.fromAddr, toAddr: leg.toAddr };
      addBooking(p, ds2, leg2, nextAccountId());
      usedPatients[p.id] = true; ei++;
    });
  });
  /* 今日の予約の状態：過ぎた時刻は完了、未割当は調整中 */
  var nowT = tNow();
  bookings.forEach(function (b) {
    if (!b.accountId) b.status = '調整中';
    if (b.date === dFmt(today) && b.time < tAddMinutes(nowT, -60)) b.status = '完了';
  });
  /* 下請け側の実演用：今日の直近の未完了分が無ければ、あおば（aoba01）に1件寄せる */
  var todayStr = dFmt(today);
  var aobaToday = bookings.filter(function (b) { return b.date === todayStr && b.accountId === 'AC-02' && b.status !== '完了'; });
  if (!aobaToday.length) {
    var cand = bookings.filter(function (b) { return b.date === todayStr && b.status === '配車済'; })[0];
    if (cand) cand.accountId = 'AC-02';
  }
  bookings.sort(function (a, b) { return (a.date + a.time) < (b.date + b.time) ? -1 : 1; });

  return { version: 2, seededAt: todayStr, vendors: vendors, accounts: accounts, patients: patients, bookings: bookings, chartItems: defaultChartItems() };
}

/* ---------- 保存・読み込み（ローカル控え＋サーバー同期） ---------- */
function readLocalState() {
  try {
    var raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    var s = JSON.parse(raw);
    return (s && s.version === 2) ? s : null;
  } catch (e) { return null; }
}
function writeLocalState(s) { try { localStorage.setItem(LS_KEY, JSON.stringify(s)); } catch (e) {} }
function loadState() {
  var s = readLocalState();
  if (s) return s;
  var seed = buildSeed();
  saveState(seed);
  return seed;
}
function saveState(s) { writeLocalState(s); localDirty = true; schedulePush(); }
function resetState() {
  try { localStorage.removeItem(LS_KEY); } catch (e) {}
  var seed = buildSeed();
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
  if (!b.accountId) return '未定';
  var a = accountOf(state, b.accountId); if (!a) return '未定';
  var v = vendorOf(state, a.vendorId);
  return v ? v.name : '未定';
}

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
  return {
    weekdays: weekdays,
    weekdayTop: weekdays.slice(0, 3),
    time: timeList[0] || p.pattern.legs[0].time,
    timeAlt: timeList[1] || tAddMinutes(timeList[0] || p.pattern.legs[0].time, 30),
    lead: +(modeOf(h.map(function (e) { return e.lead; })) || p.pattern.lead),
    route: routeList[0] || (p.pattern.legs[0].from + '→' + p.pattern.legs[0].to),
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
/* 「そろそろ予約が来そう」の見込み */
function forecasts(state) {
  var today = dToday();
  var out = [];
  state.patients.forEach(function (p) {
    var t = tendency(p);
    var ride = nextRideDate(p, today);
    var callDay = dAdd(ride, -t.lead);
    var diff = Math.round((callDay - today) / 86400000);
    if (diff < 0 || diff > 2) return;
    if (hasBookingOn(state, p.id, dFmt(ride))) return;
    out.push({ patient: p, rideDate: ride, callDiff: diff });
  });
  out.sort(function (a, b) { return a.callDiff - b.callDiff; });
  return out;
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
