// Tier B Theme 4: 纸感手账 (Paper Journal) — Warm Archival Paper, Polaroid Frame & Ink Serif
BGS.themeEngine.register({
  id: 'paper-journal',
  name: '纸感手账',
  tier: 'makeover',
  description: '温润米白纸张与拍立得相框装裱 · 复古印章色选中标识',
  swatch: ['#f5f0e6', '#8b5e3c'],
  css: `
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] {
  --bgs-radius-card: 6px;
  --bgs-radius-ctrl: 6px;
  --bgs-gap: 12px;
  font-family: "Noto Serif SC", "Songti SC", Georgia, serif;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"][data-bgs-mode="light"] {
  --bgs-shell-bg: #f5f0e6;
  --bgs-header-bg: #efe8da;
  --bgs-ink: #2c241b;
  --bgs-muted: #6f6254;
  --bgs-accent: #8b4c2e;
  --bgs-solid-ink: #fffaf3;
  --bgs-card: #fcfaf5;
  --bgs-card-solid: #f8f3e9;
  --bgs-recessed: rgba(44, 36, 27, 0.06);
  --bgs-pill: rgba(44, 36, 27, 0.07);
  --bgs-pill-hover: rgba(44, 36, 27, 0.13);
  --bgs-line: rgba(44, 36, 27, 0.14);
  --bgs-line-strong: rgba(44, 36, 27, 0.28);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"][data-bgs-mode="dark"] {
  --bgs-shell-bg: #1c1916;
  --bgs-header-bg: #221e1a;
  --bgs-ink: #ebe3d5;
  --bgs-muted: #a49887;
  --bgs-accent: #c98a5b;
  --bgs-solid-ink: #1c1916;
  --bgs-card: #26221d;
  --bgs-card-solid: #24201b;
  --bgs-recessed: rgba(235, 227, 213, 0.06);
  --bgs-pill: rgba(235, 227, 213, 0.08);
  --bgs-pill-hover: rgba(235, 227, 213, 0.14);
  --bgs-line: rgba(235, 227, 213, 0.14);
  --bgs-line-strong: rgba(235, 227, 213, 0.28);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] .bg_example {
  box-shadow: 0 3px 10px rgba(44, 36, 27, 0.12);
  border: 4px solid var(--bgs-card);
  box-sizing: border-box;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] .thumbnail-clipper {
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  border-radius: 3px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] .bgs-bound-badge {
  background: var(--bgs-accent);
  color: var(--bgs-solid-ink);
  border-radius: 3px;
}
`,
});
