// Tier B: X 影像流 — dense media grid. Structure: tight overlay cards, hairline separators,
// a single blue accent for interaction only.
BGS.themeEngine.register({
  id: 'x-timeline',
  name: 'X 影像流',
  tier: 'makeover',
  layout: 'overlay',
  kind: '密排',
  description: '更密的网格、更细的分隔线，只用一种蓝色做交互色',
  swatch: ['#1d9bf0', '#0a0a0c'],
  css: `
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] {
  --bgs-radius-card: 6px;
  --bgs-radius-ctrl: 999px;
  --bgs-gap: 4px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", sans-serif;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"][data-bgs-mode="dark"] {
  --bgs-surface: #000000;
  --bgs-header: #000000;
  --bgs-ink: #e7e9ea;
  --bgs-muted: #71767b;
  --bgs-accent: #1d9bf0;
  --bgs-solid-ink: #ffffff;
  --bgs-card: #16181c;
  --bgs-card-solid: #16181c;
  --bgs-recessed: #16181c;
  --bgs-pill: #16181c;
  --bgs-pill-hover: #202327;
  --bgs-line: #2f3336;
  --bgs-line-strong: #536471;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"][data-bgs-mode="light"] {
  --bgs-surface: #ffffff;
  --bgs-header: #ffffff;
  --bgs-ink: #0f1419;
  --bgs-muted: #536471;
  --bgs-accent: #1d9bf0;
  --bgs-solid-ink: #ffffff;
  --bgs-card: #f7f9f9;
  --bgs-card-solid: #ffffff;
  --bgs-recessed: #eff3f4;
  --bgs-pill: #eff3f4;
  --bgs-pill-hover: #e1e8ed;
  --bgs-line: #eff3f4;
  --bgs-line-strong: #cfd9de;
}

/* Denser grid than the native default */
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] #bg_menu_content,
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] #bg_custom_content {
  grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)) !important;
  gap: 4px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] .bg_example {
  outline: 1px solid var(--bgs-line);
  border-radius: 6px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] .bg_example:hover {
  outline-color: var(--bgs-line-strong);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] .bg_example.selected-background {
  outline: 2px solid var(--bgs-accent);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] .bg_example.selected-background::before {
  background: var(--bgs-accent);
  color: #ffffff;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] .bg_example .BGSampleTitle {
  font-size: 10px;
  font-weight: 400;
  padding: 12px 6px 4px;
  background: linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.82) 100%);
  color: #f2f2f2;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] .bgs-bound-badge {
  background: rgba(29, 155, 240, 0.92);
  border-color: transparent;
  font-size: 9px;
  padding: 1px 6px;
}

/* Tabs: quiet segmented pills */
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] #bg_tabs .bg_tabs_list .bg_tab_button {
  background: transparent;
  border-color: transparent;
  min-width: 72px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] #bg_tabs .bg_tabs_list .bg_tab_button a {
  color: var(--bgs-muted);
  font-weight: 700;
  white-space: nowrap;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active {
  background: var(--bgs-recessed);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active a {
  color: var(--bgs-ink);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active::after {
  content: "";
  display: block;
  height: 2px;
  margin: 0 auto;
  width: 60%;
  background: var(--bgs-accent);
  border-radius: 2px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] .bg_folder_tile {
  border-radius: 8px;
  outline: 1px solid var(--bgs-line);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] .bg_folder_tile_overlay {
  border-radius: 0 0 8px 8px;
}
`,
});
