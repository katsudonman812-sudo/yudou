# 誘導集計（Netlify版）

記録は **Netlify Blobs**（Netlifyに付いている保存場所）に保存されます。
データベースの用意は不要で、サイトを作り直さない限り記録は残ります。

## 公開の手順
1. このフォルダの中身を GitHub の新しいリポジトリに置く
   （`public/`, `netlify/`, `netlify.toml`, `package.json`, `package-lock.json`, `README.md`, `.gitignore`）
2. Netlify で **Add new project → Import an existing project → GitHub** を選び、1のリポジトリを選ぶ
3. 設定はそのままで（`netlify.toml` に書いてあります）**Deploy** を押す
4. （任意）合言葉を付けたいときは **Project configuration → Environment variables** に
   `PASSCODE` を追加して、もう一度デプロイ（Deploys → Trigger deploy）
5. 表示されたURL（`https://〜.netlify.app`）を仲間に共有

※ ドラッグ&ドロップでのアップロード（Netlify Drop）では保存機能（Functions）が動かないので、GitHub経由で公開してください。

## 使い方メモ
- 最初に「記録者名」を入れると人ごとに集計できます（名前はそのスマホに記憶されます）
- 10秒ごとに最新の記録を読み込みます
- いちばん下の「CSVでダウンロード」で全記録を保存できます
- 記録の中身は Netlify の画面の **Blobs**（ストア名 `yudo-shukei`）でも確認できます
