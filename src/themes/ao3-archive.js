// Tier B: AO3 归档 — the fanwork archive look. Structure: cream paper board, deep maroon
// header rules, serif work titles with a hover underline, tag-chip bound badges.
BGS.themeEngine.register({
  id: 'ao3-archive',
  name: 'AO3 归档',
  tier: 'makeover',
  layout: 'overlay',
  kind: '档案',
  description: '奶油纸面 + 深绯红标头，衬线标题悬停下划线，像一份作品归档清单',
  swatch: ['#900000', '#f7f4ec'],
  css: `
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] {
  --bgs-radius-card: 3px;
  --bgs-radius-ctrl: 3px;
  --bgs-gap: 9px;
  font-family: "Georgia", "Noto Serif SC", "Songti SC", serif;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"][data-bgs-mode="light"] {
  --bgs-surface: #f7f4ec;
  --bgs-header: #fdfbf6;
  --bgs-ink: #2a2a2a;
  --bgs-muted: #767676;
  --bgs-accent: #900000;
  --bgs-solid-ink: #ffffff;
  --bgs-card: #efe9dc;
  --bgs-card-solid: #fdfbf6;
  --bgs-recessed: rgba(42, 42, 42, 0.05);
  --bgs-pill: rgba(144, 0, 0, 0.07);
  --bgs-pill-hover: rgba(144, 0, 0, 0.13);
  --bgs-line: rgba(42, 42, 42, 0.22);
  --bgs-line-strong: #900000;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"][data-bgs-mode="dark"] {
  --bgs-surface: #1b1817;
  --bgs-header: #211d1c;
  --bgs-ink: #e8e1d8;
  --bgs-muted: #9c9188;
  --bgs-accent: #e05a5a;
  --bgs-solid-ink: #1b1817;
  --bgs-card: #262120;
  --bgs-card-solid: #262120;
  --bgs-recessed: rgba(232, 225, 216, 0.06);
  --bgs-pill: rgba(224, 90, 90, 0.1);
  --bgs-pill-hover: rgba(224, 90, 90, 0.18);
  --bgs-line: rgba(232, 225, 216, 0.2);
  --bgs-line-strong: #e05a5a;
}

/* Maroon rule under the whole header, like the archive banner */
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] #bg-header-fixed {
  border-bottom: 2px solid var(--bgs-accent);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] .bg-header-row-1 h3 {
  color: var(--bgs-accent);
  letter-spacing: 0.01em;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] .bg_example {
  outline: 1px solid var(--bgs-line);
  border-radius: 3px;
  background: var(--bgs-card-solid);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] .bg_example:hover {
  outline-color: var(--bgs-accent);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] .bg_example .BGSampleTitle {
  font-family: "Georgia", "Noto Serif SC", "Songti SC", serif;
  font-size: 11px;
  font-weight: 700;
  padding: 16px 7px 5px;
  background: linear-gradient(180deg, transparent 0%, rgba(20, 8, 8, 0.85) 100%);
  text-align: left;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] .bg_example:hover .BGSampleTitle {
  text-decoration: underline;
  text-underline-offset: 2px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] .bg_example.selected-background {
  outline: 2px solid var(--bgs-accent);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] .bg_example.selected-background::before {
  background: var(--bgs-accent);
  border-radius: 2px;
}

/* Bound badge as a tag chip */
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] .bgs-bound-badge {
  background: var(--bgs-card-solid);
  color: var(--bgs-accent);
  border: 1px solid var(--bgs-accent);
  border-radius: 2px;
  font-family: inherit;
  font-size: 9.5px;
  padding: 1px 6px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] #bg_tabs .bg_tabs_list {
  border-bottom: 1px solid var(--bgs-line);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] #bg_tabs .bg_tabs_list .bg_tab_button {
  border-radius: 0;
  background: transparent;
  border: none;
  border-radius: 3px 3px 0 0;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] #bg_tabs .bg_tabs_list .bg_tab_button a {
  color: var(--bgs-muted);
  font-family: inherit;
  font-size: 12.5px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active {
  background: var(--bgs-accent);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active a {
  color: #ffffff;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] .bg_folder_tile {
  border-radius: 3px;
  background: var(--bgs-card);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] .bg_folder_tile_overlay {
  border-radius: 0 0 3px 3px;
  font-family: inherit;
}
`,
});
