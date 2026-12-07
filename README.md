# ST BGStudio — 酒馆背景抽屉性能优化与多风格美化

面向 SillyTavern（通过酒馆助手 / Tavern Helper 远程热更新加载）的背景抽屉栏（`#Backgrounds`）增强脚本。

## 核心特性

### 1. 独立的性能优化引擎（可关闭外观单独使用）
- **高清缩略图缓存（IndexedDB）**：替换酒馆原生模糊的 `160×90` 缩略图，离屏解码生成清晰 WebP 缩略图（支持 `480px` / `560px` / `720px` / 原图直出）并缓存至 IndexedDB，同时支持文件夹封面清晰化。
- **GPU 丝滑滚动与布局隔离**：对背景卡片与文件夹卡片启用 `content-visibility: auto`、`contain: layout style paint`，移除卡片菜单高频 `backdrop-filter` 卡顿。
- **高清大图预览（Lightbox）**：卡片左下角一键放大查看原图尺寸与绑定信息，并支持一键设为当前背景。
- **清晰原生标题**：即使关闭外观美化，仍可修复原生过小模糊的背景标题可读性。

### 2. 独立的外观美化引擎（关闭即 100% 恢复原生外观）
- **尊重原生 · 原生微调**：完全继承酒馆 SmartTheme 配色，仅做排版与细节质感微调。
- **整体大改造 · 8 套精选画廊风格**（均支持 `自动 / 日间 / 夜间` 三态）：
  - `Veil Atelier`（画报美术馆风）
  - `INS 画廊`（高定摄影墙）
  - `小红书`（经典红视觉笔记流）
  - `纸感手账`（拍立得装裱手账）
  - `X 影像流`（媒体网格美学）
  - `自然图鉴`（植物志标本馆）
  - `哔咔图库`（二次元漫展画廊）
  - `AO3 归档`（经典深红归档）
- 支持卡片比例切换（原比例 / 16:9 / 4:3 / 1:1 / 3:4）、标题显示模式（常驻 / 悬停 / 纯净）、隐藏滚动条、桌面端宽屏画廊展开。

### 3. 100% 兼容美化管理（`bgBinding.ts` & `window.themeManager`）
- 完整保留原生 `#Backgrounds`、`#bg_menu_content`、`#bg_custom_content`、`.bg_example[bgfile]`、`$(card).data('url')` 及所有原生按钮类名。
- `MutationObserver` 监听 `#bg1` 的 `style` 属性，任何方式切换背景都能实时同步高亮。
- 自动接入 `window.themeManager`，为已绑定美化的背景图显示角标，支持「仅看已绑定美化」筛选，并随美化切换自动刷新。

## 安装方式（酒馆助手远程热更新）

在酒馆助手（Tavern Helper）中直接导入 [loader/bgstudio-loader.json](loader/bgstudio-loader.json)，或新建全局脚本粘贴 [loader/loader.js](loader/loader.js) 的内容保存即可。
