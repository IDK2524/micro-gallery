const $=q=>document.querySelector(q);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const scenes=[
 ['train','海上列车','Summer Sea Line'],
 ['rain','雨夜便利店','Tsukineko Mart'],
 ['pool','泳池房','Backrooms · Level 37'],
 ['airport','午夜机场','Rainy Midnight Apron']
].map(([id,title,en])=>({id,title,en}));
const paths={
 left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',arrow:'M5 19 19 5M6 5h13v13',
 full:'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',
 shrink:'M10 4v6H4m16 0h-6V4M4 14h6v6m4 0v-6h6',
 pause:'M8 5v14M16 5v14',play:'M6 4v16l13-8Z',
 spin:'M16 7c3.5.7 5.5 2.2 5.5 4.5 0 3-4.3 5.2-9.5 5.2S2.5 14.5 2.5 11.5C2.5 9 5.4 7 10 6.6M7 3.5l3.5 3.1L7.5 10',
 minus:'M5 12h14',plus:'M5 12h14M12 5v14',reset:'M4 5v6h6M4 11a8 8 0 1 1 1.5 6'
};
const svg=name=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[name]+'"/></svg>';
for(const b of document.querySelectorAll('[data-icon]')){
 b.innerHTML=svg(b.dataset.icon)+b.textContent;
 b.title=b.ariaLabel||b.textContent;
}
const hero=$('#feature'),controls=$('#controls'),msg=$('#status');
let current,active,pending,hovered,hideTimer,noticeTimer,closing=false;
const delay=ms=>new Promise(r=>setTimeout(r,reduced.matches?0:ms));
let quality=0;
try{quality=Number(localStorage.getItem('micro-gallery-quality'))||0}catch{}
for(const select of document.querySelectorAll('select')){
 for(const label of ['自动','低','中','高'])select.add(new Option(label));
 select.selectedIndex=quality;
 select.onchange=()=>{
   quality=select.selectedIndex;
   for(const s of document.querySelectorAll('select'))s.selectedIndex=quality;
   try{localStorage.setItem('micro-gallery-quality',quality)}catch{}
   for(const s of views())if(s.ready)send(s,'quality',quality);
   select.blur();wake();
 };
}
function send(s,cmd,value){s.frame?.contentWindow?.postMessage({cmd,value},'*')}
function mode(s,value){
 if(s.mode===value)return;
 s.mode=value;send(s,'mode',value);
}
function notice(text){
 clearTimeout(noticeTimer);msg.hidden=false;msg.textContent=text;
 noticeTimer=setTimeout(()=>msg.hidden=true,4000);
}
function load(s){
 if(s.promise)return s.promise;
 const f=s.frame=document.createElement('iframe');
 f.style.position='fixed';f.title=s.title;f.src=s.id+'.html';f.tabIndex=-1;f.inert=true;
 s.promise=new Promise(resolve=>{
   const timer=setTimeout(()=>s.finish(false),25000);
   s.finish=ok=>{
     clearTimeout(timer);s.finish=null;
     if(!ok){f.remove();s.promise=null;s.frame=null}
     else {f.style.position='';s.ready=true;send(s,'quality',quality);layout()}
     resolve(ok);
   };
 });
 $('#layers').append(f);
 return s.promise;
}
// Keep the canvas at its final resolution. Only the compositor moves the viewport.
function pose(rect,radius=0){
 const w=document.documentElement.clientWidth,h=$('#hero').offsetHeight;
 const scale=Math.max(rect.width/w,rect.height/h);
 const x=rect.left+rect.width/2-w/2,y=rect.top+scrollY+rect.height/2-h/2;
 const cy=Math.max(0,(h-rect.height/scale)/2),cx=Math.max(0,(w-rect.width/scale)/2);
 return {transform:'translate3d('+x+'px,'+y+'px,0) scale('+scale+')',clipPath:'inset('+cy+'px '+cx+'px round '+radius/scale+'px)'};
}
function full(){return pose({left:0,top:0,width:document.documentElement.clientWidth,height:$('#hero').offsetHeight})}
function place(s,origin){
 return pose(origin.getBoundingClientRect(),origin===hero?0:parseFloat(getComputedStyle(origin).borderRadius)*(1+.025*s.lift));
}
// Pin the current renderer to the hero. Only its matching card needs a
// separate camera, created on demand and released when the hero changes.
let twin=null;
function views(){return twin?[...scenes,twin]:scenes}
function cardView(s){return s===current?twin:s}
function loadCard(s){
 if(s===current&&!twin){
   const {id,title,figure,link}=s;
   twin={id,title,figure,link,get lift(){return s.lift}};
 }
 return load(cardView(s));
}
function inCollection(){
 return $('#hero').getBoundingClientRect().bottom<=0;
}
function layout(){
 const grid=inCollection();
 for(const s of scenes){
   if(s===current&&s.ready&&s!==active){
     Object.assign(s.frame.style,place(s,hero));
     s.frame.classList.toggle('visible',!grid);
     mode(s,grid||active?'sleep':'preview');
   }
   const v=cardView(s);
   if(!v?.ready||v===active)continue;
   const live=hovered===s||s.lift>0;
   const show=!active&&(grid||live||v===twin);
   if(show)Object.assign(v.frame.style,place(s,s.figure));
   v.frame.classList.toggle('visible',show);
   if(show&&(live||v.mode==='return'))mode(v,'preview');
   if(!show||!live)mode(v,'sleep');
   if(show&&hovered===s)aim(s);
 }
}
function choose(s){
 if(active||pending)return;
 if(twin){
   if(twin.finish)twin.finish(false);
   else twin.frame?.remove();
   twin=null;
 }
 current=s;hovered=null;document.body.dataset.hero=s.id;
 for(const w of scenes)w.photo.classList.toggle('current',w===s);
 hero.href=s.id+'.html';$('h1').textContent=s.title;$('#feature small').textContent=s.en;
 $('output').textContent='0'+(scenes.indexOf(s)+1)+'   /   04';
 if(!reduced.matches)$('#feature div').animate([{opacity:0,transform:'translateY(14px)'},{}],{duration:570,easing:'ease-out'});
 layout();load(s);
}
for(const s of scenes){
 const img=s.photo=new Image();img.src=s.id+'.webp';img.alt='';$('#posters').append(img);
 const a=s.link=document.createElement('a');a.href=s.id+'.html';
 a.innerHTML='<div class="card-stage"><figure><img alt="" src="'+img.src+'"></figure><span class="open-icon glass" aria-hidden="true">'+svg('arrow')+'</span></div><footer>'+s.title+'<small>'+s.en+'</small></footer>';
 if(s.id==='train')a.classList.add('seascape');
 $('#grid').append(a);s.figure=a.querySelector('figure');s.lift=0;
 a.onpointerenter=e=>{if(e.pointerType==='mouse'&&!active)lift(s,true)};
 a.onpointermove=e=>{
   if(active||e.pointerType!=='mouse'||reduced.matches)return;
   if(hovered!==s)lift(s,true);
   const r=a.getBoundingClientRect();
   s.point=[(e.clientX-r.left)*2/r.width-1,(e.clientY-r.top)*2/r.height-1];
   if(!s.queued)s.queued=requestAnimationFrame(()=>{s.queued=0;if(!active&&hovered===s)aim(s)});
 };
 a.onpointerleave=()=>{if(hovered===s&&!active)lift(s,false)};
 a.onfocus=()=>{if(!cardView(s)?.ready)loadCard(s);if(!active&&a.matches(':focus-visible'))lift(s,true)};
 a.onblur=()=>{if(!active&&hovered===s)lift(s,false)};
 a.onclick=e=>activate(e,s,s.figure);
}
function aim(s){
 const v=cardView(s);
 if(!reduced.matches&&v?.ready)send(v,'aim',s.point||[0,0]);
}
// The preview iframe lives outside the link. Match its clip to the moving image.
function lift(s,on){
 if(on&&hovered&&hovered!==s)lift(hovered,false);
 hovered=on?s:null;
 if(on)loadCard(s);
 else {s.point=null;if(cardView(s))send(cardView(s),'aim',null)}
 s.link.classList.toggle('lifted',on);
 cancelAnimationFrame(s.animation);
 const start=performance.now(),from=s.lift,target=on&&!reduced.matches?1:0;
 const duration=reduced.matches?0:on?430:540;
 function tick(now){
   if(active)return;
   const t=duration?Math.min(1,Math.max(0,(now-start)/duration)):1;
   s.lift=from+(target-from)*(1-(1-t)**3);
   s.figure.style.transform=s.lift?'translateY('+(-5*s.lift)+'px) scale('+(1+.025*s.lift)+')':'';
   const v=cardView(s);
   if(v?.ready&&v.frame.classList.contains('visible'))Object.assign(v.frame.style,place(s,s.figure));
   if(t<1)s.animation=requestAnimationFrame(tick);
   else if(!on)layout();
 }
 layout();tick(start);
}
function clearLifts(){
 for(const w of scenes){
   cancelAnimationFrame(w.animation);
   w.link.classList.remove('lifted');
   w.figure.style.transform='';w.lift=0;w.point=null;
 }
}
hero.onclick=e=>activate(e,current,hero);
function activate(e,s,origin){
 if(e.ctrlKey||e.metaKey||e.shiftKey)return;
 e.preventDefault();enter(s,origin,true);
}
$('.steps button').onclick=()=>choose(scenes[(scenes.indexOf(current)+3)%4]);
$('.steps button:last-child').onclick=()=>choose(scenes[(scenes.indexOf(current)+1)%4]);
function wake(){
 if(!active||closing||controls.hidden)return;
 controls.classList.remove('quiet');
 clearTimeout(hideTimer);
 hideTimer=setTimeout(()=>{
   if(!controls.querySelector(':focus-visible')&&!controls.querySelector('.glass:hover'))controls.classList.add('quiet');
 },3300);
}
function sync(){
 const paused=active.paused;
 $('#pause').ariaLabel=$('#pause').title=paused?'播放':'暂停';
 $('#pause').innerHTML=svg(paused?'play':'pause');
 $('#spin').setAttribute('aria-pressed',String(!!active.rotating));
}
function flight(s,from,to,duration){
 Object.assign(s.frame.style,to);
 return s.frame.animate([from,to],{duration:reduced.matches?0:duration,easing:'cubic-bezier(.36,.02,.15,1)'}).finished;
}
async function enter(s,origin,push){
 if(active||pending)return;
 pending=s;drag=false;
 const timer=setTimeout(()=>{if(pending===s)notice('正在准备'+s.title+'…')},320);
 const ok=await (origin===hero?load(s):loadCard(s));clearTimeout(timer);msg.hidden=true;
 if(pending!==s)return;
 pending=null;if(!ok){notice('场景加载失败，请检查 WebGL 后重试');return}
 if(push)history.pushState({scene:s.id,hero:origin===hero},'','#'+s.id);
 const entry=place(s,origin);
 if(origin!==hero)s=cardView(s);
 s.origin=origin;active=s;hovered=null;clearLifts();
 const f=s.frame;
 document.body.classList.add('lock');$('main').inert=true;
 controls.dataset.work=s.id;
 f.className='active';layout();
 mode(s,'detail');
 await flight(s,entry,full(),860);
 if(active!==s||closing)return;
 f.inert=false;f.tabIndex=0;f.focus();
 controls.hidden=false;controls.classList.add('quiet');sync();
 requestAnimationFrame(()=>requestAnimationFrame(wake));
}
async function leave(){
 pending=null;if(!active||closing)return;
 closing=true;const s=active,f=s.frame;
 clearTimeout(hideTimer);controls.classList.add('quiet');f.inert=true;f.tabIndex=-1;
 if(document.fullscreenElement)await document.exitFullscreen().catch(()=>{});
 const start={transform:getComputedStyle(f).transform,clipPath:getComputedStyle(f).clipPath};
 for(const a of f.getAnimations())a.finish();
 mode(s,'return');await delay(140);
 controls.hidden=true;
 $('#shade').style.opacity='0';
 await flight(s,start,place(s,s.origin),740);
 document.body.classList.remove('lock');$('#shade').style.opacity='';
 $('main').inert=false;active=null;closing=false;
 f.className='visible';layout();
 (s.origin===hero?hero:s.link).focus({preventScroll:true});
}
function back(){
 if(!active||closing)return;
 if(history.state?.scene)history.back();else leave();
}
onpopstate=e=>{
 const s=scenes.find(w=>w.id===e.state?.scene);
 if(!s)leave();else enter(s,e.state.hero?hero:s.figure,false);
};
$('#back').onclick=back;
$('#full').hidden=!document.fullscreenEnabled;
$('#full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{notice('当前浏览器不支持全屏')}
};
onfullscreenchange=()=>{
 const full=!!document.fullscreenElement;
 $('#full').ariaLabel=$('#full').title=full?'退出全屏':'全屏';
 $('#full').innerHTML=svg(full?'shrink':'full');wake();
};
for(const [id,cmd,arg] of [['pause','pause'],['spin','spin'],['reset','reset'],['plus','zoom','+'],['minus','zoom','-']]){
 $('#'+id).onclick=e=>{send(active,cmd,arg);if(e.detail)e.currentTarget.blur();wake()};
}
onkeydown=e=>{
 if(e.key==='Escape'){pending=null;msg.hidden=true;back()}
 if(!active||e.target.matches('select'))return;
 if(e.key===' '&&!e.target.matches('button')){e.preventDefault();send(active,'pause')}
 if(e.key==='Home')send(active,'reset');
 if(['+','=','-'].includes(e.key))send(active,'zoom',e.key==='-'?'-':'+');
 wake();
};
controls.onpointermove=controls.onfocusin=controls.onpointerout=wake;
let touchHidden=false,drag=false;
onmessage=e=>{
 const s=views().find(w=>w.frame?.contentWindow===e.source);
 if(!s||s.id!==e.data?.id)return;
 const {type,event,pointer}=e.data;
 if(type==='ready')s.finish?.(true);
 if(type==='failure')s.finish?.(false);
 if(type==='state'){s.paused=e.data.paused;s.rotating=e.data.rotating;if(active===s)sync()}
 if(s!==active)return;
 if(type==='back')back();
 if(type==='input'){
   if(event==='pointerdown'){touchHidden=controls.classList.contains('quiet');drag=true;controls.classList.add('quiet')}
   else if(event==='pointerup'||event==='pointercancel'){
     drag=false;if(pointer!=='touch'||touchHidden)wake();
   }else if(!drag)wake();
 }
};
let prevTop=true;
onscroll=()=>{
 const bar=$('header'),h=bar.offsetHeight;
 bar.classList.toggle('compact',scrollY>36);
 bar.classList.toggle('paper',$('#collection').getBoundingClientRect().top<=h*.53);
 bar.classList.toggle('over-art',$('#grid').getBoundingClientRect().top<h);
 const top=!inCollection();
 if(!active&&!pending&&!twin&&current.ready&&current.figure.getBoundingClientRect().top<innerHeight+80
    &&!navigator.connection?.saveData&&navigator.deviceMemory>4)loadCard(current);
 if(!top&&!twin&&!active)loadCard(current);
 if(prevTop!==top){prevTop=top;layout()}
};
onresize=()=>{onscroll();layout();if(active&&!closing)Object.assign(active.frame.style,full())};
const direct=scenes.find(s=>s.id===new URLSearchParams(location.search).get('view')||location.hash==='#'+s.id);
if(direct)history.replaceState(null,'','index.html');
choose(direct||scenes[0]);onscroll();
if(direct)enter(direct,hero,true);
(async()=>{
 await load(current);
 for(const s of scenes){
   if(s.ready)continue;
   await new Promise(r=>setTimeout(r,850));
   if(navigator.connection?.saveData||navigator.deviceMemory<=4)break;
   while(active||pending||document.hidden)await new Promise(r=>setTimeout(r,750));
   await load(s);
 }
})();


