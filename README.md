# Video Studio

Codex Desktopでこのフォルダを開き、モデル選択から GPT-6.3 Astra を選ぶ。参考のMP4は会話に添付し、カットの尺・動き・テロップのタイミングを整理する。生成した素材や編集用の音源は assets/ に置く。Node.js 24 と FFmpeg（drawtext、libx264、AAC 対応）を使用する。初期構成は macOS 向け。

## セットアップ

```bash
git clone https://github.com/s-hiraoku/video-studio.git
cd video-studio
mkdir -p assets
```

Codex CLI からはこのフォルダで `codex` を起動し、`/model` で GPT-6.3 Astra を選ぶ。Desktopではこのフォルダをワークスペースとして開く。

## ローカルで試す

```bash
bash render.sh --demo
open outputs/motion-preview.mp4
```

出力は5秒、1280×720、30fps、H.264/AAC。既存の出力は上書きしない。

## fal.ai で1カット作る

1. fal.ai のダッシュボードでAPIキーを取得し、シェルの FAL_KEY またはこのフォルダの .env に設定する。`.env` には `FAL_KEY=取得したキー` の形式で保存する。キーはローカルで管理する。
2. shot.example.json を shot.json にコピーし、start_image_url を fal から到達できる実際の素材URLに差し替え、プロンプトと尺を編集する。
3. 以下の submit を1回実行する。動画生成の課金が発生する。再開には submit を繰り返さず、表示されたパスを resume に渡す。

```bash
node --env-file-if-exists=.env fal.mjs submit fal-ai/kling-video/v3/standard/image-to-video shot.json
node --env-file-if-exists=.env fal.mjs resume fal-ai/kling-video/requests/REQUEST_ID assets/shot-01.mp4
bash render.sh assets/shot-01.mp4 assets/music.wav outputs/cut-01.mp4
```

Kling v3 Standard は動作を確認するための候補。生成された映像の元音声は、最後のコマンドで指定音源に差し替わる。複数カットの順番、尺、テロップなどが固まったら、Codexで編集用のFFmpeg処理を追加する。

Codex CLIでAstraを使う場合は、ChatGPTログイン時にCLI 0.177.1以降が必要。利用可能になったらCLIの /model で選択する。
