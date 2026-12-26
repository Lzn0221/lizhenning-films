'use strict';
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s)),keys=Object.keys(works),N=keys.length;
const mod=x=>((x%N)+N)%N,dist=(i,v)=>mod(i-v+N/2)-N/2,limit=(x,l,h)=>Math.max(l,Math.min(h,x));
const stage=$('#stage'),ring=$('#ring'),ruler=$('#ruler'),scale=$('#scale'),panel=$('#panel'),movie=$('#movie'),sky=$('.halo'),lab=makeLab();
const reduce=matchMedia('(prefers-reduced-motion:reduce)'),coarse=matchMedia('(pointer:coarse)');
const cards=[],pictures=[],notches=[],root=document.documentElement;
const play='<svg><use href="#play"/></svg>';
let pos=0,target=0,speed=0,selected=-1,key='frame',mode='home',pressed=null,touched=0,tiltX=0,tiltY=0,tiltDX=0,tiltDY=0,raf=0,prevT=0,W,H,step,Wscreen,filterId=0,toastTimeout;
const home=makeHome();
for(const [i,k] of keys.entries()){
 const w=works[k],p=document.createElement('div'),tile=document.createElement('button');
 p.className='panel';p.dataset.id=k;
 p.setAttribute('aria-hidden','true');
 p.innerHTML='<div class="face"><img draggable="false" alt="" src="cover/'+k+'.webp" fetchpriority="'+(i<2||i===N-1?'high':'auto')+'"></div><div class="mirror"><img alt="" draggable="false" src="cover/'+k+'.webp"></div>';
 ring.append(p);cards.push(p);pictures.push(p.querySelector('img'));
 tile.dataset.id=k;tile.className='tile';
 tile.setAttribute('aria-label','播放《'+w.title+'》6 秒片段');
 tile.innerHTML='<span><img src="cover/'+k+'.webp" alt=""><i>'+play+' 00:06</i></span><b>'+w.title+'<small>'+w.type+'</small></b>';
 const line=document.createElement('span');
 line.className='tileLead';line.id='lead-'+k;line.textContent=w.lead;tile.append(line);
 tile.setAttribute('aria-describedby',line.id);
 tile.onclick=()=>{pick(i,true);show('cinema',true)};
 $('#gallery').append(tile);
}
for(let j=-28;j<=28;j++){
 const b=document.createElement('i');b.className=j%10===0?'major':j%5===0?'mid':'';ruler.append(b);notches.push(b)
}
function arrange(){
 Wscreen=innerWidth;
 const mobile=innerWidth<=780&&innerHeight>innerWidth;
 W=mobile?Math.min(.79*innerWidth,stage.clientHeight*1.4):Math.min(innerWidth*.445,Math.max(185,stage.clientHeight*1.69),1050);
 H=W/(mobile?1.62:2);
 for(const card of cards){card.style.width=W+'px';card.style.height=H+'px';card.style.margin=(-H/2)+'px 0 0 '+(-W/2)+'px'}
 step=scale.clientWidth/40;wake()
}
function wake(){if(!raf)raf=requestAnimationFrame(tick)}
function paint(){
 const fractional=pos*10-Math.floor(pos*10);
 for(let i=0;i<notches.length;i++){
  const j=i-28;
  const mark=notches[i];mark.style.left=(50+(j-fractional)*2.5)+'%';
  mark.className=(j+Math.floor(pos*10))%10===0?'major':(j+Math.floor(pos*10))%5===0?'mid':'';
 }
 if(mode!=='arc')return;
 for(let i=0;i<N;i++){
  const a=dist(i,pos),q=Math.abs(a),dir=Math.sign(a),card=cards[i];
  if(q>4){card.style.display='none';continue}
  card.style.display='';
  const r=Math.min(1,q),ease=r*r*(3-2*r),f=q-r;
  const off=(q<1?(.84*q+.028*Math.sin(Math.PI*q)):.84+.49*f)*W*dir;
  const ang=dir*(ease*53+f*5.2);
  const z=1-ease*.16-f*.142;
  const skew=reduce.matches?0:1;
  const drift=tiltX*W*.008*skew, driftY=tiltY*H*.014*skew;
  card.style.transform='translate3d('+(off+drift)+'px,'+(driftY+ease*H*.008)+'px,0) perspective('+(W*2.12)+'px) rotateY('+(ang+tiltX*1.55*skew)+'deg) rotateX('+(-tiltY*1.65*skew)+'deg) scale('+z+')';
  card.style.zIndex=String(Math.round(50-q*10));
  card.style.opacity=String(Math.max(0,(1-.10*ease-.22*f)*Math.min(1,(4-q)*1.7)));
 }
}
function switchIndex(i){
 if(i===selected)return;
 selected=i;key=keys[i];const w=works[key];
 root.style.setProperty('--tint',w.tint);
 $('#workTitle').textContent=w.title;$('#counter').textContent=String(i+1).padStart(2,'0')+' / '+N;
 $('#kind').textContent=w.type;
 $('#lead').textContent=w.lead;
 $('#noteBtn').setAttribute('aria-label','阅读《'+w.title+'》作品简介');
 scale.setAttribute('aria-valuenow',String(i+1));scale.setAttribute('aria-valuetext',w.title);
 $('#watch').setAttribute('aria-label','播放《'+w.title+'》6 秒片段');
 if(mode==='lab')lab.set(key,pictures[i]);
 if(mode==='home')home.set(key);
 if(!reduce.matches)for(const el of [$('#workTitle'),$('#lead')])el.animate([{opacity:.4,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:250});
}
function tick(t){
 raf=0;const dt=Math.min(.033,Math.max(.004,(t-prevT)/1000));prevT=t;
 if(!pressed){
  if(reduce.matches){pos=target;speed=0}
  else{
   const stiffness=16,dy=pos-target,b=speed+stiffness*dy,decay=Math.exp(-stiffness*dt);
   pos=target+(dy+b*dt)*decay;speed=(speed-stiffness*b*dt)*decay;
   if(Math.abs(pos-target)<.0004&&Math.abs(speed)<.009){pos=target;speed=0}
  }
 }
 tiltX+=(tiltDX-tiltX)*.13;tiltY+=(tiltDY-tiltY)*.13;
 switchIndex(mod(Math.round(pos)));paint();
 if(!pressed&&(pos!==target||Math.abs(tiltX-tiltDX)>.005||Math.abs(tiltY-tiltDY)>.005))wake();
}
function pick(i,instant=false){
 pressed=null;stage.classList.remove('dragging','over');target=Math.round(pos+dist(mod(i),pos));speed=0;
 if(instant){pos=target;switchIndex(mod(target));paint()}
 wake()
}
function advance(d){pick(target+d)}
function grip(obj){
 obj.addEventListener('pointerdown',e=>{
  if(e.button!==0||pressed)return;
  const el=e.target.closest('.panel');
  obj.setPointerCapture(e.pointerId);
  pressed={obj,id:e.pointerId,start:e.clientX,y:e.clientY,x:e.clientX,p:pos,v:0,t:e.timeStamp,moved:false,idx:el?keys.indexOf(el.dataset.id):-1};speed=0;target=pos;
 });
 obj.addEventListener('pointermove',e=>{
  const a=pressed;
  if(!a||a.obj!==obj||a.id!==e.pointerId)return;
  const dx=e.clientX-a.start;
  if(!a.moved&&Math.abs(dx)<5)return;
  a.moved=true;stage.classList.add('dragging');
  const speedScale=obj===stage?Math.max(135,W*.62):Math.max(45,step*10);
  pos=a.p-dx/speedScale;
  const elapsed=e.timeStamp-a.t;
  if(elapsed>2)a.v=.4*a.v+.6*(a.x-e.clientX)*1000/(elapsed*speedScale);
  a.t=e.timeStamp;a.x=e.clientX;wake()
 });
 function release(e){
  const a=pressed;
  if(!a||a.obj!==obj||a.id!==e.pointerId)return;
  pressed=null;stage.classList.remove('dragging');
  if(a.moved||e.type==='pointercancel'){
   const v=(e.timeStamp-a.t>90||e.type==='pointercancel')?0:limit(a.v,-10,10);
   target=Math.round(pos+v*.11);
   if(obj===stage&&Math.abs(e.clientX-a.start)>42&&target===Math.round(a.p))target+=Math.sign(a.start-e.clientX);
   speed=v;wake();return;
  }
  if(obj===scale){
   const box=scale.getBoundingClientRect();
   pick(Math.round(pos+((e.clientX-box.left)/box.width-.5)*4));
  }else if(a.idx>=0&&a.idx===selected){pick(selected,true);show('cinema',true)}
  else if(a.idx>=0)pick(a.idx);
  else if(Math.abs(a.start-Wscreen/2)>W*.5)advance(a.start<Wscreen/2?-1:1);
  else pick(selected);
 }
 obj.onpointerup=release;obj.onpointercancel=release;
}
grip(stage);grip(scale);
stage.addEventListener('pointermove',e=>{
 if(e.pointerType==='touch'||pressed)return;
 const b=stage.getBoundingClientRect();
 tiltDX=(e.clientX/innerWidth-.5)*2;tiltDY=((e.clientY-b.top)/b.height-.5)*2;
 stage.classList.toggle('over',e.target.closest('.panel')===cards[selected]);wake()
});
stage.onpointerleave=()=>{tiltDX=tiltDY=0;stage.classList.remove('over');wake()};
let wheelT=0,wheelAmount=0;
window.addEventListener('wheel',e=>{
 if(panel.open||mode==='grid'||mode==='home'||pressed||e.ctrlKey||e.target.matches('input'))return;
 e.preventDefault();
 const v=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode?25:1);
 if(e.timeStamp-wheelT<260){wheelAmount=0;return}
 wheelAmount+=v;
 if(Math.abs(wheelAmount)>28){advance(Math.sign(wheelAmount));wheelT=e.timeStamp;wheelAmount=0}
},{passive:false});
$('#next').onclick=()=>advance(1);$('#prev').onclick=()=>advance(-1);
let previous='#exhibit';
function view(v){
 const before=mode;mode=v;document.body.dataset.mode=v;
 const panes={home:'#home',arc:'#exhibit',grid:'#library',lab:'#lab'};
 for(const [name,id] of Object.entries(panes))$(id).hidden=name!==v;
 $$('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===v)));
 const now=panes[v];
 if(before!==v&&!reduce.matches)$(now).animate([{opacity:.15,transform:'translateY(12px) scale(.975)'},{opacity:1,transform:'none'}],{duration:390,easing:'cubic-bezier(.2,.8,.3,1)'});
 if(v==='lab')lab.show(key,pictures[selected]);else lab.hide();
 if(v==='home')home.set(key);else home.stop();
 if(before!==v)window.scrollTo(0,0);
 previous=now;arrange()
}
$$('[data-view]').forEach(b=>b.onclick=()=>{
 const v=b.dataset.view;view(v);
 if(v==='home'){history.replaceState(null,'',location.pathname);window.scrollTo(0,0)}
});
$('#brand').onclick=()=>{view('home');pick(0,true);window.scrollTo(0,0);history.replaceState(null,'',location.pathname)};
const categoryLinks=['#works','#culture','#stories','#animation','#commercial'];
$$('#filter button').forEach((b,i)=>b.onclick=()=>{
 filterId=i;
 $$('#filter button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn===b)));
 let j=0;$$('.tile').forEach(el=>{el.hidden=!!i&&works[el.dataset.id].cat!==i;if(!el.hidden&&!reduce.matches)el.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:265,delay:Math.min(j++*28,180),fill:'backwards'})});
});
function hidePanel(){releaseClip(movie);if(panel.open)panel.close()}
function nextWork(){
 const group=mode==='grid'&&filterId?keys.filter(k=>works[k].cat===filterId):keys;
 return group[(group.indexOf(key)+1)%group.length];
}
function show(page,playNow=false){
 const w=works[key];
 home.stop();
 $('#fxClip').pause();
 if(boundClips.has(movie))releaseClip(movie);
 panel.dataset.page=page;
 $('#panelTitle').textContent={cinema:w.title+(w.muted?' · 静音':'')+'　00:06',essay:'作品简介',profile:'关于我',shortcuts:'控制方式',shader:'实验代码'}[page];
 if((page==='essay'||page==='cinema')&&/^#(intro|film)\//.test(location.hash)){
  const path=(page==='essay'?'#intro/':'#film/')+key;
  if(location.hash!==path) history.replaceState(null,'',path)
 }
 $('#shareThis').hidden=page!=='cinema'&&page!=='essay';
 for(const el of $$('#panel>article,#cinema'))el.hidden=el.id!==page;
 if(page==='cinema'){
  $('#filmSummary').textContent=w.story;
  $('#filmGenre').textContent=w.type;
  $('#videoError').hidden=true;
  movie.poster='cover/'+key+'.webp';movie.preload='metadata';
  $('#direct').href='film/'+key+'.mp4?v=6';movie.setAttribute('aria-label',w.title);
  const title=$('#panelTitle').textContent;
  $('#panelTitle').textContent=w.title+'　加载中…';
  loadClip(movie,key,()=>{
   $('#panelTitle').textContent=title;
   if(playNow)movie.play().catch(()=>{});
  });
 }
 if(page==='essay'){
  $('#essayCover').src='cover/'+key+'.webp';$('#essayGenre').textContent=w.type;
  $('#nextName').textContent=works[nextWork()].title;
  $('#filmName').textContent=w.title;$('#story').textContent=w.story;
  $('#note').textContent=w.note;$('#credit').textContent=w.credit
 }
 if(page==='shader'){
  const s=lab.sample();$('#fxName').textContent=s[0];$('#fxIntro').textContent=s[1];$('#sourceText').textContent=s[2]
 }
 if(!panel.open)panel.showModal();
 panel.scrollTop=0;$('#quit').focus({preventScroll:true});
}
function close(){
 if(/^#(intro|film)\//.test(location.hash)||location.hash==='#about'||location.hash==='#awards')history.replaceState(null,'',location.pathname);
 hidePanel();
}
function route(){
 const h=location.hash;
 hidePanel();
 if(!h||h==='#home'||h==='#camera')view('home');
 if(h==='#camera')requestAnimationFrame(()=>$('#camera').scrollIntoView({block:'center',behavior:reduce.matches?'instant':'smooth'}));
 if(h==='#gallery')view('arc');
 if(h.startsWith('#gallery/')&&keys.includes(h.slice(9))){pick(keys.indexOf(h.slice(9)),true);view('arc')}
 if(h.startsWith('#film/')&&keys.includes(h.slice(6))){pick(keys.indexOf(h.slice(6)),true);show('cinema')}
 if(h.startsWith('#intro/')&&keys.includes(h.slice(7))){pick(keys.indexOf(h.slice(7)),true);show('essay')}
 if(h==='#about'||h==='#awards'){show('profile');if(h==='#awards')$('#awards').scrollIntoView()}
 if(categoryLinks.includes(h)){view('grid');$$('#filter button')[categoryLinks.indexOf(h)].click()}
 if(h==='#lab')view('lab');
 if(h.startsWith('#lab/')){const [,k,m,p,d]=h.split('/');if(keys.includes(k))pick(keys.indexOf(k),true);view('lab');lab.apply(m,p,d)}
}
window.addEventListener('hashchange',route);
movie.addEventListener('error',()=>{if(movie.hasAttribute('src'))$('#videoError').hidden=false});
$('#quit').onclick=close;panel.oncancel=e=>{e.preventDefault();close()};
panel.onclick=e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}};
$('#noteBtn').onclick=$('#readNote').onclick=()=>show('essay');
$('#nextEssay').onclick=()=>{pick(keys.indexOf(nextWork()),true);show('essay')};
$('#fromEssay').onclick=$('#watch').onclick=()=>show('cinema',true);
$('#bioLink').onclick=()=>show('profile');$('#source').onclick=()=>show('shader');
$('#replay').onclick=()=>{movie.currentTime=0;movie.play().catch(()=>{})};
$('#inLab').onclick=()=>{close();view('lab')};
$('#shortcut').onclick=()=>show('shortcuts');
document.addEventListener('keydown',e=>{
 if(panel.open||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input'))return;
 if(e.key==='?'&&!e.repeat){show('shortcuts');return}
 if(/^[123]$/.test(e.key)){view(['arc','grid','lab'][Number(e.key)-1]);return}
 if(e.key==='Escape'){if(mode!=='home')view('arc');return}
 if(mode==='grid')return;
 if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
 e.preventDefault();if(e.key==='Home')pick(0);else if(e.key==='End')pick(N-1);else advance(e.key==='ArrowLeft'?-1:1)
 }
 if(e.code==='Space'&&!e.repeat&&!e.target.matches('button')){e.preventDefault();if(mode==='lab')$('#renderPlay').click();else if(mode==='home')$('#screenPlay').click();else show('cinema',true)}
});
async function copy(text,msg){
 try{await navigator.clipboard.writeText(text);const tip=panel.open?$('#dialogToast'):$('#pageToast');tip.textContent=msg;clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>tip.textContent='',2100)}
 catch{window.prompt('复制',text)}
}
async function share(film){
 const intro=film&&panel.dataset.page==='essay';
 const suffix=film?(intro?'#intro/':'#film/')+key:mode==='lab'?'#lab/'+key+'/'+$('[data-fx][aria-pressed=true]').dataset.fx+'/'+$('#power').value+'/'+$('#density').value:mode==='grid'?categoryLinks[filterId]:mode==='arc'?'#gallery/'+key:'';
 const url=new URL('index.html',location.href).href+suffix;
 if(navigator.share&&coarse.matches){try{await navigator.share({title:film?works[key].title:document.title,url});return}catch(e){if(e.name==='AbortError')return}}
 return copy(url,intro?'已复制简介链接':film?'已复制作品链接':mode==='lab'?'已复制实验链接':'已复制作品集链接')
}
$('#copyCode').onclick=()=>copy($('#sourceText').textContent,'代码已复制');
$('#shareThis').onclick=()=>share(true);$('.shareSite').onclick=()=>share(false);
window.addEventListener('resize',arrange);
switchIndex(0);arrange();paint();route();
(function ambience(){
 const c=$('#dust'),g=c.getContext('2d'),stars=Array.from({length:155},()=>[Math.random(),Math.random(),Math.random(),Math.random()*6.28]);
 let last=0,velocity=0;
 function render(t){
  if(!reduce.matches)requestAnimationFrame(render);
  if(t-last<50||document.hidden||panel.open||mode!=='arc')return;
  last=t;
  if(c.width!==innerWidth||c.height!==innerHeight){c.width=innerWidth;c.height=innerHeight}
  const w=c.width,h=c.height;
  velocity=.75*velocity+.25*limit(speed,-7,7);g.clearRect(0,0,w,h);
  for(let i=0;i<stars.length;i++){
   const s=stars[i],v=s[2];s[0]=(s[0]+1+.00036*v-.001*velocity*v)%1;
   const x=s[0]*w+tiltX*v*11,y=s[1]*h+Math.sin(t*.00018+s[3])*7+tiltY*v*8;
   g.fillStyle='rgba(245,242,229,'+(.12+v*.3+.09*Math.sin(s[3]+t*.001))+')';g.fillRect(x,y,.5+v+Math.abs(velocity)*v*1.6,.45+v);
  }
 }
 requestAnimationFrame(render)
})();
