# 咔嚓捏捏铺（纯微信小游戏工程）

基于 3D 软体物理、四态真碎壳与 ASMR 音频打造的**纯粹微信小游戏**。

## 目录结构

- `project.config.json`：微信开发者工具工程配置（`miniprogramRoot: "minigame/"`，默认 `touristappid` 游客模式）
- `src/main.js`：微信小游戏主入口
- `src/engine/`：纯 JS 3D 软体、四态碎壳、流心与托盘引擎（已彻底脱离网页 HTML）
- `src/wx/`：纯 `wx.*` 平台能力封装与 Three.js WebGL/WebAudio 适配层
- `src/game/`：统一玩具清单（首发 8 款）、存档 v1→v2 迁移、今日试吃与周印章、我的配方（3 槽位 + 白名单分享）、首局结霜白桃引导与激励视频频控
- `src/ui/wx-ui.js`：微信小游戏 2D Canvas 商业化界面层
- `assets/`：音效、预烘焙环境光、缩略图与分享卡源资产
- `minigame/`：微信开发者工具直接运行与上传的小游戏包目录

## 快速开始

1. 安装依赖并构建小游戏包：
   ```bash
   npm install
   npm run build
   ```
2. 打开 **微信开发者工具** → 选择「导入项目」→ 目录选择本仓库根目录（会自动读取 `project.config.json` 中的 `minigame/` 与 `touristappid`）。
3. 如需边改代码边实时重新打包：
   ```bash
   npm run watch
   ```
4. 开通正式 AppID 与流量主激励视频后：
   - 将 `project.config.json` 中的 `appid` 替换为正式微信小游戏 AppID；
   - 构建时传入激励视频广告位 ID：
     ```powershell
     $env:WX_AD_UNIT_GOLD="adunit-xxxxxxxx"; npm run build
     ```
