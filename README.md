# typescript-silvery-long-text-append-flicker-demo

## 简介

与 Ink 闪屏 demo 同场景，用 **Silvery**（cell 级 diff，Ink 兼容 API）跑：120 行静态前缀 + 120 行末行每秒 append「字」。

## 快速开始

需要 **Node.js 24+**。

```bash
pnpm install
pnpm start
```

按 `q` 退出。

## 对照

- 静态区：`[static …]`
- 会变区：`[grow …]`

## 终端滚动条

整体对**终端自带滚动条**支持较好：`render(..., { mouse: true })` 后滚轮、拖拽滚动条都能用，长内容浏览体验比纯键盘翻页顺。

**不足**：内容很长时，**滚回最前面**偶发**屏闪**甚至**整屏闪烁**；其余场景相对稳定。

## 已知问题：输出花屏 / 乱码

运行中画面可能**乱码 / 花屏**，不是 demo 文本生成错了，是 **Silvery cell 级增量 diff** 在此 stress case 下绘制失败。未细调复现条件，但用着用着可能突然输出大量乱码、界面不再正常。

### 现象

- 同一行重复出现（如 `[static 022]` 两次）
- 中文被折行截断（`静态前缀` → `静` + `态前缀`）
- 出现 `` 替换符
- 标题/区块多次重绘叠在一起

### 原因（叠加）

1. **超高**：243 逻辑行远超终端可视高度（~40–50 行），一屏装不下
2. **折行**：每行 display width ≈ 88 列，80 列终端下 1 逻辑行 → 2 物理行（`Text` 默认 `wrap="wrap"`）
3. **增量 diff 错位**：末行每秒 append 1 字，Silvery 只 patch 变更 cell；折行 + 超高后逻辑行与物理行映射错位 → 旧帧残影、双宽字被半覆盖

### 与 demo 原意

本 demo 想观察：**静态 120 行 memo 后，末行 append 时前缀会不会闪**。

当前花屏先淹没了「静态区是否 re-render」的观察 → 说明 Silvery 在 **超长可折行内容 + 增量更新** 路径上还不稳。这是 renderer 边界问题，不是用法能完全规避。

### 缓解（本 repo 已做）

正文用 Silvery `ScrollArea` 同款滚动容器包裹，且 **`render(..., { mouse: true })`** 开启 SGR 鼠标追踪（默认 false，滚轮无效）。

键盘兜底：↑↓ / j k / PgUp PgDn。标题/说明行固定在外层，仅内容区滚动。

**滚动条**：不支持终端自带的 Native 滚动条；整体表现尚可，ScrollArea 内部有模拟滚动条。

### 若仍花屏，可继续隔离变量

拉大 `cols/rows`、减行数、或 `wrap="truncate"` 避免折行。
