# ConsentDock

**ConsentDock** は、既存サイトに <script> 1行で導入できる  
**超軽量・後付け型の Cookie / Privacy 同意ウィジェット**です。

- Vanilla JavaScript（依存なし）
- 1ファイル完結（HTML / CSS / JS すべて内包）
- サーバー不要
- Google Consent Mode v2 / GA4 対応
- WordPress / 静的サイト / 制作案件向け

> ⚠️ **重要**  
> ConsentDock は IAB TCF 準拠のフル CMP ではありません。  
> 日本サイトを中心に「最低限・実用的」な同意 UI を提供することを目的としています。

---

## デモ
以下のURLより、実際の動作を確認できるデモページをご覧いただけます。

[https://monou-jp.github.io/consentdock/](https://monou-jp.github.io/consentdock/)


ローカルで確認する場合は、`docs/index.html` をブラウザで開いてください。

---

## 特徴

- <script src="/consentdock.js" defer></script> のみで動作
- 初回のみ表示、同意後は再表示しない
- 同意 / 拒否 / 詳細（任意）の3アクション
- 同意状態は localStorage に保存
- Google Consent Mode v2 による GA4 / 広告タグ制御
- ダーク / ライトどちらのサイトにも馴染む最小 UI
- モバイル / PC 両対応（position: fixed）
- 同意の有効期限・再同意（`expiresDays` / `version`）
- 同意後にだけ実行するタグ / iframe（`data-consentdock`）
- コールバック / DOM イベント / `<html>` 状態クラス
- アクセシビリティ対応（ARIA・フォーカス管理・Reduced Motion）

変更履歴は [CHANGELOG.md](./CHANGELOG.md) を参照してください。

---

## 非ゴール（やらないこと）

ConsentDock は以下を **意図的に実装しません**。

- IAB TCF / ベンダー管理
- 自動 Cookie スキャン
- 多言語管理画面
- React / Vue / npm 依存
- サーバー必須構成

---

## インストール（最小）

```
<script src="/consentdock.js" defer></script>
```

### CDN（jsDelivr）から読み込む場合

サーバーにファイルを置かずに、GitHub のタグを指定して読み込むこともできます。
本番環境では、バージョンを固定（`@v0.2.0`）して使うことをおすすめします。

```
<script src="https://cdn.jsdelivr.net/gh/monou-jp/consentdock@v0.2.0/consentdock.js" defer></script>
```

---

## 設定（任意）

window.CONSENTDOCK_CONFIG を定義すると挙動を上書きできます。

```
<script>
  window.CONSENTDOCK_CONFIG = {
    position: "bottom",        // "bottom" | "center"
    detailsUrl: "/privacy",    // 任意（新しいタブで開く）
    theme: "auto"              // "auto" | "light" | "dark"
  };
</script>
<script src="/consentdock.js" defer></script>
```

### 主な設定項目

| key | 説明 |
|---|---|
| position | 表示位置（下部 or 中央） |
| detailsUrl | 「詳細を見る」リンク先 |
| theme | カラーテーマ |
| storageKey | localStorage のキー名 |
| version | 同意データのバージョン。数値を上げると全員に再同意を求める（既定: 1） |
| expiresDays | 同意の有効期限（日数）。期限切れで再表示。0 = 無期限（既定） |
| detailsNewTab | 「詳細を見る」を新しいタブで開くか（既定: true） |
| htmlClass | `<html>` に状態クラスを付与するか（既定: true、後述） |
| texts | 文言（message / accept / reject / details / ariaLabel） |
| colors | 配色（light / dark ごとに bg, text, primaryBg, primaryText, ghostBorder, ghostText, ghostHoverBg, linkText） |
| consentMode | Consent Mode 設定。`false` で無効化（後述） |
| onAccept / onReject / onChange | 同意操作時のコールバック（後述） |
| cspNonce | CSP nonce（後述） |

> `detailsUrl` は相対 URL / http(s) / mailto のみ有効です。`javascript:` などは安全のため無視されます。

---

## Google Consent Mode v2 / GA4 連携

ConsentDock は **Google Consent Mode v2** に対応しています。

### 推奨構成（堅牢）

```
<head>
  <script>
    // consent default を先に積む（重要）
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('consent', 'default', {
      ad_storage: 'denied',
      analytics_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      wait_for_update: 500
    });

    window.CONSENTDOCK_CONFIG = {
      detailsUrl: "/privacy"
    };
  </script>

  <script src="/consentdock.js" defer></script>

  <!-- GA4 -->
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXX"></script>
  <script>
    gtag('js', new Date());
    gtag('config', 'G-XXXXXXX');
  </script>
</head>
```

### 動作概要

- 読み込み直後（DOM の構築を待たずに実行）  
  → consent default: denied
- 保存済みの状態がある場合  
  → 続けて consent update: granted / denied
- 「同意する」クリック  
  → consent update: granted
- 「拒否する」クリック  
  → consent update: denied
- `ConsentDock.reset()`  
  → consent update: denied（同意を取り消してから再表示）

### Consent Mode の詳細設定

```
window.CONSENTDOCK_CONFIG = {
  consentMode: {
    enabled: true,
    setDefault: true,       // false: default は自前で積む（地域別 default などを使う場合）
    waitForUpdateMs: 500,
    // 例: 同意時もアクセス解析のみ許可し、広告系は無効のままにする
    granted: { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }
  }
};

// Consent Mode を使わない場合
window.CONSENTDOCK_CONFIG = { consentMode: false };
```

> 💡 Consent シグナルを最速で送りたい場合は、`defer` を外して `<head>` 内の GA タグより前に置いてください。
> UI の表示は自動的に DOM の構築完了を待ちます。

---

## WordPress での使い方

### 推奨
- header.php の </head> 直前に設置
- ConsentDock は **footer ではなく head に配置**

### 注意
- 「ヘッダー/フッターにコードを挿入」系プラグインを使う場合も **head に入れる**
- body / footer に入れると GA4 が先に動く可能性があります

---

## CSP（Content Security Policy）について

ConsentDock は 1ファイル完結のため、内部で &lt;style&gt; を生成します。

### 対策方法

#### 方法1（簡単）
```
style-src 'unsafe-inline'
```

#### 方法2（nonce を使う場合）
```
<script>
  window.CONSENTDOCK_CONFIG = {
    cspNonce: "YOUR_NONCE_VALUE"
  };
</script>
<script src="/consentdock.js" defer></script>
```

※ サイトの CSP ポリシーに応じて選択してください。

---

## Public API（任意）

```
ConsentDock.open();      // 再表示（フッターの「Cookie 設定」リンクなどに）
ConsentDock.reset();     // 状態リセット（同意を取り消して再表示）
ConsentDock.accept();    // プログラムから同意
ConsentDock.reject();    // プログラムから拒否
ConsentDock.getState();  // 'unknown' | 'granted' | 'denied'
ConsentDock.version;     // 例: '0.2.0'
```

---

## コールバック / イベント

```
window.CONSENTDOCK_CONFIG = {
  onAccept: function () { /* 同意時 */ },
  onReject: function () { /* 拒否時 */ },
  onChange: function (status) { /* 'granted' | 'denied' | 'unknown'(reset 時) */ }
};

// DOM イベントでも受け取れます
document.addEventListener('consentdock:change', function (e) { console.log(e.detail.status); });
document.addEventListener('consentdock:ready',  function (e) { console.log(e.detail.status); }); // 初期化完了時
```

---

## 同意後にだけ読み込むタグ / 埋め込み

Consent Mode に対応していないタグ（広告ピクセルなど）や埋め込みは、
`type="text/plain"` と `data-consentdock="granted"` を付けておくと **同意後にだけ実行** されます。

```
<!-- インライン -->
<script type="text/plain" data-consentdock="granted">
  console.log('同意後に実行');
</script>

<!-- 外部ファイル -->
<script type="text/plain" data-consentdock="granted" src="https://example.com/pixel.js"></script>

<!-- iframe（YouTube など）: src の代わりに data-consentdock-src を使う -->
<iframe data-consentdock-src="https://www.youtube-nocookie.com/embed/xxxx"></iframe>
```

- 保存済みの状態が granted ならページ読み込み時に、未同意なら「同意する」を押した時点で有効化されます。
- 一度実行したスクリプトは取り消せません。拒否に変更した場合に完全に止めるには、ページの再読み込みが必要です。
- CSP の nonce を使っている場合は、元の script の nonce（なければ `cspNonce`）を引き継ぎます。
- `data-consentdock-src` は http(s) / 相対 URL のみ有効です。

---

## 状態クラス（CSS 用）

`<html>` 要素に次のいずれかのクラスが付きます（`htmlClass: false` で無効化できます）。

```
html.consent-unknown / html.consent-granted / html.consent-denied
```

例: 未同意の間は、埋め込みの代わりに案内文を表示する、など。

---

## アクセシビリティ

- 同意バーは `role="dialog"`（非モーダル）と `aria-label` / `aria-describedby` を持ちます
- `open()` / `reset()` で表示した場合は「同意する」ボタンにフォーカスを移し、選択後に元の位置へ戻します
- フォーカスリングはキーボード操作時のみ表示します（`:focus-visible`）
- `prefers-reduced-motion` ではアニメーションを無効化し、印刷時は非表示にします

---

## よくある質問

### Q. フル CMP として使えますか？
A. 使えません。  
ConsentDock は IAB TCF 準拠のフル CMP ではありません。
**最低限の同意 UI + Consent Mode 連携**に特化しています。

### Q. 同意の有効期限は設定できますか？
A. `expiresDays` で設定できます（例: `expiresDays: 180`）。期限を過ぎると再度表示されます。
また、プライバシーポリシーの改定時などに `version` を上げると、全員に再同意を求められます。

### Q. localStorage が使えない環境では？
A. 同意状態はそのページを表示している間だけ有効で、次のページで再表示されます。

### Q. npm / CDN 公開予定は？
A. npm での公開予定はありません。CDN は jsDelivr 経由で GitHub のタグから読み込めます（「インストール」を参照）。

### Q. 脆弱性を見つけたら？
A. 公開の Issue ではなく、[SECURITY.md](./SECURITY.md) の手順で非公開で報告してください。

---

## License

BSD 3-Clause License

---

## Philosophy

ConsentDock は  
**「既存サイトに後付けできる」「軽い」「現場で嫌われない」**  
という思想で設計されています。

大規模 CMP が不要なケースで、  
**現実的な選択肢**として使われることを目指しています。

## Roadmap

ConsentDock は「後付け・軽量・現場向け」を最優先に、段階的に拡張していきます。  
フル CMP 化は行わず、**実運用で困りやすい点のみを慎重に追加**します。

---

### v0.1.x（初期リリース）
- 超軽量 Cookie / Privacy 同意バー
- 同意 / 拒否 / 詳細（URL）の3アクション
- localStorage による状態保存
- Google Consent Mode v2 対応
- ダーク / ライト自動対応
- Public API（open / reset / getState）

---

### v0.2.0（実装済み）
- 再同意オプション（`expiresDays`）
- 同意イベントのカスタムコールバック（onAccept / onReject / onChange、DOM イベント）
- `<html>` への状態クラス付与（consent-granted / consent-denied / consent-unknown）
- Consent Mode のカテゴリ個別制御（granted / denied マップの部分上書き、UI は二択のまま）
- 同意後にだけ実行する script / iframe（`data-consentdock`）
- ARIA 属性・フォーカス管理・`:focus-visible`・Reduced Motion 対応
- Public API 追加（accept / reject / version）
- 不具合修正: center 表示、reset 時の同意取り消し、`consentMode: false`、Consent シグナルの送信タイミング

---

### 今後（予定）
- 「詳細を見る」を簡易モーダル表示（URL不要）
- 文言・ボタン順の微調整オプション
- 低スペック端末での表示最適化

---

### 検討中（未確定）
- sessionStorage モード（ページ単位同意）
- URL クエリによる同意状態の初期指定
- iframe 親子間の同意状態共有
- ビルド済み minified 版の同梱（非必須）

---

## 明確にやらないこと（今後も非対応）
- IAB TCF 準拠
- ベンダーリスト管理
- 自動 Cookie スキャン
- 管理画面付き CMP
- npm / フレームワーク依存

---

## Contribution 方針（簡易）

- 機能追加は「軽量性・後付け性」を最優先
- 依存ライブラリ追加は原則不可
- 1ファイル完結を維持
- 実案件でのユースケースを歓迎

Issue / PR は歓迎しますが、  
「フル CMP 化」を目的とした提案はマージされません。

---
