/* Запоминаем только номер части у читателя. */
(()=>{
 const items=[...document.querySelectorAll('article section')],key='approach:place:2',n=Number(document.body.dataset.chapter);
 const read=document.querySelector('#read');
 if(read){
  try{
   const [saved,id]=JSON.parse(localStorage.getItem(key)||'[]');
   const file=saved==='development'?'development.html':saved==='strategy'?'strategy.html':'9-'+Number(saved)+'.html';
   const ch=saved==='development'?5:saved==='strategy'?4:Number(saved)>=4?Number(saved)+2:Number(saved);
   if(document.querySelector('.book-list a[href="'+file+'"]') && /^[a-z0-9-]+$/.test(id)){
    read.href=file+'#'+id;read.textContent='Продолжить · 9.'+Number(ch)+' →';
   }
  }catch{}
  return;
 }
 const bar=document.querySelector('.ribbon'),loc=document.getElementById('loc');
 let last=-2;
 function update(){
  const h=bar.offsetHeight,start=items[0].getBoundingClientRect().top;
  const i=items.findLastIndex(e=>e.getBoundingClientRect().top<=h+.2*innerHeight);
  if(last!==i){
   last=i;loc.textContent=i<0?'Глава 9.'+n:'9.'+n+'.'+(i+1)+' / '+items.length;
   if(i>=0)try{localStorage.setItem(key,JSON.stringify([n===4?'strategy':n===5?'development':n>=6?n-2:n,items[i].id]))}catch{}
  }
  const end=document.querySelector('.tail').getBoundingClientRect().top;
  document.documentElement.style.setProperty('--pct',(100*Math.min(1,Math.max(0,(h-start)/Math.max(1,end-start-innerHeight+h))))+'%')
 }
 for(const e of ['pageshow','resize','scroll'])window.addEventListener(e,update,{passive:true});
 document.addEventListener('toggle',update,true);document.fonts.ready.then(update);update();
 let hidden=[];
 window.addEventListener('beforeprint',()=>{hidden=[...document.querySelectorAll('details:not([open])')];hidden.forEach(d=>d.open=true)});
 window.addEventListener('afterprint',()=>hidden.forEach(d=>d.open=false));
})();
