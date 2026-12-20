'use strict';
function makeHome(){
 const stage=$('#split'),out=$('#ascii'),original=$('#still'),vid=$('#splitVideo'),wipe=$('#wipe');
 const start=$('#screenPlay'),btnContent=start.innerHTML,count=$('#screenCount');
 const grid=document.createElement('canvas'),palette=document.createElement('canvas');
 const g=out.getContext('2d',{alpha:false}),s=grid.getContext('2d',{willReadFrequently:true});
 const columns=200,rows=67,cw=8,ch=12,ink=['#302622','#503829','#7b5536','#99704a','#bd976d','#e1b17b','#f2c891','#fff3bd'];
 const alphabet=' .:·-+<1×x#08M@',stride=alphabet.length;
 let id='',request=0,loading=false,handle=0;
 // Rasterize glyphs just once, then look them up by brightness.
 palette.width=stride*cw;palette.height=ink.length*ch;
 const a=palette.getContext('2d');
 a.font='bold 12px Consolas,monospace';a.textAlign='center';a.textBaseline='middle';
 for(let j=0;j<ink.length;j++){
  a.fillStyle=ink[j];
  for(let i=0;i<stride;i++)a.fillText(alphabet[i],(i+.5)*cw,(j+.54)*ch);
 }
 out.width=columns*cw;out.height=rows*ch;grid.width=columns;grid.height=rows;
 function draw(src){
  const w=src.videoWidth||src.naturalWidth,h=src.videoHeight||src.naturalHeight;
  if(!w||!h||mode!=='home')return;
  const ratio=stage.clientWidth/Math.max(1,stage.clientHeight);
  const bw=Math.min(w,ratio*h),bh=bw/ratio;
  const xCrop=innerWidth>850&&innerWidth<=1100 ? .73 : .5;
  s.drawImage(src,(w-bw)*xCrop,(h-bh)*.02,bw,bh,0,0,columns,rows);
  const buf=s.getImageData(0,0,columns,rows).data;
  g.fillStyle='#100d0a';g.fillRect(0,0,out.width,out.height);
  for(let i=0;i<columns*rows;i++){
   const r=buf[i*4],j=buf[i*4+1],b=buf[i*4+2];
   const l=(r*.29+j*.6+b*.11)/255,shade=Math.min(7,Math.floor(l*7.45));
   const amp=Math.min(stride-1,Math.floor(Math.pow(l,.73)*(stride-2)+(i*177%37)/18));
   if(amp)g.drawImage(palette,amp*cw,shade*ch,cw,ch,i%columns*cw,Math.floor(i/columns)*ch,cw,ch)
  }
 }
 function labels(){
  const v=wipe.value;stage.style.setProperty('--split',v+'%');
  wipe.setAttribute('aria-valuetext','原片 '+v+'%，字符画 '+(100-v)+'%');
 }
 wipe.oninput=labels;labels();
 function redraw(){
  draw(vid.readyState>=2&&vid.currentTime>0&&!vid.ended?vid:original);
 }
 function controls(){
  const playing=!vid.paused&&!vid.ended;
  const text=playing?'暂停对比':loading?'正在加载':'静音播放六秒实时对比';
  start.setAttribute('aria-label',text);start.title=text;
  start.innerHTML=playing?'<svg viewBox="0 0 20 20"><path d="M6 4v12M14 4v12" style="stroke-width:4"/></svg>':loading?'<i></i>':btnContent;
  start.disabled=loading;
 }
 function frame(){
  if(vid.paused||vid.ended||mode!=='home')return;
  draw(vid);$('.clipProgress').style.transform='scaleX('+vid.currentTime/6+')';
  if(vid.requestVideoFrameCallback)handle=vid.requestVideoFrameCallback(frame);
  else handle=requestAnimationFrame(frame)
 }
 function stop(){
  if(handle&&vid.cancelVideoFrameCallback)vid.cancelVideoFrameCallback(handle);else cancelAnimationFrame(handle);
  handle=0;vid.pause();controls()
 }
 function restore(){
  stop();vid.hidden=true;$('.clipProgress').style.transform='scaleX(0)';draw(original);
 }
 function set(k){
  if(id===k){redraw();return}
  id=k;request++;loading=false;releaseClip(vid);restore();
  const i=keys.indexOf(k),strip=$('#tape'),first=Math.min(N-4,Math.max(0,i-1));
  strip.replaceChildren();
  for(let x=first;x<first+4;x++){
   const b=document.createElement('button'),m=keys[x];
   b.setAttribute('aria-label','切换至《'+works[m].title+'》');
   b.setAttribute('aria-pressed',String(x===i));
   b.innerHTML='<img src="cover/'+m+'.webp" alt="">';
   b.onclick=()=>pick(x,true);strip.append(b);
  }
  original.alt='《'+works[k].title+'》画面';original.src='cover/'+k+'.webp';
  if(original.complete)draw(original);
  $('#screenNote span').textContent=works[k].title;
  $('#screenNote').setAttribute('aria-label','阅读《'+works[k].title+'》作品简介');
  count.textContent=String(keys.indexOf(k)+1).padStart(2,'0')+' / '+N;
 }
 original.onload=()=>{draw(original);if(!reduce.matches)original.animate([{opacity:.38,transform:'scale(1.03)'},{opacity:1,transform:'none'}],{duration:640,easing:'cubic-bezier(.2,.62,.2,1)'})};
 if(window.ResizeObserver)new ResizeObserver(redraw).observe(stage);
 vid.muted=true;
 vid.onplaying=()=>{vid.hidden=false;controls();frame()};
 vid.onpause=controls;vid.onended=restore;
 vid.onerror=()=>{if(vid.hasAttribute('src')){loading=false;releaseClip(vid);restore();start.title='重试播放'}};
 const run=()=>vid.play().catch(()=>{if(vid.paused)restore()});
 start.onclick=()=>{
  if(!vid.paused){stop();return}
  if(vid.hasAttribute('src')){run();return}
  loading=true;controls();const tag=request;
  loadClip(vid,id,()=>{
   if(tag!==request)return;
   loading=false;controls();if(mode==='home'&&!panel.open&&!document.hidden)run()
  });
 };
 $('#screenPrev').onclick=()=>pick(selected-1,true);
 $('#screenNext').onclick=()=>pick(selected+1,true);
 $('#screenNote').onclick=()=>show('essay');
 $('#enterArc').onclick=()=>view('arc');
 $('#enterLab').onclick=()=>{view('lab');lab.apply('2','75','58')};
 $('#fullBio').onclick=()=>show('profile');
 $('#cameraLink').onclick=e=>{e.preventDefault();history.replaceState(null,'','#camera');$('#camera').scrollIntoView({block:'center',behavior:reduce.matches?'instant':'smooth'})};
 $('#allFilms').onclick=()=>{view('grid');$('#filter button').click()};
 for(const strong of $$('.honors strong')){
  const leaf='<svg aria-hidden="true"><use href="#branch"/></svg>';
  strong.insertAdjacentHTML('afterbegin',leaf);strong.insertAdjacentHTML('beforeend',leaf);
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 return {set,stop}
}
