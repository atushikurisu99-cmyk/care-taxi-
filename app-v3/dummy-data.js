/* 試作v3 最初のデータ（軽い方）
   患者さん1件・協力業者さん0件から始める形です。
   デモ用の厚いデータは dummy-data-rich.js に分けてあります。 */
window.CT_LIGHT_SEED = function () {
  return {
    patients: [
      {
        id: 'pt-1',
        name: '田中健一',
        furigana: 'たなかけんいち',
        phone: '090-0000-0000',
        address: '広島市中区の自宅',
        caution: '玄関前に段差があります。車椅子はリクライニングでお願いします。',
        conditions: ['車椅子（リクライニング）'],
        equipment: ['リクライニング車椅子'],
        usualPlaces: [
          { label: '広島市民病院', note: '正面入口・1階受付' },
          { label: '自宅', note: '玄関前に段差あり' }
        ],
        usualWeekdays: [1, 3, 5],
        usualTimes: ['8:30', '13:00'],
        usualJob: '透析の送迎',
        billToId: 'bt-1',
        payPattern: 'bill'
      }
    ],
    billTos: [
      { id: 'bt-1', name: '本人' },
      { id: 'bt-2', name: '家族' }
    ],
    contractors: [],
    reservations: [],
    privatePlans: [],
    settings: {
      closeDay: '月末', payDay: '翌月10日',
      invoiceFrom: { name: '介護タクシー くう', address: '広島県広島市佐伯区美鈴が丘西3-2-6', phone: '090-6439-1112' }
    }
  };
};
