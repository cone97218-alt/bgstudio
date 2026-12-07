// Tier B Theme 7: 哔咔图库 (Pica Comic) — Energetic Comic Gallery with Signature Pink Accent
BGS.themeEngine.register({
  id: 'pica-comic',
  name: '哔咔图库',
  tier: 'makeover',
  description: '二次元漫展画廊风 · 经典桃粉点缀与高对比深墨卡片',
  swatch: ['#ed5c8b', '#1c1820'],
  css: `
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="pica-comic"] {
  --bgs-radius-card: 10px;
  --bgs-radius-ctrl: 10px;
  --bgs-gap: 8px;
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="pica-comic"][data-bgs-mode="dark"] {
  --bgs-shell-bg: #17141a;
  --bgs-header-bg: #1f1a24;
  --bgs-ink: #f5eef3;
  --bgs-muted: #a99aa7;
  --bgs-accent: #ed5c8b;
  --bgs-solid-ink: #ffffff;
  --bgs-card: #241e29;
  --bgs-card-solid: #231d28;
  --bgs-recessed: rgba(255, 255, 255, 0.06);
  --bgs-pill: rgba(237, 92, 139, 0.14);
  --bgs-pill-hover: rgba(237, 92, 139, 0.26);
  --bgs-line: rgba(237, 92, 139, 0.18);
  --bgs-line-strong: rgba(237, 92, 139, 0.42);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="pica-comic"][data-bgs-mode="light"] {
  --bgs-shell-bg: #fdf7fa;
  --bgs-header-bg: #ffffff;
  --bgs-ink: #2b2128;
  --bgs-muted: #7b6674;
  --bgs-accent: #e04a7b;
  --bgs-solid-ink: #ffffff;
  --bgs-card: #ffffff;
  --bgs-card-solid: #ffffff;
  --bgs-recessed: #f6eaf0;
  --bgs-pill: #fce7f0;
  --bgs-pill-hover: #f9d4e4;
  --bgs-line: #f1d8e4;
  --bgs-line-strong: #e5acc5;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="pica-comic"] .bgs-bound-badge {
  background: var(--bgs-accent);
  color: #ffffff;
  border-color: rgba(255, 255, 255, 0.25);
}
`,
});
