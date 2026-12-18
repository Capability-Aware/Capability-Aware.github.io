const checkpoints={"forward": [["Start", 0], ["B1 Stones", 10.116], ["B2 Stones", 22.182], ["C Split stairs", 33.668], ["D Variable-spacing beams", 59.588], ["Finish", 71.82]], "reverse": [["Start", 0], ["D Variable-spacing beams", 10.038], ["C Split stairs", 23.624], ["B2 Stones", 36.192], ["B1 Stones", 50.064], ["Finish", 59.756]]};

// Keep a separate player for every selected route or contact close-up.
const template = document.querySelector('#replay');
for (const link of document.querySelectorAll('a[data-title]')) {
  let replay;
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (!replay) {
      const section = link.closest('section');
      let group = section.querySelector('.replays');
      if (!group) {
        group = document.createElement('div');
        group.className = 'replays';
        section.append(group);
      }
      replay = template.content.firstElementChild.cloneNode(true);
      const player = replay.querySelector('video');
      replay.querySelector('.name').textContent = link.dataset.title;
      player.setAttribute('aria-label', link.dataset.title);
      replay.querySelector('a').href = player.src = link.href;
      const jump = replay.querySelector('.jump');
      const marks = checkpoints[link.dataset.key] || [];
      jump.hidden = !marks.length;
      for (const [label, t] of marks) {
        const button = document.createElement('button');
        button.textContent = label;
        button.title = t ? 'Play from 1.4 s before first load' : 'Play from the start';
        button.addEventListener('click', () => {
          player.currentTime = t;
          player.play().catch(() => {});
        });
        jump.append(button);
      }
      if (marks.length) player.addEventListener('timeupdate', () => {
        const index = marks.filter(([, time]) => time <= player.currentTime + .001).length - 1;
        Array.from(jump.children).forEach((button, i) => {
          if (index === i) button.setAttribute('aria-current', 'true');
          else button.removeAttribute('aria-current');
        });
      });
      replay.querySelector('.dlg button').addEventListener('click', () => {
        player.removeAttribute('src');
        player.load();
        replay.remove();
        replay = null;
        if (!group.children.length) group.remove();
        link.removeAttribute('aria-expanded');
        link.focus({preventScroll: true});
      });
      group.append(replay);
      link.setAttribute('aria-expanded', 'true');
    }
    replay.querySelector('video').play().catch(() => {});
    replay.scrollIntoView({block: 'nearest'});
  });
}
