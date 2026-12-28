const sceneKey = 'yoizuki:reader:scene';
const fictionDefaults = { size: 0, leading: 19, font: 'song', width: 'standard', blur: 3, theme: 'dusk', scene: 'fade', notes: 'auto' };

function loadSettings(key: string, defaults: typeof fictionDefaults) {
  const prefs = { ...defaults };
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? '{}');
    if (['auto','open','closed'].includes(stored.notes)) prefs.notes = stored.notes;
    if (['fade','full','off'].includes(stored.scene)) prefs.scene = stored.scene;
    if (['dusk', 'sea', 'ink', 'pine'].includes(stored.theme)) prefs.theme = stored.theme;
    if (Number.isInteger(stored.size) && stored.size >= 14 && stored.size <= 32) prefs.size = stored.size;
    if (Number.isInteger(stored.leading) && stored.leading >= 15 && stored.leading <= 25) prefs.leading = stored.leading;
    if (['song','hei','kai'].includes(stored.font)) prefs.font = stored.font;
    if (['narrow','standard','wide'].includes(stored.width)) prefs.width = stored.width;
    if (Number.isInteger(stored.blur) && stored.blur >= 0 && stored.blur <= 12) prefs.blur = stored.blur;
    else if (stored.soft === false) prefs.blur = 0;
  } catch { /* 存储不可用时采用默认排版 */ }
  return prefs;
}

export function setupReadingSettings(story: HTMLElement, dialog: HTMLDialogElement) {
  const reader = story.closest<HTMLElement>('.fiction, .reader')!;
  const article = reader.classList.contains('reader');
  const academic = article && !reader.hasAttribute('data-dome');
  const key = academic ? 'yoizuki:academic:layout' : article ? 'yoizuki:magazine:layout' : 'yoizuki:reader:layout';
  const defaults = article ? { ...fictionDefaults, blur: 0, theme: 'sea' } : fictionDefaults;
  if (academic) dialog.querySelector('#scene-label')!.textContent = '书房';
  const scene = dialog.querySelector<HTMLButtonElement>('#scene-mode');
  const blur = dialog.querySelector<HTMLInputElement>('#room-blur')!;
  const value = dialog.querySelector<HTMLOutputElement>('#blur-value')!;
  const prefs = loadSettings(key, defaults);
  const steppers = [...dialog.querySelectorAll<HTMLElement>('[data-stepper]')];
  const choices = [...dialog.querySelectorAll<HTMLElement>('[data-choice]')];
  const themes = dialog.querySelectorAll<HTMLButtonElement>('button[data-theme]');
  let noteMode: string | undefined;

  function applyTheme() {
    reader.dataset.theme = prefs.theme;
    for (const button of themes) {
      button.setAttribute('aria-pressed', String(button.dataset.theme === prefs.theme));
    }
  }
  for (const button of themes) {
    button.onclick = () => {
      prefs.theme = button.dataset.theme!;
      applyTheme();
      persist();
    };
  }

  function setScene(on: boolean) {
    reader.classList.toggle('plain', !on);
    scene?.setAttribute('aria-checked', String(on));
    blur.disabled = !on;
  }
  if (scene) {
    try { setScene(localStorage.getItem(sceneKey) !== 'off'); } catch { setScene(true); }
    scene.onclick = () => {
      setScene(blur.disabled);
      try { localStorage.setItem(sceneKey, blur.disabled ? 'off' : 'on'); } catch { /* 仅当页 */ }
    };
  }
  function previewBlur() {
    reader.style.setProperty('--room-blur', prefs.blur + 'px');
    value.value = prefs.blur ? prefs.blur + ' px' : '清晰';
    blur.setAttribute('aria-valuetext', value.value);
  }
  blur.oninput = () => {
    prefs.blur = blur.valueAsNumber;
    previewBlur();
  };
  blur.onchange = persist;

  function render() {
    applyTheme();
    if (article) {
      reader.dataset.background = prefs.scene;
      blur.disabled = prefs.scene === 'off';
    }
    if (academic && noteMode !== prefs.notes) {
      const expanded = prefs.notes === 'open' || (prefs.notes === 'auto' && matchMedia('(min-width: 78rem)').matches);
      for (const note of story.querySelectorAll<HTMLDetailsElement>('.annotated .sidenote')) note.open = expanded;
      noteMode = prefs.notes;
    }
    reader.dataset.width = prefs.width;
    blur.valueAsNumber = prefs.blur;
    previewBlur();
    story.style.setProperty('--reader-size', prefs.size ? prefs.size + 'px' : '');
    story.style.setProperty('--reader-leading', String(prefs.leading / 10));
    story.style.setProperty('--reader-font', prefs.font === 'song' ? '' : 'var(--' + prefs.font + ')');
    for (const group of choices) {
      const value = prefs[group.dataset.choice as 'font' | 'width' | 'scene' | 'notes'];
      for (const button of group.querySelectorAll('button')) {
        button.setAttribute('aria-pressed', String(button.value === value));
      }
    }
    for (const group of steppers) {
      const size = group.dataset.stepper === 'size';
      const n = size ? prefs.size || Math.round(parseFloat(getComputedStyle(story).fontSize)) : prefs.leading;
      group.querySelector('output')!.value = size ? n + ' px' : (n / 10).toFixed(1) + ' 倍';
      group.querySelectorAll('button').forEach((button, i) => {
        button.disabled = i ? n >= (size ? 32 : 25) : n <= (size ? 14 : 15);
        button.onclick = () => {
          prefs[size ? 'size' : 'leading'] = n + (i ? 1 : -1);
          apply();
        };
      });
    }
  }

  function apply() {
    // 保留视口上沿的段落和段内相对位置，避免字体变化后跳到另一段。
    const block = [...story.children].find(el => el.getBoundingClientRect().bottom > 0);
    const rect = block?.getBoundingClientRect();
    const atEnd = scrollY > 0 && story.getBoundingClientRect().bottom <= innerHeight + 1;
    render();
    if (atEnd) story.scrollIntoView({block: 'end'});
    else if (block && rect && rect.top <= 0 && rect.height) {
      const next = block.getBoundingClientRect();
      scrollBy(0, next.top - rect.top * next.height / rect.height);
    }
    story.dispatchEvent(new Event('reader-layout'));
    persist();
  }

  function persist() {
    try { localStorage.setItem(key, JSON.stringify(prefs)); } catch { /* 当页仍可使用 */ }
  }

  for (const group of choices) {
    for (const button of group.querySelectorAll('button')) {
      button.onclick = () => {
        if (group.dataset.choice === 'notes') noteMode = undefined;
        prefs[group.dataset.choice as 'font' | 'width' | 'scene' | 'notes'] = button.value;
        apply();
      };
    }
  }
  dialog.querySelector<HTMLButtonElement>('#reset-settings')!.onclick = () => {
    Object.assign(prefs, defaults);
    noteMode = undefined;
    apply();
  };
  dialog.querySelector<HTMLButtonElement>('#done-settings')!.onclick =
    dialog.querySelector<HTMLButtonElement>('#finish-settings')!.onclick = () => dialog.close();
  dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
  document.getElementById('open-settings')!.onclick = () => {
    render();
    dialog.showModal();
  };
  render();
}
