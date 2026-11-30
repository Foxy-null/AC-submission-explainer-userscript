# AC submission explainer

AtCoderの提出ページから、日本語の問題文と提出コードをまとめた解説用プロンプトを1クリックでコピーできるUserScriptです。[Chrome拡張版](https://github.com/Foxy-null/AC-submission-explainer)のテンプレートをそのまま使えます。

## インストール

1. PC版Chromeに[Tampermonkey](https://www.tampermonkey.net/)をインストールします。
2. Chromeの拡張機能の管理画面でTampermonkeyの詳細を開き、「ユーザー スクリプトを許可する」をオンにします。[公式の設定手順](https://www.tampermonkey.net/faq.php?locale=ja&q=Q209)
3. [UserScriptをインストール](https://raw.githubusercontent.com/Foxy-null/AC-submission-explainer-userscript/main/ac-submission-explainer.user.js)を開き、Tampermonkeyの画面で「インストール」を押します。

## 使い方

AtCoderで提出コードが表示されるページを開き、「解説プロンプトをコピー」を押します。「コピーしました。」と表示されたら、使いたいチャットに貼り付けてください。すでに開いていた提出ページでは再読み込みしてください。

「テンプレート設定」で文章を編集し、「保存」を押すと、その端末で次のコピーから反映されます。Chrome拡張版で編集した文章も、ここに貼り付けて引き継げます。「初期値に戻す」を押した後も、「保存」で確定します。

| 差し込み項目 | 内容 |
| --- | --- |
| `{{問題文}}` | Markdownに変換した日本語の問題文、制約、入出力例 |
| `{{提出コード}}` | 提出したソースコード |
| `{{コンテスト名}}` | URL上のコンテスト名（例：`abc300`） |
| `{{問題記号}}` | 問題の記号（例：`A`） |
| `{{問題名}}` | 問題タイトル |

問題ページを取得するのは、テンプレートに `{{問題文}}` を含めてコピーしたときだけです。
