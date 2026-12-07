import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

const cv=document.getElementById('bg');
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const small=innerWidth<700;
const BG=0x04050a, CY=new THREE.Color(0x7de3f4), VI=new THREE.Color(0xb19cff);
const R=new THREE.WebGLRenderer({canvas:cv,antialias:!small,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio,small?1.5:2));
R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=.9;
const S=new THREE.Scene();S.background=new THREE.Color(BG);S.fog=new THREE.FogExp2(BG,.03);
S.environment=new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;
const cam=new THREE.PerspectiveCamera(68,1,.1,300);

/* маршрут полёта: плавная замкнутая петля */
const NP=14,pts=[];
for(let i=0;i<NP;i++){const a=i/NP*Math.PI*2,rr=60+Math.sin(a*3)*12;pts.push(new THREE.Vector3(Math.cos(a)*rr,Math.sin(a*2)*7,Math.sin(a)*rr))}
const curve=new THREE.CatmullRomCurve3(pts,true,'catmullrom',.5);
const LEN=curve.getLength();
const UP=new THREE.Vector3(0,1,0);
function frame(u){u=((u%1)+1)%1;const p=curve.getPointAt(u),T=curve.getTangentAt(u);
  const side=new THREE.Vector3().crossVectors(T,UP).normalize(),up=new THREE.Vector3().crossVectors(side,T).normalize();return {p,T,side,up}}

/* туннель: решётка заполнения */
const add=THREE.AdditiveBlending;
const wire=(c,o)=>new THREE.MeshBasicMaterial({color:c,wireframe:true,transparent:true,opacity:o,blending:add,depthWrite:false});
S.add(new THREE.Mesh(new THREE.TubeGeometry(curve,small?200:300,6.5,6,true),wire(0x7de3f4,.1)));
S.add(new THREE.Mesh(new THREE.TubeGeometry(curve,small?110:160,7.4,12,true),wire(0xb19cff,.035)));

/* светящиеся нити-спирали */
function helix(phase,r,color){const N=small?3000:6000,pos=[];
  for(let i=0;i<=N;i++){const u=i/N,f=frame(u),a=u*LEN*.55+phase;
    pos.push(f.p.x+(f.side.x*Math.cos(a)+f.up.x*Math.sin(a))*r,f.p.y+(f.side.y*Math.cos(a)+f.up.y*Math.sin(a))*r,f.p.z+(f.side.z*Math.cos(a)+f.up.z*Math.sin(a))*r)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  return new THREE.Line(g,new THREE.LineBasicMaterial({color,transparent:true,opacity:.85,blending:add,depthWrite:false}))}
S.add(helix(0,5.6,0x9ff0ff),helix(Math.PI,5.6,0xc9b8ff));

/* кольца-ворота */
const gates=[];
{const hex=[];for(let i=0;i<=6;i++){const a=i/6*Math.PI*2;hex.push(new THREE.Vector3(Math.cos(a)*6.2,Math.sin(a)*6.2,0))}
 const hg=new THREE.BufferGeometry().setFromPoints(hex);
 const NG=24;for(let i=0;i<NG;i++){const u=i/NG,f=frame(u);
  const m=new THREE.Line(hg,new THREE.LineBasicMaterial({color:0xbfefff,transparent:true,opacity:.45,blending:add,depthWrite:false}));
  m.position.copy(f.p);m.lookAt(f.p.clone().add(f.T));m.userData.u=u;S.add(m);gates.push(m)}}

/* искры */
{const N=small?900:1800,pos=[];
 for(let i=0;i<N;i++){const f=frame(Math.random()),a=Math.random()*Math.PI*2,r=1.5+Math.random()*4.6;
  pos.push(f.p.x+(f.side.x*Math.cos(a)+f.up.x*Math.sin(a))*r,f.p.y+(f.side.y*Math.cos(a)+f.up.y*Math.sin(a))*r,f.p.z+(f.side.z*Math.cos(a)+f.up.z*Math.sin(a))*r)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 S.add(new THREE.Points(g,new THREE.PointsMaterial({color:0xdff6ff,size:.04,transparent:true,opacity:.6,blending:add,depthWrite:false})))}

/* напечатанные вещи: контур слоёв -> твёрдое тело */
const HH=1.8;
const shapes=[
  (a,t)=>.55+.32*Math.sin(Math.PI*t*1.1)-.12*t+.06*Math.cos(9*a+5*t),
  (a,t)=>.18+.72*Math.sin(Math.PI*(t*.86+.07)),
  (a,t)=>.5+.08*Math.sin(t*Math.PI*6)+.035*Math.cos(14*a),
  (a,t)=>{const s=Math.PI/3,x=((a+t*1.6)%s+s)%s;return .58*Math.cos(Math.PI/6)/Math.cos(x-Math.PI/6)*(1-.22*t)},
  (a,t)=>.4+.16*Math.abs(Math.cos(2.5*(a+t*2.2)))+.1*Math.sin(Math.PI*t),
  (a,t)=>.12+.62*Math.pow(Math.sin(Math.PI*t),.6),
];
function contour(f){const L=36,SEG=80,pos=[],hh=[];
  for(let l=0;l<L;l++){const t=l/(L-1),y=t*HH;
    for(let i=0;i<SEG;i++){const a0=i/SEG*Math.PI*2,a1=(i+1)/SEG*Math.PI*2,r0=f(a0,t),r1=f(a1,t);
      pos.push(Math.cos(a0)*r0,y,Math.sin(a0)*r0,Math.cos(a1)*r1,y,Math.sin(a1)*r1);hh.push(t,t)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('h',new THREE.Float32BufferAttribute(hh,1));return g}
function solid(f){const U=96,V=84,pos=[],idx=[];
  for(let j=0;j<=V;j++){const t=j/V,y=t*HH,rid=.012*Math.cos(j*Math.PI);
    for(let i=0;i<=U;i++){const a=i/U*Math.PI*2,r=f(a%(Math.PI*2),t)+rid;pos.push(Math.cos(a)*r,y,Math.sin(a)*r)}}
  for(let j=0;j<V;j++)for(let i=0;i<U;i++){const p=j*(U+1)+i,q=p+U+1;idx.push(p,q,p+1,p+1,q,q+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g}
const cGeo=shapes.map(contour),sGeo=shapes.map(solid);
const lineVS='attribute float h;varying float vh;varying float vd;void main(){vh=h;vec4 mv=modelViewMatrix*vec4(position,1.);vd=-mv.z;gl_Position=projectionMatrix*mv;}';
const lineFS='uniform float prog;uniform float op;uniform vec3 c0;uniform vec3 c1;varying float vh;varying float vd;'+
 'void main(){if(vh>prog)discard;float e=smoothstep(prog-.06,prog,vh);vec3 c=mix(mix(c0,c1,vh),vec3(1.),e);'+
 'float fog=exp(-vd*vd*.0009);gl_FragColor=vec4(c*(1.4+e*2.),op*fog);}';
const silk=c=>new THREE.MeshPhysicalMaterial({color:c,metalness:.7,roughness:.3,iridescence:1,iridescenceIOR:1.35,iridescenceThicknessRange:[200,800],clearcoat:.8,clearcoatRoughness:.15,side:THREE.DoubleSide,transparent:true,opacity:0});
const tints=[0x7fd8ea,0x9b8cf0,0xb8c4dc,0x5aa9d6];
const objs=[],NO=small?36:64;
for(let i=0;i<NO;i++){
  const k=i%shapes.length,u=(i+Math.random()*.6)/NO,f=frame(u),a=Math.random()*Math.PI*2,r=4.6+Math.random()*.7;
  const g=new THREE.Group();
  const lm=new THREE.ShaderMaterial({uniforms:{prog:{value:0},op:{value:1},c0:{value:CY},c1:{value:VI}},vertexShader:lineVS,fragmentShader:lineFS,transparent:true,blending:add,depthWrite:false});
  const lines=new THREE.LineSegments(cGeo[k],lm);
  const sm=silk(tints[i%tints.length]);const mesh=new THREE.Mesh(sGeo[k],sm);mesh.visible=false;
  const pivot=new THREE.Group();pivot.add(lines,mesh);lines.position.y=mesh.position.y=-HH/2;g.add(pivot);
  g.position.copy(f.p).addScaledVector(f.side,Math.cos(a)*r).addScaledVector(f.up,Math.sin(a)*r);
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.side,f.up,f.T.clone().negate()));
  g.rotateZ(a-Math.PI/2+(Math.random()-.5)*.6);
  g.scale.setScalar(1.7+Math.random()*.6);
  g.userData={u,pivot,lm,sm,mesh,spin:(Math.random()-.5)*.6};
  S.add(g);objs.push(g)}

/* свет */
S.add(new THREE.AmbientLight(0x8899cc,.35));
const headL=new THREE.PointLight(0xcff3ff,22,22,2);S.add(headL);
const farL=new THREE.PointLight(0xb19cff,45,36,2);S.add(farL);

/* свечение */
const comp=new EffectComposer(R);comp.addPass(new RenderPass(S,cam));
const bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.8,.5,.28);comp.addPass(bloom);comp.addPass(new OutputPass());
function size(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);comp.setSize(w,h);const d=small?2:1.5;bloom.resolution.set(w/d,h/d);cam.aspect=w/h;cam.updateProjectionMatrix()}
new ResizeObserver(size).observe(document.documentElement);size();

let mx=0,my=0,boost=0,lastS=scrollY;
addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5},{passive:true});
addEventListener('scroll',()=>{boost=Math.min(boost+Math.abs(scrollY-lastS)*.03,8);lastS=scrollY},{passive:true});

const SPEED=7;
let camU=0,last=performance.now();
const look=new THREE.Vector3();
function tick(now){
  const dt=Math.min((now-last)/1000,.05);last=now;const t=now/1000;
  boost*=.95;if(!still)camU+=dt*(SPEED+boost*4)/LEN;
  const f=frame(camU),fa=frame(camU+9/LEN);
  const ox=Math.sin(t*.4)*.8+mx*1.2,oy=Math.cos(t*.33)*.6-my*.9;
  cam.position.copy(f.p).addScaledVector(f.side,ox).addScaledVector(f.up,oy);
  look.copy(fa.p).addScaledVector(fa.side,ox*.3).addScaledVector(fa.up,oy*.3);
  cam.up.copy(f.up).applyAxisAngle(f.T,Math.sin(t*.27)*.12);cam.lookAt(look);
  headL.position.copy(cam.position).addScaledVector(f.T,3);
  farL.position.copy(frame(camU+22/LEN).p);
  const cu=((camU%1)+1)%1;
  for(const g of objs){const u=g.userData;
    const d=(((u.u-cu)%1+1)%1)*LEN;
    const near=d>LEN-6?0:d;
    const prog=d>LEN-6?1:THREE.MathUtils.clamp((44-near)/22,0,1);
    const sol=d>LEN-6?1:THREE.MathUtils.clamp((24-near)/10,0,1);
    u.lm.uniforms.prog.value=prog;u.lm.uniforms.op.value=1-sol*.6;
    u.sm.opacity=sol*.96;u.mesh.visible=sol>0.01;
    u.pivot.rotation.y+=u.spin*dt}
  for(const m of gates){const d=(((m.userData.u-cu)%1+1)%1)*LEN;m.material.opacity=d<3?d/3*.45:.45}
  comp.render();
  if(!still)requestAnimationFrame(tick)}
requestAnimationFrame(tick);
