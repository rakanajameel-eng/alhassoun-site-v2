const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion:reduce)');
document.documentElement.classList.add('js');

/* ---------- موضع الرحلة: 0 البحر، 1 الميناء، 2 الجمارك، 3 الطريق، 3.6 الوصول ---------- */
const journey=$('#journey'),panels=$$('.panel'),inner=panels.map(p=>p.firstElementChild),track=$('.track'),links=$$('.track a');
const END=3.6;let keys=[],target=0;
function measure(){
  const vh=innerHeight,top=journey.offsetTop;
  keys=panels.map((p,i)=>i?top+p.offsetTop+p.offsetHeight/2-vh/2:0);
  keys.push(top+journey.offsetHeight-vh);
}
function progress(){
  const y=scrollY;
  for(let i=0;i<keys.length-1;i++)if(y<keys[i+1]){const t=(y-keys[i])/(keys[i+1]-keys[i]);return Math.max(0,i+t*(i===3?END-3:1))}
  return END;
}
/* ---------- المشاهد الحقيقية: كل مشهد ينفتح فوق اللي قبله مثل أضلاع الحاوية ---------- */
const shots=$$('.shot'),small=matchMedia('(max-width:860px)'),SLATS=7,saver=navigator.connection?.saveData;
let paused=false,cover=0;
function clip(r){
  if(r>=1)return 'none';
  const w=100/SLATS,p=[];
  for(let i=0;i<SLATS;i++){ /* من اليمين لليسار، وكل ضلع يتأخر شوي عن اللي قبله */
    const k=Math.max(0,Math.min(1,r*1.7-i/SLATS*.7)),e=k*k*(3-2*k),x=100-i*w,l=x-w*e;
    p.push(`${x}% 0%,${l}% 0%,${l}% 100%,${x}% 100%,${x}% 0%`);
  }
  return `polygon(${p.join(',')})`;
}
function load(i){
  const s=shots[i];if(!s||s.v||calm.matches||saver)return;
  const v=s.v=document.createElement('video');
  v.muted=v.loop=v.playsInline=true;v.tabIndex=-1;v.disablePictureInPicture=true;
  v.addEventListener('playing',()=>v.classList.add('on'),{once:true});
  v.src=`media/${s.dataset.n}${small.matches?'-m':''}.mp4`;s.append(v);
}
function film(t){
  const live=tone==='film'&&!document.hidden;cover=0;
  const rs=shots.map((_,i)=>i?(calm.matches?+(t>i-.5):Math.max(0,Math.min(1,(t-i+.76)/.52))):1);
  rs.forEach((r,i)=>{if(r>=1)cover=i});
  shots.forEach((s,i)=>{
    const show=rs[i]>0&&i>=cover;
    s.style.visibility=show?'':'hidden';if(show)s.style.clipPath=clip(rs[i]);
    if(live&&show&&!paused){load(i);if(s.v?.paused)s.v.play().catch(()=>{})}else s.v?.pause();
  });
  if(live&&shots[cover].v?.readyState>2)load(cover+1);
}
small.addEventListener('change',()=>{shots.forEach(s=>{s.v?.remove();s.v=null});film(target)});
document.addEventListener('visibilitychange',()=>film(target));
shots[0].addEventListener('playing',()=>load(1),{capture:true,once:true});
let tone='';
function onScroll(){
  target=progress();
  const past=scrollY>journey.offsetTop+journey.offsetHeight-60;
  const t=past?'page':'film';
  if(t!==tone)document.body.dataset.tone=tone=t;
  track.style.setProperty('--u',Math.min(1,target/3));
  const cur=Math.min(3,Math.round(target));
  film(target);
  links.forEach((a,i)=>i===cur?a.setAttribute('aria-current','step'):a.removeAttribute('aria-current'));
  inner.forEach((el,i)=>{const d=Math.abs(target-i);el.style.opacity=Math.max(0,Math.min(1,(i===3&&target>3?1.25-d*2:1.45-d*3.4)));el.style.visibility=d>.62?'hidden':''});
}
links.forEach((a,i)=>a.addEventListener('click',e=>{e.preventDefault();scrollTo({top:keys[i],behavior:calm.matches?'auto':'smooth'})}));
addEventListener('scroll',onScroll,{passive:true});
addEventListener('resize',()=>{measure();onScroll()});
document.fonts?.ready.then(()=>{measure();onScroll()});
measure();onScroll();

const pause=$('.pause');
pause.addEventListener('click',()=>{paused=!paused;film(target);pause.setAttribute('aria-pressed',paused);pause.textContent=paused?'تشغيل الحركة':'إيقاف الحركة'});
pause.hidden=calm.matches||!!saver;
$$('.menu a').forEach(a=>a.addEventListener('click',()=>$('.menu').open=false));

/* ---------- الظهور مرة واحدة ---------- */
$$('.box').forEach((b,i)=>b.style.setProperty('--i',[0,1,0,1,2,0,1][i]));
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});
$$('.yard,.since').forEach(e=>io.observe(e));

/* ---------- الخريطة ---------- */
const route=$('.route'),pins=$$('.pin'),btns=$$('.ports button'),picked=$('.picked strong'),HQ=[590,248];
let current='';
function pick(id){
  current=id;const pin=pins.find(p=>p.dataset.id===id),btn=btns.find(b=>b.dataset.id===id);
  pins.forEach(p=>p.classList.toggle('on',p===pin));btns.forEach(b=>b.setAttribute('aria-pressed',b===btn));
  const name=btn.firstElementChild.textContent;picked.textContent=name;
  const [x,y]=pin.getAttribute('transform').match(/[\d.]+/g).map(Number),d=Math.hypot(x-HQ[0],y-HQ[1]);
  route.setAttribute('d',d<30?'':`M${x} ${y}Q${(x+HQ[0])/2} ${(y+HQ[1])/2-d*.28} ${HQ}`);
  if(!calm.matches)route.animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:900,easing:'cubic-bezier(.65,0,.35,1)'});
}
btns.forEach(b=>b.addEventListener('click',()=>pick(b.dataset.id)));
pins.forEach(p=>p.addEventListener('click',()=>pick(p.dataset.id)));
$$('.chips button').forEach(c=>c.addEventListener('click',()=>{
  const f=c.dataset.f,ok=k=>f==='all'||k===f;
  $$('.chips button').forEach(b=>b.setAttribute('aria-pressed',b===c));
  $$('.ports li').forEach(l=>l.hidden=!ok(l.dataset.kind));
  pins.forEach(p=>p.classList.toggle('off',!ok(p.dataset.kind)));
  const cur=pins.find(p=>p.dataset.id===current);
  if(!ok(cur.dataset.kind))pick(pins.find(p=>ok(p.dataset.kind)).dataset.id);
}));
pick('jeddah');

/* ---------- الطلب: يفتح بريد الزائر، ولا يرسل شيئًا من الموقع ---------- */
const form=$('#ask');
$('.picked a').addEventListener('click',()=>{form.port.value=picked.textContent});
form.addEventListener('submit',e=>{
  e.preventDefault();const {service,port,note}=form;
  const body=`السلام عليكم،\n\nالخدمة: ${service.value}\nالمنفذ: ${port.value}\nوصف الشحنة: ${note.value}\n`;
  location.href=`mailto:info@alhasoun.com?subject=${encodeURIComponent('طلب خدمة: '+service.value)}&body=${encodeURIComponent(body)}`;
  $('.done').textContent='إذا لم يُفتح البريد، راسلنا على info@alhasoun.com أو اتصل بنا.';
});
