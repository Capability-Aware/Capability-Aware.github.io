for (const video of document.querySelectorAll('video')) {
  const jumps = video.closest('section').querySelectorAll('button[data-t]');
  video.addEventListener('timeupdate', () => {
    const current = Array.from(jumps).filter(b => Number(b.dataset.t) <= video.currentTime + .001).pop();
    for (const b of jumps) {
      if (b === current) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    }
  });
  for (const b of jumps) b.addEventListener('click', () => {
    video.currentTime = Number(b.dataset.t);
    video.play().catch(() => {});
  });
}
