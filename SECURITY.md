# Security Policy

## サポート対象バージョン

| バージョン | サポート |
|---|---|
| 0.2.x | ✅ |
| 0.1.x 以前 | ❌（0.2.x へ更新してください） |

## 脆弱性の報告

セキュリティ上の問題を見つけた場合は、**公開の Issue には書かず**、GitHub の
[Private vulnerability reporting](https://github.com/monou-jp/consentdock/security/advisories/new)
から非公開で報告してください。

報告には、以下の情報を含めていただけると助かります。

- 影響を受けるバージョン
- 再現手順（最小構成の HTML など）
- 想定される影響

内容を確認のうえ、修正版のリリースとあわせて公表します。

## 設計上の前提

- `window.CONSENTDOCK_CONFIG` は**サイト運営者が管理する信頼できる値**として扱います。
  利用者の入力（URL パラメータなど）をそのまま設定値に入れないでください。
- 表示する文言は `textContent` で挿入するため、HTML として解釈されません。
- `detailsUrl` / `data-consentdock-src` は、相対 URL・http(s)・mailto だけを許可します（`javascript:` や `data:` は無視されます）。
- `data-consentdock="granted"` の付いた script は、同意後にそのまま実行されます。
  信頼できるコードだけに付けてください。
