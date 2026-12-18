import * as THREE from './v3/vendor/three.module.min.js';
const host=document.getElementById('webgl-host'),canvas=document.getElementById('portrait-webgl');
const reduce=matchMedia('(prefers-reduced-motion: reduce)'),state={time:0,mode:0,intro:0,reveal:1,yaw:-.12,opacity:1,gather:1,zoom:3.4,burst:0};
let storyFrame=null;
let renderer,geometry,material,points,raf=0,last=0,paused=false,visible=true,opening=null;const pointer={x:0,y:0};const hover={target:0,value:0,x:0,y:0};
// Static-state flotsam removal. The alpha-sampled cloud contains a few detached
// mini clusters (stray specks outside the hair/ear silhouette). At load time the
// cloud is split into 3D-connected components (link radius .024) and only
// components that clearly belong to the figure (>= 400 points) survive. Thin
// hair strands stay because they are part of the main component; the source
// portrait-surface.bin is never modified.
function pruneFlotsam(data){
 const stride=6,n=data.length/stride,r=.024,inv=1/r,r2=r*r;
 const buckets=new Map();
 for(let i=0;i<n;i++){
  const k=(((data[i*stride]*inv)|0)+128)*65536+((((data[i*stride+1]*inv)|0)+128)<<8)+(((data[i*stride+2]*inv)|0)+128);
  let b=buckets.get(k);if(!b){b=[];buckets.set(k,b);}b.push(i);
 }
 const parent=new Int32Array(n);for(let i=0;i<n;i++)parent[i]=i;
 const find=a=>{while(parent[a]!==a){parent[a]=parent[parent[a]];a=parent[a];}return a;};
 for(const[k,b]of buckets){
  const kx=((k/65536)|0)-128,ky=(((k>>8)&255))-128,kz=(k&255)-128;
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){
   const nb=buckets.get((kx+dx+128)*65536+((ky+dy+128)<<8)+(kz+dz+128));if(!nb)continue;
   for(const i of b){
    const x=data[i*stride],y=data[i*stride+1],z=data[i*stride+2];
    for(const j of nb){
     if(j<=i)continue;
     const px=data[j*stride]-x,py=data[j*stride+1]-y,pz=data[j*stride+2]-z;
     if(px*px+py*py+pz*pz<=r2){const ra=find(i),rb=find(j);if(ra!==rb)parent[ra]=rb;}
    }
   }
  }
 }
 const size=new Int32Array(n);for(let i=0;i<n;i++)size[find(i)]++;
 const minKeep=Math.max(400,Math.round(n*.004));
 let keep=0;for(let i=0;i<n;i++)if(size[find(i)]>=minKeep)keep++;
 if(keep===n)return data;
 const out=new Float32Array(keep*stride);
 let w=0;
 for(let i=0;i<n;i++)if(size[find(i)]>=minKeep){out.set(data.subarray(i*stride,i*stride+stride),w);w+=stride;}
 return out;
}
const overlay=document.getElementById('opening-overlay'),skip=document.getElementById('skip-opening');
function releaseBoot(){clearTimeout(window.portraitBootTimer);document.documentElement.classList.remove('portrait-pending');}
function fallback(){releaseBoot();document.body.classList.remove('intro-running','webgl-ready');overlay.hidden=true;document.getElementById('pause-scene').hidden=true;document.getElementById('replay-intro').hidden=true;}
try{
 renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:false,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(35,1,.1,50);camera.position.z=3.4;
 const response=await fetch('./portrait-surface.bin');if(!response.ok)throw new Error('Portrait asset unavailable');const raw=new Float32Array(await response.arrayBuffer());const data=pruneFlotsam(raw);
 const interleaved=new THREE.InterleavedBuffer(data,6);geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.InterleavedBufferAttribute(interleaved,3,0));geometry.setAttribute('normal',new THREE.InterleavedBufferAttribute(interleaved,3,3));
 const count=data.length/6;geometry.setAttribute('aTarget',new THREE.BufferAttribute(new Float32Array(count*2),2));geometry.setAttribute('aTargetColor',new THREE.BufferAttribute(new Float32Array(count*3),3));
 window.addEventListener('yhl-portrait-target',e=>{const {samples,width,height}=e.detail||{};if(!samples?.length)return;const pos=geometry.getAttribute('aTarget'),col=geometry.getAttribute('aTargetColor');for(let i=0;i<count;i++){const sample=samples[(i*2654435761>>>0)%samples.length];pos.setXY(i,sample[0]/width*2-1,1-sample[1]/height*2);col.setXYZ(i,sample[2]/255,sample[3]/255,sample[4]/255)}pos.needsUpdate=true;col.needsUpdate=true;render()});
material=new THREE.ShaderMaterial({uniforms:{uBurst:{value:0},uMorph:{value:0},uHover:{value:0},uPointer:{value:new THREE.Vector2()},uGather:{value:1},uTime:{value:0},uMode:{value:0},uIntro:{value:0},uReveal:{value:1},uOpacity:{value:1},uRatio:{value:Math.min(devicePixelRatio,1.6)}},vertexShader:`
uniform float uBurst,uMorph,uGather,uTime,uMode,uIntro,uReveal,uRatio,uHover;uniform vec2 uPointer;attribute vec2 aTarget;attribute vec3 aTargetColor;varying vec3 vTargetColor;varying float vMorph;varying float vHover;varying vec3 vNormal;varying vec3 vPos;varying float vVisible;
float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
void main(){vec3 seed=vec3(hash(position),hash(position.zxy+3.0),hash(position.yzx+7.0));float drift=1.0-uGather;float angle=seed.x*6.283185;vec3 offset=normal*(.08+seed.y*.22)+vec3(cos(angle),sin(angle),sin(angle*2.0))*.12*seed.z;vec3 p=position+offset*drift;float nearPointer=1.0-smoothstep(.035,.18,distance(position.xy,uPointer));vHover=nearPointer*uHover;p+=normal*nearPointer*uHover*(.08+.04*sin(position.y*22.0-uTime*5.0));float wave=sin(p.y*8.0+uTime*.8)*sin(p.x*7.0-uTime*.4);p+=normal*wave*.006*(1.0-uIntro);vPos=p;vNormal=normalize(normalMatrix*normal);float density=smoothstep(seed.z-.035,seed.z+.035,mix(.12,1.04,uGather));vVisible=density*smoothstep(-1.06,-.62,position.y)*smoothstep(position.y-.1,position.y+.1,uReveal*2.2-1.1);vec4 mv=modelViewMatrix*vec4(p,1.0);gl_Position=projectionMatrix*mv;float spread=smoothstep(0.0,.7,uBurst);vec2 screen=gl_Position.xy/gl_Position.w;vec2 target=vec2((pow(seed.x,1.09)*2.0-1.0)*1.24,(seed.y*2.0-1.0)*1.24);screen=mix(screen,target,spread);screen=mix(screen,aTarget,uMorph);gl_Position.xy=screen*gl_Position.w;vTargetColor=aTargetColor;vMorph=uMorph;gl_PointSize=mix(mix(2.5,4.4,uMode)*(3.4/-mv.z),3.6,uMorph)*uRatio;}
`,fragmentShader:`
uniform float uTime,uMode,uIntro,uOpacity;varying vec3 vTargetColor;varying float vMorph;varying float vHover;varying vec3 vNormal;varying vec3 vPos;varying float vVisible;
void main(){float d=length(gl_PointCoord-.5);if(d>.5||(vVisible<.01&&vMorph<.01))discard;float front=smoothstep(-.12,.4,vNormal.z);if(front<.02&&vMorph<.01)discard;float light=.28+.72*max(0.0,dot(normalize(vNormal),normalize(vec3(-.6,.7,1.0))));float ring=pow(1.0-abs(vNormal.z),2.0);vec3 purple=vec3(.76,.63,1.0);vec3 lime=vec3(.82,.95,.49);vec3 col=mix(lime,purple,smoothstep(-.3,.35,vPos.y));float pulse=pow(.5+.5*sin(vPos.y*12.0-uTime*.7),10.0);vec3 green=vec3(.20,.85,.48)*(light*.8+ring*.9)+vec3(.4,1.0,.65)*pulse*.65;col=mix(col*light,green,uMode);float bands=1.0-smoothstep(.08,.19,abs(fract(vPos.y*46.0)-.5));col=mix(col,vec3(.83,.89,.77)*(.4+.6*light),uIntro);col+=vec3(.22,.15,.30)*vHover;col=mix(col,vTargetColor,vMorph);float alpha=(1.0-smoothstep(.28,.5,d))*mix(front*vVisible,1.0,vMorph)*uOpacity;gl_FragColor=vec4(col,alpha);}
`,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});points=new THREE.Points(geometry,material);scene.add(points);
// Reliable point-cloud hit test for the custom cursor: real rendered geometry via raycast,
// follows zoom/scroll/rotation automatically; the enlarged cursor box cannot affect it.
const raycaster=new THREE.Raycaster();raycaster.params.Points={threshold:.015};const rayNdc=new THREE.Vector2();
window.yhlPortraitHitTest=(cx,cy)=>{
 if(!visible||opening||state.opacity<.5||document.body.classList.contains('intro-running'))return false;
 const b=host.getBoundingClientRect();
 if(cx<b.left-4||cx>b.right+4||cy<b.top-4||cy>b.bottom+4)return false;
 rayNdc.set(((cx-b.left)/b.width)*2-1,-(((cy-b.top)/b.height)*2-1));
 raycaster.setFromCamera(rayNdc,camera);
 const hit=raycaster.intersectObject(points)[0];
 if(!hit)return false;
 const pos=geometry.getAttribute('position');hover.x=pos.getX(hit.index);hover.y=pos.getY(hit.index);
 return true;
};
 function resize(){const b=host.getBoundingClientRect();renderer.setSize(b.width,b.height,false);camera.aspect=b.width/b.height;camera.updateProjectionMatrix();render();}
 function render(){if(storyFrame){camera.setViewOffset(storyFrame.width,storyFrame.height,-storyFrame.left,-storyFrame.top,host.clientWidth,host.clientHeight)}else if(camera.view?.enabled){camera.clearViewOffset();camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix()}material.uniforms.uBurst.value=state.burst;material.uniforms.uMorph.value=storyFrame?.morph||0;material.uniforms.uOpacity.value=storyFrame?.opacity??state.opacity;hover.value+=(hover.target-hover.value)*.12;material.uniforms.uHover.value=reduce.matches||opening?0:hover.value;material.uniforms.uPointer.value.set(hover.x,hover.y);camera.position.z=state.zoom;material.uniforms.uGather.value=state.gather;material.uniforms.uTime.value=state.time;material.uniforms.uMode.value=state.mode;material.uniforms.uIntro.value=state.intro;material.uniforms.uReveal.value=state.reveal;points.rotation.y=state.yaw+(storyFrame?.yaw||0)+((1-state.intro)*pointer.x*.13);points.rotation.x=(1-state.intro)*pointer.y*.045;points.position.y=-.09;renderer.render(scene,camera);}
 function tick(t){if(last&&!paused&&!reduce.matches&&!opening)state.time+=Math.min(t-last,40)*.001;last=t;if(!opening&&!reduce.matches&&!paused)state.yaw=storyFrame?-.12:-.12+Math.sin(state.time*.23)*.12;render();raf=(!paused&&!reduce.matches&&visible&&!document.hidden)?requestAnimationFrame(tick):0;}
 function run(){if(!raf){last=0;raf=requestAnimationFrame(tick);}}
 function endOpening(){opening?.kill();opening=null;state.intro=0;state.gather=1;state.zoom=3.4;state.reveal=1;state.opacity=1;state.yaw=-.12;document.body.classList.remove('intro-running');overlay.hidden=true;try{sessionStorage.setItem('axing-particle-opening-v4','seen')}catch{}resize();if(document.activeElement===skip)document.getElementById('replay-intro').focus({preventScroll:true});window.dispatchEvent(new Event('axing-intro-end'));run();}
 function beginOpening(){
  if(reduce.matches)return;
  opening?.kill();hover.target=0;hover.value=0;document.body.classList.add('intro-running');overlay.hidden=false;
  state.intro=0;state.gather=0;state.zoom=3.4;state.reveal=1;state.opacity=1;state.time=0;state.yaw=-.12;resize();
  window.dispatchEvent(new Event('axing-intro-start'));
  if(window.gsap){opening=gsap.to(state,{gather:1,duration:1.6,ease:'power2.inOut',onUpdate:render,onComplete:endOpening});
  }else endOpening();
 }
 window.addEventListener('yhl-portrait-frame',e=>{storyFrame=e.detail;state.burst=storyFrame?.burst||0;render()});
 window.addEventListener('yhl-portrait-burst',e=>{state.burst=Math.max(0,Math.min(1,Number(e.detail)||0));render()});
 document.body.classList.add('webgl-ready');resize();window.dispatchEvent(new Event('yhl-portrait-ready'));
 document.getElementById('pause-scene').addEventListener('click',e=>{paused=!paused;e.currentTarget.setAttribute('aria-pressed',String(paused));e.currentTarget.textContent=paused?'播放动态':'暂停动态';if(paused){cancelAnimationFrame(raf);raf=0;}else run();});
 document.getElementById('replay-intro').addEventListener('click',()=>{window.scrollTo({top:0,behavior:'instant'});beginOpening();});skip.addEventListener('click',endOpening);
 window.addEventListener('yhl-portrait-hover',e=>{hover.target=e.detail.active&&!paused&&!reduce.matches?1:0;});
 window.addEventListener('pointermove',e=>{pointer.x=(e.clientX/innerWidth-.5)*2;pointer.y=(e.clientY/innerHeight-.5)*2;});window.addEventListener('resize',resize);window.addEventListener('axing-scene-resize',resize);
 new ResizeObserver(resize).observe(host);new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible)run();}).observe(host);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;opening?.pause();}else{opening?.resume();run();}});
 reduce.addEventListener('change',()=>{if(reduce.matches){endOpening();cancelAnimationFrame(raf);raf=0;render();}else run();});
 let seen=false;try{seen=sessionStorage.getItem('axing-particle-opening-v4')==='seen'}catch{}if(!window.portraitBootExpired&&!seen&&!reduce.matches&&scrollY<50)beginOpening();else{resize();run();}releaseBoot();
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();cancelAnimationFrame(raf);opening?.kill();});
 window.addEventListener('pagehide',()=>{cancelAnimationFrame(raf);opening?.kill();});window.addEventListener('pageshow',e=>{if(e.persisted){endOpening();run();}});
}catch(error){fallback();console.warn('Digital portrait fallback:',error.message);}
