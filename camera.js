'use strict';
(function(){
 // Warm specks follow a slow draft in the projector light.
 const c=$('#embers'),e=c.getContext('2d');
 let seed=786312, visible=true;
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const flecks=Array.from({length:108},()=>[random(),random(),random(),random()*6]);
 if(window.IntersectionObserver)new IntersectionObserver(es=>visible=es[0].isIntersecting).observe(c);
 let elapsed=0;
 function glow(t){
  if(!reduce.matches)requestAnimationFrame(glow);
  if(!visible||document.hidden||mode!=='home'||panel.open||t-elapsed<40&&!reduce.matches)return;
  elapsed=t;
  if(c.width!==c.clientWidth||c.height!==c.clientHeight){c.width=c.clientWidth;c.height=c.clientHeight}
  const w=c.width,h=c.height;
  e.clearRect(0,0,w,h);
  for(const [x,y,z,p] of flecks){
   const px=(x+t*.000008*z+.008*Math.sin(.00031*t+p))%1,py=(y+2-t*.000019*(z+.2)%1)%1;
   if(px<.25||px>.94)continue;
   const a=(.5+.5*Math.sin(t*.0011+p))*(z+.25)*Math.sin(Math.PI*py)*Math.min((px-.25)*7,1);
   e.fillStyle='rgba(254,205,124,'+a*.78+')';
   e.beginPath();e.ellipse(w*px,h*py,.45+z*z*1.6,.4+z*.55,-.7,0,Math.PI*2);e.fill();
  }
 }
 requestAnimationFrame(glow);
})();
(function(){
 const c=$('#rangeScene'),g=c.getContext('2d',{alpha:false}),slider=$('#focal'),motion=$('#drift');
 const lens=$('#glass'),readout=$('#angleRead'),text=$('#lensText');
 const R=Math.PI/180,{sin,cos,exp,abs,floor}=Math;
 let lensMM=42,yaw=0,pitch=0,truck=0,push=0,dolly=false,grip=null,ready=false,phase=0,tick=0,drawId=0;
 let seed=3964;
 function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 // The ridge mesh and lake live in the same world, in metres.
 const table=Float32Array.from({length:4096},()=>rnd()-.5);
 function noise(x){
  const i=floor(x),s=x-i;
  return table[i&4095]+(table[(i+1)&4095]-table[i&4095])*s*s*(3-2*s)
 }
 const stars=Array.from({length:850},()=>[rnd()*2-1,rnd()*.6,rnd()]);
 const glints=Array.from({length:2000},()=>[rnd(),rnd(),rnd(),rnd()]);
 const ridges=[];
 for(let layer=0;layer<7;layer++){
  const Z=130*Math.pow(.715,layer),lines=[],high=layer*.026;
  for(let i=0;i<=970;i++){
   const u=(i-485)/358,q=u*6+layer*4.62;
   let crag=0;
   for(let j=0;j<7;j++)crag+=noise(96+q*Math.pow(2.08,j))*.17/Math.pow(1.84,j);
   const pass=.065+.051*sin(layer*3.7),edge=1-exp(-Math.pow((u-pass)/(.13+.038*layer),2));
   const height=.028+(high+.065+crag)*edge+crag*.19-.008*layer;
   lines.push([u*Z,Z*Math.max(-.08,height),Z*(1+noise(q*.83)*.22)]);
  }
  ridges.push(lines)
 }
 const atmosphere=['#af7858','#805149','#543938','#342c30','#21232b','#161a22','#0a1119'];
 function draw(){
  if(!ready)return;
  const width=Math.min(1560,Math.round(c.clientWidth*Math.min(2,devicePixelRatio)));
  if(width<2)return;
  if(c.width!==width){c.width=width;c.height=Math.round(width/2.03)}
  const w=c.width,h=c.height,f=w*lensMM/36,cy=cos(yaw*R),sy=sin(yaw*R),cp=cos(pitch*R),sp=sin(pitch*R);
  const water=h*.5+f*Math.tan(pitch*R);
  function project(x,y,z){
   x-=truck;z-=push;y-=.79;
   const u=x*cy-z*sy,v=x*sy+z*cy,d=v*cp+y*sp;
   return [w*.5+f*u/d,h*.5-f*(y*cp-v*sp)/d]
  }
  const [sunX,sunY]=project(69,80,1000),radius=f*.044;
  function shade(a,b,palette){
   const v=g.createLinearGradient(0,a,0,b);
   palette.forEach((k,i)=>v.addColorStop(i/(palette.length-1),k));g.fillStyle=v;
  }
  shade(-.27*f,water,['#050812','#0e182b','#23303e','#785253','#ffad68']);
  g.fillRect(0,0,w,h);
  g.fillStyle='#fff1d2';
  for(const [x,y,b] of stars){
   const [a,j]=project(x*900,y*900,900);
   if(a<0||a>w||j<0||j>water)continue;
   g.globalAlpha=.75*b*Math.min(1,y*4);
   g.fillRect(a,j,w*.0012*b+1,w*.0012*b+1)
  }
  g.globalAlpha=1;
  const corona=g.createRadialGradient(sunX,sunY,.01*f,sunX,sunY,.25*f);
  corona.addColorStop(0,'#fff598');corona.addColorStop(.18,'#ffc66ab0');corona.addColorStop(.55,'#ffa45b36');corona.addColorStop(1,'#ff994c00');
  g.fillStyle=corona;g.fillRect(0,0,w,h);
  shade(sunY-radius,sunY+radius,['#fffde6','#ffe097','#ffa24e']);g.beginPath();g.arc(sunX,sunY,radius,0,Math.PI*2);g.fill();
  shade(water,h,['#ed9655','#8e5550','#393747','#162535','#0d1521']);
  g.fillRect(0,water,w,h-water);
  // Silver and gold ripples shorten towards the horizon.
  for(const [x,y,r,t] of glints){
   const dx=(x-.5)*w*1.5,dist=y*y,glow=exp(-Math.pow(dx/(radius*(1+dist*3)),2));
   const v=water+dist*(h-water),xx=sunX+dx+sin(t*15+phase*1.21)*dist*8;
   g.fillStyle=glow>.37?'#ffe5a1':'#c9d8ea';
   g.globalAlpha=(.13+.86*glow)*r*(.85+.15*sin(phase+t*6));
   g.fillRect(xx,v,(.001+dist*.029)*w*(r+.12),Math.max(1,dist*h*.003))
  }
  g.globalAlpha=1;
  for(let k=0;k<ridges.length;k++){
   const ridge=ridges[k],color=atmosphere[k],path=new Path2D(),ice=new Path2D();
   let previous=-1;
   for(let i=0;i<ridge.length;i++){
    const [x,y,z]=ridge[i],point=project(x,y,z),base=project(x,0,z);
    if(y<=0||point[0]<-w*.05||point[0]>w*1.05){
     if(previous!==-1){path.lineTo(...project(ridge[i-1][0],0,ridge[i-1][2]));path.closePath();previous=-1}
     continue
    }
    if(previous===-1){path.moveTo(...base);ice.moveTo(...point)}
    path.lineTo(...point);ice.lineTo(...point);previous=i;
   }
   if(previous!==-1){path.lineTo(...project(ridge[previous][0],0,ridge[previous][2]));path.closePath()}
   g.fillStyle=color;g.fill(path);g.strokeStyle='rgba(255,192,102,.47)';g.lineWidth=1;g.stroke(ice);
   g.save();g.clip(path);
   for(let row=0;row<32;row++){
    const cut=new Path2D();
    for(let i=0;i<ridge.length;i+=2){
     const [x,y,z]=ridge[i];
     const pos=project(x+row*z*.0015,y-z*row*.005*(.84+.17*sin(i*.015+row*.22)),z);
     if(!i)cut.moveTo(...pos);else cut.lineTo(...pos)
    }
    g.lineWidth=1;g.strokeStyle='rgba(255,201,129,'+(.38-.009*row)+')';g.stroke(cut)
   }
   g.restore();
  }
  const vignette=g.createRadialGradient(.51*w,.43*h,h*.25,.48*w,.48*h,.65*w);
  vignette.addColorStop(0,'#0000');vignette.addColorStop(1,'#03050cc7');g.fillStyle=vignette;g.fillRect(0,0,w,h);
  readout.textContent=(yaw>=0?'+':'')+Math.round(yaw)+'°  /  '+(pitch>=0?'+':'')+Math.round(pitch)+'°';
  lens.value=lensMM+' mm';
  text.textContent=lensMM+' mm · '+(Math.abs(pitch)<1?'平视':pitch>0?'仰拍':'俯拍')+' · '+(dolly?'横移推进':Math.abs(yaw)<1?'正面机位':yaw>0?'右转 '+Math.round(yaw)+'°':'左转 '+Math.round(-yaw)+'°')
 }
 function queue(){if(!drawId)drawId=requestAnimationFrame(()=>{drawId=0;draw()})}
 function update(t){
  if(!dolly||!ready||panel.open||document.hidden){tick=0;return}
  if(!tick)tick=t-40;
  if(t-tick>=40){
   phase+=Math.min(.1,(t-tick)/1000);tick=t;
   truck=1.24*sin(phase*.5);push=2.7*(.5-.5*cos(phase*.5));draw()
  }
  requestAnimationFrame(update)
 }
 function moving(on){
  if(dolly===on)return;
  dolly=on;motion.setAttribute('aria-pressed',String(on));motion.querySelector('span').textContent=on?'暂停运镜':'自动运镜';
  motion.querySelector('svg').innerHTML=on?'<path d="M8 5v14M16 5v14" stroke-width="4"/>':'<use href="#play"/>';
  if(on)requestAnimationFrame(update);else{tick=0;queue()}
 }
 function pose(a,b){
  yaw=Math.max(-12,Math.min(12,a));pitch=Math.max(-4,Math.min(8,b));queue()
 }
 c.onpointerdown=e=>{if(e.button!==0)return;moving(false);grip=[e.clientX,e.clientY,yaw,pitch];c.setPointerCapture(e.pointerId)};
 c.onpointermove=e=>{if(grip)pose(grip[2]+(grip[0]-e.clientX)/c.clientWidth*27,grip[3]+(e.clientY-grip[1])/c.clientHeight*14)};
 c.onlostpointercapture=c.onpointercancel=c.onpointerup=()=>{grip=null};
 c.onkeydown=e=>{
  const step={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
  if(!step)return;e.stopPropagation();e.preventDefault();moving(false);pose(yaw+step[0],pitch+step[1])
 };
 motion.onclick=()=>moving(!dolly);
 slider.oninput=()=>{lensMM=+slider.value;queue()};
 $('#resetLens').onclick=()=>{moving(false);slider.value=lensMM=42;phase=truck=push=0;pose(0,0)};
 $('#getShot').onclick=()=>{
  const pan=Math.round(yaw),tilt=Math.round(pitch);
  const en='Sunset over layered mountain ridges, fine gold contour lines on dark rock, amber light reflected on the lake. Full-frame camera, '+lensMM+' mm lens, pan '+pan+' degrees, tilt '+tilt+' degrees, '+(dolly?'slow lateral tracking shot with a gentle push in.':'locked-off shot.');
  const zh='落日下的重叠山脊，深色岩壁上浮出金色等高线，湖面泛着琥珀色的光。全画幅相机，焦距 '+lensMM+' 毫米，水平角 '+pan+'°，俯仰角 '+tilt+'°，'+(dolly?'镜头缓慢横移并向前推进。':'固定机位。');
  copy(zh+'\n\n'+en,'已复制双语提示词')
 };
 function observe(on){ready=on;if(!on)moving(false);else queue()}
 if(window.IntersectionObserver)new IntersectionObserver(entries=>observe(entries[0].isIntersecting),{rootMargin:'180px'}).observe(c);else observe(true);
 if(window.ResizeObserver)new ResizeObserver(queue).observe(c);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)moving(false)});
 panel.addEventListener('close',()=>{if(dolly){moving(false)}});
})();
