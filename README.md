# cursor_todo_sample（共有タスクボード）

複数人でタスクを共有できる、Trello 風のシンプルなタスク管理アプリです。ログインなしでプロジェクトを作成し、To Do / Doing / Done の列でタスクを管理できます。

## 技術スタック

| 区分 | 技術 |
|------|------|
| フレームワーク | [Next.js](https://nextjs.org/) 16（App Router） |
| 言語 | TypeScript |
| UI | React 19、Tailwind CSS 4 |
| データベース | SQLite（ファイル `dev.db`） |
| ORM | [Prisma](https://www.prisma.io/) 7 |
| SQLite ドライバ | [better-sqlite3](https://github.com/WiseLibs/better-sqlite3)（Prisma Driver Adapter） |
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
- **better-sqlite3** と Node.js の ABI 不一致時の案内（`npm run rebuild:native`）

※ ログイン、コメント、通知、ラベルは未実装です。

## 使い方

### 前提

- Node.js（推奨: プロジェクトで使用している版に合わせる）
- npm

### セットアップ

```bash
git clone https://github.com/akitaka110/cursor_todo_sample.git
cd cursor_todo_sample
cp .env.example .env
npm install
npx prisma migrate deploy
npm run dev
```

ブラウザで [http://localhost:3000](http://localhost:3000) を開きます。

初回や `schema.prisma` を変更した場合は、マイグレーションを適用してください。

```bash
npx prisma migrate dev
```

（クローン直後で `migrate deploy` で十分な場合もあります。）

### アプリの操作の流れ

1. トップで **プロジェクト名** を入力して「作成」するか、**保存されているプロジェクト** 一覧から開きます。
2. 初回は **表示名** を登録してボードに参加します（担当者候補に載ります）。
3. 各列の「＋ 追加」でタスクを作成します。**カードをドラッグ**して列を移動できます。**編集** から詳細・担当者・期限を変更します。
4. **招待リンクを発行** し、URL を共有すると他の人も表示名を入れて同じボードに参加できます。

### 本番ビルド

```bash
npm run build
npm start
```

## 補足

- **認証はありません。** プロジェクト ID や招待 URL を知っている人がボードを閲覧・編集できます。本番利用時は認証・権限の設計を別途検討してください。
- **SQLite** は単一ファイルのため、複数サーバーでの水平スケールや同時書き込み heavy な用途には向きません。
- Node.js のバージョンを変えたあとに `better-sqlite3` でエラーが出る場合は、次を実行してから `npm run dev` を再起動してください。

  ```bash
  npm run rebuild:native
  ```

- `.env` と `dev.db` は **Git に含めません**（`.gitignore` 済み）。クローン後は `.env` を自分で用意し、マイグレーションで DB を作成してください。
- Prisma Client の生成物は `app/generated/prisma` に出力されます（`.gitignore` 済み）。`npm install` の `postinstall` で `prisma generate` が走ります。

## ライセンス

このリポジトリはサンプル用途です。必要に応じてご利用ください。
