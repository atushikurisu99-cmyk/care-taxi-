/* 介護タクシーアプリ試作品 v1 — ダミーデータ（初期データ）
   システム（store.js／index.html／sub.html）とは分けた、試作品専用の初期データ一式。
   患者・予約・協力業者アカウント・カルテ項目設定の「中身」はここにだけ置く。
   実データへ差し替える時は、このファイルの返り値の形（状態JSON）を保ったまま中身を差し替える。
   日付は「今日」を基準に生成する（buildSeed）。状態JSONの形は version 2 のまま変えない。
   読み込み順：store.js の後に読み込むこと（日付ユーティリティと defaultChartItems を使うため）。 */
'use strict';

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
