/* 介護タクシーアプリ試作品 v1 — ダミーデータ（初期データ）
   システム（store.js／index.html／sub.html）とは分けた、試作品専用の初期データ一式。
   患者・予約・協力業者アカウント・カルテ項目設定の「中身」はここにだけ置く。
   実データへ差し替える時は、このファイルの返り値の形（状態JSON）を保ったまま中身を差し替える。
   日付は「今日」を基準に生成する（buildSeed）。状態JSONの形は version 2 のまま変えない。
   読み込み順：store.js の後に読み込むこと（日付ユーティリティと defaultChartItems を使うため）。

   デフォルトの内容（2026-11-29 あつ決定）：患者は見本の1件のみ、協力業者は無し。
   協力業者とそのアカウントは、元請けさんがアプリの「協力業者の管理」から
   自分で追加・発行して増やしていく前提で、種データには入れない。 */
'use strict';

/* ---------- 患者の種データ（見本の1件だけ） ---------- */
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
        { daysAgo: 10, author: '事務所', body: 'キーボックスの暗証番号が新しくなっています。' }
      ]
    }
  ];
}

/* ---------- 業者とアカウントの種データ ---------- */
/* 業者は「自社」（元請けさん自身）だけを置く。協力業者は種データには入れず、
   元請けさんが「協力業者の管理」から追加する。
   アカウントの種データは無し（0件）。振り分けは業者そのものではなく、その業者の
   「アカウント」に紐付くので、協力業者を追加したら、同じ画面でアカウントを発行する。
   自社はアカウントを持たない（2026-11-29 あつ決定）：自社のカードにはアカウント発行を出さず、
   自社が担当する分は、予約の振り分けで「自社」を選ぶ形にする（予約の accountId に 'self' が入る）。 */
function vendorSeeds() {
  return [
    { id: 'self', name: '自社', full: '自社（広島ケア）', tel: '082-111-0000' }
  ];
}
function accountSeeds() {
  return [];
}

/* ---------- 初期データの生成（今日を基準に組み立てる） ---------- */
function buildSeed() {
  var today = dToday();
  var vendors = vendorSeeds();
  var accounts = accountSeeds();
  var patients = patientSeeds();

  /* 搬送履歴：過去8週間、定番の曜日に合う日を新しい順に最大10件。担当は自社のみ。
     料金は日ごとに均一ではない（2026-11-29 あつ決定）：金額と、その金額になった内訳
     （距離・所要・介助・迎車・割増・往路/復路）を1件ごとに持たせる。試作品のダミーとしての
     一般的な要素の範囲で、特定の事業者の料金表は決め打ちしない。 */
  var fareVar = [
    { fare: 6950, km: 9.6, mins: 35, assist: '移乗介助', pickup: true, surcharge: '', dir: '往路' },
    { fare: 5300, km: 7.1, mins: 26, assist: '介助なし', pickup: true, surcharge: '', dir: '復路' },
    { fare: 7820, km: 9.6, mins: 41, assist: '移乗介助・見守り', pickup: true, surcharge: '深夜', dir: '往路' },
    { fare: 4980, km: 6.4, mins: 22, assist: '介助なし', pickup: false, surcharge: '', dir: '復路' },
    { fare: 6340, km: 8.8, mins: 33, assist: '移乗介助', pickup: false, surcharge: '早朝', dir: '往路' },
    { fare: 5710, km: 7.8, mins: 29, assist: '介助なし', pickup: true, surcharge: '', dir: '往路' }
  ];
  patients.forEach(function (p) {
    p.history = [];
    for (var back = 1; back <= 56 && p.history.length < 10; back++) {
      var d = dAdd(today, -back);
      if (p.pattern.weekdays.indexOf(d.getDay()) < 0) continue;
      p.pattern.legs.forEach(function (leg) {
        if (p.history.length >= 10) return;
        var lead = p.pattern.lead + ((p.history.length === 3) ? 1 : 0); /* たまに1日ずれる実績も混ぜる */
        var fv = fareVar[p.history.length % fareVar.length];
        p.history.push({
          date: dFmt(d), time: leg.time, from: leg.from, to: leg.to,
          driver: vendors[0].name, lead: lead, status: '完了',
          fare: fv.fare,
          fareDetail: { km: fv.km, mins: fv.mins, assist: fv.assist, pickup: fv.pickup, surcharge: fv.surcharge, dir: fv.dir }
        });
      });
    }
    p.history.sort(function (a, b) { return (a.date + a.time) < (b.date + b.time) ? 1 : -1; });
    p.memos = p.memos.map(function (m) {
      return { date: dFmt(dAdd(today, -m.daysAgo)), author: m.author, body: m.body };
    });
  });

  /* 予約：今日から13日先まで、定番の曜日に合う日に作る。
     定番の予約は「予約の電話が来る日（利用日−リード日数）が過ぎた分」だけ入っている状態にする。
     電話がまだ来ていない分は未予約のまま残し、見込み表示と候補の連鎖が働くようにする。
     振り分け先のアカウントはまだ無いので、全て未振り分け（元請けさんが自分で対応する分）として置く。 */
  var bookings = [];
  var seq = 0;
  function addBooking(patient, dateStr, leg) {
    seq++;
    bookings.push({
      id: 'B' + ('00' + seq).slice(-3), patientId: patient.id, date: dateStr, time: leg.time,
      from: leg.from, to: leg.to, fromAddr: leg.fromAddr, toAddr: leg.toAddr,
      accountId: null, status: '調整中', meetAt: null, departedAt: null
    });
  }
  for (var off = 0; off <= 13; off++) {
    var d = dAdd(today, off), ds = dFmt(d);
    patients.forEach(function (p) {
      if (p.pattern.weekdays.indexOf(d.getDay()) < 0) return;
      if (off >= p.pattern.lead) return; /* まだ電話が来ていない分は入れない */
      p.pattern.legs.forEach(function (leg) { addBooking(p, ds, leg); });
    });
  }
  /* 今日・明日は最低1件を保証する（実機で開いた日に中身が見えるように）。
     足し分は、その日が定番でない飛び込み予約として作る（定番の次の予約は未予約のまま残す）。 */
  [0, 1].forEach(function (off2) {
    var ds2 = dFmt(dAdd(today, off2));
    if (bookings.some(function (b) { return b.date === ds2; })) return;
    var p = patients[0];
    var leg = p.pattern.legs[0];
    addBooking(p, ds2, { time: off2 === 0 ? '10:30' : '13:00', from: leg.from, to: leg.to, fromAddr: leg.fromAddr, toAddr: leg.toAddr });
  });
  /* 今日の予約の状態：迎車時刻を過ぎた分は完了にしておく（未振り分けの分は調整中のまま） */
  var nowT = tNow();
  bookings.forEach(function (b) {
    if (b.date === dFmt(today) && b.time < tAddMinutes(nowT, -60)) b.status = '完了';
  });
  bookings.sort(function (a, b) { return (a.date + a.time) < (b.date + b.time) ? -1 : 1; });

  return { version: 2, seededAt: dFmt(today), vendors: vendors, accounts: accounts, patients: patients, bookings: bookings, chartItems: defaultChartItems(), privates: [], blocks: [], settings: { requireHandover: false } };
}
