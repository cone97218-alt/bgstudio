// Tier B: 小红书 — visual note feed. Structure: caption card with a red keyword dot,
// 3:4 poster crops and a soft rounded grid. Red is used as ink, not as a flood.
BGS.themeEngine.register({
  id: 'xiaohongshu',
  name: '小红书',
  tier: 'makeover',
  layout: 'caption',
  kind: '笔记流',
  description: '3:4 竖版封面 + 标题下的红色圆点，标准小红书笔记流',
  swatch: ['#ff2442', '#ffffff'],
  css: `
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] {
  --bgs-radius-card: 12px;
  --bgs-radius-ctrl: 999px;
  --bgs-gap: 10px;
  --bgs-thumb-ratio: 3 / 4;
  --bgs-title-h: 32px;
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"][data-bgs-mode="light"] {
  --bgs-surface: #f5f5f5;
  --bgs-header: #ffffff;
  --bgs-ink: #2b2b2b;
  --bgs-muted: #7a7a7a;
  --bgs-accent: #ff2442;
  --bgs-solid-ink: #ffffff;
  --bgs-card: #eeeeee;
  --bgs-card-solid: #ffffff;
  --bgs-recessed: #f2f2f2;
  --bgs-pill: #ffffff;
  --bgs-pill-hover: #f0f0f0;
  --bgs-line: #ececec;
  --bgs-line-strong: #d8d8d8;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"][data-bgs-mode="dark"] {
  --bgs-surface: #101010;
  --bgs-header: #171717;
  --bgs-ink: #ededed;
  --bgs-muted: #9b9b9b;
  --bgs-accent: #ff3b5c;
  --bgs-solid-ink: #ffffff;
  --bgs-card: #1c1c1c;
  --bgs-card-solid: #1c1c1c;
  --bgs-recessed: #232323;
  --bgs-pill: #232323;
  --bgs-pill-hover: #2e2e2e;
  --bgs-line: #262626;
  --bgs-line-strong: #3d3d3d;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] #bg_menu_content,
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] #bg_custom_content {
  grid-template-columns: repeat(auto-fill, minmax(132px, 1fr)) !important;
  gap: 10px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] .bg_example {
  outline: none;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.07);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] .bg_example .BGSampleTitle {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--bgs-ink);
  padding: 7px 9px 9px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Red keyword dot before every note title */
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] .bg_example .BGSampleTitle::before {
  content: "";
  display: inline-block;
  width: 5px;
  height: 5px;
  margin-right: 5px;
  border-radius: 50%;
  background: var(--bgs-accent);
  vertical-align: 1.5px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] .bg_example.selected-background {
  outline: 2px solid var(--bgs-accent);
  outline-offset: 1px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] .bg_example.selected-background::before {
  background: var(--bgs-accent);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] .bgs-bound-badge {
  background: rgba(255, 36, 66, 0.92);
  border-color: transparent;
  border-radius: 6px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] #bg_tabs .bg_tabs_list .bg_tab_button {
  border: none;
  background: var(--bgs-pill);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active {
  background: var(--bgs-accent);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] .bg_folder_tile {
  outline: none;
  border-radius: 12px;
}
`,
});
