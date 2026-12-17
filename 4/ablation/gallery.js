(() => {
  'use strict';
  const data = window.footholdClips;
  if (!data) return;
  const link = new URL(location.href).searchParams.get('clip');
  const find = (el, sel) => el.querySelector(sel);
  const button = (text, onClick, className = '') => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = className;
    btn.textContent = text;
    btn.addEventListener('click', onClick);
    return btn;
  };
  const clock = seconds => {
    const s = Math.floor(seconds);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
  const sections = {
    prediction: {
      start: 'nav3-c1-g',
      legend: [
        '<b>Three views.</b> Left uses geometry alone. Center removes body state from the learned predictor. Right shows the full system on its continuous run.',
        'All three share the same approach. The vertical line marks the point where their decisions can differ. Crosses mark stops. The simulation keeps running after a stop.',
        '<b>Scored separately.</b> In 12 matched five-step trials, full prediction passed 12, geometry alone 11, and prediction without body state 10. The matched trials use a common step selector for all three variants.'
      ]
    },
    memory: {
      start: 'h2-nav2-b2-c2-b2',
      legend: [
        '<b>Three views.</b> Left has no footprint history. Center recalls previous foot positions. Right remembers which contacts actually supported the robot.',
        '<b>Short withdrawal.</b> Both forms of memory allowed the next foot to move in all three trials. Without footprints, none did.',
        '<b>Backward return.</b> At C2 the robot reverses toward B2 without turning around. Only the load-bearing memory variant returned on all three courses.'
      ]
    },
    feedback: {
      start: 'h3-h1-moving',
      legend: [
        '<b>Three views.</b> Left ignores the support alarm. Center waits until the step ends. Right allows an immediate change of plan. The low-level controller stays active in every view.',
        '<b>Yielding surfaces.</b> Only immediate feedback sustained movement at both sites. Watch the right front foot after it first unloads.',
        '<b>Near-rigid controls.</b> All three variants passed at both sites after revision. The report also includes an earlier failure with immediate feedback.'
      ]
    }
  };

  function results(cols, rows, label) {
    const box = document.createElement('div');
    box.className = 'ab-table';
    const table = document.createElement('table');
    table.setAttribute('aria-label', label);
    const header = table.createTHead().insertRow();
    for (const c of cols) {
      const cell = document.createElement('th');
      cell.scope = 'col';
      cell.textContent = c;
      header.append(cell);
    }
    const body = table.createTBody();
    for (const row of rows) {
      const tr = body.insertRow();
      row.forEach((value, i) => {
        const cell = document.createElement(i === 0 ? 'th' : 'td');
        if (!i) cell.scope = 'row';
        cell.textContent = value;
        tr.append(cell);
      });
    }
    box.append(table);
    return box;
  }

  function clipUrl(key, anchor) {
    const u = new URL(location.href);
    u.search = '';
    u.searchParams.set('clip', key);
    u.hash = anchor;
    return u.href;
  }

  // Each panel owns an independent player. Load video data only on play or seek.
  function player(box, anchor, label) {
    box.innerHTML = `
      <video controls muted playsinline preload="none" width="1440" height="810"></video>
      <p class="ab-error" role="status" hidden>Playback was interrupted. Retry or open the MP4 directly.</p>
      <div class="ab-tools">
        <button type="button" class="ab-restart">Replay</button>
        <select aria-label="Playback speed">
          <option value="0.25">0.25×</option><option value="0.5">0.5×</option>
          <option value="1" selected>1× speed</option><option value="1.5">1.5×</option><option value="2">2×</option>
        </select>
        <button type="button" class="ab-loop" aria-pressed="false">Loop</button>
        <span class="ab-links"><a class="ab-link" target="_blank" rel="noopener">Clip link ↗</a><a class="ab-mp4" target="_blank" rel="noopener">MP4 ↗</a></span>
      </div>
      <div class="ab-events"></div>
      <div class="ab-readout"></div>`;
    const video = find(box, 'video');
    const events = find(box, '.ab-events');
    const speed = find(box, 'select');
    const error = find(box, '.ab-error');
    const loop = find(box, '.ab-loop');
    const readout = find(box, '.ab-readout');
    let pending = null;
    let points = [];
    function seek(at) {
      if (!video.readyState) {
        pending = at;
        if (video.error) video.load();
      } else video.currentTime = at;
      video.play().catch(e => {
        if (e.name !== 'AbortError') error.hidden = false;
      });
    }
    video.addEventListener('loadedmetadata', () => {
      if (pending !== null) video.currentTime = pending;
      pending = null;
    });
    video.addEventListener('error', () => {error.hidden = false;});
    video.addEventListener('playing', () => {error.hidden = true;});
    video.addEventListener('timeupdate', () => {
      const t = video.currentTime;
      points.forEach(([, at, lead, end], i) => {
        events.children[i + 1].classList.toggle('ab-active', t >= at - lead && t < end);
      });
    });
    speed.addEventListener('change', () => {
      video.defaultPlaybackRate = video.playbackRate = Number(speed.value);
    });
    loop.addEventListener('click', () => {
      video.loop = !video.loop;
      loop.setAttribute('aria-pressed', String(video.loop));
    });
    find(box, '.ab-restart').addEventListener('click', () => seek(0));
    return {
      video, readout,
      show(key, cues, title = label) {
        video.pause();
        pending = null;
        error.hidden = true;
        video.dataset.clip = key;
        video.setAttribute('aria-label', title);
        video.poster = 'ablation/posters/' + key + '.jpg';
        video.src = data.sources + key + '.mp4';
        find(box, '.ab-mp4').href = video.src;
        find(box, '.ab-link').href = clipUrl(key, anchor);
        points = [...cues].sort((a, b) => a[1] - b[1]);
        events.replaceChildren();
        events.hidden = !points.length;
        const hint = document.createElement('span');
        hint.textContent = 'Jump to';
        events.append(hint);
        for (const [what, at, lead, , style] of points) {
          const mark = button('', () => seek(Math.max(0, at - lead)), 'ab-' + style);
          const time = document.createElement('b');
          time.textContent = clock(at);
          mark.append(time, ' ' + what);
          mark.title = `Play from ${Math.max(0, at - lead).toFixed(2)} s · ${what} at ${at.toFixed(2)} s`;
          events.append(mark);
        }
      }
    };
  }

  function paragraph(text) {
    const el = document.createElement('p');
    el.textContent = text;
    return el;
  }

  function trials(panel, item) {
    const list = find(panel, '.ab-trials');
    list.replaceChildren();
    list.hidden = !item.stories.length;
    if (list.hidden) return;
    const headline = document.createElement('h4');
    headline.textContent = 'Matched trials with the same step selector';
    list.append(headline, paragraph('The right view here uses the full predictor in the same local planner as the other two. Only the first five seconds after the split count toward the scores.'));
    for (const story of item.stories) {
      const detail = document.createElement('details');
      detail.id = 'trial-' + story.number;
      const summary = document.createElement('summary');
      summary.innerHTML = `<strong>Trial ${story.number}</strong> <span>Split at ${(story.extendedTime ?? story.trialTime).toFixed(2)} s</span><span>${story.passCount} of 3 passed the 5 s test</span>`;
      const inner = document.createElement('div');
      inner.className = 'ab-trial';
      detail.append(summary, inner);
      list.append(detail);
      let play;
      function initialize() {
        if (play) return;
        const controls = document.createElement('div');
        controls.className = 'ab-choices';
        const stage = document.createElement('div');
        inner.append(controls, stage);
        play = player(stage, detail.id, 'Matched trial ' + story.number);
        const show = extended => {
          const base = extended ? story.extendedTime : story.trialTime;
          const diff = story.diff.map(([text, t]) => [text, base + t, .7, base + t + 1, 'change']);
          play.show(extended ? story.extended : story.trial, [...(extended ? story.long : story.short), ...diff]);
          summary.children[1].textContent = 'Split at ' + base.toFixed(2) + ' s';
          longer.setAttribute('aria-pressed', String(extended));
          shorter.setAttribute('aria-pressed', String(!extended));
          play.readout.replaceChildren();
          if (extended && story.equal) play.readout.append(paragraph(story.equal));
        };
        const longer = button('Extended comparison', () => show(true));
        const shorter = button('Original five-step trial', () => show(false));
        if (story.extended) controls.append(longer);
        controls.append(shorter);
        inner.append(results(['Predictor', 'First error (mm)', 'Qualified steps', 'Distinct feet', 'Progress (cm)'], story.rows, 'Trial ' + story.number),
          paragraph('A check mark requires five qualified placements and no stop for five seconds. Repeated use of one leg counts. ' + story.note));
        show(Boolean(story.extended && link !== story.trial));
      }
      detail.addEventListener('toggle', () => {
        if (detail.open) initialize();
        else if (play) play.video.pause();
      });
      if (link && [story.trial, story.extended].includes(link)) {
        detail.open = true;
        initialize();
      }
    }
  }

  function render(id, spec) {
    const panel = document.getElementById(id);
    const isPred = id === 'prediction';
    const clips = data[id];
    const stage = find(panel, '.ab-stage');
    stage.innerHTML = `<div class="ab-view"></div>
      <aside aria-label="Choose a recording">
        <div class="ab-select"></div>
        <div class="ab-caption"></div>
      </aside>`;
    const play = player(find(stage, '.ab-view'), id, id);
    const select = find(stage, '.ab-select');
    const guide = find(stage, '.ab-caption');
    guide.innerHTML = spec.legend.map(text => '<p>' + text + '</p>').join('');
    const initial = (link && clips.find(c => c.key === link || c.single === link ||
      c.stories?.some(s => s.trial === link || s.extended === link))) ||
      clips.find(c => c.key === spec.start) || clips[0];

    function draw(item, solo = false, keepFocus = false) {
      const oldFocus = keepFocus && document.activeElement?.dataset.path;
      const choice = solo ? item.single : item.key;
      const label = [item.nav, item.label, item.title].join('   ·   ');
      find(panel, '.ab-title').textContent = label;
      const title = [find(panel, 'h3').textContent, label, solo ? 'Full system' : 'Comparison'].join(' · ');
      play.show(choice, solo ? item.landmarks : item.events, title);
      play.readout.replaceChildren();
      if (isPred) {
        if (solo) {
          play.readout.append(paragraph('Full system only. This passage comes from the continuous run across the course.'));
        } else if (item.split !== undefined) {
          const scope = item.stories.length ? 'The matched comparisons below use a common step selector.'
            : 'This additional recording is outside the 12 scored trials.';
          const slow = item.landmarks.length ? 'The inset replays the full system’s contact and recovery. ' : '';
          const timing = `The views split at ${item.split.toFixed(2)} s. ${slow}${item.note} ${scope}`;
          play.readout.append(paragraph(timing.trim()));
        }
        trials(panel, item);
      } else {
        play.readout.append(results(item.cols, item.rows, label), paragraph(item.note));
      }

      select.replaceChildren();
      const visible = isPred ? clips.filter(c => c.nav === item.nav) : clips;
      if (isPred) {
        const nav = document.createElement('div');
        nav.className = 'ab-choices ab-courses';
        for (const name of ['Nav', 'Nav2', 'Nav3']) {
          const dest = clips.find(c => c.nav === name && c.order === item.order);
          const btn = button(name, () => draw(dest, false, true));
          btn.dataset.path = name;
          btn.setAttribute('aria-pressed', String(item.nav === name));
          nav.append(btn);
        }
        select.append(nav);
      }
      let lastGroup;
      for (const dest of visible) {
        const group = isPred ? (dest.order < 4 ? 'From S' : 'From B2') : dest.group;
        if (group !== lastGroup) {
          const h = document.createElement('h4');
          h.textContent = group;
          select.append(h);
          lastGroup = group;
        }
        const btn = button('', () => draw(dest, false, true), 'ab-row');
        btn.dataset.path = dest.key;
        btn.setAttribute('aria-pressed', String(item === dest && !solo));
        const name = isPred ? dest.label : dest.nav;
        const title = isPred ? dest.title : dest.label;
        btn.innerHTML = `<b>${name}</b><span>${title}</span><time>${clock(dest.seconds)}</time>`;
        select.append(btn);
      }
      if (isPred && item.key !== item.single) {
        const link = button(solo ? 'Back to all three views' : 'Watch the full system alone', () => draw(item, !solo, true), 'ab-alone');
        link.dataset.path = 'alone';
        select.append(link);
      }
      if (oldFocus) find(select, '[data-path="' + oldFocus + '"]')?.focus({preventScroll: true});
    }
    draw(initial, Boolean(isPred && link === initial.single));
  }
  for (const [id, spec] of Object.entries(sections)) render(id, spec);
  const directory = document.getElementById('ab-directory');
  for (const course of ['Nav', 'Nav2', 'Nav3']) {
    const group = document.createElement('div');
    const h = document.createElement('h4');
    h.textContent = course;
    group.append(h);
    for (const item of data.prediction.filter(c => c.nav === course)) {
      for (const story of item.stories) {
        const a = document.createElement('a');
        a.href = clipUrl(story.extended || story.trial, 'trial-' + story.number);
        a.textContent = item.label + '   ·   Trial ' + story.number;
        group.append(a);
      }
    }
    directory.append(group);
  }
  if (link && location.hash.startsWith('#trial-')) document.getElementById(location.hash.slice(1))?.scrollIntoView();
})();
