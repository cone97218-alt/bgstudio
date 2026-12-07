// Tier B Theme 8: AO3 归档 (AO3 Archive) — Classic Crimson Archival Index Aesthetic
BGS.themeEngine.register({
  id: 'ao3-archive',
  name: 'AO3 归档',
  tier: 'makeover',
  description: '经典深红归档风格 · 严谨索引排版与标签式绑定角标',
  swatch: ['#990000', '#f7f7f7'],
  css: `
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] {
  --bgs-radius-card: 4px;
  --bgs-radius-ctrl: 4px;
  --bgs-gap: 8px;
  font-family: "Lucida Grande", "Lucida Sans Unicode", "PingFang SC", Verdana, sans-serif;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"][data-bgs-mode="light"] {
  --bgs-shell-bg: #f7f7f7;
  --bgs-header-bg: #ffffff;
  --bgs-ink: #2a2a2a;
  --bgs-muted: #595959;
  --bgs-accent: #990000;
  --bgs-solid-ink: #ffffff;
  --bgs-card: #ffffff;
  --bgs-card-solid: #ffffff;
  --bgs-recessed: #eeeeee;
  --bgs-pill: #ececec;
  --bgs-pill-hover: #dddddd;
  --bgs-line: #cccccc;
  --bgs-line-strong: #999999;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"][data-bgs-mode="dark"] {
  --bgs-shell-bg: #181818;
  --bgs-header-bg: #202020;
  --bgs-ink: #e5e5e5;
  --bgs-muted: #a0a0a0;
  --bgs-accent: #b82929;
  --bgs-solid-ink: #ffffff;
  --bgs-card: #242424;
  --bgs-card-solid: #222222;
  --bgs-recessed: #2c2c2c;
  --bgs-pill: #2c2c2c;
  --bgs-pill-hover: #3a3a3a;
  --bgs-line: #3a3a3a;
  --bgs-line-strong: #5c5c5c;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] #bgs-studio-bar {
  border-bottom: 2px solid var(--bgs-accent);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] #bg_tabs .bg_tabs_list .bg_tab_button {
  border-radius: 3px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] .bgs-bound-badge {
  background: var(--bgs-accent);
  border-radius: 3px;
  border-color: transparent;
}
`,
});
