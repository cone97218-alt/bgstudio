// Tier B: INS 画廊 — high-fashion photo feed. Structure: real caption block under the
// artwork (not an overlay), generous 4:5 crops, almost no chrome.
BGS.themeEngine.register({
  id: 'ins-lux',
  name: 'INS 画廊',
  tier: 'makeover',
  layout: 'caption',
  kind: '图文卡',
  description: '图片在上、标题在下，像刷一条纯白极简摄影主页',
  swatch: ['#0f0f10', '#f7f7f7'],
  css: `
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] {
  --bgs-radius-card: 14px;
  --bgs-radius-ctrl: 999px;
  --bgs-gap: 12px;
  --bgs-thumb-ratio: 4 / 5;
  --bgs-title-h: 30px;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "PingFang SC", sans-serif;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"][data-bgs-mode="light"] {
  --bgs-surface: #fafafa;
  --bgs-header: #ffffff;
  --bgs-ink: #101010;
  --bgs-muted: #8a8a8a;
  --bgs-accent: #101010;
  --bgs-solid-ink: #ffffff;
  --bgs-card: #f1f1f1;
  --bgs-card-solid: #ffffff;
  --bgs-recessed: #f2f2f2;
  --bgs-pill: #f2f2f2;
  --bgs-pill-hover: #e6e6e6;
  --bgs-line: #ececec;
  --bgs-line-strong: #d0d0d0;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"][data-bgs-mode="dark"] {
  --bgs-surface: #0b0b0d;
  --bgs-header: #0f0f12;
  --bgs-ink: #f6f6f6;
  --bgs-muted: #8b8b93;
  --bgs-accent: #ffffff;
  --bgs-solid-ink: #0b0b0d;
  --bgs-card: #15151a;
  --bgs-card-solid: #15151a;
  --bgs-recessed: #1b1b21;
  --bgs-pill: #1b1b21;
  --bgs-pill-hover: #26262e;
  --bgs-line: rgba(255, 255, 255, 0.07);
  --bgs-line-strong: rgba(255, 255, 255, 0.22);
}

/* Wide, airy grid — the feed is the page */
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] #bg_menu_content,
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] #bg_custom_content {
  grid-template-columns: repeat(auto-fill, minmax(148px, 1fr)) !important;
  gap: 12px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] .bg_example {
  outline: none;
  border: none;
  box-shadow: none;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] .bg_example .thumbnail-clipper {
  transition: transform 0.25s ease;
  border-radius: 14px 14px 0 0;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] .bg_example:hover .thumbnail-clipper {
  transform: scale(1.015);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] .bg_example .BGSampleTitle {
  text-align: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.03em;
  color: var(--bgs-ink);
  padding: 7px 8px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] .bg_example.selected-background {
  outline: 2px solid var(--bgs-accent);
  outline-offset: 1px;
  border-radius: 15px;
}

/* Tabs become quiet capsule filters */
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] #bg_tabs .bg_tabs_list .bg_tab_button {
  border: none;
  background: transparent;
  opacity: 0.5;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active {
  opacity: 1;
  background: var(--bgs-pill);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active a {
  color: var(--bgs-ink);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] .bg_folder_tile {
  border-radius: 14px;
  outline: none;
}
`,
});
