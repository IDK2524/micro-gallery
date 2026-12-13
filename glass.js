(()=>{
 const panes=[...document.querySelectorAll('.glass')];
 const calm=matchMedia('(prefers-reduced-motion: reduce)');
 const ns='http://www.w3.org/2000/svg';
 const holder=document.createElementNS(ns,'svg');
 holder.setAttribute('width',0);holder.setAttribute('height',0);
 holder.setAttribute('aria-hidden','true');
 holder.style.cssText='position:absolute;pointer-events:none;top:0;left:0';
 document.body.prepend(holder);
 const maps=new Map();
 // Sample beyond the silhouette so the rolled edge can pick up nearby colours.
 // The flatter core preserves shapes and the outermost lip folds the image back.
 function lens(width,height){
   const key=width+'x'+height;
   if(maps.has(key))return maps.get(key);
   const id='optics-'+key;
   const pad=Math.ceil(height*.52),r=height/2,w=width+2*pad,h=height+2*pad;
   const canvas=document.createElement('canvas');
   canvas.width=w;canvas.height=h;
   const ctx=canvas.getContext('2d'),map=ctx.createImageData(w,h);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const px=x+.5,py=y+.5;
     const dx=px-Math.max(pad+r,Math.min(w-pad-r,px)),dy=py-h/2;
     const len=Math.hypot(dx,dy)||.001;
     const t=Math.min(1,len/r);
     const bend=124*(.09*t+.93*t**3-1.36*t**14);
     const j=(y*w+x)*4;
     map.data[j]=128+dx/len*bend;
     map.data[j+1]=128+dy/len*bend;
     map.data[j+2]=128;map.data[j+3]=255;
   }
   ctx.putImageData(map,0,0);
   const filter=document.createElementNS(ns,'filter');
   filter.id=id;filter.setAttribute('color-interpolation-filters','sRGB');
   for(const [k,v] of Object.entries({x:0,y:0,filterUnits:'userSpaceOnUse',width:w,height:h}))filter.setAttribute(k,v);
   function op(type,attributes){
     const el=document.createElementNS(ns,type);
     for(const [k,v] of Object.entries(attributes))el.setAttribute(k,v);
     filter.append(el);
   }
   op('feGaussianBlur',{in:'SourceGraphic',stdDeviation:Math.max(2.2,height*.054),edgeMode:'duplicate',result:'soft'});
   op('feImage',{href:canvas.toDataURL(),width:w,height:h,preserveAspectRatio:'none',result:'curve'});
   op('feDisplacementMap',{in:'soft',in2:'curve',scale:height*1.52,xChannelSelector:'R',yChannelSelector:'G'});
   holder.append(filter);
   maps.set(key,'url(#'+id+')');
   return maps.get(key);
 }
 if(window.chrome&&CSS.supports('backdrop-filter','url(#optics)')){
   const sizes=new ResizeObserver(entries=>{
     for(const {target} of entries){
       const w=target.offsetWidth,h=target.offsetHeight;
       if(w&&h){
         target.style.setProperty('--pad',Math.ceil(h*.52)+'px');
         target.style.setProperty('--lens',lens(w,h));
       }
     }
   });
   panes.forEach(el=>sizes.observe(el));
 }
 for(const pane of panes){
   const cursor=pane.matches('.dock,.pager')?document.createElement('span'):null;
   if(cursor){
     cursor.className='liquid-cursor';cursor.setAttribute('aria-hidden','true');
     pane.prepend(cursor);
   }
   function glide(e){
     if(calm.matches)return;
     const rect=pane.getBoundingClientRect();
     const x=(e.clientX-rect.x)/rect.width,y=(e.clientY-rect.y)/rect.height;
     pane.style.setProperty('--glint',Math.round(x*100)+'%');
     pane.style.setProperty('--height',Math.round(y*100)+'%');
     const button=e.target.closest('button');
     if(cursor&&button){
       cursor.style.setProperty('--x',button.offsetLeft+'px');
       cursor.classList.add('on');
     }
   }
   function rest(){
     cursor?.classList.remove('on');
     pane.style.removeProperty('--glint');pane.style.removeProperty('--height');
   }
   pane.addEventListener('pointermove',glide,{passive:true});
   pane.addEventListener('pointerdown',glide,{passive:true});
   pane.addEventListener('pointerleave',rest);
   pane.addEventListener('pointercancel',rest);
   pane.addEventListener('pointerup',e=>{if(e.pointerType==='touch')rest()});
 }
})();

