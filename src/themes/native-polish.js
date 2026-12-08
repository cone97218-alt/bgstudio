// Tier A: 原生微调 — Maximum respect for SillyTavern's native SmartTheme. Almost nothing changes.
BGS.themeEngine.register({
  id: 'native-polish',
  name: '原生微调',
  tier: 'native',
  layout: 'overlay',
  kind: '原生',
  description: '完全继承酒馆原生配色与布局，只把标题、悬停和选中做得更清晰一点',
  swatch: ['#64748b', '#cbd5e1'],
  css: `
#Backgrounds[data-bgs-ui="on"][data-bgs-theme="native-polish"] {
  --bgs-radius-card: 8px;
  --bgs-radius-ctrl: 6px;
  --bgs-gap: 5px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="native-polish"] .bg_example:hover {
  transform: translateY(-1px);
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="native-polish"] .bg_example .BGSampleTitle {
  font-weight: 600;
  padding-bottom: 4px;
}

#Backgrounds[data-bgs-ui="on"][data-bgs-theme="native-polish"] #bg_tabs .bg_tabs_list .bg_tab_button {
  background: var(--SmartThemeBlurTintColor);
}
`,
});
