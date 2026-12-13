(()=>{
const select=document.querySelector('select');
const names=['自动','低','中','高'];
names.forEach(n=>select.add(new Option(n)));
let mode=0;
try{mode=Number(localStorage.getItem('micro-gallery-quality'))||0}catch{}
select.selectedIndex=mode;
let tier,start,count;
function choose(){
 tier=mode||((navigator.deviceMemory<=4||navigator.hardwareConcurrency<=4)?1:2);
 start=performance.now()+1500;count=0;
}
choose();
window.galleryRatio=(original,area)=>tier===3?original:Math.min(original,tier===1?.65:1,Math.sqrt((tier===1?360000:1100000)/area));
select.onchange=()=>{
 mode=select.selectedIndex;
 try{localStorage.setItem('micro-gallery-quality',mode)}catch{}
 choose();select.blur();dispatchEvent(new CustomEvent('resize',{detail:'quality'}));
};
addEventListener('pageshow',()=>{try{const saved=Number(localStorage.getItem('micro-gallery-quality'))||0;select.selectedIndex=saved;if(saved!==mode)select.onchange()}catch{}});
function sample(t){
 if(!mode&&!document.hidden&&t>start){
 count++;
 if(t-start>=2600){
 const fps=count*1000/(t-start),old=tier;
 if(fps<23)tier=Math.max(1,tier-1);
 else if(fps>54&&tier===2)tier=3;
 if(old!==tier){dispatchEvent(new CustomEvent('resize',{detail:'quality'}));start=t+12000}else start=t;
 count=0;
 }
 }
 requestAnimationFrame(sample)
}
if(document.querySelector('nav'))requestAnimationFrame(sample);
})();
