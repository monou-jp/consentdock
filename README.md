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
| cspNonce | CSP nonce（後述） |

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

- 初回（未同意）  
  → consent default: denied
- 「同意する」クリック  
  → consent update: granted
- 「拒否する」クリック  
  → consent update: denied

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
ConsentDock.open();      // 再表示
ConsentDock.reset();     // 状態リセット（再同意）
ConsentDock.getState();  // 'unknown' | 'granted' | 'denied'
```

---

## よくある質問

### Q. フル CMP として使えますか？
A. 使えません。  
ConsentDock は IAB TCF 準拠のフル CMP ではありません。
**最低限の同意 UI + Consent Mode 連携**に特化しています。

### Q. Cookie 有効期限の管理は？
A. 現在は行いません（将来オプションとして検討可能）。

### Q. npm / CDN 公開予定は？
A. 初期は GitHub 配布を想定しています。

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

### v0.2.x（運用向け改善）
- 再同意オプション（例: 90日 / 180日）
- 「詳細を見る」を簡易モーダル表示（URL不要）
- 文言・ボタン順の微調整オプション
- 同意イベントのカスタムコールバック
  ```
  onAccept: function () {},
  onReject: function () {}
  ```

---

### v0.3.x（実務対応強化）
- 同意状態ごとの CSS class 付与（body など）
  ```
  body.consent-granted
  body.consent-denied
  ```
- Consent Mode のカテゴリ個別制御（UIは二択のまま）
    - analytics only
    - ads disabled など
- iframe / 埋め込み対応の安定化

---

### v0.4.x（アクセシビリティ・品質）
- キーボード操作最適化
- ARIA 属性の強化
- Reduced Motion 対応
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
