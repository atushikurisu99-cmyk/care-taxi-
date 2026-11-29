/* 試作v3 デモ用のデータ（厚い方）
   元請けさんに渡して反応を見る時に、仕事の流れが見えるよう、
   患者さん・協力業者さん・予約を多めに入れた物です。
   日付は「今日」から数えた相対指定で作ります。 */
window.CT_RICH_SEED = function () {
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function d(off) {
    var t = new Date(); t.setDate(t.getDate() + off);
    return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
  }
  function dm(off) { /* ○か月後の月末日（期限の表示用） */
    var t = new Date(); t.setMonth(t.getMonth() + off + 1, 0);
    return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
  }

  var patients = [
    {
      id: 'pt-1', name: '田中健一', furigana: 'たなかけんいち',
      phone: '090-1111-1111', address: '広島市中区の自宅',
      caution: '玄関前に段差があります。車椅子はリクライニングでお願いします。',
      conditions: ['車椅子（リクライニング）', '透析'],
      equipment: ['リクライニング車椅子'],
      usualPlaces: [
        { label: '広島市民病院', note: '正面入口・1階受付' },
        { label: '自宅', note: '玄関前に段差あり' }
      ],
      usualWeekdays: [1, 3, 5], usualTimes: ['8:30', '13:00'],
      usualJob: '透析の送迎', billToId: 'bt-1', payPattern: 'bill'
    },
    {
      id: 'pt-2', name: '佐藤花子', furigana: 'さとうはなこ',
      phone: '090-2222-2222', address: '広島市西区の自宅',
      caution: '階段の介助が要ります。2階まで手すりがあります。',
      conditions: ['車椅子', '歩く事はできるが介助が要る'],
      equipment: ['車椅子'],
      usualPlaces: [
        { label: '県立広島病院', note: '東入口・車椅子置き場あり' },
        { label: '自宅', note: '2階・階段に手すり' }
      ],
      usualWeekdays: [2, 4], usualTimes: ['9:00', '14:30'],
      usualJob: '受診の送迎', billToId: 'bt-2', payPattern: 'bill'
    },
    {
      id: 'pt-3', name: '鈴木一郎', furigana: 'すずきいちろう',
      phone: '090-3333-3333', address: '広島市南区の施設',
      caution: '寝た姿勢のままの搬送です。施設の受付で声をかけてください。',
      conditions: ['ストレッチャーが必要'],
      equipment: ['ストレッチャー'],
      usualPlaces: [
        { label: '介護施設ひだまり', note: '受付で声かけ' },
        { label: '広島大学病院', note: '救急入口側' }
      ],
      usualWeekdays: [], usualTimes: ['10:00'],
      usualJob: '転院', billToId: 'bt-3', payPattern: 'bill'
    },
    {
      id: 'pt-4', name: '高橋美代', furigana: 'たかはしみよ',
      phone: '090-4444-4444', address: '広島市東区の自宅',
      caution: '認知症があります。降りる時に付き添いの声かけが要ります。',
      conditions: ['認知症', '歩く事はできるが介助が要る'],
      equipment: [],
      usualPlaces: [
        { label: '広島市民病院', note: '正面入口' },
        { label: '自宅', note: '家族が迎えに出ます' }
      ],
      usualWeekdays: [1, 4], usualTimes: ['13:00', '15:30'],
      usualJob: '受診の送迎', billToId: 'bt-1', payPattern: 'collect'
    },
    {
      id: 'pt-5', name: '伊藤誠', furigana: 'いとうまこと',
      phone: '090-5555-5555', address: '広島市安佐南区の自宅',
      caution: '',
      conditions: ['歩行器を使う'],
      equipment: [],
      usualPlaces: [
        { label: 'イオンモール広島府中', note: '正面入口' },
        { label: '自宅', note: '' }
      ],
      usualWeekdays: [6], usualTimes: ['11:00'],
      usualJob: '買い物の付き添い', billToId: 'bt-1', payPattern: 'collect'
    }
  ];

  var contractors = [
    {
      id: 'ct-1', name: 'あおば交通', person: '山田さん', phone: '090-6666-6666',
      loginId: '101', password: 'k7m2x9pd',
      vehicle: 'ハイエース（リフト付き）',
      canDo: ['透析の送迎', '転院', '受診の送迎', 'ストレッチャー', 'リクライニング車椅子'],
      inspectionExpiry: dm(14), insuranceExpiry: dm(8)
    },
    {
      id: 'ct-2', name: 'ひまわり介護タクシー', person: '佐々木さん', phone: '090-7777-7777',
      loginId: '102', password: 't3w8q1za',
      vehicle: 'ノア（スロープ付き）',
      canDo: ['受診の送迎', '透析の送迎', '車椅子'],
      inspectionExpiry: dm(5), insuranceExpiry: dm(11)
    },
    {
      id: 'ct-3', name: 'さくら交通', person: '中村さん', phone: '090-8888-8888',
      loginId: '103', password: 'h5n4r6yu',
      vehicle: 'エブリイ（軽）',
      canDo: ['受診の送迎', '買い物の付き添い', '付き添い介助'],
      inspectionExpiry: dm(9), insuranceExpiry: dm(3)
    }
  ];

  function R(id, patientId, off, time, dur, job, from, to, amount, payPattern, billToId, contractorId, stage, progress, extra) {
    var r = {
      id: id, patientId: patientId, date: d(off), time: time, durationMin: dur,
      jobType: job, fromPlace: from, toPlace: to,
      conditions: [], equipment: [], attendant: '',
      amount: amount, payPattern: payPattern, billToId: billToId || null,
      contractorId: contractorId || null, stage: stage, progress: progress || '',
      handoverNote: '', history: []
    };
    if (extra) for (var k in extra) r[k] = extra[k];
    return r;
  }

  var reservations = [
    R('rv-1', 'pt-1', 0, '08:30', 60, '透析の送迎', '自宅', '広島市民病院', 3200, 'bill', 'bt-1', 'ct-1', 'fixed', '',
      { conditions: ['車椅子（リクライニング）', '透析'], equipment: ['リクライニング車椅子'] }),
    R('rv-2', 'pt-2', 0, '09:00', 90, '受診の送迎', '自宅', '県立広島病院', 4800, 'bill', 'bt-2', 'ct-2', 'waiting', '',
      { conditions: ['車椅子'], equipment: ['車椅子'] }),
    R('rv-3', 'pt-3', 0, '10:00', 120, '転院', '介護施設ひだまり', '広島大学病院', 9800, 'bill', 'bt-3', null, 'unrequested', '',
      { conditions: ['ストレッチャーが必要'], equipment: ['ストレッチャー'] }),
    R('rv-4', 'pt-5', 0, '11:30', 120, '買い物の付き添い', '自宅', 'イオンモール広島府中', 5600, 'collect', null, null, 'unrequested', '',
      { conditions: ['歩行器を使う'], attendant: '付き添いあり' }),
    R('rv-5', 'pt-4', 0, '13:00', 60, '受診の送迎', '広島市民病院', '自宅', 4200, 'collect', null, 'ct-3', 'doing', 'arrived',
      { conditions: ['認知症', '歩く事はできるが介助が要る'] }),
    R('rv-6', 'pt-1', 0, '15:00', 60, '透析の送迎', '広島市民病院', '自宅', 3200, 'bill', 'bt-1', 'ct-1', 'fixed', '',
      { conditions: ['車椅子（リクライニング）', '透析'], equipment: ['リクライニング車椅子'] }),
    R('rv-7', 'pt-2', -1, '09:30', 60, '受診の送迎', '県立広島病院', '自宅', 4600, 'bill', 'bt-2', 'ct-2', 'done', '',
      { conditions: ['車椅子'], equipment: ['車椅子'],
        handoverNote: '診察が長引きました。次回は迎えの時刻を30分遅らせると安心です。' }),
    R('rv-8', 'pt-1', 1, '08:30', 60, '透析の送迎', '自宅', '広島市民病院', 3200, 'bill', 'bt-1', 'ct-1', 'fixed', '',
      { conditions: ['車椅子（リクライニング）', '透析'], equipment: ['リクライニング車椅子'] }),
    R('rv-9', 'pt-4', 1, '10:30', 60, '受診の送迎', '自宅', '広島市民病院', 4200, 'collect', null, null, 'unrequested', '',
      { conditions: ['認知症'] }),
    R('rv-10', 'pt-3', 2, '14:00', 90, '退院の送迎', '広島大学病院', '介護施設ひだまり', 8600, 'bill', 'bt-3', 'ct-1', 'done', '',
      { conditions: ['ストレッチャーが必要'], equipment: ['ストレッチャー'],
        handoverNote: '施設の受付に声をかけてから入ると早いです。' }),
    R('rv-11', 'pt-5', -2, '11:00', 120, '買い物の付き添い', '自宅', 'イオンモール広島府中', 5400, 'collect', null, 'self', 'done', '',
      { conditions: ['歩行器を使う'], attendant: '付き添いあり' }),
    R('rv-12', 'pt-2', 3, '14:30', 60, '受診の送迎', '県立広島病院', '自宅', 4600, 'bill', 'bt-2', null, 'unrequested', '',
      { conditions: ['車椅子'], equipment: ['車椅子'] })
  ];

  return {
    patients: patients,
    billTos: [
      { id: 'bt-1', name: '本人' },
      { id: 'bt-2', name: '家族' },
      { id: 'bt-3', name: '介護施設ひだまり' }
    ],
    contractors: contractors,
    reservations: reservations,
    privatePlans: [
      { id: 'pp-1', contractorId: 'ct-2', date: d(0), start: '12:00', end: '14:00', title: '私用' },
      { id: 'pp-2', contractorId: 'ct-1', date: d(1), start: '12:00', end: '13:00', title: '車の点検' }
    ],
    settings: { closeDay: '月末', payDay: '翌月10日' }
  };
};
