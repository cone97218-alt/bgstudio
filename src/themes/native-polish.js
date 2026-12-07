// Tier A: Native Micro-Polish — Maximum respect for SillyTavern's native SmartTheme & layout
BGS.themeEngine.register({
  id: 'native-polish',
  name: '原生微调',
  tier: 'native',
  description: '最大程度尊重酒馆原生样式与 SmartTheme 配色，仅优化排版、清晰标题与选中质感',
  swatch: ['#64748b', '#cbd5e1'],
  css: `
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="native-polish"] {
  --bgs-shell-bg: var(--SmartThemeBlurTintColor);
  --bgs-header-bg: var(--SmartThemeBlurTintColor);
  --bgs-ink: var(--SmartThemeBodyColor);
  --bgs-muted: var(--SmartThemeEmColor, var(--SmartThemeBodyColor));
  --bgs-accent: var(--SmartThemeQuoteColor);
  --bgs-solid-ink: #ffffff;
  --bgs-card: var(--SmartThemeBlurTintColor);
  --bgs-card-solid: rgb(from var(--SmartThemeChatTintColor) r g b / 0.96);
  --bgs-recessed: rgba(0, 0, 0, 0.16);
  --bgs-pill: rgba(128, 128, 128, 0.14);
  --bgs-pill-hover: rgba(128, 128, 128, 0.24);
  --bgs-line: var(--SmartThemeBorderColor);
  --bgs-line-strong: var(--SmartThemeBorderColor);
  --bgs-radius-card: 8px;
  --bgs-radius-ctrl: 6px;
  --bgs-gap: 7px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="native-polish"] #bgs-studio-bar {
  padding: 4px 4px 6px;
  margin-bottom: 5px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="native-polish"] #bg_tabs .bg_tabs_list .bg_tab_button {
  border-radius: 6px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="native-polish"] .bg_example {
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.18);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="native-polish"] .bg_example:hover {
  transform: translateY(-1px);
}
`,
});
