# Changelog

ConsentDock の主な変更履歴です。
形式は [Keep a Changelog](https://keepachangelog.com/ja/1.1.0/) に、バージョン番号は [Semantic Versioning](https://semver.org/lang/ja/) に従います。

## [Unreleased]

### Changed
- デモサイトを GitHub Actions（`.github/workflows/pages.yml`）で公開するようにした。`docs/` と `consentdock.js` をまとめて配信するため、デモは `./consentdock.js` を読み込む（`docs/` の外を参照して 404 になる問題と、jsDelivr のキャッシュで反映が遅れる問題を解消）

## [0.2.0] - 2026-12-23

### Added
- `expiresDays`: 同意の有効期限（日数）。期限を過ぎると再度表示する
- コールバック `onAccept` / `onReject` / `onChange(status)`
- DOM イベント `consentdock:change` / `consentdock:ready`（`event.detail.status`）
- `<html>` への状態クラス付与（`consent-granted` / `consent-denied` / `consent-unknown`）。`htmlClass: false` で無効化
- 同意後にだけ実行する script（`<script type="text/plain" data-consentdock="granted">`）と iframe（`data-consentdock-src`）
- Public API: `ConsentDock.accept()` / `ConsentDock.reject()` / `ConsentDock.version`
- `consentMode.setDefault`: `consent default` を ConsentDock が送るかどうか
- `consentMode: false` による Consent Mode の無効化
- `detailsNewTab`: 「詳細を見る」を新しいタブで開くかどうか
- `texts.ariaLabel` と配色キー `ghostHoverBg`
- アクセシビリティ: `role="dialog"`、`aria-label` / `aria-describedby`、`open()` / `reset()` 時のフォーカス移動と復帰、`:focus-visible`、`prefers-reduced-motion` 対応、印刷時は非表示
- デモ用の `docs/privacy.html`、`CHANGELOG.md`、`SECURITY.md`

### Changed
- Consent Mode のシグナルを、DOM の構築完了を待たずにスクリプトの読み込み直後に送るようにした
- 同意状態が保存済みの場合も、`consent default` を送ってから `consent update` を送るようにした
- 配色を CSS カスタムプロパティで適用するようにした（ホバー処理の JS を廃止）
- Public API をスクリプトの読み込み直後から使えるようにした
- 縦並びレイアウトに切り替える画面幅を 600px 以下に変更した
- デモページで、ローカルの `consentdock.js` がない場合は jsDelivr から読み込むようにした

### Fixed
- `position: "center"` が反映されなかった（CSS セレクタの誤り）
- `reset()` で同意が取り消されず、タグが `granted` のまま動き続けた（`consent update: denied` を送るように修正）
- `consentMode: false` を指定すると、デフォルト設定（有効）に戻っていた
- 保存済みの状態がある場合に `consent default` が送られていなかった
- GitHub Pages 上のデモでライブラリ本体と `privacy.html` が 404 になっていた
- ファイル先頭のバージョン表記が実際のバージョンと異なっていた

### Security
- `detailsUrl` / `data-consentdock-src` は相対 URL・http(s)・mailto のみ許可（`javascript:` などを拒否）
- localStorage の値を厳密に検証し、改ざんされた値を無視するようにした
- スクリプトを二重に読み込んだ場合に、2回目の読み込みを無視するようにした

### Breaking / 移行時の注意
- ConsentDock が常に `consent default` を送るようになりました。地域別の default などを自前で設定している場合は `consentMode: { setDefault: false }` を指定してください
- 配色に CSS カスタムプロパティを使うため、Internet Explorer 11 は非対応です

## [0.1.2] - 2026-01-31

### Added
- ダーク / ライトごとの配色設定（`colors.light` / `colors.dark`）

## [0.1.1] - 2026-01-30

### Added
- README にデモページの案内を追加

## [0.1.0] - 2026-01-30

### Added
- 初回リリース: 同意 / 拒否 / 詳細の3アクション、localStorage への保存、Google Consent Mode v2 連携、ダーク / ライト自動対応、Public API（`open` / `reset` / `getState`）

[Unreleased]: https://github.com/monou-jp/consentdock/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/monou-jp/consentdock/releases/tag/v0.2.0
[0.1.2]: https://github.com/monou-jp/consentdock/commit/e544c26
[0.1.1]: https://github.com/monou-jp/consentdock/commit/cfabfff
[0.1.0]: https://github.com/monou-jp/consentdock/commit/d39e97e
