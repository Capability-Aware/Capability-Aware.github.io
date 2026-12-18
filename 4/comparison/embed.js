// The comparison also works as a standalone page. In the paper, let the parent
// scroll the full gallery, including open details and mobile reflow.
if (window.frameElement?.id === 'comparison-frame') {
  const frame = window.frameElement;
  document.documentElement.style.overflow = 'hidden';
  const mast = document.querySelector('.mast');
  const full = document.createElement('a');
  full.href = './';
  full.target = '_blank';
  full.rel = 'noopener';
  full.textContent = '单独打开 ↗';
  mast.querySelector('.brand').remove();
  mast.querySelector('nav').append(full);
  document.body.classList.add('embedded');
  const updateHeight = () => {
    const height = Math.ceil(document.body.getBoundingClientRect().height);
    if (height > 0 && frame.style.height !== height + 'px') frame.style.height = height + 'px';
  };
  new ResizeObserver(updateHeight).observe(document.body);
  updateHeight();
  // Do not leave the parent at a stale scroll position when the frame has no
  // scroll range of its own. Trial permalinks still open in a standalone tab.
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]:not([target])');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const id = link.hash.slice(1);
    const section = document.getElementById(id);
    if (!section) return;
    event.preventDefault();
    if (id === 'index') document.getElementById('matrix').open = true;
    (id === 'top' ? frame.parentElement : section).scrollIntoView({block:'start'});
  });
}
