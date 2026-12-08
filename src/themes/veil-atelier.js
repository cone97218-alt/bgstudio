// Tier B: Veil Atelier — editorial gallery. Serif + mono, hairline architectural frames,
// letterboxed artwork with an inner keyline. Structure: overlay, small square-ish cards.
BGS.themeEngine.register({
  id: 'veil-atelier',
  name: '画报美术馆',
  tier: 'makeover',
  layout: 'overlay',
  kind: '画册',
  description: '衬线标题 + 等宽小标 + 极细双框，像一本展厅画册',
  swatch: ['#141416', '#e8e6e1'],
  css: `
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] {
  --bgs-radius-card: 3px;
  --bgs-radius-ctrl: 3px;
  --bgs-gap: 11px;
  font-family: "Georgia", "Noto Serif SC", "Songti SC", serif;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"][data-bgs-mode="dark"] {
  --bgs-surface: #121214;
  --bgs-header: #17171a;
  --bgs-ink: #f0efec;
  --bgs-muted: rgba(240, 239, 236, 0.55);
  --bgs-accent: #e8e6e1;
  --bgs-solid-ink: #121214;
  --bgs-card: #191919;
  --bgs-card-solid: #1a1a1d;
  --bgs-recessed: rgba(255, 255, 255, 0.045);
  --bgs-pill: transparent;
  --bgs-pill-hover: rgba(255, 255, 255, 0.07);
  --bgs-line: rgba(255, 255, 255, 0.13);
  --bgs-line-strong: rgba(255, 255, 255, 0.3);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"][data-bgs-mode="light"] {
  --bgs-surface: #f4f2ee;
  --bgs-header: #faf8f4;
  --bgs-ink: #1a1917;
  --bgs-muted: rgba(26, 25, 23, 0.55);
  --bgs-accent: #1a1917;
  --bgs-solid-ink: #ffffff;
  --bgs-card: #eae7e1;
  --bgs-card-solid: #ffffff;
  --bgs-recessed: rgba(26, 25, 23, 0.05);
  --bgs-pill: transparent;
  --bgs-pill-hover: rgba(26, 25, 23, 0.06);
  --bgs-line: rgba(26, 25, 23, 0.16);
  --bgs-line-strong: rgba(26, 25, 23, 0.4);
}

/* Tab strip reads like gallery signage */
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] #bg_tabs .bg_tabs_list .bg_tab_button {
  border-radius: 2px;
  background: transparent;
  border: none;
  border-bottom: 1px solid transparent;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] #bg_tabs .bg_tabs_list .bg_tab_button a {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active {
  background: transparent;
  border-bottom: 1px solid var(--bgs-ink);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active a {
  color: var(--bgs-ink);
}

/* Double frame: outer hairline + inner keyline */
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] .bg_example {
  padding: 0;
  outline: 1px solid var(--bgs-line);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] .bg_example::after {
  content: "";
  position: absolute;
  inset: 5px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 1px;
  pointer-events: none;
  z-index: 2;
  mix-blend-mode: difference;
  opacity: 0.55;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] .bg_example .BGSampleTitle {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 9.5px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  padding: 16px 8px 6px;
  background: linear-gradient(180deg, transparent 0%, rgba(10, 10, 12, 0.8) 100%);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] .bgs-bound-badge {
  border-radius: 1px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 9px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

/* Folder tiles stay flat and quiet */
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] .bg_folder_tile {
  border-radius: 2px;
  background: var(--bgs-card);
}
`,
});
