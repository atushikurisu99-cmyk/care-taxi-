/* 試作v3 デモ用のデータ（厚い方）
   元請けさんに渡して目の前で触ってもらうための物です。
   患者さん5名のカルテをしっかり埋め、協力業者さんは0件から始めます。
   患者さんは全員架空の人物です。病院の住所は公表されている実在の住所です。
   日付は「今日」から数えた相対指定で作ります。 */
window.CT_RICH_SEED = function () {
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function d(off) {
    var t = new Date(); t.setDate(t.getDate() + off);
    return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
  }
  var nowD = new Date();
  var todayLabel = (nowD.getMonth() + 1) + '月' + nowD.getDate() + '日';

  var patients = [
    {
      id: 'pt-1', name: '田中健一', furigana: 'たなかけんいち', birth: '1948-05-12',
      phone: '090-3842-6715', address: '広島市中区吉島西2丁目14番8号',
      caution: '玄関前に段差が2段あります。雨の日は濡れて滑るので、先に声をかけてから手を貸してください。車椅子はリクライニングで、角度はいつも30度くらいに。透析の後は血圧が下がってふらつく事があるので、帰りは特にゆっくり介助してください。',
      conditions: ['車椅子（リクライニング）', '透析', '歩行はできない'],
      equipment: ['リクライニング車椅子', 'スロープ板'],
      usualPlaces: [
        { label: '自宅', note: '広島市中区吉島西2丁目14番8号／玄関前に段差2段' },
        { label: '広島市民病院', note: '広島市中区基町7番33号／透析室は本館3階。行き帰りとも正面入口で乗り降りします' }
      ],
      usualWeekdays: [1, 3, 5], usualTimes: ['8:30', '13:00'],
      usualJob: '透析の送迎（往復）', billKind: 'self', payPattern: 'bill'
    },
    {
      id: 'pt-2', name: '佐藤花子', furigana: 'さとうはなこ', birth: '1936-11-03',
      phone: '090-4521-8830', address: '広島市西区己斐本町1丁目7番21号',
      caution: '2階に住んでいて、エレベーターはありません。階段は手すりが両側にありますが、左側が弱いので、介助する人は右側に立ってください。ご主人がいつも玄関まで出て来ます。診察の帰りは疲れている事が多く、車に乗る時に時間がかかります。',
      conditions: ['車椅子', '歩く事はできるが介助が要る', '左片麻痺'],
      equipment: ['車椅子'],
      usualPlaces: [
        { label: '自宅', note: '広島市西区己斐本町1丁目7番21号／2階・エレベーターなし' },
        { label: '県立広島病院', note: '広島市南区宇品神田1丁目5番54号／整形外科。行き帰りで使います。東入口に車椅子置き場があります' },
        { label: '広島赤十字・原爆病院', note: '広島市中区千田町1丁目9番6号／眼科。2か月に1回' }
      ],
      usualWeekdays: [2, 4], usualTimes: ['9:00', '14:30'],
      usualJob: '受診の送迎（往復）', billKind: 'family', payPattern: 'bill', billName: '佐藤正夫'
    },
    {
      id: 'pt-3', name: '鈴木一郎', furigana: 'すずきいちろう', birth: '1941-02-25',
      phone: '082-254-7716（施設の番号）', address: '広島市南区皆実町3丁目8番12号（介護施設ひだまり 3階）',
      caution: '寝た姿勢のままの搬送です。酸素は常時1リットル。施設の受付で声をかけてから、エレベーターで3階まで上がってください。体位を変える時は、看護師さんと2人でお願いします。',
      conditions: ['ストレッチャーが必要', '寝たきり', '酸素を使っている'],
      equipment: ['ストレッチャー', '酸素ボンベ'],
      usualPlaces: [
        { label: '介護施設ひだまり', note: '広島市南区皆実町3丁目8番12号／受付で声をかけてください' },
        { label: '広島大学病院', note: '広島市南区霞1丁目2番3号／救急入口側から入ります' }
      ],
      usualWeekdays: [], usualTimes: ['10:00'],
      usualJob: '転院・退院の送迎', billKind: 'payer', billToId: 'bt-3', payPattern: 'bill'
    },
    {
      id: 'pt-4', name: '高橋美代', furigana: 'たかはしみよ', birth: '1939-08-19',
      phone: '090-7130-2954', address: '広島市東区牛田本町5丁目3番17号',
      caution: '認知症があります。車が着く前に家の外へ出て待っている事があるので、近づいたらまず声をかけてください。降りる時は「着きましたよ」とゆっくり伝えてください。娘さんが同乗する日もあります。',
      conditions: ['認知症', '歩く事はできるが介助が要る'],
      equipment: ['折りたたみ杖'],
      usualPlaces: [
        { label: '自宅', note: '広島市東区牛田本町5丁目3番17号' },
        { label: '広島市民病院', note: '広島市中区基町7番33号／内科。行き帰りで使います' },
        { label: 'デイサービスあじさい', note: '広島市東区牛田新町2丁目／週に2回、行き帰りで使います' }
      ],
      usualWeekdays: [1, 4], usualTimes: ['10:30', '13:00'],
      usualJob: '受診の送迎（往復）', billToId: null, payPattern: 'collect'
    },
    {
      id: 'pt-5', name: '伊藤誠', furigana: 'いとうまこと', birth: '1952-04-30',
      phone: '090-2864-5173', address: '広島市安佐南区祇園3丁目22番5号',
      caution: '右膝の手術後で、歩行器を使います。歩行器は折りたたんで車に載せてください。玄関の段差は1段だけです。買い物の荷物は、玄関の中まで運んでください。',
      conditions: ['歩行器を使う', '人工関節の手術後'],
      equipment: ['歩行器'],
      usualPlaces: [
        { label: '自宅', note: '広島市安佐南区祇園3丁目22番5号／玄関の段差は1段' },
        { label: 'イオンモール広島府中', note: '安芸郡府中町大須2丁目1番1号／正面入口。買い物の行き帰りで使います' },
        { label: '広島市立安佐市民病院', note: '広島市安佐北区可部南2丁目1番1号／リハビリ科。行き帰りで使います' }
      ],
      usualWeekdays: [6], usualTimes: ['11:00'],
      usualJob: '買い物の付き添い', billToId: null, payPattern: 'collect'
    }
  ];

  /* 場所の座標（ダミー）。住所の付近の概算で、到着の自動検知の試作用。
     「自宅」は患者さんごとに違うので、患者さんのidで引く */
  var PLACE_COORDS = {
    '広島市民病院': { lat: 34.3929, lng: 132.4602 },
    '県立広島病院': { lat: 34.3717, lng: 132.4578 },
    '広島赤十字・原爆病院': { lat: 34.3827, lng: 132.4533 },
    '広島大学病院': { lat: 34.3697, lng: 132.4622 },
    '介護施設ひだまり': { lat: 34.3677, lng: 132.4637 },
    'イオンモール広島府中': { lat: 34.4012, lng: 132.5022 },
    '広島市立安佐市民病院': { lat: 34.4713, lng: 132.4827 },
    'デイサービスあじさい': { lat: 34.4105, lng: 132.4750 }
  };
  var HOME_COORDS = {
    'pt-1': { lat: 34.3755, lng: 132.4438 },
    'pt-2': { lat: 34.3953, lng: 132.4277 },
    'pt-3': { lat: 34.3677, lng: 132.4637 },
    'pt-4': { lat: 34.4046, lng: 132.4722 },
    'pt-5': { lat: 34.4428, lng: 132.4577 }
  };
  function coordsFor(patientId, place) {
    if (place === '自宅') return HOME_COORDS[patientId] || null;
    return PLACE_COORDS[place] || null;
  }

  /* billDest は宛て先の決め：'self'（本人）／'family'（家族）／請求先のid（実名の宛先）／null */
  function R(id, patientId, off, time, dur, job, from, to, amount, breakdown, payPattern, billDest, contractorId, stage, extra) {
    var fc = coordsFor(patientId, from), tc = coordsFor(patientId, to);
    var r = {
      id: id, patientId: patientId, date: d(off), time: time, durationMin: dur,
      jobType: job, fromPlace: from, toPlace: to,
      conditions: [], equipment: [], attendant: '',
      amount: amount, breakdown: breakdown || '',
      payPattern: payPattern,
      billKind: (billDest === 'self' || billDest === 'family') ? billDest : (billDest ? 'payer' : null),
      billToId: (billDest && billDest !== 'self' && billDest !== 'family') ? billDest : null,
      contractorId: contractorId || null, stage: stage, progress: '',
      handoverNote: '', timeNote: '', instructions: [], history: []
    };
    if (fc) { r.fromLat = fc.lat; r.fromLng = fc.lng; }
    if (tc) { r.toLat = tc.lat; r.toLng = tc.lng; }
    if (extra) for (var k in extra) r[k] = extra[k];
    return r;
  }

  var reservations = [];
  var seq = 0;
  function add(patientId, off, time, dur, job, from, to, amount, breakdown, payPattern, billToId, contractorId, stage, extra) {
    seq += 1;
    reservations.push(R('rv-' + seq, patientId, off, time, dur, job, from, to, amount, breakdown, payPattern, billToId, contractorId, stage, extra));
  }
  function donePair(patientId, off, outTime, backTime, job, placeA, placeB, amount, breakdown, payPattern, billToId, note) {
    add(patientId, off, outTime, 60, job + '（行き）', placeA, placeB, amount, breakdown, payPattern, billToId, 'self', 'done',
      { history: [{ at: d(off), text: '終わりました' }] });
    add(patientId, off, backTime, 60, job + '（帰り）', placeB, placeA, amount, breakdown, payPattern, billToId, 'self', 'done',
      { handoverNote: note || '', history: [{ at: d(off), text: '終わりました' }] });
  }

  /* ---------- 搬送の履歴（過去分・完了） ---------- */
  /* 田中さん：透析の往復を過去3か月分 */
  var dialysisDays = [-2, -5, -7, -9, -12, -14, -16, -19, -21, -26, -33, -40, -47, -54, -61, -68];
  dialysisDays.forEach(function (off, i) {
    donePair('pt-1', off, '08:30', '13:00', '透析の送迎', '自宅', '広島市民病院', 3200,
      '運賃 2,400円 ＋ 介助料 800円', 'bill', 'self',
      i === 0 ? '透析の後、少しふらつきがありました。次回も帰りはゆっくり介助してください。' : '');
  });
  /* 佐藤さん：受診の往復 */
  [-6, -13, -20, -27, -41, -55].forEach(function (off) {
    donePair('pt-2', off, '09:00', '14:30', '受診の送迎', '自宅', '県立広島病院', 4800,
      '運賃 3,600円 ＋ 介助料 1,200円', 'bill', 'family', '');
  });
  add('pt-2', -34, '10:00', 60, '受診の送迎（行き）', '自宅', '広島赤十字・原爆病院', 4200,
    '運賃 3,200円 ＋ 介助料 1,000円', 'bill', 'family', 'self', 'done', { history: [{ at: d(-34), text: '終わりました' }] });
  add('pt-2', -34, '12:30', 60, '受診の送迎（帰り）', '広島赤十字・原爆病院', '自宅', 4200,
    '運賃 3,200円 ＋ 介助料 1,000円', 'bill', 'family', 'self', 'done',
    { handoverNote: '眼科は混んでいて、帰りが30分遅れました。', history: [{ at: d(-34), text: '終わりました' }] });
  /* 鈴木さん：転院・退院 */
  add('pt-3', -8, '10:00', 120, '退院の送迎', '広島大学病院', '介護施設ひだまり', 8600,
    '運賃 5,800円 ＋ ストレッチャー料 2,000円 ＋ 介助料 800円', 'bill', 'bt-3', 'self', 'done',
    { conditions: ['ストレッチャーが必要', '酸素を使っている'], equipment: ['ストレッチャー', '酸素ボンベ'],
      handoverNote: '施設の受付に声をかけてから入ると早いです。', history: [{ at: d(-8), text: '終わりました' }] });
  add('pt-3', -38, '09:30', 120, '入院の送迎', '介護施設ひだまり', '広島大学病院', 9800,
    '運賃 6,800円 ＋ ストレッチャー料 2,000円 ＋ 介助料 1,000円', 'bill', 'bt-3', 'self', 'done',
    { conditions: ['ストレッチャーが必要', '酸素を使っている'], equipment: ['ストレッチャー', '酸素ボンベ'],
      history: [{ at: d(-38), text: '終わりました' }] });
  add('pt-3', -66, '11:00', 120, '退院の送迎', '広島大学病院', '介護施設ひだまり', 8600,
    '運賃 5,800円 ＋ ストレッチャー料 2,000円 ＋ 介助料 800円', 'bill', 'bt-3', 'self', 'done',
    { conditions: ['ストレッチャーが必要', '酸素を使っている'], equipment: ['ストレッチャー', '酸素ボンベ'],
      history: [{ at: d(-66), text: '終わりました' }] });
  /* 高橋さん：受診の往復（現地で集金） */
  [-3, -10, -17, -24, -31, -45].forEach(function (off, i) {
    donePair('pt-4', off, '10:30', '13:00', '受診の送迎', '自宅', '広島市民病院', 4200,
      '運賃 3,400円 ＋ 介助料 800円', 'collect', null,
      i === 0 ? '娘さんが同乗しました。帰りは少し疲れた様子でした。' : '');
  });
  /* 伊藤さん：買い物とリハビリ受診の往復（現地で集金） */
  donePair('pt-5', -4, '11:00', '13:30', '買い物の付き添い', '自宅', 'イオンモール広島府中', 4600,
    '運賃 3,800円 ＋ 付き添い料 800円', 'collect', null, '');
  donePair('pt-5', -11, '09:30', '12:00', '受診の送迎', '自宅', '広島市立安佐市民病院', 6800,
    '運賃 5,600円 ＋ 介助料 1,200円', 'collect', null, '');
  donePair('pt-5', -18, '11:00', '13:30', '買い物の付き添い', '自宅', 'イオンモール広島府中', 4600,
    '運賃 3,800円 ＋ 付き添い料 800円', 'collect', null, '');
  donePair('pt-5', -32, '09:30', '12:00', '受診の送迎', '自宅', '広島市立安佐市民病院', 6800,
    '運賃 5,600円 ＋ 介助料 1,200円', 'collect', null, '歩行器なしでも、短い距離は歩けていました。');

  /* ---------- 今日・明日の予約（まだ依頼していない） ---------- */
  /* 田中さん：今日の透析、行きと帰り */
  add('pt-1', 0, '08:30', 60, '透析の送迎（行き）', '自宅', '広島市民病院', 3200,
    '運賃 2,400円 ＋ 介助料 800円', 'bill', 'self', null, 'unrequested',
    { conditions: ['車椅子（リクライニング）', '透析'], equipment: ['リクライニング車椅子'] });
  add('pt-1', 0, '13:00', 60, '透析の送迎（帰り）', '広島市民病院', '自宅', 3200,
    '運賃 2,400円 ＋ 介助料 800円', 'bill', 'self', null, 'unrequested',
    { conditions: ['車椅子（リクライニング）', '透析'], equipment: ['リクライニング車椅子'] });
  /* 佐藤さん：今日の行きは終わっていて、帰りは後から追加された物（イレギュラーの実例） */
  add('pt-2', 0, '09:00', 90, '受診の送迎（行き）', '自宅', '県立広島病院', 4800,
    '運賃 3,600円 ＋ 介助料 1,200円', 'bill', 'family', 'self', 'done',
    { conditions: ['車椅子', '歩く事はできるが介助が要る'], equipment: ['車椅子'],
      history: [{ at: todayLabel, text: '自社で受けました' }, { at: todayLabel, text: '終わりました' }] });
  add('pt-2', 0, '未定', 60, '受診の送迎（帰り）', '県立広島病院', '自宅', 4800,
    '運賃 3,600円 ＋ 介助料 1,200円', 'bill', 'family', null, 'unrequested',
    { conditions: ['車椅子', '歩く事はできるが介助が要る'], equipment: ['車椅子'],
      timeNote: '診察が終わってから、病院へ迎えの連絡が来ます。時刻は未定です。',
      instructions: [{ at: todayLabel + ' 09:40', text: '帰りは診察が終わり次第です。病院から連絡が来たら、出発をお願いします。' }],
      history: [{ at: todayLabel, text: '行きの仕事から、帰りを追加しました' }] });
  /* 高橋さん：今日の受診、行きと帰り（帰りの時刻は決まっている） */
  add('pt-4', 0, '10:30', 60, '受診の送迎（行き）', '自宅', '広島市民病院', 4200,
    '運賃 3,400円 ＋ 介助料 800円', 'collect', null, null, 'unrequested',
    { conditions: ['認知症', '歩く事はできるが介助が要る'], equipment: ['折りたたみ杖'] });
  add('pt-4', 0, '13:00', 60, '受診の送迎（帰り）', '広島市民病院', '自宅', 4200,
    '運賃 3,400円 ＋ 介助料 800円', 'collect', null, null, 'unrequested',
    { conditions: ['認知症', '歩く事はできるが介助が要る'], equipment: ['折りたたみ杖'] });
  /* 鈴木さん：明日の転院 */
  add('pt-3', 1, '10:00', 120, '転院', '介護施設ひだまり', '広島大学病院', 9800,
    '運賃 6,800円 ＋ ストレッチャー料 2,000円 ＋ 介助料 1,000円', 'bill', 'bt-3', null, 'unrequested',
    { conditions: ['ストレッチャーが必要', '寝たきり', '酸素を使っている'], equipment: ['ストレッチャー', '酸素ボンベ'] });
  /* 伊藤さん：明日の買い物、行きと帰り（帰りは時刻未定） */
  add('pt-5', 1, '11:00', 120, '買い物の付き添い（行き）', '自宅', 'イオンモール広島府中', 5600,
    '運賃 4,300円 ＋ 付き添い料 1,300円', 'collect', null, null, 'unrequested',
    { conditions: ['歩行器を使う'], equipment: ['歩行器'], attendant: '付き添いあり' });
  add('pt-5', 1, '未定', 60, '買い物の付き添い（帰り）', 'イオンモール広島府中', '自宅', 3600,
    '運賃 3,100円 ＋ 介助料 500円', 'collect', null, null, 'unrequested',
    { conditions: ['歩行器を使う'], equipment: ['歩行器'],
      timeNote: '買い物が終わってから連絡が来ます。時刻は未定です。' });

  return {
    patients: patients,
    /* 請求先は実名の宛先だけ。本人・家族は種類なので、ここには入れない */
    billTos: [
      { id: 'bt-3', name: '介護施設ひだまり', closeDay: 10 }
    ],
    contractors: [],
    reservations: reservations,
    privatePlans: [],
    settings: {
      closeDay: '月末', payDay: '翌月10日',
      invoiceFrom: { name: '介護タクシー ○○', address: '広島県広島市中区○○町1-2-3', phone: '090-0000-0000' }
    }
  };
};
