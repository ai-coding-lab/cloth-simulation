# アーキテクチャ

## ディレクトリ構成

```
cloth-simulation/
├── PROMPT.md           # 要求仕様
├── README.md           # 概要・クイックスタート
├── CONVERSATION.md     # 対話ログ
├── Dockerfile          # コンテナイメージ定義
├── docker-compose.yml  # コンテナ実行設定
├── .gitignore          # 除外ファイル設定
├── doc/
│   └── architecture.md # 本ドキュメント
└── src/
    ├── index.html      # メインページ
    ├── style.css       # スタイルシート
    ├── app.js          # アプリケーションロジック
    └── summary.html    # プロンプト要約ページ
```

## 使用ライブラリ

| ライブラリ | バージョン | 用途 |
|-----------|-----------|------|
| Matter.js | 0.19.0 | 2D物理エンジン（質点・制約） |

※ CDNから読み込み

## コンテナレベルのデータフロー

```mermaid
flowchart LR
    subgraph Host["ホストマシン"]
        Browser["ブラウザ"]
    end

    subgraph Docker["Docker"]
        Nginx["Nginx\n:80"]
        Static["静的ファイル\n/usr/share/nginx/html"]
    end

    Browser -->|"HTTP :8888"| Nginx
    Nginx --> Static
```

## モジュールレベルのデータフロー

```mermaid
flowchart TB
    subgraph Browser["ブラウザ"]
        subgraph UI["UI Layer"]
            Canvas["Canvas"]
            Controls["Controls Panel"]
        end

        subgraph Core["Core Logic (app.js)"]
            Init["init()"]
            CreateCloth["createCloth()"]
            Animate["animate()"]
            ApplyWind["applyWind()"]
            DrawCloth["drawCloth()"]
        end

        subgraph Physics["Physics Engine (Matter.js)"]
            Engine["Engine"]
            World["World"]
            Bodies["Bodies (Particles)"]
            Constraints["Constraints (Springs)"]
            MouseConst["MouseConstraint"]
        end
    end

    Init --> CreateCloth
    CreateCloth --> Bodies
    CreateCloth --> Constraints
    Init --> MouseConst

    Animate --> ApplyWind
    ApplyWind --> Bodies
    Animate --> Engine
    Engine --> World
    Animate --> DrawCloth
    DrawCloth --> Canvas

    Controls -->|"params"| ApplyWind
    Controls -->|"params"| Constraints

    MouseConst -->|"drag"| Bodies
```

## 物理シミュレーションの構成

```mermaid
flowchart LR
    subgraph Cloth["布の構成"]
        Particles["質点\n(20×15 = 300個)"]

        subgraph Springs["バネ（制約）"]
            Struct["構造バネ\n(上下左右)"]
            Shear["せん断バネ\n(対角線)"]
            Bend["曲げバネ\n(1つ飛ばし)"]
        end
    end

    subgraph Forces["外力"]
        Gravity["重力"]
        Wind["風"]
        Mouse["マウス"]
    end

    Forces --> Particles
    Particles <--> Springs
```

## シーケンス図: アニメーションループ

```mermaid
sequenceDiagram
    participant RAF as requestAnimationFrame
    participant App as animate()
    participant Wind as applyWind()
    participant Engine as Matter.Engine
    participant Draw as drawCloth()
    participant Canvas as Canvas

    loop Every frame (~60fps)
        RAF->>App: callback
        App->>Wind: Apply forces
        Wind->>Engine: Body.applyForce()
        App->>Engine: Engine.update()
        Engine->>Engine: Solve constraints
        App->>Draw: Render
        Draw->>Canvas: Draw mesh & fixed points
        App->>RAF: Request next frame
    end
```

## パラメータと効果

| パラメータ | 範囲 | 効果 |
|-----------|------|------|
| Gravity | 0〜2 | 布の垂れ下がり速度 |
| Stiffness | 0.01〜1 | バネの硬さ（高いほど形状維持） |
| Damping | 0〜1 | 空気抵抗・エネルギー減衰 |
| Wind | -5〜5 | 横方向の風力（負で逆方向） |
| Turbulence | 0〜3 | 乱流のランダム性 |
