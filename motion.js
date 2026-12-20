'use strict';
(function(){
const intro=$('#prologue'),corridor=$('.passage'),plate=$('#lastFrame'),icon=$('.proTitle'),shade=$('#lightpath'),g=shade.getContext('2d');
const skip=$('#skipStart'),clock=$('.proMeta b'),track=$('#proTime'),again=$('#again');
const doc=document.documentElement;
const bounds=t=>Math.max(0,Math.min(1,t)),sCurve=t=>t*t*(3-2*t);
const ease=(a,b,x)=>sCurve(bounds((x-a)/(b-a)));
const pi=Math.PI;
let moving=false,focusBack=false,mx=0,my=0,frameID=0,base=0,limitTime=0;
let s=349;function rand(){s=s*16807%2147483647;return s/2147483647}
const sparks=Array.from({length:430},()=>[rand()*2*pi,rand(),rand(),rand()]);
const pieces=[];
function setup(){
 const order=['station','fujian','gate','time','keming','pomelo','qilu','drop','order','sand','oil','frame'];
 const count=innerWidth>790?18:14;
 for(let i=0;i<count;i++){
  const el=document.createElement('div');el.className='celluloid';
  el.innerHTML='<img alt="" src="cover/'+order[i%order.length]+'.webp">';
  corridor.append(el);pieces.push(el)
 }
}
function project(t,w,h,exit){
 const ratio=w/h,portrait=ratio<1,small=Math.min(w,h);
 const f=portrait?1.44*w:w*.9;
 const size=(portrait?.57:.35)*w;
 const slip=t*.61+Math.pow(t,3)*1.8+exit*1.65;
 corridor.style.perspective=f+'px';
 for(let i=0;i<pieces.length;i++){
  const side=i%2===0?-1:1,j=i>>1,el=pieces[i];
  const depth=.63+Math.floor(j/3)*1.24+(j%3)*.27+(side===1?.13:0)-slip;
  if(depth<.21||depth>4.6){el.style.visibility='hidden';continue}
  el.style.visibility='';
  const a=(j%3-1),rot=(1-t)*(-11)+Math.sin(t*3+j*.8)*3.4+exit*11;
  const px=side*w*(portrait?.61:.545)*(1-.22*Math.abs(a))*.96;
  const py=a*h*(portrait?.47:.415)+(side===1?1:-1)*Math.sin(t*3+j*.48)*h*.061;
  const theta=rot*pi/180, x=px*Math.cos(theta)-py*Math.sin(theta)+mx*small*.044, y=px*Math.sin(theta)+py*Math.cos(theta)+my*small*.035;
  el.style.width=size+'px';el.style.height=size*.61+'px';el.style.padding=0;
  el.style.transform='translate3d('+x+'px,'+y+'px,'+((1-depth)*f)+'px) rotateZ('+rot+'deg) rotateY('+side*(40+6*Math.sin(t*2))+'deg) rotateX('+(-a*25)+'deg) translate(-50%,-50%)';
  el.style.opacity=String((.93-.13*depth)*ease(.24,.5,depth)*(1-exit));
 }
}
function lights(t,w,h,exit){
 const k=Math.min(w,h),x=w*.5,y=h*.5;
 g.clearRect(0,0,w,h);g.save();g.translate(x,y);g.globalCompositeOperation='lighter';
 const a=ease(0,.135,t)*(1-ease(.52,.84,t)),zoom=ease(.5,.85,t);
 const r=k*(w<h?.388:.265)*(1+.15*(1-a)+zoom*.91);
 const focus=r*(1.25+zoom);
 const flare=g.createRadialGradient(0,0,0,0,0,focus);
 flare.addColorStop(0,'rgba(254,198,123,'+(.055+zoom*.24)+')');
 flare.addColorStop(.52,'rgba(205,109,44,.065)');flare.addColorStop(1,'rgba(0,0,0,0)');
 g.fillStyle=flare;g.fillRect(-focus,-focus,2*focus,2*focus);
 g.save();g.rotate(.085-t*.36);
 for(let j=0;j<3;j++){
  const radius=r*(1+j*.082);
  g.strokeStyle='rgba(249,212,142,'+(a*[.42,.15,.075][j])+')';g.lineWidth=j===0?1:.8;
  g.beginPath();g.arc(0,0,radius,0,pi*2);g.stroke()
 }
 for(let j=0;j<120;j++){
  g.rotate(pi/60);
  const major=j%10===0,mid=j%5===0;
  g.fillStyle='rgba(245,201,139,'+(a*(major?.84:.43))+')';
  g.fillRect(r+2,-.55,r*(major?.059:mid?.032:.014),1.1)
 }
 g.restore();
 for(const [theta,rad,s,l] of sparks){
  const angle=theta+t*(.08+rad*.1),z=((rad+3-t*.68-zoom*.6)%1);
  const b=(.14+s*.12)/(.1+z)*k;
  const gain=Math.min(1,b/(k*.5))*ease(.04,.17,z)*(1-exit);
  const vx=Math.cos(angle),vy=Math.sin(angle);
  const streak=(.6+1.5*s+b*(.002+zoom*.091))*(.45+l);
  g.strokeStyle='rgba(246,'+Math.floor(138+l*100)+',114,'+(gain*(.27+.67*l))+')';g.lineWidth=.45+s*1.1;
  g.beginPath();g.moveTo(vx*b,vy*b);g.lineTo(vx*(b+streak),vy*(b+streak));g.stroke()
 }
 const burst=.7*Math.exp(-((t-.16)**2)/.003)+.9*Math.exp(-((t-.64)**2)/.003);
 if(burst>.002){
  const lens=g.createRadialGradient(0,0,0,0,0,k*.48);lens.addColorStop(0,'rgba(255,211,144,'+burst+')');lens.addColorStop(1,'rgba(254,150,71,0)');
  g.save();g.translate(0,(.16-t)*k*.16);g.scale(2,.032);g.fillStyle=lens;g.fillRect(-k,-k,2*k,2*k);g.restore();
 }
 g.restore()
}
function end(){
 if(!moving&&!doc.classList.contains('premiere'))return;
 moving=false;cancelAnimationFrame(frameID);clearTimeout(limitTime);clearTimeout(window.openingGuard);
 doc.classList.remove('premiere');corridor.replaceChildren();pieces.length=0;
 shade.width=1;shade.height=1;
 if(location.hash==='#opening')history.replaceState(null,'',location.pathname);
 if(focusBack&&document.activeElement===skip)again.focus({preventScroll:true});else skip.blur();
 try{sessionStorage.setItem('lz.opening.7','viewed')}catch{}
}
function animate(now){
 if(!moving)return;
 if(document.hidden||mode!=='home'||panel.open){end();return}
 if(!base)base=now;
 const w=intro.clientWidth,h=intro.clientHeight;
 const t=bounds((now-base)/(w<h?2580:2910));
 if(t===1||!w||!h){end();return}
 const px=Math.min(1.6,devicePixelRatio,1550/Math.max(w,h));
 if(shade.width!==Math.round(w*px)||shade.height!==Math.round(h*px)){
  shade.width=Math.round(w*px);shade.height=Math.round(h*px);g.setTransform(px,0,0,px,0,0)
 }
 const exit=ease(.57,.844,t),arrive=ease(.58,.943,t);
 project(t,w,h,exit);lights(t,w,h,exit);
 const nameOpacity=ease(.01,.2,t)*(1-ease(.5,.67,t));
 icon.style.opacity=nameOpacity;
 icon.style.transform='translate3d('+(-mx*10)+'px,'+(-my*9)+'px,0) scale('+(.81+.17*ease(0,.23,t)+.11*t+.30*ease(.52,.72,t))+')';
 const b=$('#split').getBoundingClientRect();
 const left=(b.x+b.width*.5-w*.5)*arrive,top=(b.y+b.height*.5-h*.5)*arrive;
 plate.style.width=b.width+'px';plate.style.height=b.height+'px';
 plate.style.opacity=ease(.59,.69,t);
 plate.style.transform='translate(-50%,-50%) translate3d('+left+'px,'+top+'px,0) scale('+(.035+.965*arrive)+')';
 intro.style.opacity=1-ease(.799,1,t);
 track.style.transform='scaleX('+t+')';
 const n=Math.floor(t*72);clock.textContent='00:0'+Math.floor(n/24)+':'+String(n%24).padStart(2,'0');
 frameID=requestAnimationFrame(animate)
}
function start(repeat=false){
 if(moving)return;
 if(repeat){
  if(mode!=='home')view('home');
  window.scrollTo(0,0);home.stop();pick(0,true)
 }
 if(!repeat&&scrollY>30){end();return}
 focusBack=repeat;base=0;moving=true;mx=my=0;clearTimeout(window.openingGuard);
 doc.classList.add('premiere');intro.style.opacity=1;icon.style.opacity=0;plate.style.opacity=0;
 limitTime=setTimeout(end,3800);
 setup();skip.focus({preventScroll:true});frameID=requestAnimationFrame(animate)
}
again.onclick=()=>start(true);skip.onclick=end;
intro.addEventListener('click',end);
intro.addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5});
window.addEventListener('keydown',e=>{if(moving){e.preventDefault();e.stopImmediatePropagation();end()}},true);
window.addEventListener('wheel',e=>{if(moving){e.stopImmediatePropagation();end()}},{passive:true,capture:true});
window.addEventListener('scroll',()=>{if(moving&&window.scrollY>12)end()},{passive:true});
window.addEventListener('hashchange',()=>{
 if(location.hash==='#opening'&&!reduce.matches){start(true);return}
 end()
});
window.addEventListener('pagehide',end);
if(doc.classList.contains('premiere'))start()
})();

/* Scroll-linked film table, photographic loupe and hand gestures. */
(function(){
 const feature=$('.feature'),stage=$('#split'),plane=$('.plane'),hero=$('.statement');
 const rail=$('#wipe'),ascii=$('#ascii'),monitor=$('.monitor'),strip=$('#rushes'),reel=$('.reelSpan');
 const probe=document.createElement('canvas');probe.id='probe';probe.setAttribute('aria-hidden','true');
 stage.insertBefore(probe,$('.beam'));const g=probe.getContext('2d');
 const u=x=>Math.max(0,Math.min(x,1)),soft=x=>u(x)*u(x)*(3-2*u(x));
 const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
 const point={x:0,y:0,ax:0,ay:0,dx:0,dy:0,angle:0,opacity:0,visible:false,px:0,py:0};
 let w=0,h=0,bounds,top=0,maxTop=0,viewHeight=0,current=scrollY,filmY=0,camY=0,filmLeft=0,dragShift=0,cap=0;
 let raf=0,last=0,fadeTimer=0,drag=null,slide=null,cancelClick=false,prev=null,dragging=false;
 function later(){if(!raf)raf=requestAnimationFrame(render)}
 for(let i=0;i<N;i++){
  const k=keys[i],b=document.createElement('button');
  b.setAttribute('aria-label','播放《'+works[k].title+'》选段');
  b.innerHTML='<img alt="" src="cover/'+k+'.webp" draggable="false"><b><i>'+String(i+1).padStart(2,'0')+'</i>'+works[k].title+'</b><svg><use href="#play"/></svg>';
  b.onclick=e=>{if(cancelClick&&e.detail)return;pick(i,true);show('cinema',true)};
  b.onfocus=()=>{if(!b.matches(':focus-visible')||reduce.matches)return;
   const center=clamp(b.offsetLeft+b.offsetWidth*.5-innerWidth*.5,0,cap);
   dragShift+=center-filmLeft;later()
  };
  strip.append(b)
 }
 function measure(){
  if(mode!=='home')return;
  bounds=stage.getBoundingClientRect();w=bounds.width;h=bounds.height;
  viewHeight=innerHeight;top=scrollY+bounds.top;
  maxTop=Math.max(document.documentElement.scrollHeight-viewHeight,1);
  filmY=reel.getBoundingClientRect().top+scrollY;
  camY=monitor.getBoundingClientRect().top+scrollY;
  cap=Math.max(0,strip.scrollWidth-reel.clientWidth);
  const dpr=Math.min(1.45,devicePixelRatio,1750/Math.max(w,1));
  probe.width=Math.round(w*dpr);probe.height=Math.round(h*dpr);g.setTransform(dpr,0,0,dpr,0,0);
  later()
 }
 function clearPointer(){
  stage.classList.remove('onRail');point.visible=false;point.ax=point.ay=0;later()
 }
 function watch(e){
  if(mode!=='home'||panel.open||reduce.matches||!bounds)return;
  const x=e.clientX-bounds.left,y=e.clientY-(top-scrollY);
  point.ax=clamp((e.clientX/innerWidth-.5)*2,-1,1);point.ay=clamp(y/h*2-1,-1,1);
  if(e.target===rail&&!dragging){
   const near=Math.abs(x-w*rail.value/100)<30;
   stage.classList.toggle('onRail',near);
   point.visible=!near;
   if(point.opacity<.02){point.x=x;point.y=y}
   point.dx=x;point.dy=y;clearTimeout(fadeTimer);
   fadeTimer=setTimeout(()=>{point.visible=false;later()},1050)
  }else point.visible=false;
  later()
 }
 feature.addEventListener('pointermove',watch,{passive:true});feature.addEventListener('pointerleave',clearPointer);
 rail.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'&&Math.abs(e.clientX-bounds.left-w*rail.value/100)>34){
   e.preventDefault();slide={x:e.clientX,y:e.clientY,id:e.pointerId,val:rail.value};rail.setPointerCapture(e.pointerId);
   watch(e)
  }else{dragging=true;point.visible=false;stage.classList.add('onRail');later()}
 });
 rail.addEventListener('input',()=>{if(slide)rail.value=slide.val;later()});
 function finishGesture(e){
  if(slide&&slide.id===e.pointerId){
   const dx=e.clientX-slide.x,dy=e.clientY-slide.y;
   if(e.type==='pointerup'&&Math.abs(dx)>42&&Math.abs(dx)>1.25*Math.abs(dy))pick(selected-Math.sign(dx),true);
   rail.value=slide.val;slide=null;rail.dispatchEvent(new Event('input'));
  }
  dragging=false;point.visible=false;later()
 }
 for(const kind of ['pointerup','pointercancel','lostpointercapture'])rail.addEventListener(kind,finishGesture);
 // Horizontal drag moves film directly. Vertical touch is native page scrolling.
 strip.addEventListener('pointerdown',e=>{
  if(reduce.matches||e.button!==0)return;
  cancelClick=false;drag={id:e.pointerId,x:e.clientX,shift:dragShift,button:e.target.closest('button')};
  if(drag.button)drag.button.setPointerCapture(e.pointerId)
 });
 strip.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const x=drag.x-e.clientX;
  if(Math.abs(x)>6){cancelClick=true;strip.classList.add('pulling')}
  if(cancelClick){dragShift=drag.shift+x;later()}
 });
 function haltDrag(){drag=null;strip.classList.remove('pulling')}
 strip.onpointerup=strip.onpointercancel=strip.onlostpointercapture=haltDrag;
 function loupe(t,x,y,z){
 const q=point;
  g.clearRect(0,0,w,h);
  if(q.opacity<.008||!ascii.width||reduce.matches)return;
  const r=Math.min(92,w*.108,h*.165)*(1-(1-q.opacity)*.22),xx=q.x,yy=q.y;
  g.save();g.globalAlpha=q.opacity;g.translate(xx,yy);
  const glow=g.createRadialGradient(0,0,r*.6,0,0,r*1.4);
  glow.addColorStop(0,'rgba(22,12,6,0)');glow.addColorStop(.69,'rgba(231,165,86,.29)');glow.addColorStop(1,'rgba(233,170,103,0)');
  g.fillStyle=glow;g.fillRect(-2*r,-2*r,4*r,4*r);
  g.save();g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.clip();
  const scale=z*1.28;
  g.translate((w/2+x-xx)*1.28,(h/2+y-yy)*1.28);g.scale(scale,scale);
  const src=+rail.value*w/100<xx?($('#splitVideo').hidden?$('#still'):$('#splitVideo')):ascii;
  if(src===ascii)g.drawImage(src,-w/2,-h/2,w,h);
  else if(src.videoWidth||src.naturalWidth){
   const sw=src.videoWidth||src.naturalWidth,sh=src.videoHeight||src.naturalHeight,bw=Math.min(sw,w/h*sh),bh=bw*h/w;
   g.drawImage(src,(sw-bw)*.5,(sh-bh)*.02,bw,bh,-w/2,-h/2,w,h);
  }
  g.restore();
  g.strokeStyle='#ffe9bfc9';g.lineWidth=1;g.beginPath();g.arc(0,0,r+.5,0,Math.PI*2);g.stroke();
  g.rotate(t*.00042);g.fillStyle='#ffe1a4cc';
  for(let i=0;i<48;i++){g.rotate(Math.PI/24);g.fillRect(r+3,-.6,i%6?2:6,1.2)}
  g.restore()
 }
 function render(t){
  raf=0;if(mode!=='home'||!w)return;
  const e=1-Math.exp(-Math.min(64,t-last)/85);last=t;
  const q=point;
  current+=e*(scrollY-current);if(Math.abs(current-scrollY)<.35)current=scrollY;
  q.x+=(q.dx-q.x)*e*1.28;q.y+=(q.dy-q.y)*e*1.28;q.px+=(q.ax-q.px)*e*.72;q.py+=(q.ay-q.py)*e*.72;
  const target=q.visible&&current===scrollY&&!panel.open?1:0;
  q.opacity+=(target-q.opacity)*e*1.17;
  const scroll=reduce.matches?0:u(current/(top+h));
  const z=reduce.matches?1:1.025+.105*scroll;
  const x=-w*q.px*.011,y=-h*q.py*.011+scroll*h*.13;
  const limitY=h*(z-1)*.48;
  const stepY=clamp(y,-limitY,limitY);
  plane.style.transform='translate3d('+x+'px,'+stepY+'px,0) scale('+z+')';
  plane.style.setProperty('--lineAt',(((rail.value/100-.5-x/w)/z+.5)*100)+'%');
  if(current<top+h+6)loupe(t,x,stepY,z);
  hero.style.transform='translate3d(0,'+(scroll*17)+'px,0)';
  $('#travel').style.transform='scaleX('+u(current/maxTop)+')';
  if(!reduce.matches){
   const p=u((current+viewHeight-filmY)/(viewHeight+reel.offsetHeight*.32));
   const raw=(.12+.58*soft(p))*cap;
   filmLeft=clamp(raw+dragShift,0,cap);dragShift=filmLeft-raw;
   strip.style.transform='translate3d('+(-filmLeft)+'px,-50%,0) rotateZ('+(-2.3+p*2.95)+'deg)';
   // Keep the roll centered on its viewport even while the track is pulled.
   strip.style.transformOrigin=(filmLeft+reel.offsetWidth/2)+'px 50%';
   const rise=soft((current+viewHeight-camY)/(Math.min(viewHeight*.48,monitor.offsetHeight*.89)));
   monitor.style.transform='perspective(1100px) translate3d(0,'+(1-rise)*37+'px,0) rotateX('+(1-rise)*6+'deg) scale('+(.935+.065*rise)+')';
   monitor.style.opacity=.44+rise*.56
  }
  if(current!==scrollY||Math.abs(target-q.opacity)>.006||Math.abs(q.px-q.ax)+Math.abs(q.py-q.ay)>.004||target)later()
 }
 function observe(){
  if(mode!=='home'){clearPointer();return}
  current=scrollY;measure()
 }
 new MutationObserver(observe).observe(document.body,{attributes:true,attributeFilter:['data-mode']});
 addEventListener('scroll',()=>{point.visible=false;later()},{passive:true});
 addEventListener('resize',measure);
 if(window.ResizeObserver)new ResizeObserver(measure).observe($('#home'));
 reduce.addEventListener('change',()=>{clearPointer();measure()});
 for(const item of $$('.honors li')){
  item.onpointermove=e=>{
   if(reduce.matches||e.pointerType==='touch')return;
   const r=item.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
   item.style.setProperty('--gx',(x*100)+'%');item.style.setProperty('--gy',(y*100)+'%');
   item.style.transform='perspective(900px) translateY(-5px) rotateY('+(x-.5)*14+'deg) rotateX('+(y-.5)*-12+'deg)'
  };
  item.onpointerleave=()=>item.style.transform=''
 }
 if(window.IntersectionObserver){
  const medals=new IntersectionObserver(entries=>{
   entries.forEach(v=>{
    if(!v.isIntersecting||reduce.matches)return;
    if(v.boundingClientRect.top>0) v.target.animate([{opacity:.2,transform:'translateY(10px) scale(.89)'},{opacity:1,transform:'none'}],{duration:620,delay:+v.target.dataset.order*76,easing:'cubic-bezier(.2,.7,.2,1)'});
    medals.unobserve(v.target)
   })
  },{threshold:.67});
  $$('.honors strong').forEach((item,i)=>{item.dataset.order=i;medals.observe(item)})
 }
 measure()
})();
