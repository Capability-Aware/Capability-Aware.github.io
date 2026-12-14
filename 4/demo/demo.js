const dlg=document.querySelector('dialog'), player=dlg.querySelector('video'), jump=dlg.querySelector('#jump');
const checkpoints={"forward": [["起步", 0], ["B1 梅花桩", 10.116], ["B2 梅花桩", 22.182], ["C 错位楼梯", 33.668], ["D 变距梁", 59.588], ["终点", 71.82]], "reverse": [["起步", 0], ["D 变距梁", 10.038], ["C 错位楼梯", 23.624], ["B2 梅花桩", 36.192], ["B1 梅花桩", 50.064], ["终点", 59.756]]};
if (typeof dlg.showModal==='function'){
  function playback(){player.play().catch(()=>{});}
  function highlight(){
    const buttons=Array.from(jump.querySelectorAll('button'));
    let active=buttons.filter(b=>Number(b.dataset.t)<=player.currentTime+.001).pop();
    buttons.forEach(b=>b===active?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'));
  }
  player.addEventListener('timeupdate',highlight);
  document.querySelectorAll('a[data-title]').forEach(a=>a.addEventListener('click',event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    const marks=checkpoints[a.dataset.key] || [];
    jump.replaceChildren();
    jump.hidden=!marks.length;
    if(marks.length){
      const hint=document.createElement('span');hint.textContent='跳至';jump.append(hint);
      for(const [label,t] of marks){
        const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.t=t;
        b.title=t ? '从首次承重前 1.4 秒开始播放' : '从头播放';
        b.addEventListener('click',()=>{player.currentTime=t;playback()});jump.append(b);
      }
    }
    dlg.querySelector('#now').textContent=a.dataset.title;
    dlg.querySelector('a').href=player.src=a.href;
    dlg.showModal();highlight();playback();
  }));
  dlg.querySelector('.dlg button').onclick=()=>dlg.close();
  dlg.addEventListener('close',()=>{player.pause();player.removeAttribute('src');player.load();jump.replaceChildren();jump.hidden=true});
}
