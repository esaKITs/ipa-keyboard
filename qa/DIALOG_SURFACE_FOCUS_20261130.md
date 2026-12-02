# 説明画面全体の青いフォーカス枠を除去

2026-11-30（日本時間）。依頼者の「他は特に囲みの色はないと思うから、それに合わせて」に対応。

## 変更

アプリ変更はindex.htmlにCSS 1ルールとコメントを追加しただけ。

```css
.info-dialog:focus{outline:none}
```

フォント説明・オフライン説明の画面全体がフォーカスされた時にブラウザ標準の枠を出さない。既存の灰色の枠線と影は維持。中のリンク・ボタンの紫／オレンジのフォーカス表示、キーボード操作、内容、レイアウトは変更しない。

原因：既存の色指定は説明内のa/buttonだけを対象としており、dialog自身のフォーカスにはブラウザ標準のoutline:autoが残っていた。WebKitで画面自身をフォーカスした状態を再現し、修正前auto→修正後noneを確認した。

## 保存と復元

- 現行版：v83.34 / ca3a38cff4000f503d7ff0624806d6e167ebd606
- 修正前バックアップ：backup/before-dialog-focus-20261130
- 作業ブランチ：fix/dialog-focus-outline-20261130
- 修正コミット：92069d07617dffb59c5485de31431c0457c96268
- 検証後保存：backup/after-dialog-focus-verified-20261130
- 本番mainは変更していない。
- 復元：今回のCSSルールとコメントだけを取り除くか、変更前コミットのindex.htmlに戻す。確認用サイトの前版ソースコミット：c7a62ba014e91ec58e7ad4c638ae1cce1a127d57。
- 確認用サイトへの反映用ソース：8ff8c19c4182fb62f46526bbed6faa174f9e4889（テスト対象HTMLとSHA-256完全一致）。配信状況は別途公開ツールの返却値を確認する。

## 検証

[GitHub Actions](https://github.com/esaKITs/ipa-keyboard/actions/runs/46281432518)：成功。

- Chromium/WebKit、393/1280px、白黒両表示、2つの説明画面についてdialog自身のフォーカスを検査。
- 通常枠線・影が修正前後で完全一致することを検査。
- 既存qa/dialog-colors.cjsを再実行：Chromium/WebKit、320/393/1280px、全5ロケール、白黒両表示、リンク・ボタンの配色、閉じた後の設定保持、入力保持すべて成功。
- 代表画像を確認し、青い囲みがないことを確認。
- 実機iPhone/Androidは未検証。画面幅のエミュレーションおよびWebKit検証である。

## 客観的証拠

- [測定値](dialog-surface-focus-evidence/dialog-surface-results.json)
- [修正前 WebKit・黒・393px](dialog-surface-focus-evidence/surface-before-fontInfoDialog-webkit-dark.png)
- [修正後 WebKit・黒・393px](dialog-surface-focus-evidence/surface-after-fontInfoDialog-webkit-dark.png)

[確認用URL](https://esakits-ipa-phase3-20261126.esakit.chatgpt.site)

対象外の変更は行っていない。版番号も維持。

## 本番反映と公開後検証

依頼者の「問題ないね 本番の方に反映して」に基づき、本番mainへ92069d07617dffb59c5485de31431c0457c96268を反映した。上記の「本番mainは変更していない」は確認用段階の記録であり、この公開許可後に反映済み。

- 本番URL：https://esakits.github.io/ipa-keyboard/
- 表示版番号：v83.34（維持）。アプリ差分はindex.htmlのCSS 1ルールとコメントだけ。別途、今回専用のQAスクリプトと作業ブランチ用検証ワークフローを追加。
- 反映直前バックアップ：backup/before-dialog-focus-production-20261130 → ca3a38cff4000f503d7ff0624806d6e167ebd606。
- 公開後復元点：backup/after-dialog-focus-production-20261130 → 92069d07617dffb59c5485de31431c0457c96268。
- Pages配信：[run 46283214966](https://github.com/esaKITs/ipa-keyboard/actions/runs/46283214966) 完了・success。
- 本番総合テスト：[run 46283215337](https://github.com/esaKITs/ipa-keyboard/actions/runs/46283215337) 完了・success。public (editor / feedback / navigation / charts) の4グループ成功。ブランチ用verifyは条件スキップで成功数には含めない。
- 公開URLから取得した17ファイルが対象コミットと完全一致したことをCIのログ「Public production files match this commit exactly」で確認。
- 公開URL上のChromium/WebKitで入力、フォント、全5ロケール、235入力対象、ポップアップ、拡大表示、白黒反転を含む既存14スイートを検証。
- 2026-12-02（日本時間）の完了確認時もmainは92069d07617dffb59c5485de31431c0457c96268。実機iPhone/Androidの確認は未実施。
- 復元は作業ブランチで当該コミットをgit revertして検証後に公開する（force pushは使わない）。
