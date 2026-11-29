/* 介護タクシーアプリ — 販売用の「空の型」の初期データ（患者・協力業者ゼロ）
2026-11-29 あつ決定：他でも販売出来るように、製品はデータを空で作る。
患者・協力業者・予約・私用・受けない時間はすべて0件。購入者側が、移行の入口や
画面からの追加で自分のデータを入れていく前提の初期状態。


販売用の型を作る時は、index.html と sub.html の
<script src="dummy-data.js"></script>
を
<script src="dummy-data-empty.js"></script>
に変える（読み込み順は store.js の後）。それだけで、初回起動時の初期データが
この空の状態になる。
注意：サーバー（仮の接続）に既に状態が保存されている環境では、サーバー側が正に
なるため、この差し替えだけでは空にならない。販売時は購入者ごとの新しい置き場所
（サーバー側の状態）を用意し、そちらが空であることとセットで渡す。
実証中の試作品（dummy-data.js と現在のサーバー状態）は、このファイルでは変更しない。

自社の枠だけは仕組み上必要なため残す（予約の振り分けで「自社」を選ぶ先、
協力業者の管理画面の先頭に出る枠）。協力業者そのものは0件で、
購入者が「協力業者の管理」から追加していく。 */
'use strict';

function buildSeed() {
return {
version: 2,
seededAt: dFmt(dToday()),
vendors: [{ id: 'self', name: '自社', full: '自社', tel: ''}],
accounts: [],
patients: [],
bookings: [],
chartItems: defaultChartItems(),
privates: [],
blocks: [],
settings: { requireHandover: false}
};
}
