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
      const clipped = nav.parentElement.getBoundingClientRect().top < -90;
      show(i);
      if (clipped) panels[i].scrollIntoView({block:'start', behavior:'instant'});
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
      const onCover = block.closest('#applications') && block.querySelector('.cb-poster > button');
      const current = onCover ? null : buttons.filter(b => player.currentTime >= Number(b.dataset.time)).pop();
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b === current)));
    }
    player.addEventListener('play', highlight);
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
  const colors = ['#008173','#d7710d','#415873','#4037dc','#ab2779'];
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
    centerPoints = models.map((_,i) => Array.from({length:10},(_,k) =>
      [0,1,6,7,8,9].includes(k) ? median(samples.map(row=>row.points[i][k])) : 0));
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
        'With a foot below 12 N, the student shifts toward the foot expert (median '+a+' → '+b+').',
        '有脚低于 12 N 时，学生更靠近足印专家（投影中位数 '+a+' → '+b+'）。');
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
  // Draw at the physical pixel size on HiDPI screens and supersample at
  // least twice on standard displays. Hit tests stay in CSS coordinates.
  function surface(canvas) {
    const {width:w,height:h}=canvas.getBoundingClientRect();
    if (w<50 || h<50) return null;
    const ratio=Math.max(2,Math.min(window.devicePixelRatio || 1,4));
    const width=Math.round(w*ratio), height=Math.round(h*ratio);
    if (canvas.width!==width || canvas.height!==height) {
      canvas.width=width;
      canvas.height=height;
    }
    const g=canvas.getContext('2d');
    g.setTransform(width/w,0,0,height/h,0,0);
    g.clearRect(0,0,w,h);
    return {w,h,g};
  }
  function pointStyle(w) {
    const radius=w<360 ? 1.5 : w<680 ? 1.85 : 2.2;
    const alpha=Math.max(.32,Math.min(.87,.62*Math.sqrt(875/samples.length)));
    return {radius,alpha};
  }
  function plot(canvas, line) {
    const surface2d=surface(canvas);
    if (!surface2d) return;
    const {w,h,g:ctx}=surface2d;
    const left=w<380?39:43, right=w-14, top=27, bottom=h-44;
    const offset = line ? 2 : basis.value==='res' ? 6 : 0;
    const lowX = line ? -.35 : -60, highX = line ? 1.75 : 60;
    const lowY = line ? 0 : (offset===6 ? -60 : -70);
    const highY = line ? 18 : (offset===6 ? 60 : 80);
    const x = v => left+(right-left)*(v-lowX)/(highX-lowX);
    const y = v => bottom-(bottom-top)*(v-lowY)/(highY-lowY);
    const write = (label,cx,cy,align='center',color='#314d63',bold=false) => {
      ctx.font=(bold?'700 ':'550 ')+(w<380?12:13)+'px system-ui,sans-serif';
      ctx.textAlign=align; ctx.fillStyle=color; ctx.fillText(label,Math.round(cx),Math.round(cy));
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
    const {radius,alpha}=pointStyle(w);
    pos.forEach((row,j)=>{
      for(let z=0; z<models.length; z++) {
        const i=(z+j)%models.length;
        if(line && i<2) continue;
        const [px,py]=row[i];
        ctx.globalAlpha = (focus<0 ? alpha : i===focus ? Math.min(1,alpha*2.2) : alpha*.09)*(current===null ? 1:.33);
        ctx.fillStyle=colors[i];
        ctx.beginPath(); ctx.arc(px,py,focus===i?radius+.55:radius,0,2*Math.PI);ctx.fill();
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
  // Rotate an orthographic view of the shared PCA coordinates. The metrics
  // alongside this plot still use the unprojected 12-dimensional joint targets.
  const camera = {yaw:-0.61, pitch:0.37, zoom:1};
  const home = {...camera};
  const cloud = plots[0], charts = ui('charts');
  const pointers = new Map();
  let volume = true, expanded = false, moved = false, drawId = 0;
  let centerPoints = [];
  function cloudView() {
    const surface3d=surface(cloud);
    if (!surface3d) return;
    const {w,h,g}=surface3d;
    const relative = basis.value==='res';
    const indices = relative ? [6,7,9] : [0,1,8];
    const radius = relative ? 45 : 60;
    const a = Math.cos(camera.yaw), b = Math.sin(camera.yaw);
    const c = Math.cos(camera.pitch), s = Math.sin(camera.pitch);
    const scale = camera.zoom*Math.min((h-42)/2.51,(w-28)/2.87)/radius;
    const project = (x,y,z) => {
      const depth = z*a-x*b;
      return [w/2+(x*a+z*b)*scale, h/2-7+(depth*s-y*c)*scale, depth*c+y*s];
    };
    const map = p => project(p[indices[0]],p[indices[1]],p[indices[2]]);
    const stroke = (p,q,color,width=1)=>{
      g.strokeStyle=color;g.lineWidth=width;
      g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke();
    };
    const r = radius;
    const floor = [project(-r,-r,-r),project(r,-r,-r),project(r,-r,r),project(-r,-r,r)];
    g.beginPath();
    floor.forEach(([x,y])=>g.lineTo(x,y));
    g.closePath();g.fillStyle='#e5eff5';g.fill();
    for (let i=-3;i<=3;i++) {
      const u=r*i/3;
      const edge=Math.abs(i)===3;
      const color = edge?'#bfd0dc':'#cfdfe9';
      stroke(project(-r,-r,u),project(r,-r,u),color);
      stroke(project(u,-r,-r),project(u,-r,r),color);
    }
    const axes = [[1,0,0],[0,1,0],[0,0,1]];
    const at = (axis,len)=>project(...axis.map(v=>v*len));
    const origin = project(0,0,0);
    axes.forEach(axis=>{
      g.setLineDash([3,4]);
      stroke(at(axis,-r),origin,'#adbfcd');
      g.setLineDash([]);
      stroke(origin,at(axis,r),'#92aaba',1.15);
    });
    const positions = samples.map(row=>row.points.map(map));
    pointPositions[0]=positions;
    const ordered=[];
    positions.forEach((row,k)=>row.forEach((p,i)=>ordered.push([p,i,k])));
    ordered.sort((l,r)=>l[0][2]-r[0][2]);
    const {alpha,radius:dot}=pointStyle(w);
    for (const [[x,y,z],i] of ordered) {
      const depth = Math.max(.78, Math.min(1.18, 1+z/(r*4)));
      g.globalAlpha = Math.min(1,alpha*(focus<0?1:focus===i?2.15:.085)*depth*(current===null?1:.32));
      g.fillStyle = colors[i];
      g.beginPath();g.arc(x,y,depth*dot*(focus===i?1.3:1),0,Math.PI*2);g.fill();
    }
    g.globalAlpha=1;
    const sel = current===null ? centerPoints.map(map) : positions[current];
    if (current!==null) {
      stroke(sel[0],sel[1],'#385671',2);
      g.setLineDash([3,3]);
      samples[current].points.forEach((q,i)=>{
        const foot=project(q[indices[0]],-r,q[indices[2]]);
        stroke(foot,sel[i],colors[i],1.2);
      });
      g.setLineDash([]);
    }
    sel.forEach(([x,y],i)=>{
      if (current!==null || focus<0 || focus===i) marker(g,x,y,colors[i],current===null?4.5:6);
    });
    // Labels follow the positive axes, with a light halo over dense points.
    g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
    g.font='700 '+(w<360?12:13)+'px system-ui,sans-serif';
    const labelsUsed=[];
    axes.forEach((axis,i)=>{
      const tip=at(axis,r), dx=tip[0]-origin[0], dy=tip[1]-origin[1];
      const len=Math.hypot(dx,dy);
      if(len<24) return;
      const x=tip[0]+dx/len*17, y=tip[1]+dy/len*15;
      if(x<17||y<9||x>w-17||y>h-10||labelsUsed.some(([u,v])=>Math.abs(u-x)<32&&Math.abs(v-y)<15)) return;
      labelsUsed.push([x,y]);
      g.lineWidth=4; g.strokeStyle='#f7fbfd';g.fillStyle='#203f54';
      g.strokeText('PC'+(i+1),x,y);g.fillText('PC'+(i+1),x,y);
    });
    const unit = relative?15:20, length=unit*scale;
    if (length<w*.32) {
      stroke([14,h-21],[14+length,h-21],'#4c6779',1.5);
      for (const x of [14,14+length]) stroke([x,h-24],[x,h-18],'#4c6779');
      g.textAlign='left';g.fillText(unit+'°',20+length,h-21);
    }
  }
  function redrawCamera() {
    if (!drawId) drawId=requestAnimationFrame(()=>{
      drawId=0;
      if (volume) cloudView();
    });
  }
  function orbit(dx,dy) {
    camera.yaw+=dx;
    camera.pitch=Math.max(-1.48,Math.min(1.48,camera.pitch+dy));
    redrawCamera();
  }
  function zoom(factor) {
    camera.zoom=Math.max(.58,Math.min(3.5,camera.zoom*factor));
    redrawCamera();
  }
  function restore() { Object.assign(camera,home);redrawCamera(); }
  ui('home').onclick=restore;
  ui('in').onclick=()=>zoom(1.22);
  ui('out').onclick=()=>zoom(1/1.22);
  function setVolume(enabled) {
    volume=enabled;
    ui('3d').setAttribute('aria-pressed',String(enabled));
    ui('2d').setAttribute('aria-pressed',String(!enabled));
    ui('camera').hidden=!enabled;
    cloud.classList.toggle('orbit',enabled);
    render();
  }
  ui('3d').onclick=()=>setVolume(true);
  ui('2d').onclick=()=>setVolume(false);
  function expand() {
    expanded=!expanded;
    charts.classList.toggle('is-expanded',expanded);
    ui('expand').setAttribute('aria-pressed',String(expanded));
    ui('expand').textContent=expanded?L('Collapse','收起'):L('Expand','展开');
    render();
  }
  ui('expand').onclick=expand;
  cloud.addEventListener('keydown',e=>{
    if(!volume || e.ctrlKey || e.metaKey || e.altKey) return;
    const f={ArrowLeft:()=>orbit(-.14,0),ArrowRight:()=>orbit(.14,0),
      ArrowUp:()=>orbit(0,.12),ArrowDown:()=>orbit(0,-.12),
      '+':()=>zoom(1.22),'=':()=>zoom(1.22),'-':()=>zoom(1/1.22),Home:restore,
      Escape:()=>expanded?expand():restore}[e.key];
    if(typeof f==='function'){ e.preventDefault();f(); }
  });
  cloud.addEventListener('pointerdown',e=>{
    if(!volume || (e.pointerType==='mouse' && e.button!==0)) return;
    if(!pointers.size) moved=false;
    cloud.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,[e.clientX,e.clientY]);
    if(pointers.size>1) moved=true;
  });
  cloud.addEventListener('pointermove',e=>{
    const old=pointers.get(e.pointerId);
    if(!volume||!old) return;
    const dx=e.clientX-old[0],dy=e.clientY-old[1];
    if(!moved && Math.hypot(dx,dy)<4) return;
    moved=true;
    if(pointers.size===1) orbit(dx*.009,dy*.009);
    else {
      const [,other]=[...pointers].find(([id])=>id!==e.pointerId);
      const before=Math.hypot(old[0]-other[0],old[1]-other[1]);
      if (before>6) zoom(Math.hypot(e.clientX-other[0],e.clientY-other[1])/before);
    }
    pointers.set(e.pointerId,[e.clientX,e.clientY]);
  });
  for (const end of ['pointerup','pointercancel','lostpointercapture']) {
    cloud.addEventListener(end,e=>pointers.delete(e.pointerId));
  }
  cloud.addEventListener('wheel',e=>{
    if(!volume || e.ctrlKey || e.metaKey) return;
    if (document.activeElement!==cloud) return;
    e.preventDefault();
    zoom(Math.exp(Math.max(-.3,Math.min(.3,-.002*e.deltaY))));
  },{passive:false});


  function render() {
    pointPositions=[];
    const centered = basis.value==='res';
    const variance = centered ? data.varianceResidual : data.variance;
    const pct = (variance.slice(0,volume?3:2).reduce((x,y)=>x+y,0)*100).toFixed(1)+'%';
    ui('pca-note').textContent = centered ?
      L('Centering on the expert midpoint makes the experts symmetric. Variance shown is '+pct+'.',
        '逐拍减去两位专家的中点会使专家天然对称。当前保留 '+pct+' 的方差。') :
      L((volume?'Three axes':'Two axes')+' capture '+pct+' of the variation across the six simulations.',
        (volume?'前三轴':'前两轴')+'保留六趟仿真关节目标 '+pct+' 的方差。');
    if (volume) cloudView(); else plot(cloud,false);
    plot(plots[1],true);
  }
  function inspect(i) {current=i;frame.value=i??0;numbers();render();}
  plots.forEach((canvas,idx)=>canvas.addEventListener('click',e=>{
    if(idx===0 && volume && moved) { moved=false; return; }
    const rect=canvas.getBoundingClientRect();
    let best=Infinity, selected=0;
    pointPositions[idx].forEach((row,i)=>row.forEach(([x,y],j)=>{
      if((idx===1&&j<2)||(focus>=0 && j!==focus && (!idx||focus>1))) return;
      const dist=(x-e.clientX+rect.left)**2+(y-e.clientY+rect.top)**2;
      if(dist<best) {selected=i;best=dist;}
    }));
    inspect(idx===0 && volume && best>256 ? null : selected);
  }));
  [source,phase].forEach(el=>el.addEventListener('change',update));
  basis.addEventListener('change',render);
  frame.addEventListener('input',()=>inspect(+frame.value));
  ui('reset').addEventListener('click',()=>inspect(null));
  root.querySelector('.n-workbench').hidden=false;
  cloud.classList.add('orbit');
  update();
  // Moving the window between monitors can change the pixel density
  // without changing the CSS layout.
  function observePixelRatio() {
    matchMedia('(resolution: '+devicePixelRatio+'dppx)').addEventListener('change',()=>{
      observePixelRatio();
      render();
    },{once:true});
  }
  observePixelRatio();
  const observer=new ResizeObserver(render);
  plots.forEach(el=>observer.observe(el));
})();
