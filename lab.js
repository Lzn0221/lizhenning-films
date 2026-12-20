'use strict';
// A static host may return the entire clip even for range requests.
// Local object URLs give both players a seekable source on those hosts.
const clipCache=new Map(),boundClips=new WeakMap();
function releaseClip(video){
 const item=boundClips.get(video);
 boundClips.delete(video);
 video.pause();video.removeAttribute('src');video.load();
 if(item?.url)URL.revokeObjectURL(item.url);
}
function loadClip(video,key,ready){
 const src='film/'+key+'.mp4?v=6';
 const item={};
 boundClips.set(video,item);
 function attach(blob){
  if(boundClips.get(video)!==item)return;
  video.src=blob?(item.url=URL.createObjectURL(blob)):src;
  ready();
 }
 const cached=clipCache.get(key);
 if(cached){attach(cached);return}
 fetch(src).then(r=>{if(!r.ok)throw Error('Video '+r.status);return r.blob()}).then(blob=>{
  if(clipCache.size>=3)clipCache.delete(clipCache.keys().next().value);
  clipCache.set(key,blob);attach(blob)
 },()=>attach(null));
}
function makeLab(){
 const $=s=>document.querySelector(s),c=$('#render'), amount=$('#power'), density=$('#density'), list=[...document.querySelectorAll('[data-fx]')];
 const clip=$('#fxClip'),playBtn=$('#renderPlay'),seek=$('#seek'),timecode=$('#timecode');
 let hasFrame=false, poster, sceneKey,loading=false,desiredTime=null,wantPlay=false;
 const vertex='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
 const fragment=`precision highp float;
uniform sampler2D frame, glyph;
uniform vec2 res, cursor;
uniform float time, strength, density;
uniform int mode;

vec3 photo(vec2 uv) {
  vec2 st = clamp(uv,0.001,0.999);
  st.y = 1.0 - st.y;
  return texture2D(frame,st).rgb;
}
float luma(vec3 rgb) {
  return dot(rgb,vec3(.299,.587,.114));
}
float hash(vec2 p) {
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
// 粒子 · 亮度决定每颗粒子的半径
vec3 cloud(vec2 uv,vec2 d,float f){
  vec2 grid=vec2(1.,.5625)*mix(62.,340.,density);
  vec2 shift=vec2(-d.y,d.x)*f*.85;
  vec2 p=(uv+shift)*grid;
  vec2 base=floor(p);
  vec3 v=vec3(.005,.008,.014);
  for(int x=-1;x<=1;x++){
    for(int y=-1;y<=1;y++){
      vec2 id=base+vec2(float(x),float(y));
      float r=hash(id);
      vec2 center=(id+.5)/grid;
      vec3 col=photo(center);
      float brightness=luma(col);
      vec2 orbit=vec2(cos(time+r*6.28),sin(.83*time+r*19.));
      vec2 pt=id+.5+orbit*(.06+.12*r+f*.83)*strength;
      float radius=.105+.42*sqrt(brightness);
      float dist=length(pt-p);
      float led=1.-smoothstep(radius-.08,radius+.09,dist);
      v+=col*(1.45*led+.12*exp(-dist*dist*2.));
    }
  }
  return v;
}
// 折光 · 用弧形玻璃的斜率分离三色
vec3 glass(vec2 uv,vec2 d,float f){
  float count=mix(8.,72.,density);
  float t=uv.x+.06*sin(uv.y*4.+time*.4)+.22*f;
  float band=fract(t*count)-.5;
  float ray=band/sqrt(max(.01,.30-band*band));
  float bend=.025*strength*ray;
  vec2 src=uv+d*f*.42;
  vec3 col=vec3(photo(src+vec2(1.22*bend,0.)).r,
                photo(src+vec2(bend,0.)).g,
                photo(src+vec2(.78*bend,0.)).b);
  float rim=pow(abs(band)*2.,9.);
  return col*(1.-.18*rim)+.075*rim+max(0.,ray)*.035;
}
// 字符 · 用亮度索引字符纹理
vec3 letters(vec2 uv,vec2 d,float f){
  vec2 grid=vec2(1.,.36)*mix(42.,196.,density);
  vec2 cell=floor(uv*grid);
  vec2 center=(cell+.5)/grid;
  vec3 col=photo(center);
  float light=luma(col);
  float swing=sin(length(d)*50.-time*3.);
  float index=floor(clamp(light+f*.37*swing,0.,.999)*12.);
  vec2 within=fract(uv*grid);
  vec2 pos=vec2((index+within.x)/12.,1.-within.y);
  float text=texture2D(glyph,pos).r;
  return (col*1.35+vec3(.11,.15,.09))*text+col*.09;
}
void main(){
  vec2 uv=gl_FragCoord.xy/res;
  vec2 d=uv-cursor;
  d.y*=.5625;
  float f=exp(-31.*dot(d,d))*strength;
  vec3 outCol;
  if(mode==0) outCol=cloud(uv,d,f);
  else if(mode==1) outCol=glass(uv,d,f);
  else outCol=letters(uv,d,f);
  gl_FragColor=vec4(mix(photo(uv),outCol,clamp(strength*1.55,0.,1.)),1.);
}`;
 const ramp=' .:-=+*x#%&@', info=[
 ['粒子','像素亮度控制粒子半径。触摸或移动指针，局部旋涡会改变粒子轨迹。'],
 ['折光','将画面切成弧形玻璃，分别采样红、绿、蓝三个通道。移动指针可以改变玻璃的弯曲方向。'],
 ['字符','把影像的亮度映射到十二个字符。滑动时，沿指尖扩散的波纹会重新排列字符的明暗。']
 ];
 let active=false, kind=0, picture,dirty=true,clock=0,px=.45,py=.48,x=.45,y=.48,ctx,g,program,loc={},last=0,anim=0,regular=true,samples=[],snapshot='',glref;
 const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
 function paint(){
  const n=Number(density.value)/100, power=Number(amount.value)/100;
  const width=Math.round(64+145*n);
  const height=Math.round(width*.5625*(kind===2?.62:1));
  const w=c.width/width,h=c.height/height;
  const id=[width,height,picture.src,hasFrame?clip.currentTime:0].join(':');
  if(snapshot!==id){
    const tmp=document.createElement('canvas');
    tmp.width=width;tmp.height=height;
    const t=tmp.getContext('2d',{willReadFrequently:true});
    t.drawImage(picture,0,0,width,height);
    samples=t.getImageData(0,0,width,height).data;snapshot=id;
  }
  ctx.fillStyle='#080808';ctx.fillRect(0,0,c.width,c.height);
  ctx.globalAlpha=Math.max(0,1-power*1.6);
  ctx.drawImage(picture,0,0,c.width,c.height);ctx.globalAlpha=1;
  if(!power)return;
  if(kind===1){
    const count=Math.round(15+60*n);
    for(let i=0;i<count;i++){
      const a=i/count, p=(a-x);
      const shift=(.02*Math.sin(clock*.6+i*.34)+.09*Math.sin(12*p)*Math.exp(-p*p*18))*power;
      const nw=picture.videoWidth||picture.naturalWidth,sw=nw/count;
      const u=Math.max(0,Math.min(1-1/count,a+shift));
      ctx.drawImage(picture,u*nw,0,sw*.72,picture.videoHeight||picture.naturalHeight,a*c.width,0,c.width/count+1,c.height);
      ctx.fillStyle='rgba(255,255,255,.15)';ctx.fillRect(a*c.width,0,1.6,c.height);
    }
    return;
  }
  ctx.font='bold '+h+'px monospace';ctx.textAlign='center';
  for(let i=0;i<width*height;i++){
    const u=i%width,v=Math.floor(i/width),d=u/width-x,e=v/height-(1-y);
    const amp=Math.exp(-21*(d*d+e*e))*power;
    const a=samples[i*4],b=samples[i*4+1],r=samples[i*4+2];
    const l=(.30*a+.58*b+.12*r)/255;
    ctx.fillStyle='rgb('+a+','+b+','+r+')';
    const X=(u+.5)*w,Y=(v+.5)*h;
    if(kind===2){
      ctx.fillText(ramp[Math.min(11,Math.floor(l*12+amp*2))],X,Y+h*.34);
    }else if(l>.025){
      ctx.beginPath();
      ctx.arc(X+amp*e*330,Y-amp*d*260+Math.sin(clock+u*.3)*w*.15,w*(.23+.38*l),0,6.29);
      ctx.fill();
    }
  }
}
 function init(){
  g=c.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});
  if(!g){ctx=c.getContext('2d');return}
  function compile(type,s){
   const a=g.createShader(type);g.shaderSource(a,s);g.compileShader(a);
   if(!g.getShaderParameter(a,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(a));return a;
  }
  program=g.createProgram();g.attachShader(program,compile(g.VERTEX_SHADER,vertex));g.attachShader(program,compile(g.FRAGMENT_SHADER,fragment));g.linkProgram(program);
  if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));
  g.useProgram(program);
  const a=g.getAttribLocation(program,'a');
  g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(a);g.vertexAttribPointer(a,2,g.FLOAT,false,0,0);
  for(const name of ['frame','glyph','res','cursor','time','strength','density','mode'])loc[name]=g.getUniformLocation(program,name);
  const font=document.createElement('canvas');font.width=12*32;font.height=48;
  const b=font.getContext('2d');b.fillRect(0,0,font.width,font.height);b.fillStyle='white';b.font='bold 38px monospace';b.textAlign='center';b.textBaseline='middle';
  for(let i=0;i<ramp.length;i++)b.fillText(ramp[i],i*32+16,24);
  for(let j=1;j>=0;j--){
   g.activeTexture(g.TEXTURE0+j);g.bindTexture(g.TEXTURE_2D,g.createTexture());
   for(const key of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,key,g.LINEAR);
   for(const key of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,key,g.CLAMP_TO_EDGE);
   if(j)g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,font);
  }
  g.uniform1i(loc.frame,0);g.uniform1i(loc.glyph,1);
 }
 function draw(now){
  if(!active)return;
  anim=requestAnimationFrame(draw);
  if(document.hidden||document.querySelector('dialog[open]'))return;
  picture=(hasFrame&&clip.readyState>=2)?clip:poster;
  if(picture!==clip&&(!picture?.complete||!picture.naturalWidth))return;
  if(!dirty&&now-last<(g?33:55))return;
  const moving=Math.abs(x-px)+Math.abs(y-py)>.001;
  if(!dirty&&!moving&&(calm||!regular)&&clip.paused)return;
  if(!calm)clock+=Math.min(.05,(now-last)*.001);last=now;
  x+=(px-x)*.22;y+=(py-y)*.22;
  let wid=Math.min(g?1440:960,Math.max(320,Math.round(c.clientWidth*devicePixelRatio)));
  if(c.width!==wid){c.width=wid;c.height=Math.round(wid*.5625)}
  if(g){
   g.viewport(0,0,c.width,c.height);
   if(glref!==picture||picture===clip){g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,picture);glref=picture}
   g.uniform2f(loc.res,c.width,c.height);g.uniform2f(loc.cursor,x,y);g.uniform1i(loc.mode,kind);g.uniform1f(loc.time,clock);g.uniform1f(loc.strength,amount.value/100);g.uniform1f(loc.density,density.value/100);
   g.drawArrays(g.TRIANGLES,0,3);
  }else{paint()}
  dirty=false;
 }
 function update(){for(const q of [amount,density])q.previousElementSibling.value=q.value;dirty=true}
 amount.oninput=density.oninput=update;update();
 list.forEach((btn,i)=>btn.onclick=()=>{kind=i;list.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));dirty=true});
 $('#reset').onclick=()=>{px=.45;py=.48;amount.value=70;density.value=52;update()};
 function move(e){const b=c.getBoundingClientRect();px=(e.clientX-b.left)/b.width;py=1-(e.clientY-b.top)/b.height;c.parentElement.classList.add('touched');dirty=true}
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);move(e)};c.onpointermove=move;
 function set(key,img){
  if(key!==sceneKey){
   loading=false;wantPlay=false;desiredTime=null;releaseClip(clip);
   hasFrame=false;poster=img;sceneKey=key;seek.value=0;timecode.textContent='0.00 / 6s';
  }
  $('#labTag').textContent=works[key].title;dirty=true;
 }
 const startIcon=playBtn.innerHTML;
 function controls(){
  const running=!clip.paused;
  playBtn.innerHTML=running?'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M5 4h4v16H5zM15 4h4v16h-4z"/></svg>':startIcon;
  playBtn.title=running?'暂停实时特效':'播放实时特效';playBtn.setAttribute('aria-label',playBtn.title);
 }
 function source(){
  if(loading)return;
  if(clip.hasAttribute('src')){start();return}
  loading=true;timecode.textContent='加载中…';
  loadClip(clip,sceneKey,()=>{clip.preload='auto';clip.load()});
 }
 function start(){
  if(desiredTime!==null){clip.currentTime=desiredTime;desiredTime=null}
  if(wantPlay&&active&&!document.querySelector('dialog[open]'))clip.play().catch(controls);
  wantPlay=false;
 }
 clip.onloadedmetadata=()=>{loading=false;start()};
 clip.muted=true;
 clip.onplay=clip.onpause=controls;
 clip.onloadeddata=clip.onseeked=()=>{hasFrame=true;dirty=true};
 clip.ontimeupdate=()=>{
  if(!clip.hasAttribute('src'))return;
  if(!clip.seeking)seek.value=clip.currentTime;
  timecode.textContent=clip.currentTime.toFixed(2)+' / 6s';
 };
 clip.onerror=()=>{if(clip.hasAttribute('src')){loading=false;wantPlay=false;releaseClip(clip);timecode.textContent='请重试';hasFrame=false;dirty=true}};
 playBtn.onclick=()=>{if(clip.paused){wantPlay=true;source()}else clip.pause()};
 seek.oninput=()=>{clip.pause();wantPlay=false;desiredTime=Number(seek.value);timecode.textContent=desiredTime.toFixed(2)+' / 6s';source();dirty=true};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clip.pause()});
 function apply(i,p,d){
  if(['0','1','2'].includes(i))list[+i].click();
  if(/^\d{1,3}$/.test(p))amount.value=p;
  if(/^\d{1,3}$/.test(d))density.value=d;
  update();
 }
 window.addEventListener('resize',()=>dirty=true);
 return {
  show(key,img){set(key,img);if(!active){if(!ctx&&!g)init();active=true;anim=requestAnimationFrame(draw)}},
  hide(){wantPlay=false;clip.pause();active=false;cancelAnimationFrame(anim)},set,apply,
  sample(){const header='// '+info[kind][0]+'  ·  '+(g?'WebGL / GLSL':'Canvas 2D')+'\n// 强度 '+amount.value+'%   密度 '+density.value+'%\n';
  let code=paint.toString();
  if(g){const blocks=fragment.split('// ');code=blocks[0]+'// '+blocks[kind+1].split('void main')[0]+'void main(){\n  vec2 uv = gl_FragCoord.xy / res;\n  vec2 d = (uv-cursor)*vec2(1.,.5625);\n  float f = exp(-31.*dot(d,d))*strength;\n  vec3 col = '+['cloud','glass','letters'][kind]+'(uv,d,f);\n  gl_FragColor = vec4(mix(photo(uv),col,clamp(strength*1.55,0.,1.)),1.);\n}'}
  return [info[kind][0],info[kind][1],header+code]}
 };
}
