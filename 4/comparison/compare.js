'use strict';
const scope=document.getElementById('comparison-gallery') || document;
const prefix=scope===document?'':'cmp-';
const base=prefix?'comparison/':'';
const $=id=>document.getElementById(prefix+id), all=window.experiments;
const groups={
 posts:['Stepping stones','Segment starts'], beams:['Merging beams','Segment starts'],stairs:['Uneven stairs','Segment starts'],
 ramp:['Ramp approach','Five-step trials'],foot:['Stepping stones','Five-step trials'],step:['Uneven stairs','Five-step trials'],
 sink:['Hidden support failure','Local retry'],short:['Hidden support failure','Withdrawal'],feedback:['Hidden support failure','Execution feedback'],
 back:['Long retreat','Load-bearing memory'],whole:['Mixed terrain','Full course'],geometry:['Segments','Prediction ablation']
};
const byGroup=g=>all.filter(r=>r.group===g);
const map=['Nav','Nav2','Nav3'];
const lookup=key=>all.find(r=>r.key===key);
const format=seconds=>{
 const cs=Math.round(seconds*100);
 return Math.floor(cs/6000)+':'+(cs%6000/100).toFixed(2).padStart(5,'0');
};
const btn=(key,text,style='',g='')=>'<button class="'+style+'" data-key="'+key+'" data-category="'+g+'">'+text+'</button>';
const table=(id,head,body)=>{
 $(id).innerHTML='<thead><tr>'+head.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+body.map(([title,...row])=>
    '<tr class="'+(title==='Ours'?'ours':'')+'"><th scope="row">'+title+'</th>'+row.map(a=>'<td>'+(a||'<small>—</small>')+'</td>').join('')+'</tr>').join('')+'</tbody>';
};
function buildTables(){
 const approaches=[
  ['FDM + MPPI','FDM'],['TACOS / adapted','TACOS'],['TGI','TGI'],
  ['Geometric Foothold Planner','G'],['Local retry (Medeiros-inspired)','LocalRetry'],['Ours','ours']
 ];
 const columns=[['posts','foot'],['beams'],['stairs','step'],['ramp'],['sink'],['back'],['whole']];
 const cell=(id,g)=>{
  const entries=byGroup(g).filter(c=>!c.rigid).flatMap(c=>{
   const t=id==='ours'?c.tracks.at(-1):c.tracks.find(t=>t.method===id);
   return t?[{key:c.key,ok:t.ok}]:[];
  });
  if(!entries.length)return '';
  const label=['posts','stairs'].includes(g)?'Segment ':['foot','step'].includes(g)?'5 steps ':'';
  const preferred=['beams','stairs','step'].includes(g)?entries.find(r=>lookup(r.key).map==='Nav2'):null;
  return btn((preferred||entries[0]).key,label+entries.filter(r=>r.ok).length+'/'+entries.length,'',g);
 };
 table('matrixTable',['Method',...columns.map(col=>({beams:'Parallel / merging beams',stairs:'Regular / uneven stairs'}[col[0]]||groups[col[0]][0]))],approaches.map(([title,id])=>[title,...columns.map(col=>col.map(g=>cell(id,g)).join(''))]));
 const whole=byGroup('whole');
 const record=(arm,id)=>{
  const rows=whole.map(c=>[c,c.tracks.find(t=>t.method===id)]);
  const success=rows.filter(([,t])=>t.ok).length;
  const mean=rows.reduce((sum,[,t])=>sum+t.value,0)/rows.length;
  return [arm,...map.map(m=>rows.filter(([c])=>c.map===m).map(([c,t])=>btn(c.key,c.src+(t.ok?' reached G':' floor contact'),t.ok?'pass':'fail')).join('')),
    success+'/6',id==='FDM'?'Unscored':'0/6',id==='FDM'?'6/6':'0/6',mean.toFixed(3)+' m'];
 };
 table('wholeTable',['Method',...map,'Arrivals','Falls','Floor contacts','Net progress'],[
  record('FDM + MPPI','FDM'),['Geometric Foothold Planner',...map.map(m=>btn(byGroup('foot').find(r=>r.map===m).key,'Five-step trials only')),null,null,null,null],record('Ours','K300')]);
 const seg=['S_A','A_B1','B1_C1','C1_G','B2_C2','C2_D2','D2_G'];
 const internalRows=map.map(m=>{
  const get=(g,label)=>byGroup(g).filter(c=>c.map===m).map(c=>btn(c.key,typeof label==='string'?label:label(c))).join('');
  return [m,...seg.map(k=>btn('H1_'+m.toLowerCase()+'_'+k,k.replace('_',' → '))),get('short','Withdrawal'),get('back','Retreat'),get('feedback',c=>c.key.includes('near_rigid')?'Nearly rigid':'Yielding')];
 });
 table('internalTable',['Course','Start','Ramp','Beams','Stairs','Stepping stones','Approach','Finish','Short withdrawal','Long retreat','Feedback'],internalRows);
}

const {I,II,detail}=window.scores;
const cards=new Map();
const node=(tag,cls='',text='')=>{
 const n=document.createElement(tag);
 n.className=cls;n.textContent=text;return n;
};
const action=(text,cls,fn)=>{
 const b=node('button',cls,text);
 b.type='button';b.onclick=fn;return b;
};
const clock=t=>Math.floor(Math.round(t)/60)+':'+String(Math.round(t)%60).padStart(2,'0');
const isWindow=c=>['ramp','foot','step'].includes(c.group);
const isRoute=c=>['posts','beams','stairs'].includes(c.group);
const route=c=>c.src+' → '+c.dst;
const titleOf=c=>c.title.split(/\s{2,}/)[0];
const numberOf=c=>'#'+c.key.split('_').at(-1);
const geoNames=['Start platform','Ramp approach','Beams','Stairs to goal','Stepping stones','Final stepping stones','Goal platform'];
const routeNames=['S → A','A → B1','B1 → C1','C1 → G','B2 → C2','C2 → D2','D2 → G'];
const geometryName=c=>c.title==='B1 → C1'?(c.map==='Nav'?'Parallel beams':'Merging beams'):geoNames[routeNames.indexOf(c.title)];
const courses=[...byGroup('whole'),...byGroup('beams'),...byGroup('stairs'),...byGroup('posts')];
const windows=[...byGroup('ramp'),...byGroup('foot'),...byGroup('step')];
const boardDefinitions=[
 ['table-I',courses,'nav2_S_B1_C1'],
 ['table-II',windows,'P_nav3_S_445'],
 ['sink',[...byGroup('sink'),...byGroup('feedback')],'C_H0__moving_On'],
 ['memory',[...byGroup('back'),...byGroup('short')],'H2_nav2_B2_C2_B2'],
 ['geometry',byGroup('geometry'),'H1_nav3_C1_G']
];

function paperTable(id,data,targets){
 const el=$(id),[head,...body]=data;
 el.replaceChildren();
 const h=el.createTHead().insertRow();
 for(const col of head){
  const th=node('th','',col);th.scope='col';h.append(th);
 }
 const b=el.createTBody();
 body.forEach(([method,...cells],m)=>{
  const row=b.insertRow();if(method==='Ours')row.className='ours';
  const name=node('th','',method);name.scope='row';row.append(name);
  cells.forEach((value,i)=>{
   const td=row.insertCell(), key=targets[m][i];
   if(!key){td.textContent=value;return}
   const c=lookup(key);
   const button=node('button','',value);
   button.dataset.key=key;
   button.title='View example · '+c.map+' · '+c.title;
   button.setAttribute('aria-label',method+' '+head[i+1]+' '+value+', '+button.title);
   td.append(button);
  });
 });
}

function compactTable(el){
 const out=node('table','compact');
 out.setAttribute('aria-labelledby',el.getAttribute('aria-labelledby'));
 const fields=Array.from(el.rows[0].cells);
 const methods=Array.from(el.tBodies[0].rows);
 const row=out.createTHead().insertRow();row.append(node('th','','Metric'));
 for(const r of methods)row.append(node('th','',r.cells[0].textContent));
 const body=out.createTBody();
 for(let i=1;i<fields.length;i++){
  const tr=body.insertRow(), name=node('th','',fields[i].textContent);
  name.scope='row';tr.append(name);
  for(const r of methods)tr.append(r.cells[i].cloneNode(true));
 }
 el.after(out);
}
function renderTables(){
 // A cell links to a representative clip. Its value includes all trials.
 paperTable('systemTable',I,[
  ['nav_S','nav2_S_B1_C1','nav_B2_B2_C2','nav3_S_C1_G','nav2_S_B1_C1','nav3_B2_B2_C2'],
  [null,'nav3_S_B1_C1','nav2_B2_B2_C2','nav_S_C1_G','nav_S_C1_G','nav_S_C1_G'],
  ['nav2_B2','nav2_S_B1_C1','nav_B2_B2_C2','nav2_S_C1_G','nav3_B2_B2_C2','nav_S_C1_G']
 ]);
 paperTable('placementTable',II,[
  ['P_nav2_B2_47','P_nav_B2_157','P_nav2_S_149','P_nav3_S_445'],
  ['P_nav2_B2_47','P_nav3_B2_124','P_nav2_S_198','P_nav3_S_445']
 ]);
 for(const el of scope.querySelectorAll('.paper table'))compactTable(el);
 buildTables();
}

// Each section has an independent source, playback rate, loop and selected case.
function sidebar(sec,items,c,choose,id){
 const pick=sec.querySelector('.selection'),list=sec.querySelector('.list');
 const focused=sec.querySelector('aside :focus')?.dataset.slot;
 pick.replaceChildren();list.replaceChildren();
 const chooser=(name,options)=>{
  const bar=node('div','chooser');
  bar.role='group';bar.setAttribute('aria-label',name);
  for(const [text,active,next] of options){
   const b=action(text,'',()=>{if(!active)choose(next)});
   b.setAttribute('aria-pressed',String(active));
   b.dataset.slot=name+text;bar.append(b);
  }
  pick.append(bar);
 };
 const group=(label,meta)=>{
  const g=node('div','group',label);g.append(node('i'),node('small','',meta));list.append(g);
 };
 const row=(r,code,description)=>{
  const b=action('','choice',()=>choose(r));
  b.setAttribute('aria-pressed',String(c===r));b.dataset.file=r.key;b.dataset.slot=r.key;
  b.append(node('b','',code),node('span','description',description),node('span','dur',clock(r.duration)));
  list.append(b);
 };
 const local=items.filter(r=>r.map===c.map);
 if(id==='sink'){
  const rigid=r=>r.key.includes('near_rigid');
  chooser('Experiment',[['sink','Local retry'],['feedback','Execution feedback']].map(([group,label])=>
    [label,c.group===group,items.find(r=>r.group===group&&r.map===c.map&&rigid(r)===rigid(c))]));
  for(const flag of [false,true]){
   group(flag?'Nearly rigid':'Yielding','Same probe command');
   for(const n of ['Nav2','Nav3']){
    const r=items.find(r=>r.map===n&&r.group===c.group&&flag===rigid(r));
    row(r,n,n==='Nav2'?'H0 · Start panel':'H1 · Stepping stone');
   }
  }
 }else if(id==='memory'){
  for(const g of ['back','short']){
   group(g==='back'?'Long retreat':'Short withdrawal',g==='back'?'Back to B2':'Regain support');
   for(const r of byGroup(g))row(r,r.map,g==='back'?'B2 → C2 → B2':'H1 · Stepping stone');
  }
 }else{
  chooser('Course',map.map(n=>{
   const next=items.find(r=>r.map===n&&r.group===c.group&&r.src===c.src&&
                    (r.group!=='geometry'||c.title===r.title));
   return [n,c.map===n,next];
  }));
  if(id==='table-I'){
   group('Full course','FDM + MPPI, Ours');
   for(const r of local.filter(r=>r.group==='whole'))row(r,route(r),r.src==='S'?'Start platform':'Central platform');
   group('Segments','FDM + MPPI, TGI, Ours');
   for(const r of local.filter(isRoute))row(r,route(r),titleOf(r));
  }else if(id==='table-II'){
   for(const g of ['ramp','foot','step']){
    const subset=local.filter(r=>r.group===g);
    if(!subset.length)continue;
    group(titleOf(subset[0]),subset.length+(subset.length===1?' trial':' trials'));
    for(const r of subset){
     const score=detail[r.key].TACOS;
     const labels={'#149':'Localization loss','#198':'Command limit','#445':'Tilt limit','#124':'Only 3 steps issued',
                   '#127':'Localization loss','#157':'Withdrawal pending','#477':'Localization loss'};
     row(r,numberOf(r),score.passed?'Both passed':('TACOS · '+labels[numberOf(r)]));
    }
   }
  }else{
   for(const [i,title] of routeNames.entries()){
    if(i===0)group('From S','via B1, C1, D1');
    if(i===4)group('From B2','via C2, D2');
    const r=local.find(x=>x.title===title);
    row(r,title,geometryName(r));
   }
  }
 }
 if(focused){
  const found=[...sec.querySelectorAll('aside [data-slot]')].find(el=>el.dataset.slot===focused);
  found?.focus({preventScroll:true});
 }
}

function metricBox(sec,c){
 const area=sec.querySelector('.metrics'),tip=sec.querySelector('.tip'),d=detail[c.key];
 area.replaceChildren();tip.replaceChildren();
 let heading='Segment results',subtitle='',columns=[],rows=[],message='';
 const label=t=>t.method==='FDM'?'FDM + MPPI':t.method==='TACOS'?'TACOS RGB':t.title;
 if(c.group==='whole'||isRoute(c)){
  const whole=c.group==='whole';
  heading=whole?'Run results':'Segment results';subtitle=whole?'Full course':'Checkpoint';
  columns=['Method','Outcome',whole?'Net progress':'Early progress'];
  rows=c.tracks.map(t=>[label(t),t.ok?'Pass':t.hold!=null?'Floor contact':'Bypassed C2',
                         (whole?t.value:d[t.method].early).toFixed(3)+' m']);
  message=whole?'The robot starts lying down. A foot touching the floor ends scoring. Subsequent falls were not assessed.':
      'TGI targets the local checkpoint. FDM and our system target G. Early stops affect progress, so this measure cannot establish steady walking speed.';
  if(d.K300.nearest_m)message='Our robot came within '+d.K300.nearest_m.toFixed(3)+' m of C2, outside the 0.50 m radius. It missed this checkpoint and reached G on the full course.';
 }else if(isWindow(c)){
  heading='Five-step trial';subtitle='Table II';
  columns=['Method','Load','Steps','At 5 s'];
  rows=c.tracks.slice(1).map(t=>{
    const a=d[t.method];
    return [label(t),a.load?'Pass':'Fail',a.n+'/5',a.survived?'Active':'Stopped'];
  });
  message='From left to right, the videos show geometry only, TACOS RGB and our full predictor. First-contact error was '+d.TACOS.error.toFixed(2)+' mm for TACOS and '+d.FB.error.toFixed(2)+' mm for our method.';
 }else if(c.group==='sink'){
  columns=['Method','Recovery by 10 s','Net progress'];
  rows=c.tracks.map(t=>[t.title,t.ok?'Pass':'Fail',t.value.toFixed(3)+' m']);
  message='Orange marks the test surface. The inset replays the contact at 0.25× while the main view runs at normal speed.';
 }else if(c.group==='geometry'){
  message='The left view uses geometry alone. The middle view removes proprioception from the predictor. The right view shows our full method. These illustrations do not enter either main table.';
 }else{
  heading='Paired results';columns=d.columns;rows=d.rows;
  message=c.group==='back'?'At C2 the goal switches to B2. The robot backs up without turning. We measure the longest stable retreat and whether it reaches B2.':
    c.group==='short'?'Times start when the robot detects support failure. A dash means the robot did not reach that stage.':
     'All three feedback settings retain the same low-level safeguards. Scoring ends at a safety stop.';
 }
 if(rows.length){
  const line=node('div','cup'),wrap=node('div','scroll'),tbl=node('table');
  line.append(node('h4','',heading),node('span','small',subtitle));
  const tr=tbl.createTHead().insertRow();
  for(const name of columns)tr.append(node('th','',name));
  const body=tbl.createTBody();
  for(const values of rows){
   const tr=body.insertRow();
   for(const value of values){
    const bad=['Fail','Floor contact','Bypassed C2','Stopped'].includes(value);
    tr.append(node('td',bad?'bad':value==='Pass'?'ok':'',String(value)));
   }
  }
  wrap.append(tbl);area.append(line,wrap);
 }
 tip.textContent=message;
}


function eventList(c){
 const d=detail[c.key],events=[];
 const add=(at,label,type='',lead=.6)=>{
  if(Number.isFinite(at)&&at>=0&&at<=c.duration+.02)events.push({at,label,type,lead});
 };
 if(c.group==='whole'||isRoute(c)){
  if(c.anchor)add(c.anchor,'Walking begins','',.2);
  for(const t of c.tracks){
   const result=t.outcome.split('·').at(-1).trim();
   if(!t.ok&&t.hold==null){
    const full=lookup(c.map.toLowerCase()+'_B2');
    add(d.K300.nearest_s,'Ours · Closest to C2','sink',1.6);
    add(full.tracks.at(-1).time-t.offset,'Ours · Reached G','',2);
   }else{
    add(t.time,(t.method==='K300'?'Ours':t.method)+' · '+result,t.ok?'':'stop',t.ok?1.6:.55);
   }
  }
 }else if(isWindow(c)){
  add(c.anchor,'Handover','',.6);
  for(const [arm,name] of [['TACOS','TACOS'],['FB','Ours']]){
   if(d[arm].five)add(c.anchor+d[arm].fifth,name+' · Step 5 complete');
  }
  for(const t of c.tracks)if(t.hold!=null)add(t.hold/c.fps,(t.method==='G'?'Geometry':'TACOS')+' · Stop','stop');
 }else if(c.group==='sink'){
  add(c.anchor,'Surface loaded','sink',.35);
 }else if(c.group==='geometry'){
  add(d.split,'Methods diverge');
  for(const e of d.events)add(e.first_frame/25,e.panel+' sinks '+e.peak_mm.toFixed(1)+' mm','sink',.25);
  for(const m of d.markers)add(m.s,m.label,'stop',m.lead);
  for(const g of d.goals)add(g.s,g.label+' · Reached G','',1.6);
 }else{
  add(d.cut,{back:'Retreat from C2',short:'Alarm',feedback:'Surface loaded'}[c.group],c.group==='feedback'?'sink':'');
  for(const at of new Set(d.stops.filter(t=>t!=null))){
   const names=d.rows.filter((r,i)=>d.stops[i]===at).map(r=>r[0]);
   add(at,names.join(', ')+' · Stop','stop');
  }
 }
 return events.sort((a,b)=>a.at-b.at);
}

function player(id,items,initial){
 const sec=$(id);
 const firstPoster=sec.querySelector('.initial video')?.poster;
 sec.querySelector('.initial')?.remove();
 sec.append($('card').content.cloneNode(true));
 const find=s=>sec.querySelector(s);
 const video=find('video'),speed=find('select'),seek=find('.seek'),play=find('.play');
 const loop=find('.loop'),common=find('.common'),events=find('.events');
 let current,loopMode='',drag=false,resume=false,raf=0;
 function start(t){
  if(t!=null)video.currentTime=Math.max(0,Math.min(t,current.duration-.01));
  video.play().catch(err=>{if(err.name!=='AbortError')find('.warning').hidden=false});
 }
 function choose(c,autoplay=true){
  if(c===current&&autoplay){start(0);return}
  current=c;
  sec.dataset.current=c.key;
  video.pause();setLoop('');drag=false;
  sidebar(sec,items,c,choose,id);
  metricBox(sec,c);
  const title=c.map+' · '+c.title.trim().replace(/  +/g,' · ');
  find('h3').textContent=title;
  const arms=c.tracks.map(t=>t.title);
  if(c.group==='geometry')arms.push('Geometry only','No proprioception','Ours');
  find('.methods').textContent=arms.join(' / ');
  video.setAttribute('aria-label',title+' '+arms.join(' '));
  video.style.aspectRatio=c.fps===25?'16 / 9':c.cols===2?'1920 / 888':'1920 / 692';
  video.poster=(c.key===initial && firstPoster) || (base+c.poster+'?v=en2');
  video.src=base+'media/'+c.file.split('/').pop();
  video.onloadedmetadata=()=>{find('.warning').hidden=true};
  video.onerror=()=>{
   if(video.src===c.file){find('.warning').hidden=false;return}
   const where=video.currentTime;
   const resume=!video.paused || video.readyState===0;
   video.src=c.file;
   find('.save').href=c.file;
   if(resume)start(where);
  };
  video.defaultPlaybackRate=video.playbackRate=Number(speed.value);
  find('.url').href=base+'?v=en2#v-'+c.key;
  find('.mp4').href=base+'watch.html?v=en2&clip='+encodeURIComponent(c.key);
  find('.save').href=video.src;
  find('.note').textContent=c.note;
  find('.warning').hidden=true;
  find('.duration').textContent=format(c.duration);
  find('.time').textContent='0:00.00';
  seek.max=c.duration;seek.value=0;
  play.textContent='Play';
  common.hidden=!(c.common&&c.common<c.duration-.04);
  events.replaceChildren(node('span','label','Jump to'));
  for(const e of eventList(c)){
   const chip=action('','jump '+e.type,()=>{
    if(loopMode==='common'&&e.at>=c.common-.05)setLoop('');
    start(e.at-e.lead);
   });
   chip.dataset.at=e.at;
   chip.append(node('span','stamp',format(e.at)),node('span','',e.label));
   events.append(chip);
  }
  const singles=find('.singles');
  singles.replaceChildren();
  for(const t of c.tracks.filter(t=>t.tag)){
   if(!singles.childElementCount)singles.append(node('span','','Individual views'));
   const a=node('a','',t.title+' ↗');
   a.href=base+'watch.html?v=en2&clip='+encodeURIComponent(c.key)+'&track='+encodeURIComponent(t.tag);
   a.target='_blank';a.rel='noopener';singles.append(a);
  }
  for(const b of scope.querySelectorAll('.index button[data-key]')){
   if(items.some(r=>r.key===b.dataset.key))b.classList.toggle('chosen',b.dataset.key===c.key);
  }
  if(autoplay)start(0);
 }
 const toggle=()=>video.paused?start(video.ended?0:null):video.pause();
 function setLoop(mode){
  loopMode=mode;
  video.loop=mode==='all';
  loop.setAttribute('aria-pressed',String(mode==='all'));
  common.setAttribute('aria-pressed',String(mode==='common'));
 }
 function update(){
  if(drag)return;
  if(loopMode==='common'&&!video.paused&&!video.seeking&&video.currentTime>=current.common-.007){
   video.currentTime=Math.max(0,current.anchor-.35);
  }
  seek.value=video.currentTime;
  find('.time').textContent=format(video.currentTime);
  for(const e of events.querySelectorAll('button')){
   const dt=video.currentTime-Number(e.dataset.at);
   e.classList.toggle('running',dt>=0&&dt<.4);
  }
 }
 function animate(){
  update();
  if(!video.paused)raf=requestAnimationFrame(animate);
 }
 video.controls=false; // The custom controls are now available.
 const loading=find('.loading');
 const updateBuffer=()=>{loading.hidden=video.paused||video.ended||video.error||video.readyState>=3};
 for(const e of ['waiting','playing','canplay','pause','ended','emptied','error']){
  video.addEventListener(e,updateBuffer);
 }
 video.onplay=()=>{play.textContent='Pause';cancelAnimationFrame(raf);animate()};
 video.onpause=()=>{cancelAnimationFrame(raf);play.textContent=video.ended?'Replay':'Play';update()};
 video.onended=()=>{if(loopMode==='common')start(Math.max(0,current.anchor-.35))};
 video.onseeked=update;
 video.onclick=()=>{if(!video.controls)toggle()};
 video.onkeydown=e=>{
  if(video.controls)return;
  if(['Space','Enter'].includes(e.code)){e.preventDefault();toggle()}
  if(['ArrowLeft','ArrowRight'].includes(e.code)){
   e.preventDefault();video.pause();video.currentTime=Math.max(0,video.currentTime+(e.code==='ArrowLeft'?-1:1)/25);
  }
 };
 play.onclick=toggle;
 find('.replay').onclick=()=>start(0);
 speed.onchange=()=>{video.defaultPlaybackRate=video.playbackRate=Number(speed.value)};
 loop.onclick=()=>{setLoop(loopMode==='all'?'':'all');if(loopMode&&video.paused)start()};
 common.onclick=()=>{
  setLoop(loopMode==='common'?'':'common');
  if(loopMode)start(Math.max(0,current.anchor-.35));
 };
 seek.onpointerdown=()=>{resume=!video.paused;drag=true;video.pause()};
 seek.oninput=()=>{
  if(loopMode==='common'&&Number(seek.value)>current.common)setLoop('');
  video.currentTime=Number(seek.value);find('.time').textContent=format(video.currentTime);
 };
 seek.onpointerup=seek.onchange=seek.onpointercancel=()=>{if(drag){drag=false;if(resume)start()}};
 find('.full').onclick=()=>{
  video.controls=true;
  if(video.requestFullscreen)video.requestFullscreen().catch(()=>{video.controls=false});
  else video.webkitEnterFullscreen?.();
 };
 document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)video.controls=false});
 video.addEventListener('webkitendfullscreen',()=>{video.controls=false});
 const api={choose,sec,video};
 for(const c of items)cards.set(c.key,api);
 choose(lookup(initial),false);
}

function jumpTo(key,autoplay){
 const card=cards.get(key);
 if(!card)return;
 card.choose(lookup(key),autoplay);
 const target=card.sec.querySelector('.body');
 if(autoplay){
  history.replaceState(null,'','#'+prefix+'v-'+key);
  const m=detail[key]?.K300;
  if(m?.nearest_s)card.video.currentTime=m.nearest_s-1.6;
 }
 target.scrollIntoView({block:'start'});
}
function followHash(){
 if(!location.hash.startsWith('#'+prefix))return;
 const hash=location.hash.slice(1+prefix.length);
 if(hash.startsWith('v-'))jumpTo(hash.slice(2),false);
 else if(hash==='watch')$('table-I').scrollIntoView();
 else if(hash==='index'){$('matrix').open=true;$('index').scrollIntoView()}
 else if(['matrix','results','internal','definitions'].includes(hash)){
  $(hash).open=true;$(hash).scrollIntoView();
 }
}
renderTables();
for(const def of boardDefinitions)player(...def);
for(const b of scope.querySelectorAll('[data-key]')){
 const c=lookup(b.dataset.key);
 if(!c)throw Error('Missing case '+b.dataset.key);
 if(!b.title)b.title='View '+c.map+' · '+c.title;
 b.onclick=()=>jumpTo(c.key,true);
}
$('print').onclick=()=>window.print();
window.addEventListener('hashchange',followHash);
followHash();
