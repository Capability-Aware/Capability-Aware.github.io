// Let viewers inspect the feet before playback. Keep native controls when JS is off.
(() => {
  const selector = '.task-clip video, .x-demo video, .x-watch video';
  const label = document.documentElement.lang.startsWith('zh') ? '播放 ' : 'Play ';
  for (const video of document.querySelectorAll(selector)) {
    if (video.parentElement.classList.contains('cb-poster') || !video.paused) continue;
    const box = document.createElement('div');
    box.className = 'cb-poster';
    const button = document.createElement('button');
    button.type = 'button';
    const title = video.getAttribute('aria-label') || video.closest('article')?.querySelector('h4')?.textContent || '';
    button.setAttribute('aria-label', label + title);
    video.before(box);
    box.append(video, button);
    const reveal = () => {
      const focused = document.activeElement === button;
      video.controls = true;
      button.remove();
      if (focused) video.focus({preventScroll: true});
    };
    button.addEventListener('click', () => { video.play().catch(reveal); });
    video.addEventListener('play', reveal, {once: true});
    video.addEventListener('error', reveal, {once: true});
    video.controls = false;
  }
})();

(() => {
  const nav = document.querySelector('.x-nav');
  if (!nav) return;
  const choices = [...nav.querySelectorAll('a')];
  const panels = choices.map(link => document.querySelector(link.hash));
  function show(i, focus = false) {
    choices.forEach((link, j) => {
      const selected = j === i;
      link.setAttribute('aria-selected', String(selected));
      link.tabIndex = selected ? 0 : -1;
      panels[j].hidden = !selected;
      if (!selected) panels[j].querySelectorAll('video').forEach(v => v.pause());
    });
    if (focus) choices[i].focus({preventScroll: true});
  }
  nav.setAttribute('role', 'tablist');
  choices.forEach((link, i) => {
    link.setAttribute('role', 'tab');
    link.setAttribute('aria-controls', panels[i].id);
    panels[i].setAttribute('role', 'tabpanel');
    panels[i].setAttribute('aria-labelledby', link.id);
    link.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      show(i);
      if (location.hash !== link.hash) history.replaceState(null, '', link.hash);
    });
    link.addEventListener('keydown', e => {
      const to = {ArrowLeft: (i + choices.length - 1) % choices.length,
        ArrowRight: (i + 1) % choices.length, Home: 0, End: choices.length - 1}[e.key];
      if (Number.isInteger(to)) {
        e.preventDefault();
        choices[to].click();
        choices[to].focus();
      }
    });
  });
  function sync(initial) {
    const key = location.hash.slice(1);
    const node = document.getElementById(key);
    const i = panels.findIndex(p => node && p.contains(node));
    if (i >= 0) {
      show(i);
      requestAnimationFrame(() => node.scrollIntoView({block:'start'}));
    } else if (initial || key === 'capabilities') show(0);
    if (key === 'archive') document.getElementById('capabilities').scrollIntoView();
  }
  sync(true);
  window.addEventListener('hashchange', () => sync(false));
  document.querySelectorAll('.x-watch').forEach(block => {
    const player = block.querySelector('video');
    const buttons = [...block.querySelectorAll('button[data-time]')];
    block.querySelector('.x-cues').hidden = false;
    buttons.forEach(button => button.addEventListener('click', () => {
      player.currentTime = Number(button.dataset.time);
      player.play().catch(() => { player.controls = true; });
    }));
    function highlight() {
      const current = buttons.filter(b => player.currentTime >= Number(b.dataset.time)).pop();
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b === current)));
    }
    player.addEventListener('timeupdate', highlight);
    highlight();
  });
})();
