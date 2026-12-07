// Tier B Theme 1: Veil Atelier — Editorial Gallery Stage, Serif + Mono, Hairline Architectural Frame
BGS.themeEngine.register({
  id: 'veil-atelier',
  name: 'Veil Atelier',
  tier: 'makeover',
  description: '画报美术馆风格 · 衬线与等宽混排 · 极细描边与克制留白',
  swatch: ['#27272a', '#d4d4d8'],
  css: `
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] {
  --bgs-radius-card: 4px;
  --bgs-radius-ctrl: 4px;
  --bgs-gap: 10px;
  font-family: "Georgia", "Noto Serif SC", "Songti SC", serif;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"][data-bgs-mode="dark"] {
  --bgs-shell-bg: #131316;
  --bgs-header-bg: #17171b;
  --bgs-ink: #f1f0ee;
  --bgs-muted: rgba(241, 240, 238, 0.58);
  --bgs-accent: #f1f0ee;
  --bgs-solid-ink: #131316;
  --bgs-card: #1b1b20;
  --bgs-card-solid: #19191e;
  --bgs-recessed: rgba(255, 255, 255, 0.045);
  --bgs-pill: rgba(255, 255, 255, 0.06);
  --bgs-pill-hover: rgba(255, 255, 255, 0.13);
  --bgs-line: rgba(255, 255, 255, 0.1);
  --bgs-line-strong: rgba(255, 255, 255, 0.24);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"][data-bgs-mode="light"] {
  --bgs-shell-bg: #f6f4f0;
  --bgs-header-bg: #fbf9f6;
  --bgs-ink: #1a1918;
  --bgs-muted: rgba(26, 25, 24, 0.56);
  --bgs-accent: #1a1918;
  --bgs-solid-ink: #ffffff;
  --bgs-card: #ffffff;
  --bgs-card-solid: #faf8f4;
  --bgs-recessed: rgba(26, 25, 24, 0.045);
  --bgs-pill: rgba(26, 25, 24, 0.055);
  --bgs-pill-hover: rgba(26, 25, 24, 0.11);
  --bgs-line: rgba(26, 25, 24, 0.1);
  --bgs-line-strong: rgba(26, 25, 24, 0.25);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] .bgs-brand-title {
  letter-spacing: 0.06em;
  text-transform: uppercase;
  font-size: 13px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] .bgs-brand-tag {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  border-radius: 2px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] #bg_tabs .bg_tabs_list .bg_tab_button {
  border-radius: 2px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] .bg_example {
  outline: 1px solid var(--bgs-line);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] .bg_example .BGSampleTitle {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  letter-spacing: 0.03em;
  padding: 18px 9px 7px;
  background: linear-gradient(180deg, transparent 0%, rgba(12, 12, 14, 0.84) 100%);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] .bgs-bound-badge {
  border-radius: 2px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  letter-spacing: 0.03em;
}
`,
});
