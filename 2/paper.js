(() => {
  const film = document.querySelector('#film');
  const screen = document.querySelector('.screen');
  const cover = document.querySelector('.cover-play');
  const slow = document.querySelector('#slow');
  const captions = document.querySelector('#captions');
  const track = film.textTracks[0];
  const note = document.querySelector('#film-note');
  const chapters = [...document.querySelectorAll('[data-seek]')];
  const times = chapters.map(item => Number(item.dataset.seek));
  const notes = [
    'The top robot steps on individual targets. The bottom robot changes height, roll and pitch while standing. Both are simulations.',
    'Green carries the frozen base policy into the student. Blue supplies the target for learning a correction. The student adds the predicted correction to the base action.',
    'The white and blue robots show the same teacher at different times. Watch the supporting legs as the next pair moves forward.',
    'An early student follows footholds and changes height in separate trials. The blue robot previews the corresponding expert.',
    'The walking student at lower left receives the same commands as the teacher above. The blue replay previews the teacher by up to 2.52 seconds.'
  ];
  let chapter = 0;
  let priorRate = null;

  function finishReplay() {
    if (priorRate === null) return;
    const rate = priorRate;
    priorRate = null;
    if (film.playbackRate === 0.5) film.playbackRate = rate;
    slow.textContent = 'Replay method at 0.5×';
    slow.setAttribute('aria-pressed', 'false');
  }

  function updateChapter() {
    const t = film.currentTime;
    if (priorRate !== null && !film.seeking && (t < times[1] - 0.01 || t >= times[2])) finishReplay();
    const current = times.reduce((last, time, i) => t + 0.001 >= time ? i : last, 0);
    if (current === chapter) return;
    chapters[chapter].removeAttribute('aria-current');
    chapter = current;
    chapters[chapter].setAttribute('aria-current', 'true');
    note.textContent = notes[chapter];
  }

  function playAt(t, halfSpeed = false) {
    finishReplay();
    if (t !== null) film.currentTime = t;
    if (halfSpeed) {
      priorRate = film.playbackRate;
      slow.textContent = 'Resume normal speed';
      slow.setAttribute('aria-pressed', 'true');
      film.playbackRate = 0.5;
    }
    film.play().catch(() => {
      // Leave the native controls usable if the browser requires a gesture.
      cover.hidden = true;
      screen.classList.remove('has-cover');
    });
  }

  cover.hidden = false;
  screen.classList.add('has-cover');
  cover.addEventListener('click', () => playAt(null));
  film.addEventListener('play', () => {
    cover.hidden = true;
    screen.classList.remove('has-cover');
    note.textContent = notes[chapter];
  }, {once: true});
  for (const event of ['timeupdate', 'seeked', 'loadedmetadata']) {
    film.addEventListener(event, updateChapter);
  }
  film.addEventListener('ratechange', () => {
    if (film.playbackRate !== 0.5) finishReplay();
  });
  chapters.forEach((button, i) => button.addEventListener('click', () => playAt(times[i])));
  slow.addEventListener('click', () => {
    if (priorRate !== null) finishReplay();
    else playAt(times[1], true);
  });
  if (track && location.protocol !== 'file:') {
    const reflect = () => captions.setAttribute('aria-pressed', String(track.mode === 'showing'));
    film.textTracks.addEventListener('change', reflect);
    captions.addEventListener('click', () => {
      track.mode = track.mode === 'showing' ? 'disabled' : 'showing';
      reflect();
    });
    reflect();
  } else captions.hidden = true;

  function openSection(t, halfSpeed = false) {
    document.querySelector('#project-video').scrollIntoView({block: 'start'});
    playAt(t, halfSpeed);
  }
  document.querySelector('#watch-walk').addEventListener('click', e => {
    e.preventDefault();
    openSection(times[4]);
  });
  function fromLink() {
    if (location.hash === '#learning') openSection(times[1], true);
    if (location.hash === '#walk') openSection(times[4]);
  }
  if (film.readyState) fromLink();
  else film.addEventListener('loadedmetadata', fromLink, {once: true});
  window.addEventListener('hashchange', fromLink);

  // Retain the original playback rate and keyboard navigation in the archive.
  for (const video of document.querySelectorAll('#panel-terrain video[data-playback-rate]')) {
    video.defaultPlaybackRate = video.playbackRate = Number(video.dataset.playbackRate);
    video.addEventListener('loadedmetadata', () => {
      video.playbackRate = video.defaultPlaybackRate;
    }, {once: true});
  }
  const tabs = [...document.querySelectorAll('.p2-tab')];
  const panels = [...document.querySelectorAll('.p2-result-panel')];
  function activate(tab) {
    tabs.forEach(item => {
      const active = tab === item;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-selected', String(active));
      item.tabIndex = active ? 0 : -1;
    });
    panels.forEach(panel => { panel.hidden = panel.id !== tab.getAttribute('aria-controls'); });
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activate(tab));
    tab.addEventListener('keydown', event => {
      const next = {
        ArrowRight: (index + 1) % tabs.length,
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        Home: 0, End: tabs.length - 1
      }[event.key];
      if (!Number.isInteger(next)) return;
      event.preventDefault();
      tabs[next].focus();
      activate(tabs[next]);
    });
  });
})();
