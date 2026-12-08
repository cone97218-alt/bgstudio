// Tier B: 自然图鉴 — a botanical specimen catalogue. Structure: caption cards with a
// ruled label band, a numbered index per card (CSS counter) and muted herbarium greens.
BGS.themeEngine.register({
  id: 'natural-field-guide',
  name: '自然图鉴',
  tier: 'makeover',
  layout: 'caption',
  kind: '标本卡',
  description: '米白标本纸 + 细线标签栏，每张图自动编号，像植物志图版',
  swatch: ['#e9e4d3', '#4a5d3a'],
  css: `
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] {
  --bgs-radius-card: 2px;
  --bgs-radius-ctrl: 4px;
  --bgs-gap: 10px;
  --bgs-thumb-ratio: 4 / 3;
  --bgs-title-h: 40px;
  font-family: "Noto Serif SC", "Songti SC", Georgia, serif;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"][data-bgs-mode="light"] {
  --bgs-surface: #ece7d8;
  --bgs-header: #f3efe2;
  --bgs-ink: #33402c;
  --bgs-muted: #77826a;
  --bgs-accent: #4a5d3a;
  --bgs-solid-ink: #f7f4ea;
  --bgs-card: #f6f3e8;
  --bgs-card-solid: #f8f5ec;
  --bgs-recessed: rgba(51, 64, 44, 0.07);
  --bgs-pill: rgba(51, 64, 44, 0.06);
  --bgs-pill-hover: rgba(51, 64, 44, 0.13);
  --bgs-line: rgba(51, 64, 44, 0.22);
  --bgs-line-strong: rgba(51, 64, 44, 0.45);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"][data-bgs-mode="dark"] {
  --bgs-surface: #191c16;
  --bgs-header: #1e221a;
  --bgs-ink: #e3e6d6;
  --bgs-muted: #97a184;
  --bgs-accent: #a8bb8c;
  --bgs-solid-ink: #191c16;
  --bgs-card: #23271d;
  --bgs-card-solid: #262a20;
  --bgs-recessed: rgba(227, 230, 214, 0.06);
  --bgs-pill: rgba(227, 230, 214, 0.07);
  --bgs-pill-hover: rgba(227, 230, 214, 0.14);
  --bgs-line: rgba(227, 230, 214, 0.2);
  --bgs-line-strong: rgba(227, 230, 214, 0.4);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] #bg_menu_content,
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] #bg_custom_content {
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)) !important;
  gap: 10px;
  counter-reset: bgs-specimen;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] .bg_example {
  counter-increment: bgs-specimen;
  outline: 1px solid var(--bgs-line);
  background: var(--bgs-card-solid);
  border-radius: 2px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] .bg_example .thumbnail-clipper {
  border-radius: 1px 1px 0 0;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] .bg_example .BGSampleTitle {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 2px;
  font-size: 11px;
  font-weight: 600;
  color: var(--bgs-ink);
  padding: 5px 8px 6px;
  border-top: 1px solid var(--bgs-line);
  border-radius: 0;
}

/* Specimen index appended to every label */
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] .bg_example .BGSampleTitle::after {
  content: "No. " counter(bgs-specimen, decimal-leading-zero);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 8.5px;
  letter-spacing: 0.08em;
  opacity: 0.55;
  font-weight: 400;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] .bg_example.selected-background {
  outline: 2px solid var(--bgs-accent);
  outline-offset: 1px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] .bg_example.selected-background::before {
  background: var(--bgs-accent);
  border-radius: 2px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] .bgs-bound-badge {
  background: var(--bgs-accent);
  color: var(--bgs-solid-ink);
  border-color: transparent;
  border-radius: 2px;
  font-family: inherit;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] #bg_tabs .bg_tabs_list .bg_tab_button {
  border-radius: 2px;
  background: transparent;
  border: 1px solid var(--bgs-line);
  min-width: 68px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active {
  background: var(--bgs-accent);
  border-color: transparent;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] .bg_folder_tile {
  border-radius: 2px;
  background: var(--bgs-card);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] .bg_folder_tile_overlay {
  border-radius: 0 0 2px 2px;
  font-family: inherit;
}
`,
});
