(()=>{
 const id=document.currentScript.dataset.work;
 if(parent===window){location.replace('index.html?view='+id);return}
 const send=(type,props={})=>parent.postMessage({type,id,...props},'*');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let aim=null,lean=[0,0,0];
 let refresh=false,view,mode='warm',tween,spin=false,last=0,frames=0,state='',ready=false;
 function key(key,code){
   document.body.dispatchEvent(new KeyboardEvent('keydown',{key,code,bubbles:true}));
 }
 function orbit(value){
   if(view.orbit)view.orbit(value);
   else spin=value;
 }
 function status(){
   const paused=view.paused(), rotating=view.rotating?.()??spin;
   const next=String(paused)+rotating;
   if(next!==state){state=next;send('state',{paused,rotating})}
 }
 function move(to,duration){
   orbit(false);
   const from=view.read();
   from[0]=to[0]+Math.atan2(Math.sin(from[0]-to[0]),Math.cos(from[0]-to[0]));
   tween={from,to,start:performance.now(),duration:reduced.matches?0:duration};
 }
 window.bindView=api=>{
   view=api;
   if(reduced.matches&&!view.paused())key(' ','Space');
   api.set(api.preview());
 };
 // Each renderer calls this before its own draw. Dormant scenes keep GPU resources.
 window.galleryTick=now=>{
   if(!view||document.hidden||(mode==='sleep'&&!refresh))return false;
   if(refresh){
     if(mode==='sleep'||mode==='preview')view.set(view.preview());
     refresh=false;
   }
   if(!ready&&++frames===3){ready=true;send('ready');status()}
   const dt=Math.max(0,Math.min(.075,(now-last)/1000));
   last=now;
   if(tween){
     const {from,to,start,duration}=tween;
     const t=duration?Math.max(0,Math.min(1,(now-start)/duration)):1;
     const k=t*t*t*(10+t*(-15+6*t));
     const pose=from.map((v,i)=>v+(to[i]-v)*k);
     pose[1]+=Math.sin(Math.PI*t)*.014;
     view.set(pose);
     if(t===1)tween=null;
   }else if(mode==='preview'&&(aim||lean[2]>0)){
     const target=aim?[...aim,1]:[0,0,0];
     const k=1-Math.exp(-dt*11);
     lean=lean.map((v,i)=>v+(target[i]-v)*k);
     if(!aim&&lean[2]<.006)lean=[0,0,0];
     const pose=view.preview();
     pose[0]+=lean[0]*.032;pose[1]-=lean[1]*.022;
     const inverseZoom=id==='pool'||id==='airport';
     pose[2]*=1+lean[2]*(inverseZoom ? .042 : -.038);
     view.set(pose);
   }else if(spin&&!view.paused())view.turn(dt);
   if(mode==='detail')status();
   return true;
 };
 addEventListener('message',e=>{
   if(e.source!==parent||!view)return;
   const {cmd,value}=e.data;
   if(cmd==='aim'&&mode==='preview')aim=value;
   if(cmd==='mode'){
     aim=null;lean=[0,0,0];
     mode=value;
     if(mode==='sleep')refresh=true;
     if(mode==='detail') {state='';move(view.detail,1250)}
     if(mode==='return') move(view.preview(),820);
     if(mode==='preview'){tween=null;orbit(false);view.set(view.preview());refresh=true}
   }
   if(cmd==='quality'){
     const s=document.querySelector('select');
     if(s.selectedIndex!==value){s.selectedIndex=value;s.dispatchEvent(new Event('change'));refresh=true}
   }
   if(cmd==='pause')key(' ','Space');
   if(cmd==='reset')move(view.detail,620);
   if(cmd==='zoom'){tween=null;orbit(false);key(value,value==='+'?'Equal':'Minus')}
   if(cmd==='spin'){
     const on=!(view.rotating?.()??spin);
     if(on&&view.paused())key(' ','Space');
     tween=null;orbit(on);
   }
   status();
 });
 let lastMove=0;
 for(const type of ['pointermove','pointerdown','pointerup','pointercancel','wheel','keydown']){
   addEventListener(type,e=>{
     if(mode!=='detail'||!e.isTrusted)return;
     if(type==='pointermove'&&performance.now()-lastMove<60)return;
     lastMove=performance.now();
     if(type==='pointerdown'||type==='wheel'||type==='keydown'){tween=null;orbit(false)}
     if(e.key==='Escape')send('back');
     else send('input',{event:type,pointer:e.pointerType});
   },{capture:true,passive:true});
 }
 addEventListener('resize',()=>{refresh=true});
 addEventListener('error',e=>{if(!ready&&e.message)send('failure')});
})();


