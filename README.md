# cursor_todo_sample（共有タスクボード）

複数人でタスクを共有できる、Trello 風のシンプルなタスク管理アプリです。ログインなしでプロジェクトを作成し、To Do / Doing / Done の列でタスクを管理できます。

**本番（Vercel）では PostgreSQL** を使います。ローカル開発も同じく PostgreSQL 接続 URL（[Neon](https://neon.tech/) の無料枠など）を `.env` に設定してください。

## 技術スタック

| 区分 | 技術 |
|------|------|
| フレームワーク | [Next.js](https://nextjs.org/) 16（App Router） |
| ホスティング | [Vercel](https://vercel.com/)（想定） |
| 言語 | TypeScript |
| UI | React 19、Tailwind CSS 4 |
| データベース | **PostgreSQL**（サーバーレス向け） |
| ORM | [Prisma](https://www.prisma.io/) 7 |
| DB ドライバ | [`pg`](https://node-postgres.com/) + [`@prisma/adapter-pg`](https://www.prisma.io/docs/orm/overview/databases/database-drivers#postgresql) |
| ドラッグ＆ドロップ | [@hello-pangea/dnd](https://github.com/hello-pangea/dnd) |
| 日付表示 | [date-fns](https://date-fns.org/) |

## 実装した機能

- **プロジェクト**の作成・一覧表示・ID での再オープン
- **タスク**の作成・編集・削除
- **列（To Do / Doing / Done）**での状態管理
- **ドラッグ＆ドロップ**による列間・列内の移動（サーバーに保存）
- **担当者**・**期限**の設定（プロジェクトメンバーから担当者を選択）
- **メンバー招待**（招待リンクの発行と `/invite/[token]` からの参加）
- API エラー時の **JSON 応答**（未処理例外で HTML が返らないよう一部ルートでハンドリング）

※ ログイン、コメント、通知、ラベルは未実装です。

## 使い方

### 前提

- Node.js（推奨: 20 以上）
- npm
- **PostgreSQL** に接続できる URL（ローカル Docker / [Neon](https://neon.tech/) など）

### ローカルセットアップ

```bash
git clone https://github.com/akitaka110/cursor_todo_sample.git
cd cursor_todo_sample
cp .env.example .env
# .env の DATABASE_URL を実際の PostgreSQL 接続文字列に書き換える（Neon ならダッシュボードの「Connection string」）
npm install
npm run build
# または開発時のみ:
npx prisma migrate deploy
npm run dev
```

ブラウザで [http://localhost:3000](http://localhost:3000) を開きます。

スキーマを変えたあとはマイグレーションを作成・適用します。

```bash
npx prisma migrate dev
```

### アプリの操作の流れ

1. トップで **プロジェクト名** を入力して「作成」するか、**保存されているプロジェクト** 一覧から開きます。
2. 初回は **表示名** を登録してボードに参加します（担当者候補に載ります）。
3. 各列の「＋ 追加」でタスクを作成します。**カードをドラッグ**して列を移動できます。**編集** から詳細・担当者・期限を変更します。
4. **招待リンクを発行** し、URL を共有すると他の人も表示名を入れて同じボードに参加できます。

### Vercel へデプロイ

Vercel のサーバーレス環境では **ファイル SQLite は使えない**ため、本リポジトリは **PostgreSQL 前提**です。

1. **[Neon](https://neon.tech/)**（または Supabase 等）でプロジェクトを作成し、**接続文字列**（`postgresql://...?sslmode=require` 形式）をコピーします。
2. [Vercel ダッシュボード](https://vercel.com/dashboard) で対象プロジェクトを開き、**Settings → Environment Variables** に次を追加します。  
   - **Name:** `DATABASE_URL`  
   - **Value:** 手順 1 の接続文字列  
   - **Environments:** Production / Preview / Development すべてにチェック推奨
3. ビルドコマンド `npm run build` のなかで **`prisma migrate deploy`** が実行され、上記 DB にテーブルが作成されます。
4. Git と連携している場合は main へプッシュすると自動デプロイされます。CLI の場合はプロジェクト直下で次を実行します。

```bash
npx vercel link    # 初回のみ
npx vercel deploy --prod
```

**注意:** Vercel 上に `DATABASE_URL` が未設定のままだと、ビルドの `prisma migrate deploy` で失敗します。必ず手順 2 を先に行ってください。

### 本番ビルド（ローカル確認）

```bash
npm run build
npm start
```

## 補足

- **認証はありません。** プロジェクト ID や招待 URL を知っている人がボードを閲覧・編集できます。本番利用時は認証・権限の設計を別途検討してください。
- **PostgreSQL** の接続先は Neon のサーバーレス向け URL（プール付き）を使うと、Vercel の同時実行数に合わせやすくなります。Neon のドキュメントに沿って選んでください。
- `.env` は **Git に含めません**。`.env.example` を参考に各自で用意してください。
- Prisma Client の生成物は `app/generated/prisma` に出力されます（`.gitignore` 済み）。`npm install` の `postinstall` で `prisma generate` が走ります。

## ライセンス

このリポジトリはサンプル用途です。必要に応じてご利用ください。
