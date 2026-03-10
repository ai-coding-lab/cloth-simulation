# 要求仕様: 布シミュレーション

## 概要

風になびく布をリアルタイムでシミュレーションし、マウスで掴んで操作できるインタラクティブなWebアプリを作成

## 目的

- 質点バネモデルによる柔軟体シミュレーションを視覚化
- Verlet積分による安定した物理演算を体験
- 布の動きの自然さ・美しさを楽しむ

## 機能要件

### 必須機能

1. 布の表示
   - 格子状の質点で構成された布
   - 質点間をバネ（制約）で接続
   - メッシュまたは面として描画

2. 物理シミュレーション
   - 重力による垂れ下がり
   - バネによる形状維持
   - Verlet積分による安定した計算

3. インタラクション
   - マウスで質点をドラッグ
   - 掴んで振り回す
   - 離すと自然に落下・揺れる

4. 固定点
   - 布の上端を固定（カーテン風）
   - または四隅を固定

### あれば嬉しい機能

1. 風の影響
   - 一定方向または乱流
   - 風の強さ調整スライダー

2. 布の切断
   - クリックで布を切る
   - 切れた部分は落下

3. パラメータ調整
   - 重力の強さ
   - バネの硬さ（stiffness）
   - 減衰（damping）
   - 布のサイズ（格子の細かさ）

4. 複数の布
   - 複数の布を配置
   - 布同士の衝突（高度）

5. 見た目のバリエーション
   - テクスチャ適用
   - 格子線表示 / 面塗り切り替え

## 非機能要件

- 対応ブラウザ: Chrome最新版
- レスポンシブ対応（縦長画面 9:16 を考慮）
- ホスト側の8888番ポートで接続
- 60fps目標

## 技術指定

### フロントエンド

- HTML / CSS / JavaScript（バニラJS）
- 描画: Canvas 2D

### 物理エンジン

自前実装またはライブラリ使用を検討:

- **自前実装**: Verlet積分 + 距離制約
- **Matter.js**: 制約（Constraint）を使用してソフトボディ風に
- **Verlet.js**: パーティクル・制約特化の軽量ライブラリ

### Verlet積分の実装

```javascript
// 質点の更新
const vx = (point.x - point.oldX) * damping;
const vy = (point.y - point.oldY) * damping;

point.oldX = point.x;
point.oldY = point.y;

point.x += vx;
point.y += vy + gravity;

// 距離制約の解決
function solveConstraint(p1, p2, restLength) {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const diff = (dist - restLength) / dist;

  const offsetX = dx * 0.5 * diff;
  const offsetY = dy * 0.5 * diff;

  p1.x += offsetX;
  p1.y += offsetY;
  p2.x -= offsetX;
  p2.y -= offsetY;
}
```

### 制約の種類

- **構造バネ**: 隣接する質点（上下左右）
- **せん断バネ**: 斜めの質点（対角線）
- **曲げバネ**: 1つ飛ばしの質点（形状維持）

```
  o---o---o
  |\ /|\ /|   構造: ─ │
  | X | X |   せん断: \ /
  |/ \|/ \|   曲げ: o--o--o（1つ飛ばし）
  o---o---o
```

## UI/UXガイドライン

- ダークテーマ推奨（布が映える）
- 布は明るい色（白、赤、青など）
- 固定点は視覚的にマーク
- ドラッグ中のカーソル変更
- 滑らかで自然な動きを重視

## 参考

- Cloth Simulation Tutorial: https://gamedevelopment.tutsplus.com/tutorials/simulate-tearable-cloth-and-ragdolls-with-simple-verlet-integration--gamedev-519
- Verlet Integration: https://www.youtube.com/watch?v=pBMivz4rIJY
- Matter.js Soft Bodies: https://brm.io/matter-js/demo/#softBody
