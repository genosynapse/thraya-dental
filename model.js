import * as THREE from './three.module.min.js';
async function startWebGL(container) {
  const r = await fetch(new URL('./molar.bin',import.meta.url));
  if(!r.ok) throw new Error('Tooth mesh unavailable');
  const data = new Float32Array(await r.arrayBuffer());
  const renderer = new THREE.WebGLRenderer({alpha:true, antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, matchMedia("(max-width: 780px)").matches ? 1.35 : 1.8));
  renderer.setClearColor(0x000000,0);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  container.append(renderer.domElement);
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(34,1,.1,50);camera.position.set(0,.12,7.6);camera.lookAt(0,0,0);
  const geometry=new THREE.BufferGeometry();
  const buffer=new THREE.InterleavedBuffer(data,6);
  geometry.setAttribute('position',new THREE.InterleavedBufferAttribute(buffer,3,0));
  geometry.setAttribute('normal',new THREE.InterleavedBufferAttribute(buffer,3,3));
  geometry.computeBoundingSphere();
  const studio=new THREE.Scene();studio.background=new THREE.Color(0x999994);
  function panel(x,y,z,w,h,color,intensity){
   let m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));m.material.color.multiplyScalar(intensity);m.position.set(x,y,z);m.lookAt(0,0,0);studio.add(m);
  }
  panel(-3,3,3,4,5,0xffffff,3.3);panel(3,1,-2,3,5,0xece9e2,2.6);panel(1,-3,3,4,3,0xf6f3ec,1.0);
  const pmrem=new THREE.PMREMGenerator(renderer);let env=pmrem.fromScene(studio,.03);scene.environment=env.texture;pmrem.dispose();
  const light=new THREE.DirectionalLight(0xffffff,3.4);light.position.set(-4,5,5);scene.add(light);
  const rim=new THREE.DirectionalLight(0xf3eee5,4);rim.position.set(4,2,-3);scene.add(rim);
  const fill=new THREE.DirectionalLight(0xe2e0da,1.4);fill.position.set(0,-4,4);scene.add(fill);
  scene.add(new THREE.HemisphereLight(0xf8f7ee,0x777c74,1));
  const material=new THREE.MeshPhysicalMaterial({color:0xf5f2ea,metalness:.02,roughness:.23,clearcoat:.75,clearcoatRoughness:.18,ior:1.45,envMapIntensity:1.2});
  const tooth=new THREE.Mesh(geometry,material);scene.add(tooth);tooth.rotation.set(.13,-.45,-.09);
  let targetX=.13,targetY=-.45,drag=false,px=0,py=0,raf=0,running=false,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches,seen=performance.now();
  function resize(){let w=container.clientWidth,h=container.clientHeight;if(!w||!h){w=500;h=500}renderer.setSize(w,h,false);camera.aspect=w/h;camera.position.z=7.6*Math.max(1,1/camera.aspect*.84);camera.updateProjectionMatrix();renderer.render(scene,camera)}
  const observer=new ResizeObserver(resize);observer.observe(container);
  container.addEventListener('pointerdown',e=>{drag=true;container.setPointerCapture(e.pointerId);px=e.clientX;py=e.clientY;seen=performance.now()});
  container.addEventListener('pointermove',e=>{if(!drag)return;targetY+=(e.clientX-px)*.014;targetX=Math.max(-1.2,Math.min(1.2,targetX+(e.clientY-py)*.012));px=e.clientX;py=e.clientY;seen=performance.now()});
  function end(){drag=false;seen=performance.now()}
  container.addEventListener('pointerup',end);container.addEventListener('pointercancel',end);
  container.tabIndex=0;container.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();targetY+=(e.key==='ArrowRight'?.22:e.key==='ArrowLeft'?-.22:0);targetX=Math.max(-1.2,Math.min(1.2,targetX+(e.key==='ArrowDown'?.18:e.key==='ArrowUp'?-.18:0)));seen=performance.now()}});
  let frameStamp=0;function loop(now){if(!running)return;if(matchMedia("(max-width: 780px)").matches && now-frameStamp<30){raf=requestAnimationFrame(loop);return}frameStamp=now;if(!reduce&&!drag&&now-seen>1600)targetY+=.0045;tooth.rotation.y+=(targetY-tooth.rotation.y)*.1;tooth.rotation.x+=(targetX-tooth.rotation.x)*.1;tooth.position.y=reduce?0:Math.sin(now*.0017)*.045;renderer.render(scene,camera);raf=requestAnimationFrame(loop)}
  function play(){if(running)return;running=true;seen=performance.now();raf=requestAnimationFrame(loop)}
  function pause(){running=false;cancelAnimationFrame(raf)}
  resize();return {resize,play,pause};
}
export async function startModel(container) {
  try {
    const probe=document.createElement('canvas');
    if(probe.getContext('webgl2'))return await startWebGL(container);
  } catch(e) { container.replaceChildren(); }
  return await startTurntable(container);
}
async function startTurntable(container){
  const image=new Image();
  image.src=new URL('./molar-turntable.webp',import.meta.url).href;
  await image.decode();
  const canvas=document.createElement('canvas');
  container.append(canvas);
  const ctx=canvas.getContext('2d');
  let rotation=44,drag=false,lastX=0,lastAt=performance.now(),lastFrame=0,raf=0,running=false;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function draw(){
    const w=canvas.width,h=canvas.height,size=Math.min(w,h)*.96;
    const i=((Math.round(rotation)%48)+48)%48;
    ctx.clearRect(0,0,w,h);
    ctx.drawImage(image,(i%8)*384,Math.floor(i/8)*384,384,384,(w-size)/2,(h-size)/2,size,size);
  }
  function resize(){const dpr=Math.min(devicePixelRatio, matchMedia("(max-width: 780px)").matches ? 1.35 : 1.8);canvas.width=(container.clientWidth||500)*dpr;canvas.height=(container.clientHeight||500)*dpr;draw()}
  const ro=new ResizeObserver(resize);ro.observe(container);
  container.addEventListener('pointerdown',e=>{drag=true;lastX=e.clientX;lastAt=performance.now();container.setPointerCapture(e.pointerId)});
  container.addEventListener('pointermove',e=>{if(!drag)return;rotation+=(e.clientX-lastX)*.075;lastX=e.clientX;lastAt=performance.now();draw()});
  const end=()=>{drag=false;lastAt=performance.now()}; container.addEventListener('pointerup',end);container.addEventListener('pointercancel',end);
  container.tabIndex=0;
  container.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){rotation+=e.key==='ArrowRight'?2:-2;lastAt=performance.now();e.preventDefault();draw()}});
  function loop(now){if(!running)return;if(!reduce&&!drag&&now-lastAt>1800&&now-lastFrame>83){rotation+=1;lastFrame=now;draw()}raf=requestAnimationFrame(loop)}
  function play(){if(running)return;running=true;lastAt=performance.now();raf=requestAnimationFrame(loop)}
  function pause(){running=false;cancelAnimationFrame(raf)}
  resize();return {resize,play,pause};
}
