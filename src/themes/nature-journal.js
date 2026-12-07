// Tier B Theme 6: 自然图鉴 (Nature Journal) — Botanical Sage & Parchment Specimen Gallery
BGS.themeEngine.register({
  id: 'nature-journal',
  name: '自然图鉴',
  tier: 'makeover',
  description: '植物志标本馆配色 · 鼠尾草绿与羊皮纸柔和层次',
  swatch: ['#4d7c5b', '#eef2eb'],
  css: `
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="nature-journal"] {
  --bgs-radius-card: 10px;
  --bgs-radius-ctrl: 8px;
  --bgs-gap: 9px;
  font-family: "Georgia", "Noto Serif SC", "PingFang SC", serif;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="nature-journal"][data-bgs-mode="light"] {
  --bgs-shell-bg: #eef2eb;
  --bgs-header-bg: #f6f8f4;
  --bgs-ink: #1f2d24;
  --bgs-muted: #52685a;
  --bgs-accent: #3d6b4c;
  --bgs-solid-ink: #ffffff;
  --bgs-card: #ffffff;
  --bgs-card-solid: #f6f8f4;
  --bgs-recessed: rgba(31, 45, 36, 0.06);
  --bgs-pill: rgba(61, 107, 76, 0.09);
  --bgs-pill-hover: rgba(61, 107, 76, 0.16);
  --bgs-line: rgba(31, 45, 36, 0.12);
  --bgs-line-strong: rgba(31, 45, 36, 0.26);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="nature-journal"][data-bgs-mode="dark"] {
  --bgs-shell-bg: #141a16;
  --bgs-header-bg: #19201c;
  --bgs-ink: #e4ece6;
  --bgs-muted: #8fa596;
  --bgs-accent: #68a47b;
  --bgs-solid-ink: #111914;
  --bgs-card: #1d2620;
  --bgs-card-solid: #1c241f;
  --bgs-recessed: rgba(228, 236, 230, 0.06);
  --bgs-pill: rgba(104, 164, 123, 0.14);
  --bgs-pill-hover: rgba(104, 164, 123, 0.24);
  --bgs-line: rgba(228, 236, 230, 0.12);
  --bgs-line-strong: rgba(228, 236, 230, 0.26);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="nature-journal"] .bgs-bound-badge {
  background: var(--bgs-accent);
  color: var(--bgs-solid-ink);
  border-color: transparent;
}
`,
});
