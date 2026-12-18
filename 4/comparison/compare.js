'use strict';
const $=id=>document.getElementById(id), all=window.experiments;
const groups={
 posts:['离散踏脚石','路段接管'], beams:['双梁转单梁','路段接管'],stairs:['非均匀楼梯','路段接管'],
 ramp:['入口与上坡','五步窗口'],foot:['离散踏脚石','五步窗口'],step:['非均匀楼梯','五步窗口'],
 sink:['隐藏沉陷','报警后重选'],short:['隐藏沉陷','撤脚记忆 · 内部'],feedback:['隐藏沉陷','执行反馈 · 内部'],
 back:['长程回退','承重记忆 · 内部'],whole:['混合地形','整图冷启动'],geometry:['几何长段','预测消融 · 内部']
};
const byGroup=g=>all.filter(r=>r.group===g);
const map=['Nav','Nav2','Nav3'];
const lookup=key=>all.find(r=>r.key===key);
const format=seconds=>{
 const cs=Math.round(seconds*100);
 return Math.floor(cs/6000)+':'+(cs%6000/100).toFixed(2).padStart(5,'0');
};
const btn=(key,text,style='',g='')=>'<button class="'+style+'" data-key="'+key+'" data-group="'+g+'">'+text+'</button>';
const table=(id,head,body)=>{
 $(id).innerHTML='<thead><tr>'+head.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+body.map(([title,...row])=>
    '<tr class="'+(title==='Ours'?'ours':'')+'"><th scope="row">'+title+'</th>'+row.map(a=>'<td>'+(a||'<small>—</small>')+'</td>').join('')+'</tr>').join('')+'</tbody>';
};
function buildTables(){
 const approaches=[
  ['FDM + MPPI','FDM'],['TACOS / adapted','TACOS'],['TGI','TGI'],
  ['Geometric Foothold Planner','G'],['局部重选 · Medeiros 启发','LocalRetry'],['Ours','ours']
 ];
 const columns=[['posts','foot'],['beams'],['stairs','step'],['ramp'],['sink'],['back'],['whole']];
 const cell=(id,g)=>{
  const entries=byGroup(g).filter(c=>!c.rigid).flatMap(c=>{
   const t=id==='ours'?c.tracks.at(-1):c.tracks.find(t=>t.method===id);
   return t?[{key:c.key,ok:t.ok}]:[];
  });
  if(!entries.length)return '';
  const label=['posts','stairs'].includes(g)?'路段 ':['foot','step'].includes(g)?'五步 ':'';
  const preferred=['beams','stairs','step'].includes(g)?entries.find(r=>lookup(r.key).map==='Nav2'):null;
  return btn((preferred||entries[0]).key,label+entries.filter(r=>r.ok).length+'/'+entries.length,'',g);
 };
 table('matrixTable',['方法',...columns.map(col=>({beams:'双梁 / 转单梁',stairs:'规则 / 非均匀楼梯'}[col[0]]||groups[col[0]][0]))],approaches.map(([title,id])=>[title,...columns.map(col=>col.map(g=>cell(id,g)).join(''))]));
 const whole=byGroup('whole');
 const record=(arm,id)=>{
  const rows=whole.map(c=>[c,c.tracks.find(t=>t.method===id)]);
  const success=rows.filter(([,t])=>t.ok).length;
  const mean=rows.reduce((sum,[,t])=>sum+t.value,0)/rows.length;
  return [arm,...map.map(m=>rows.filter(([c])=>c.map===m).map(([c,t])=>btn(c.key,c.src+(t.ok?' 到达':' 触底'),t.ok?'pass':'fail')).join('')),
    success+'/6',id==='FDM'?'未判定':'0/6',id==='FDM'?'6/6':'0/6',mean.toFixed(3)+' m'];
 };
 table('wholeTable',['方法',...map,'到达率','摔倒率','触底率','有效推进距离'],[
  record('FDM + MPPI','FDM'),['Geometric Foothold Planner',...map.map(m=>btn(byGroup('foot').find(r=>r.map===m).key,'仅五步对照')),null,null,null,null],record('Ours','K300')]);
 const seg=['S_A','A_B1','B1_C1','C1_G','B2_C2','C2_D2','D2_G'];
 const internalRows=map.map(m=>{
  const get=(g,label)=>byGroup(g).filter(c=>c.map===m).map(c=>btn(c.key,typeof label==='string'?label:label(c))).join('');
  return [m,...seg.map(k=>btn('H1_'+m.toLowerCase()+'_'+k,k.replace('_',' → '))),get('short','撤脚'),get('back','回退'),get('feedback',c=>c.title.includes('近刚性')?'近刚性':'沉陷')];
 });
 table('internalTable',['地图','起步','上坡','梁','楼梯','踏脚石','接近段','终点','短程记忆','长程记忆','执行反馈'],internalRows);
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
const geoNames=['起步平台','入口与上坡','梁段','下楼至终点','离散踏脚石','终点前踏块','踏上终点平台'];
const routeNames=['S → A','A → B1','B1 → C1','C1 → G','B2 → C2','C2 → D2','D2 → G'];
const geometryName=c=>c.title==='B1 → C1'?(c.map==='Nav'?'双梁':'双梁转单梁'):geoNames[routeNames.indexOf(c.title)];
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
   button.title='查看示例 · '+c.map+' · '+c.title;
   button.setAttribute('aria-label',method+' '+head[i+1]+' '+value+'，'+button.title);
   td.append(button);
  });
 });
}

function compactTable(el){
 const out=node('table','compact');
 out.setAttribute('aria-labelledby',el.getAttribute('aria-labelledby'));
 const fields=Array.from(el.rows[0].cells);
 const methods=Array.from(el.tBodies[0].rows);
 const row=out.createTHead().insertRow();row.append(node('th','','指标'));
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
 // 表内链接指向对应条件的示例，表格始终显示全部样本成绩。
 paperTable('systemTable',I,[
  ['nav_S','nav2_S_B1_C1','nav_B2_B2_C2','nav3_S_C1_G','nav2_S_B1_C1','nav3_B2_B2_C2'],
  [null,'nav3_S_B1_C1','nav2_B2_B2_C2','nav_S_C1_G','nav_S_C1_G','nav_S_C1_G'],
  ['nav2_B2','nav2_S_B1_C1','nav_B2_B2_C2','nav2_S_C1_G','nav3_B2_B2_C2','nav_S_C1_G']
 ]);
 paperTable('placementTable',II,[
  ['P_nav2_B2_47','P_nav_B2_157','P_nav2_S_149','P_nav3_S_445'],
  ['P_nav2_B2_47','P_nav3_B2_124','P_nav2_S_198','P_nav3_S_445']
 ]);
 for(const el of document.querySelectorAll('.paper table'))compactTable(el);
 buildTables();
}

// Each section has an independent source, playback rate, loop and selected case.
function sidebar(sec,items,c,choose){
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
 if(sec.id==='sink'){
  const rigid=r=>r.title.includes('近刚性');
  chooser('实验类型',[['sink','局部重选'],['feedback','执行反馈 · 内部']].map(([group,label])=>
    [label,c.group===group,items.find(r=>r.group===group&&r.map===c.map&&rigid(r)===rigid(c))]));
  for(const flag of [false,true]){
   group(flag?'近刚性对照':'承重后下沉','同一探测指令');
   for(const n of ['Nav2','Nav3']){
    const r=items.find(r=>r.map===n&&r.group===c.group&&flag===rigid(r));
    row(r,n,n==='Nav2'?'H0 起步踏面':'H1 离散踏块');
   }
  }
 }else if(sec.id==='memory'){
  for(const g of ['back','short']){
   group(g==='back'?'长程回退':'短程撤脚',g==='back'?'保持朝向退回 B2':'沉陷后恢复承重');
   for(const r of byGroup(g))row(r,r.map,g==='back'?'B2 → C2 → B2':'H1 离散踏块');
  }
 }else{
  chooser('地图',map.map(n=>{
   const next=items.find(r=>r.map===n&&r.group===c.group&&r.src===c.src&&
                    (r.group!=='geometry'||c.title===r.title));
   return [n,c.map===n,next];
  }));
  if(sec.id==='table-I'){
   group('整图导航','FDM + MPPI 与 Ours');
   for(const r of local.filter(r=>r.group==='whole'))row(r,route(r),r.src==='S'?'起步平台出发':'中部平台出发');
   group('局部路段','FDM + MPPI、TGI 与 Ours');
   for(const r of local.filter(isRoute))row(r,route(r),titleOf(r));
  }else if(sec.id==='table-II'){
   for(const g of ['ramp','foot','step']){
    const subset=local.filter(r=>r.group===g);
    if(!subset.length)continue;
    group(titleOf(subset[0]),subset.length+' 组');
    for(const r of subset){
     const score=detail[r.key].TACOS;
     const labels={'#149':'定位丢失','#198':'指令保护','#445':'倾角越限','#124':'仅发出三步',
                   '#127':'定位丢失','#157':'等待撤回','#477':'定位丢失'};
     row(r,numberOf(r),score.passed?'两组均通过':('TACOS '+labels[numberOf(r)]));
    }
   }
  }else{
   for(const [i,title] of routeNames.entries()){
    if(i===0)group('S 出发','经 B1、C1、D1');
    if(i===4)group('B2 出发','经 C2、D2');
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
 let heading='本段结果',subtitle='',columns=[],rows=[],message='';
 const label=t=>t.method==='FDM'?'FDM + MPPI':t.method==='TACOS'?'TACOS RGB':t.title;
 if(c.group==='whole'||isRoute(c)){
  const whole=c.group==='whole';
  heading=whole?'本局结果':'本段结果';subtitle=whole?'整图到达':'局部判定';
  columns=['方法',whole?'到达 / 触底':'通过 / 触底',whole?'净推进':'早期推进'];
  rows=c.tracks.map(t=>[label(t),t.ok?'通过':t.hold!=null?'触底':'绕过 C2',
                         (whole?t.value:d[t.method].early).toFixed(3)+' m']);
  message=whole?'整图从趴姿开始。脚先触底时停止计分，不能据此判定机器人随后一定摔倒。':
      'TGI 接收路段目标，另两组保持终点 G。早期推进受提前停机影响，不能直接换算为稳定行走速度。';
  if(d.K300.nearest_m)message='Ours 距 C2 圆心最近为 '+d.K300.nearest_m.toFixed(3)+' m，超出 0.50 m 判定半径。此段记为未通过，整图到达 G 的结果保留。';
 }else if(isWindow(c)){
  heading='当前窗口';subtitle='Table II 配对';
  columns=['方法','首载','五步','至 5 秒'];
  rows=c.tracks.slice(1).map(t=>{
    const a=d[t.method];
    return [label(t),a.load?'通过':'未通过',a.n+'/5',a.survived?'存活':'停机'];
  });
  message='左栏为几何参照，中栏为 TACOS RGB，右栏为完整预测。此例首触误差分别为 TACOS '+d.TACOS.error.toFixed(2)+' mm、Ours '+d.FB.error.toFixed(2)+' mm。';
 }else if(c.group==='sink'){
  columns=['方法','10 秒内恢复','净推进'];
  rows=c.tracks.map(t=>[t.title,t.ok?'通过':'未通过',t.value.toFixed(3)+' m']);
  message='橙色标记指定受力面。左上角近景为 0.25× 慢放，主画面使用原始时钟。';
 }else if(c.group==='geometry'){
  message='左栏仅用几何，中栏的预测器不接收本体输入，右栏为完整方法。这些连续路段仅用于展示，不计入两张主表。';
 }else{
  heading='配对结果';columns=d.columns;rows=d.rows;
  message=c.group==='back'?'在 C2 切换目标并保持原朝向，比较各组最大稳定回退距离及是否返回 B2。':
    c.group==='short'?'各时间相对于检测到支撑失效的时刻。横线表示未达到对应恢复阶段。':
     '关闭高层反馈、步末反馈和在线反馈使用相同的低层保护。停机延录不计分。';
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
    const bad=['未通过','触底','绕过 C2','停机'].includes(value);
    tr.append(node('td',bad?'bad':value==='通过'?'ok':'',String(value)));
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
  if(c.anchor)add(c.anchor,'开始行走','',.2);
  for(const t of c.tracks){
   const result=t.outcome.split('·').at(-1).trim();
   if(!t.ok&&t.hold==null){
    const full=lookup(c.map.toLowerCase()+'_B2');
    add(d.K300.nearest_s,'Ours 最接近 C2','sink',1.6);
    add(full.tracks.at(-1).time-t.offset,'Ours 最终到 G','',2);
   }else{
    add(t.time,(t.method==='K300'?'Ours':t.method)+' '+result,t.ok?'':'stop',t.ok?1.6:.55);
   }
  }
 }else if(isWindow(c)){
  add(c.anchor,'开始接管','',.6);
  for(const [arm,name] of [['TACOS','TACOS'],['FB','Ours']]){
   if(d[arm].five)add(c.anchor+d[arm].fifth,name+' 第五步完成');
  }
  for(const t of c.tracks)if(t.hold!=null)add(t.hold/c.fps,(t.method==='G'?'几何组':'TACOS')+'停机','stop');
 }else if(c.group==='sink'){
  add(c.anchor,'踏面受力','sink',.35);
 }else if(c.group==='geometry'){
  add(d.split,'三组分叉');
  for(const e of d.events)add(e.first_frame/25,e.panel+' 下沉 '+e.peak_mm.toFixed(1)+' mm','sink',.25);
  for(const m of d.markers)add(m.s,m.label,'stop',m.lead);
  for(const g of d.goals)add(g.s,g.label+'到 G','',1.6);
 }else{
  add(d.cut,{back:'在 C2 开始回退',short:'报警',feedback:'踏面受力'}[c.group],c.group==='feedback'?'sink':'');
  for(const at of new Set(d.stops.filter(t=>t!=null))){
   const names=d.rows.filter((r,i)=>d.stops[i]===at).map(r=>r[0]);
   add(at,names.join('、')+'停机','stop');
  }
 }
 return events.sort((a,b)=>a.at-b.at);
}

function player(id,items,initial){
 const sec=$(id);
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
  sidebar(sec,items,c,choose);
  metricBox(sec,c);
  const title=c.map+'　'+c.title.trim().replace(/ +/g,' ');
  find('h3').textContent=title;
  const arms=c.tracks.map(t=>t.title);
  if(c.group==='geometry')arms.push('Geometry only','No proprioception','Ours');
  find('.methods').textContent=arms.join('　/　');
  video.setAttribute('aria-label',title+' '+arms.join(' '));
  video.style.aspectRatio=c.fps===25?'16 / 9':c.cols===2?'1920 / 888':'1920 / 692';
  video.poster=c.poster;video.src=c.file;
  video.defaultPlaybackRate=video.playbackRate=Number(speed.value);
  find('.url').href='#v-'+c.key;
  find('.mp4').href='watch.html?clip='+encodeURIComponent(c.key);
  find('.save').href=c.file;
  find('.note').textContent=c.note;
  find('.warning').hidden=true;
  find('.duration').textContent=format(c.duration);
  find('.time').textContent='0:00.00';
  seek.max=c.duration;seek.value=0;
  play.textContent='播放';
  common.hidden=!(c.common&&c.common<c.duration-.04);
  events.replaceChildren(node('span','label','跳到'));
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
   if(!singles.childElementCount)singles.append(node('span','','单路录像'));
   const a=node('a','',t.title+' ↗');
   a.href='watch.html?clip='+encodeURIComponent(c.key)+'&track='+encodeURIComponent(t.tag);
   a.target='_blank';a.rel='noopener';singles.append(a);
  }
  for(const b of document.querySelectorAll('.index button[data-key]')){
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
 video.onplay=()=>{play.textContent='暂停';cancelAnimationFrame(raf);animate()};
 video.onpause=()=>{cancelAnimationFrame(raf);play.textContent=video.ended?'重播':'播放';update()};
 video.onended=()=>{if(loopMode==='common')start(Math.max(0,current.anchor-.35))};
 video.onseeked=update;
 video.onerror=()=>{find('.warning').hidden=false};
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
  history.replaceState(null,'','#v-'+key);
  const m=detail[key]?.K300;
  if(m?.nearest_s)card.video.currentTime=m.nearest_s-1.6;
 }
 target.scrollIntoView({block:'start'});
}
function followHash(){
 const hash=location.hash.slice(1);
 if(hash.startsWith('v-'))jumpTo(hash.slice(2),false);
 else if(hash==='watch')$('table-I').scrollIntoView();
 else if(hash==='index'){$('matrix').open=true;$('index').scrollIntoView()}
 else if(['matrix','results','internal','definitions'].includes(hash)){
  $(hash).open=true;$(hash).scrollIntoView();
 }
}
renderTables();
for(const def of boardDefinitions)player(...def);
for(const b of document.querySelectorAll('[data-key]')){
 const c=lookup(b.dataset.key);
 if(!c)throw Error('Missing case '+b.dataset.key);
 if(!b.title)b.title='查看 '+c.map+' · '+c.title;
 b.onclick=()=>jumpTo(c.key,true);
}
$('print').onclick=()=>window.print();
window.addEventListener('hashchange',followHash);
followHash();
