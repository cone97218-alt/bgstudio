# ST BGStudio — 酒馆背景抽屉性能优化与多风格美化

面向 SillyTavern（通过酒馆助手 / Tavern Helper 远程热更新加载）的背景抽屉栏（`#Backgrounds`）增强脚本。
性能优化与外观美化是**两个独立开关**：关掉美化立刻 100% 回到原生外观，性能优化继续生效。

## 核心特性

### 1. 独立的性能优化引擎（可关闭外观单独使用）
- **高清缩略图缓存（IndexedDB）**：替换酒馆原生模糊的 `160×90` 缩略图，离屏解码生成清晰 WebP 缩略图（支持 `480px` / `560px` / `720px` / 原图直出）并缓存至 IndexedDB，文件夹封面一并清晰化。
- **GPU 丝滑滚动与布局隔离**：卡片启用 `content-visibility: auto`、`contain: layout style paint`，去掉卡片菜单的高频 `backdrop-filter`。
- **高清大图预览（Lightbox）**：卡片菜单里的放大按钮可查看原图尺寸与绑定信息，并一键设为当前背景。
- **清晰原生标题**：即使关闭外观美化，仍可修复原生标题过小模糊的问题。

### 2. 独立的外观美化引擎（关闭即 100% 恢复原生外观）
主题不只是换配色，而是**换结构**：卡片形状、标题位置（覆盖 / 图下题注）、网格密度、标签与装饰都由主题决定。

| 主题 | 结构 | 说明 |
| --- | --- | --- |
| 原生微调 | 覆盖 | 完全继承酒馆配色与布局，只把标题、悬停与选中收拾干净 |
| 画报美术馆 | 覆盖 | 衬线标题 + 等宽小标 + 极细双框，展厅画册感 |
| INS 画廊 | 图下题注 | 4:5 竖图、无边框、标题居中在图下，像刷摄影主页 |
| 小红书 | 图下题注 | 3:4 封面 + 标题前红点 + 红色高亮，标准笔记流 |
| 纸感手账 | 拍立得 | 方形相纸 + 白色卡纸包边 + 胶带 + 手写体题字 |
| X 影像流 | 覆盖 | 更密网格、更细分隔线，只用一种蓝色做交互色 |
| 自然图鉴 | 标本卡 | 米白标本纸 + 细线标签栏 + 每张自动编号 |
| 哔咔图库 | 覆盖 | 炭黑书架 + 品红高亮，标题压成漫画封面书脊 |
| AO3 归档 | 覆盖 | 奶油纸面 + 深绯红标头 + 衬线标题悬停下划线 |

所有主题都支持 `自动 / 日间 / 夜间` 三态；另有卡片比例（原比例 / 16:9 / 4:3 / 1:1 / 3:4）、标题显示（常驻 / 悬停 / 隐藏）、绑定角标、仅看已绑定、隐藏滚动条等开关。

### 3. 100% 兼容美化管理（`bgBinding.ts` & `window.themeManager`）
- 完整保留原生 `#Backgrounds`、`#bg_menu_content`、`#bg_custom_content`、`.bg_example[bgfile]`、`$(card).data('url')` 及所有原生按钮类名。
- `MutationObserver` 监听 `#bg1` 的 `style`，任何方式切换背景都实时同步高亮。
- 自动接入 `window.themeManager`：为已绑定美化的背景显示角标，支持「仅看已绑定」筛选，随美化切换自动刷新。

### 4. 批量删除
背景抽屉 header 的垃圾桶按钮进入批量模式，支持全选 / 清空 / 内置确认弹窗；全局背景走 `/api/backgrounds/delete`（4 并发），聊天专属背景改 `chat_metadata` 后保存。

## 界面入口

背景抽屉右上角有两个图标按钮（外观开关开或关都在）：

- 🗑 垃圾桶：批量删除
- 🎚 滑杆：背景设置面板（性能 / 外观 / 联动与更新）

## 安装方式（酒馆助手远程热更新）

在酒馆助手（Tavern Helper）中直接导入 [loader/bgstudio-loader.json](loader/bgstudio-loader.json)，或新建全局脚本粘贴 [loader/loader.js](loader/loader.js) 的内容保存即可。

加载器会用 GitHub commit SHA 固定版本、多 CDN 竞速拉取 `dist/bgstudio.bundle.js`，并缓存到 IndexedDB；设置面板里的「热更新」按钮会比对 `dist/version.json` 的 `buildHash` 后原地重载。

## 本地开发

```bash
npm run build     # 打包 src/ -> dist/bgstudio.bundle.js + dist/version.json + loader/bgstudio-loader.json
npm run preview   # 生成离线预览页（复用本地 SillyTavern 的 CSS 与真实背景图）
npm run serve     # http://127.0.0.1:4399/preview/mock.html?theme=paper-journal&mode=light
```

预览页参数：`theme`（主题 id）、`mode`（auto/light/dark）、`titles`（always/hover/clean）、`ratio`（auto/16/9/4/3/1/1/3/4）、
`ui=off`（看原生外观）、`bundle=1`（加载真实 bundle 做集成验证）、`open=settings`（直接打开设置面板）。

预览工具默认读取 `D:/SillyTavern` 下的原生 CSS 与默认用户背景图，可用环境变量 `ST_PUBLIC` / `ST_BG_DIR` 覆盖。

## 目录结构

```
src/
  index.js                 启动编排
  core/env.js              宿主桥接、统一清理、IndexedDB、背景键归一化
  core/store.js            偏好存储（localStorage + IndexedDB + 订阅）
  core/perf-engine.js      高清缩略图、懒加载队列、极速搜索、角标与预览按钮
  core/batch-delete.js     批量删除
  core/theme-manager-bridge.js  美化管理联动 / #bg1 高亮同步
  core/hot-reload.js       页内热更新
  themes/*.js              9 套主题（配色 + 结构）
  ui/base-styles.js        基础外观层（shell/header/tabs/卡片/题注/设置面板/Lightbox）
  ui/perf-styles.js        纯性能层（外观关闭时仍然生效）
  ui/theme-engine.js       主题注册、日夜检测、结构布局（题注位置搬运）
  ui/studio-ui.js          入口按钮、设置面板、Lightbox
```
