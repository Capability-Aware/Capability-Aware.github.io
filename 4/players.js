// Starting a video never changes the playback state of any other video.
for (const button of document.querySelectorAll('button[data-group]')) {
  const group = document.getElementById(button.dataset.group);
  const videos = Array.from(group.querySelectorAll('video'));
  if (!videos.length) continue;
  const allPlaying = () => videos.every(video => !video.paused && !video.ended);
  const update = () => {
    const playing = allPlaying();
    button.textContent = playing ? button.dataset.pause : button.dataset.play;
    button.classList.toggle('playing', playing);
  };
  for (const video of videos) {
    for (const event of ['play', 'pause', 'ended', 'error']) video.addEventListener(event, update);
  }
  button.addEventListener('click', () => {
    const pause = allPlaying();
    for (const video of videos) {
      if (pause) video.pause();
      else if (video.paused) video.play().catch(update);
    }
    update();
  });
  update();
  button.hidden = false;
}

const views = document.querySelector('.views');
if (views) {
  views.hidden = false;
  for (const button of views.querySelectorAll('button')) {
    button.addEventListener('click', () => {
      for (const other of views.querySelectorAll('button')) {
        other.setAttribute('aria-pressed', String(other === button));
      }
      for (const link of document.querySelectorAll('a[data-map]')) {
        link.href = link.dataset.map + '.' + button.dataset.view + link.search;
        const image = link.querySelector('img');
        if (image) image.src = link.href;
      }
    });
  }
}

const resolution = document.querySelector('#resolution');
if (resolution) {
  const runs = document.querySelectorAll('video[data-full]');
  for (const video of runs) video.dataset.compact = video.getAttribute('src');

  function setResolution() {
    for (const video of runs) {
      const next = video.dataset[resolution.value];
      if (video.getAttribute('src') === next) continue;
      const playing = !video.paused;
      const position = video.ended ? 0 : video.currentTime;
      const rate = video.playbackRate;
      // A paused run needs its new frame. Keep untouched runs unloaded.
      video.preload = !playing && position > 0 ? 'metadata' : 'none';
      video.src = next;
      if (position > 0) video.currentTime = position;
      video.playbackRate = rate;
      if (playing) video.play().catch(() => {});
    }
  }
  resolution.parentElement.hidden = false;
  resolution.addEventListener('change', setResolution);
  setResolution();
}
