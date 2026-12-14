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
        link.href = link.dataset.map + '.' + button.dataset.view;
        const image = link.querySelector('img');
        if (image) image.src = link.href;
      }
    });
  }
}
