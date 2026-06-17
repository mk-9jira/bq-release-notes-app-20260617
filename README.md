# BigQuery Release Notes Hub

Google Cloud BigQuery の公式リリースノート（RSSフィード）を取得・解析し、カテゴリ分けされたフィード表示、テキスト検索、そして X (Twitter) への共有をスムーズに行うための Web アプリケーションです。

美しいモダンなダーク/ライトモードの UI を備え、BigQuery のアップデート情報を素早く確認して発信できます。

---

## 🚀 主な機能 (Features)

- **RSSフィードのリアルタイムパース**:
  - `https://docs.cloud.google.com/feeds/bigquery-release-notes.xml` から最新のリリースノートを取得し、日付やセクションごとに整理します。
- **カテゴリ別のフィルタリング**:
  - `Feature` (新機能), `Announcement` (告知), `Changed` (変更), `Deprecated` (非推奨), `Fixed` (バグ修正) の各カテゴリで素早くフィルタリングできます。
- **全文検索機能**:
  - キーワードを入力して、リリースノート本文や日付から目的のアップデートを絞り込めます。
- **X (Twitter) ポストコンポーザー連携**:
  - フィードカードを選択すると、X 投稿用に最適化されたテキストを自動生成します。
  - X の仕様（URL を 23 文字としてカウント）に対応した文字数カウンターや、X Web Intent を使用した簡単な投稿機能を搭載しています。
- **ダークモード/ライトモード切り替え**:
  - システムやユーザーの好みに合わせた美しいテーマ切り替え機能を搭載しています。

---

## 📂 プロジェクト構成 (Project Structure)

本プロジェクトは Flask バックエンドと Vanilla JS/CSS フロントエンドで構成されています。

- 💻 **バックエンド**:
  - [app.py](file:///C:/Users/kojimatsukura/agy2-projects/agy-cli-sample-project/app.py): Flask サーバー。フィードの取得・HTML パース、およびツイート用テキストの自動生成ロジック。
- 🎨 **フロントエンド**:
  - [templates/index.html](file:///C:/Users/kojimatsukura/agy2-projects/agy-cli-sample-project/templates/index.html): メイン UI のマークアップ。
  - [static/style.css](file:///C:/Users/kojimatsukura/agy2-projects/agy-cli-sample-project/static/style.css): ダーク・ライトモードに対応したモダンなカスタムデザイン。
  - [static/script.js](file:///C:/Users/kojimatsukura/agy2-projects/agy-cli-sample-project/static/script.js): クライアントサイドのインタラクション（フィルタリング、検索、X ポスト用文字数計算、テーマ切替）。

---

## 🛠️ セットアップと起動方法 (Getting Started)

### 1. 動作環境
- Python 3.8 以上

### 2. セットアップ手順

プロジェクトディレクトリで以下のコマンドを実行します。

```powershell
# 1. 仮想環境の作成 (作成していない場合)
python -m venv venv

# 2. 仮想環境のアクティベート
# Windows (PowerShell):
.\venv\Scripts\Activate.ps1
# Windows (cmd):
.\venv\Scripts\activate.bat

# 3. 必要なライブラリのインストール
pip install Flask beautifulsoup4
```

### 3. アプリケーションの起動

仮想環境をアクティベートした状態で、アプリケーションを起動します。

```powershell
python app.py
```

起動後、ブラウザで [http://127.0.0.1:8080](http://127.0.0.1:8080) にアクセスします。

---

## 🔍 主要なコード・関数解説 (Key Code Analysis)

### バックエンド (app.py)

- **[fetch_and_parse_feed](file:///C:/Users/kojimatsukura/agy2-projects/agy-cli-sample-project/app.py#L58)**:
  - BigQuery の RSS フィードを取得し、`BeautifulSoup` を使用して `h3` 要素を基準にアップデートのカテゴリと本文をパースします。
- **[generate_tweet_text](file:///C:/Users/kojimatsukura/agy2-projects/agy-cli-sample-project/app.py#L9)**:
  - アップデートの内容を X (Twitter) の 280 文字制限内に収めるようにトリミングし、ハッシュタグ（`#BigQuery` `#GoogleCloud`）や公式ドキュメントへのリンクを付与した共有用テキストを生成します。

### フロントエンド (static/script.js)

- **[getTweetLength](file:///C:/Users/kojimatsukura/agy2-projects/agy-cli-sample-project/static/script.js#L90)**:
  - X は投稿内のすべてのリンクを 23 文字としてカウントするため、正規表現で URL を検出し、正確な残り文字数を計算します。
- **Theme Switcher Logic (ライン 3-12)**:
  - ユーザーが選択したテーマ（`light` / `dark`）を `localStorage` に保存し、ページ遷移やリロード後もテーマを維持します。
