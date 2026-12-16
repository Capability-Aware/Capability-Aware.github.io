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

/* Both maps use the same samples. The expert line is recomputed in 12D before projection. */
(() => {
  const root = document.querySelector('#network');
  const data = window.policyComparison;
  if (!root || !data) return;
  const ui = id => root.querySelector('#n-' + id);
  const zh = root.dataset.lang === 'zh';
  const L = (en, cn) => zh ? cn : en;
  const source = ui('case'), phase = ui('phase'), basis = ui('basis'), frame = ui('frame');
  const labels = [L('Foot expert','足印专家'),L('Pose expert','姿态专家'),L('Joint RL','直接联合训练'),
    L('Student','蒸馏学生'),L('Pitch student','俯仰学生')];
  const colors = ['#00867a','#d87518','#52647a','#4241d8','#b73386'];
  const routeLabels = Object.fromEntries([...source.options].map(o => [o.value, o.text]));
  const median = a => {
    a.sort((x,y)=>x-y);
    return (a[(a.length-1)>>1] + a[a.length>>1])/2;
  };
  let history, models, samples, focus = -1, current = null, stats, pointPositions;
  let load='light';
  const group = ui('load');
  group.querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>{
    load=button.dataset.load;
    update();
  }));
  const plots = [ui('raw'), ui('line')];
  const two = v => v.toFixed(2) + '°';
  function summarize(list) {
    const mid = (i,j) => median(list.map(s=>s.points[i][j]));
    return models.map((_,i) => [mid(i,2),mid(i,3),mid(i,4),mid(i,5)]);
  }
  function numbers() {
    const s = current === null ? null : samples[current];
    const vals = s ? s.points.map(p => p.slice(2,6)) : stats;
    ui('time').textContent = s ? routeLabels[s.key] + ' · ' + s.time.toFixed(2) + ' s' :
      L('All samples · median','全部样本 · 中位数');
    ui('reset').disabled = !s;
    frame.setAttribute('aria-valuetext',ui('time').textContent);
    ui('stats').innerHTML = vals.map((row,i) => {
      if(i===1) return '';
      let value = two(row[3]), detail=L('RMS per joint','每关节均方根'), name=L('Expert separation','两位专家间距');
      if (i>1) {
        name = labels[i];
        value = row[0].toFixed(3);
        detail = L('Off the line ','偏离连线 ') + two(row[1]);
      }
      return '<div><span style="color:'+colors[i]+'">'+name+'</span><strong>'+value+'</strong><small>'+detail+'</small></div>';
    }).join('');
  }
  function update() {
    history = source.value.startsWith('field_');
    const d = data.sets[history?'history':'current'];
    models = d.models;
    labels[3] = history ? L('Height student','高度学生') : L('Student','蒸馏学生');
    const all = Object.entries(d.routes).flatMap(([key,v]) => source.value!=='current' && source.value!==key ? [] :
      v.frames.map((row,i)=>({key,time:row[0],phase:row[2],light:v.light?.[i],points:row.slice(3)})).filter(row=>phase.value==='all'||row.phase===phase.value));
    group.hidden = history || phase.value!=='walk';
    const low = all.filter(s=>s.light), supported=all.filter(s=>!s.light);
    const groups={both:all,light:low,support:supported};
    group.querySelectorAll('button').forEach(b=>{
      b.setAttribute('aria-pressed',String(load===b.dataset.load));
      b.querySelector('span').textContent = groups[b.dataset.load].length.toLocaleString('en-US');
    });
    samples = group.hidden ? all : groups[load];
    current = null;
    frame.max = samples.length - 1;
    frame.value = 0;
    stats = summarize(samples);
    ui('count').textContent = samples.length.toLocaleString('en-US') + L(' matched states',' 个配对时刻');
    ui('context').textContent = history ?
      L('Earlier hardware run. The height and pitch students are separate controllers. The current simulation student is absent.',
        '早期真机记录。高度学生和俯仰学生是两个不同的控制器，这里没有混入当前仿真学生。') :
      L('Across all six walks, joint RL stays nearer the foot expert. The student sits nearer the pose expert and adds a larger component outside the expert line.',
        '合看六趟行走，直接联合策略更接近足印专家，蒸馏学生偏向姿态专家，同时包含更大的、两位专家线性组合无法产生的分量。');
    if (!group.hidden) {
      const pos = rows => median(rows.map(s=>s.points[3][2])).toFixed(2);
      const a=pos(supported), b=pos(low);
      ui('context').textContent = L(
        'The student’s median position is '+a+' with all four feet loaded and '+b+' when at least one foot carries less than 12 N. The student shifts toward the foot expert, yet its joint targets still depart from a linear blend.',
        '四脚均至少承受 12 N 时，学生投影中位数为 '+a+'。有脚低于 12 N 时为 '+b+'，向足印专家靠近，仍有两者线性组合无法解释的关节动作。');
    } else if(!history) {
      ui('context').textContent = L('The reference points are the foot expert at 0 and the pose expert at 1. The distance above the line is measured in 12 dimensions.',
        '足印专家在 0，姿态专家在 1。偏离连线的距离直接在 12 维关节空间中计算。');
    }
    focus = -1;
    const legend = ui('legend');
    legend.innerHTML = models.map((_,i)=>'<button type="button" aria-pressed="false" style="--color:'+colors[i]+'"><i></i>'+labels[i]+'</button>').join('');
    Array.from(legend.children).forEach((b,i)=>b.addEventListener('click',()=>{
      focus = focus===i ? -1 : i;
      Array.from(legend.children).forEach((el,j)=>el.setAttribute('aria-pressed',String(j===focus)));
      render();
    }));
    numbers();
    render();
  }
  function marker(ctx,x,y,color,r) {
    ctx.beginPath();
    ctx.arc(x,y,r,0,2*Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 1.7; ctx.strokeStyle = 'white'; ctx.stroke();
  }
  function plot(canvas, line) {
    const w = Math.round(canvas.getBoundingClientRect().width), h = Math.round(canvas.getBoundingClientRect().height);
    if(w<50) return;
    const dpr = Math.min(devicePixelRatio || 1, 3);
    canvas.width = w*dpr; canvas.height = h*dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr,dpr);
    const left=36, right=w-13, top=25, bottom=h-39;
    const offset = line ? 2 : basis.value==='res' ? 6 : 0;
    const lowX = line ? -.35 : -60, highX = line ? 1.75 : 60;
    const lowY = line ? 0 : (offset===6 ? -60 : -70);
    const highY = line ? 18 : (offset===6 ? 60 : 80);
    const x = v => left+(right-left)*(v-lowX)/(highX-lowX);
    const y = v => bottom-(bottom-top)*(v-lowY)/(highY-lowY);
    const write = (label,cx,cy,align='center',color='#52677a',bold=false) => {
      ctx.font=(bold?'650 ':'')+(w<380?11:12)+'px system-ui,sans-serif';
      ctx.textAlign=align; ctx.fillStyle=color; ctx.fillText(label,cx,cy);
    };
    const stroke=(x1,y1,x2,y2,color='#dfe7ee',width=1) => {
      ctx.lineWidth=width; ctx.strokeStyle=color;
      ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
    };
    ctx.fillStyle='#f8fbfd'; ctx.fillRect(left,top,right-left,bottom-top);
    if(line) {
      ctx.fillStyle='#eef2ff'; ctx.fillRect(x(0),top,x(1)-x(0),bottom-top);
    }
    (line?[0,5,10,15]:[-60,-30,0,30,60]).forEach(v=>{
      write(v+'°',left-5,y(v)+4,'right');
      stroke(left,y(v),right,y(v),v===0?'#b3c5d3':'#dee8ee');
    });
    (line ? [0,.5,1,1.5] : [-50,-25,0,25,50]).forEach(v=>{
      write(v+(line?'':'°'),x(v),bottom+16);
      const expert = line && (v===0 || v===1);
      ctx.setLineDash(expert?[3,4]:[]);
      stroke(x(v),top,x(v),bottom,expert?colors[v]:'#dae5ee');
      ctx.setLineDash([]);
    });
    write(line ? L('Distance from expert line · RMS','距专家连线 · 均方根') : 'PC 2',left,15,'left');
    write(line ? L('Position along expert line','沿专家连线的位置') : 'PC 1',(left+right)*.5,h-5);
    if(line) {
      stroke(x(0),bottom,x(1),bottom,'#455772',2);
      for(const id of [0,1]) {
        write(id?L('Pose','姿态'):L('Feet','足印'),x(id)+6,top+15,'left',colors[id],true);
      }
    }
    const map = (p) => [x(p[offset]),y(p[offset+1])];
    const pos = samples.map(s=>s.points.map(map));
    pointPositions[line?1:0]=pos;
    // Interleave policies so the last policy cannot occlude an entire cloud.
    const alpha = Math.min(.57, .14*Math.sqrt(3000/samples.length));
    pos.forEach((row,j)=>{
      for(let z=0; z<models.length; z++) {
        const i=(z+j)%models.length;
        if(line && i<2) continue;
        const [px,py]=row[i];
        ctx.globalAlpha = (focus<0 ? alpha : i===focus ? Math.min(1,alpha*2.2) : alpha*.09)*(current===null ? 1:.33);
        ctx.fillStyle=colors[i];
        ctx.beginPath(); ctx.arc(px,py,focus===i?2.4:1.9,0,2*Math.PI);ctx.fill();
      }
    });
    ctx.globalAlpha=1;
    if(current!==null) {
      const q=pos[current];
      if (!line) stroke(...q[0],...q[1],'#49657a',2);
      else {
        ctx.setLineDash([4,3]);
        q.forEach(([px,py],i)=>{ if (i>1) stroke(px,bottom,px,py,colors[i],1.7); });
        ctx.setLineDash([]);
      }
      q.forEach(([px,py],i)=>marker(ctx,px,py,colors[i],5.6));
    } else if (line) {
      for(const i of [0,1]) marker(ctx,x(i),bottom,colors[i],5.5);
      // Ring at the componentwise medians for each policy.
      stats.slice(2).forEach(([t,r],i)=>{
        if(focus<0||focus===i+2) marker(ctx,x(t),y(r),colors[i+2],5.2);
      });
    }
  }
  function render() {
    pointPositions=[];
    const centered = basis.value==='res';
    const v = centered ? data.varianceResidual : data.variance;
    const pct = ((v[0]+v[1])*100).toFixed(1)+'%';
    ui('pca-note').textContent = centered ?
      L('Subtracting the expert midpoint at each state makes the two experts symmetric by construction. Two axes retain '+pct+' of variance.',
        '每拍减去两位专家的中点会让两者天然对称。前两轴保留 '+pct+' 方差。') :
      L('The same two axes capture '+pct+' of variation in the simulation targets. Select a policy above to highlight its responses.',
        '前两轴保留仿真关节目标 '+pct+' 的方差。点击上方图例可单独突出某个网络。');
    plots.forEach((canvas,i)=>plot(canvas,i===1));
  }
  function inspect(i) {current=i;frame.value=i??0;numbers();render();}
  plots.forEach((canvas,idx)=>canvas.addEventListener('click',e=>{
    const rect=canvas.getBoundingClientRect();
    let best=Infinity, selected=0;
    pointPositions[idx].forEach((row,i)=>row.forEach(([x,y],j)=>{
      if((idx===1&&j<2)||(focus>=0 && j!==focus && (!idx||focus>1))) return;
      const dist=(x-e.clientX+rect.left)**2+(y-e.clientY+rect.top)**2;
      if(dist<best) {selected=i;best=dist;}
    }));
    inspect(selected);
  }));
  [source,phase].forEach(el=>el.addEventListener('change',update));
  basis.addEventListener('change',render);
  frame.addEventListener('input',()=>inspect(+frame.value));
  ui('reset').addEventListener('click',()=>inspect(null));
  root.querySelector('.n-workbench').hidden=false;
  update();
  const observer=new ResizeObserver(render);
  plots.forEach(el=>observer.observe(el));
})();
