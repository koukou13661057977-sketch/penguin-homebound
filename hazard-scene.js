import * as THREE from './vendor/three.module.js';
import {laneAt,waterClearanceAt} from './world.js?v=4.0.0-release';
import {createMeshKit,createKitMaterial} from './polar-art.js?v=4.0.0-release';

export const WATER_LEVEL=-.18;

// Clip surface effects against the same ice and coastline used by movement.
// Binary lane lookup + exact Z-band pruning keep the boundary bit-identical while cutting fragment cost.
export function createWaterClipping(world){
 const number=value=>Number(value).toFixed(5);
 const pair=(x,z)=>`vec2(${number(x)}, ${number(z)})`;
 const lane=knot=>pair(knot.x,knot.halfWidth);
 function laneTree(lo,hi){
  if(lo===hi){
   const start=world.lane[lo],end=world.lane[lo+1];
   return `return mix(${lane(start)}, ${lane(end)}, clamp((z - (${number(start.z)})) / ${number(end.z-start.z)}, 0.0, 1.0));`;
  }
  const mid=(lo+hi)>>1,split=world.lane[mid+1].z;
  return `if (z <= ${number(split)}) { ${laneTree(lo,mid)} } else { ${laneTree(mid+1,hi)} }`;
 }
 const ellipse=shape=>`onWaterEllipse(point, ${pair(shape.x,shape.z)}, ${pair(shape.rx,shape.rz)})`;
 const solidSpecs=[
  ...world.ice.map(shape=>shape.type==='rect'
   ?{minZ:shape.z-shape.length/2,maxZ:shape.z+shape.length/2,code:`all(lessThanEqual(abs(point - ${pair(shape.x,shape.z)}), ${pair(shape.width/2,shape.length/2)}))`}
   :{minZ:shape.z-shape.rz,maxZ:shape.z+shape.rz,code:ellipse(shape)}),
  ...world.obstacles.map(shape=>({minZ:shape.z-shape.rz,maxZ:shape.z+shape.rz,code:ellipse(shape)})),
 ];
 const bandCount=8,minZ=world.bounds.minZ,maxZ=world.bounds.maxZ,bandStep=(maxZ-minZ)/bandCount;
 const bands=Array.from({length:bandCount},(_,i)=>{
  const lo=minZ+i*bandStep,hi=i===bandCount-1?maxZ:minZ+(i+1)*bandStep;
  const checks=solidSpecs.filter(s=>s.maxZ>=lo&&s.minZ<=hi).map(s=>`if (${s.code}) return false;`).join('\n');
  return {hi,checks};
 });
 function solidTree(lo,hi){
  if(lo===hi)return bands[lo].checks||'return true;';
  const mid=(lo+hi)>>1;
  return `if (point.y <= ${number(bands[mid].hi)}) {\n${solidTree(lo,mid)}\nreturn true;\n} else {\n${solidTree(mid+1,hi)}\nreturn true;\n}`;
 }
 const source=`
 varying vec2 waterSurfacePoint;
 vec2 waterLane(float z) {
  ${laneTree(0,world.lane.length-2)}
 }
 bool onWaterEllipse(vec2 point, vec2 center, vec2 radius) {
  vec2 delta = (point - center) / radius;
  return dot(delta, delta) <= 1.0;
 }
 bool onWaterSurface(vec2 point) {
  vec2 bank = waterLane(point.y);
  if (point.y < ${number(world.bounds.minZ)} || point.y > ${number(world.bounds.maxZ)} || abs(point.x - bank.x) > bank.y) return false;
  ${solidTree(0,bandCount-1)}
 }`;
 return material=>{
  material.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader
    .replace('#include <common>','#include <common>\nvarying vec2 waterSurfacePoint;')
    .replace('#include <project_vertex>','#include <project_vertex>\nwaterSurfacePoint = (modelMatrix * vec4(transformed, 1.0)).xz;');
   shader.fragmentShader=shader.fragmentShader
    .replace('#include <common>',`#include <common>\n${source}`)
    .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif (!onWaterSurface(waterSurfacePoint)) discard;');
  };
  material.customProgramCacheKey=()=>source;
  return material;
 };
}

// Thin layers of blue ice darken towards the waterline. A cross-section
// includes the undercut lip and snow crust rather than a flat strip.
const layers=[
 [0,0,'#0c668d'],[.03,0,'#2486b0'],[.045,.07,'#b5f3f7'],[.085,.13,'#176994'],
 [.35,.2,'#2397c2'],[.58,.11,'#49abd1'],[.78,.03,'#87def7'],
 [.85,.09,'#539bc5'],[.885,0,'#d7f8fd'],[.966,.028,'#ebf9fd'],[1,.16,'#fffdf9'],
];
const iceSurface=()=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62,side:THREE.DoubleSide});
function cliffs(parent,mat,N,sample,orientation){
 const positions=[],colors=[],indices=[],tint=new THREE.Color(),shade=new THREE.Color('#105483');
 let stride=0;
 for(let j=0;j<=N;j++)sample(j/N,j,(i,x,y,z,c,fissure,shadeFactor)=>{
  positions.push(x,y,z);
  tint.set(c).lerp(shade,fissure).multiplyScalar(shadeFactor);
  colors.push(tint.r,tint.g,tint.b);
  if(j===0){stride++;return;}
  if(i===0)return;
  const v=positions.length/3-1,before=v-stride;
  if(orientation>0)indices.push(before-1,before,v-1,before,v,v-1);
  else indices.push(before-1,v-1,before,before,v-1,v);
 });
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 g.setIndex(indices);g.computeVertexNormals();
 const form=new THREE.Mesh(g,mat);form.receiveShadow=true;parent.add(form);return form;
}

export function formBerg(parent,material,x,z,rx,rz,height,seed){
 const n=40;
 const mesh=cliffs(parent,material,n,(f,j,emit)=>{
   const angle=f*Math.PI*2;
   const dx=Math.cos(angle),dz=Math.sin(angle);
   const cut=Math.sin(7*angle+seed),ridge=Math.cos(3*angle+seed);
   const variance=Math.cos(15*angle-seed);
   const crack=smoothIce(.17-Math.abs(Math.sin(6*angle+seed*3.1))*.25);
   const rise=height*(.82+.116*ridge+.075*cut+.025*variance);
   const profile=.92+.035*variance+.036*ridge-.11*crack;
   let id=0;
   for(const [h,inset,color] of layers){
    const r=THREE.MathUtils.lerp(1.,profile,h*.83)-inset*.57-.14*h;
    const fracture=crack*(h<.89?.74:.17);
    emit(id++,x+rx*dx*r,-.2+rise*h,z+rz*dz*r,color,fracture,.94+.05*cut+.065*variance);
   }
   emit(id++,x+rx*dx*.46,.98*height+rise*.06,z+rz*dz*.46,'#ebf8fa',0,1);
   emit(id++,x,1.09*height,z,'#fffdf6',0,1);
 },1);
 mesh.castShadow=true;return mesh;
}

function smoothIce(v){return THREE.MathUtils.smoothstep(v,.083,.17);}

// The exposed face reaches the exact physics footprint at the waterline.
// Every broken ledge and snow shelf above that point retreats *into* the floe.
export function iceLip(root,mat,shape,inset){
 const round=shape.type==='ellipse',count=round?96:144;
 for(const side of round?[1]:[-1,1]){
  cliffs(root,mat,count,(u,j,emit)=>{
   const theta=u*Math.PI*2;
   const dx=round?Math.sin(theta):2*u-1,dz=round?Math.cos(theta):side;
   const x=shape.x+dx*(round?shape.rx:shape.width*.5);
   const z=shape.z+dz*(round?shape.rz:shape.length*.5);
   const p=.81*x+.36*z,vein=Math.sin(16*p+Math.cos(4.3*z+8*x));
   const fault=THREE.MathUtils.smoothstep(Math.cos(4*x+2.3*z+vein),.46,.96);
   const flake=.46+.26*Math.sin(12*p)+.21*Math.cos(7*p+vein);
   const recess=.64*fault+.32*flake;
   const lift=.036*vein-.073*fault;
   let index=0;
   const cut=(d,height,tone,shade=0)=>emit(index++,x-(round?dx*d:0),height,z-dz*d,tone,shade,.94+.1*flake);
   cut(0,-.33,'#0b4568');
   cut(0,-.171,'#147089');
   cut(.012,-.151+flake*.021,'#c0fafa');
   cut(.04+recess*.17,-.103+flake*.023,'#116584',fault*.43);
   cut(.05+recess*.16,.012+lift*.43,'#3dc3cf',fault*.68);
   cut(.042+recess*.13,.122+lift,'#82e3ec',fault*.69);
   cut(.046+recess*.113,.137+lift,'#3086a2',fault*.60);
   cut(.021+recess*.09,.17+lift,'#d3f7fb',fault*.29);
   cut(.06+recess*.073,.237+lift*.87,'#fcfafa',fault*.12);
   cut(.193+recess*.114,.275+lift*.39,'#f0faff');
   cut(inset,.29,'#e8f3f8');
  },side);
 }
}

export function addPassageBanks(world,chunk,mat=iceSurface()){
 const scale=world.zScale||1;
 const blueIce=['#1884ae','#319eba','#3e8fb6','#80c7db','#6597c7'];
 for(let i=0;i<world.lane.length-1;i++){
  const a=world.lane[i],b=world.lane[i+1],root=chunk((a.z+b.z)/2,(b.z-a.z)/2+3);
  for(const side of [-1,1]){
   const tow=side<0;
   cliffs(root,mat,Math.ceil((b.z-a.z)*2.3),(f,j,emit)=>{
    const z=THREE.MathUtils.lerp(a.z,b.z,f),k=z/scale;
    const lane=laneAt(z,world),edge=lane.x+side*lane.halfWidth;
    const q=z+10*side;
    const step=(v,min,max)=>THREE.MathUtils.smoothstep(v,min,max);
    const gap=tow?step(k,148,197)*(1-step(k,312,345)):0;
    const wave=Math.sin(q*.33+Math.cos(q*.19)),fold=Math.sin(q*1.04)+.25*Math.sin(q*5.2);
    const top=.78+.27*wave+.12*fold;
    const high=step(k,430,484),mouth=1-step(k,62,104),shelf=step(k,148,185)*(1-step(k,316,360));
    const amp=4.1+5*mouth+3*shelf+high*8;
    const profile=(.68+.16*wave+.095*fold+.18*Math.sin(q*.13+side));
    const h=amp*profile*(1-gap);
    const shadow=.9+.05*fold+.035*Math.sin(4*q);
    const per=.5+.5*Math.cos(q*3+Math.sin(q*.31));
    const crack=step(per,.71,.99);
    const blend=(1-gap);
    let id=0;
    for(const [v,inset,color]of layers){
     const r=.045+(.96+.32*fold)*v*.24+crack*.28*v+inset;
     emit(id++,edge+side*r,-.21+v*top,z,color,crack*(v>.87?.12:.43),shadow);
    }
    const shelfEdge=top+.12*wave;
    emit(id++,edge+side*1.15,shelfEdge,z,'#e7f8fc',0,.99);
    const x=2.22+.62*wave+.38*fold;
    emit(id++,edge+side*x*blend,.37+blend*(.45+wave*.25),z,'#b9e0ec',0,.94);
    const col=blueIce[k<80?0:k<180?1:k<350?2:k<460?3:4];
    for(const [v,inset,color] of layers){
     const r=x+1.3+inset*4.5+crack*v*1.18+v*(high*4+.36*fold+.21*Math.cos(v*9+q*.48));
     const y=-.4+blend*(.73+wave*.34+v*h);
     const shade=crack*(v>.87?.11:.76)*(.94+.06*Math.cos(q));
     emit(id++,edge+side*r,y,z,v===.35?col:color,shade,shadow+.08*Math.cos(v*9+q*.2));
    }
    emit(id++,edge+side*8.6,blend*(.97*h+.18*wave)-.29,z,'#f9faff',0,.96);
    emit(id++,edge+side*14,blend*(.71*h+.39*fold)-.5,z,'#b1ccea',0,.92);
    emit(id++,edge+side*24,-.8,z,'#86bbd5',0,.88);
   },side);
   for(let z=a.z+3;z<b.z;z+=9.5){
    const lane=laneAt(z,world),t=z*2.17+side;
    if(tow&&z>188*scale&&z<316*scale)continue;
    formBerg(root,mat,lane.x+side*(lane.halfWidth+1.96),z,1.17+.36*Math.sin(t),1.48+.74*Math.cos(t),.76+.83*Math.abs(Math.sin(t)),t);
   }
  }
 }
}

// A continuous helix of fine and coarse strands, shared by the rim of the
// net and the cord around a trapped bird. No texture or extra draw required.
export function ropeLoop(thickness,turns,organic=0){
 const n=turns*6,loop=new THREE.TorusGeometry(1,thickness,8,n);
 const xyz=loop.getAttribute('position'),colors=[],tint=new THREE.Color(),sheen=new THREE.Color('#ffe3a5');
 for(let i=0;i<xyz.count;i++){
  const u=(i%(n+1))/n,v=Math.floor(i/(n+1))/8;
  if(organic){
   const a=u*Math.PI*2;
   const wobble=1+organic*(.048*Math.sin(3*a)+.031*Math.cos(5*a+.7)+.018*Math.sin(7*a-.4));
   const sag=.032*Math.sin(4*a+.5)+.018*Math.cos(6*a);
   xyz.setXYZ(i,xyz.getX(i)*wobble,xyz.getY(i)*wobble,xyz.getZ(i)+sag);
  }
  const twist=.5+.5*Math.cos((u*turns+2*v)*Math.PI*2);
  const shade=.84+.16*Math.cos(u*12*Math.PI);
  tint.set('#a8592c').lerp(sheen,.28+twist*.6).multiplyScalar(shade);
  colors.push(tint.r,tint.g,tint.b);
 }
 if(organic)loop.computeVertexNormals();
 loop.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 return loop;
}

export function addHazardModels(world,scene,label,clipWater,fieldWorkers){
 const ownedGeos=[],ownedMats=[],instancedMeshes=[];
 const trackGeo=g=>{ownedGeos.push(g);return g;};
 const trackMat=mt=>{ownedMats.push(mt);return mt;};
 const mat=(color,extra={})=>trackMat(new THREE.MeshStandardMaterial({color,roughness:.73,...extra}));
 const rope=mat('#d8a875');
 const touristCoats=['#b1416d','#2c8396','#d88927'];
 const box=trackGeo(new THREE.BoxGeometry(1,1,1));
 const fill=trackMat(clipWater(new THREE.MeshBasicMaterial({color:'#c68557',transparent:true,opacity:.13,depthWrite:false,side:THREE.DoubleSide})));
 const threads=trackMat(clipWater(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})));
 const marker=trackMat(clipWater(new THREE.MeshBasicMaterial({color:'#facb8d',transparent:true,opacity:.15,depthWrite:false})));
 const disc=trackGeo(new THREE.CircleGeometry(1,40).rotateX(-Math.PI/2));
 // Turtle-grade sculpted marine debris (creased bottle, billowing shopping bag with handles,
 // twisted foil wrapper, warped 6-pack rings & domed takeaway cup with corrugated bent straw)
 // plus ribbed marine buoys and detailed visitor landing barriers — all keeping ultra-low draw calls.
 const kitPlasticMat=trackMat(createKitMaterial({clearcoat:.74,clearcoatRoughness:.16,envMapIntensity:1.35,side:THREE.DoubleSide,key:'polar-debris-v3',microGrain:.014}));
 const kitGateMat=trackMat(createKitMaterial({clearcoat:.36,clearcoatRoughness:.22,envMapIntensity:1.22,key:'polar-gate-v3',microGrain:.016}));
 const F_PET=[.14,.06,0],F_CAP=[.34,.08,0],F_BAG=[.28,.04,0],F_FOIL=[.22,.62,0],F_PAPER=[.62,.02,0],F_BUOY=[.26,.12,0];
 const F_STEEL=[.28,.78,0],F_PAINT=[.38,.12,0],F_LAMP_R=[.14,.05,1.85],F_LAMP_G=[.14,.05,1.85];

 // Type 0: Dented PET mineral water bottle with 5-lobed base, waist flutes, ridged cap & printed wrap label
 const bottleGeo=trackGeo((()=>{
  const k=createMeshKit(),TAU=Math.PI*2;
  k.grid(26,24,(u,v)=>{
   const a=u*TAU;
   const r=.095+.155*THREE.MathUtils.smoothstep(v,.10,.30)-.025*Math.sin(Math.PI*THREE.MathUtils.clamp((v-.42)/.34,0,1))-.035*THREE.MathUtils.smoothstep(v,.88,1);
   const dent=v>.28&&v<.84?.018*Math.sin(a*4+v*11):0;
   const flute=THREE.MathUtils.smoothstep(v,.76,1)*.022*Math.cos(5*a);
   const rib=(Math.abs(v-.34)<.025||Math.abs(v-.74)<.025||Math.abs(v-.82)<.025)?.012:0;
   const w=r+dent+flute+rib;
   const y=.58-1.08*v+flute*.4;
   const isLabel=v>.40&&v<.66;
   const isBand=isLabel&&Math.abs(v-.50)<.055;
   const col=isBand?'#1d5d7a':(isLabel?'#fff4d4':(v<.13?'#e88b3f':'#68d4dc'));
   const fin=isLabel?F_PAPER:(v<.13?F_CAP:F_PET);
   return [Math.cos(a)*w,y,Math.sin(a)*w*.94,col,fin];
  },{wrapU:true});
  // Ridged screw cap & tamper collar ring
  k.rod([0,.54,0],[0,.69,0],.112,.110,'#ee8838',16,F_CAP);
  for(let i=0;i<14;i++){
   const a=i/14*TAU;
   k.rod([Math.cos(a)*.114,.55,Math.sin(a)*.114],[Math.cos(a)*.114,.68,Math.sin(a)*.114],.008,.008,'#ffbd74',4,F_CAP,false);
  }
  k.ring([0,.53,0],[0,1,0],.118,.118,.014,'#d96c2a',16,5,F_CAP);
  return k.build();
 })());

 // Type 1: Billowing flat crinkled plastic shopping bag with twin drifting loop handles & blue stripe print
 const bagGeo=trackGeo((()=>{
  const k=createMeshKit(),TAU=Math.PI*2;
  k.grid(26,16,(u,v)=>{
   const a=u*TAU,b=v*Math.PI*.52;
   const r=.50*Math.pow(Math.sin(b),.44);
   const fold=Math.pow(v,.65)*(.045*Math.sin(a*6+v*5)+.024*Math.cos(a*11-v*6));
   const x=Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.62)*(r+fold);
   const z=Math.sign(Math.sin(a))*Math.pow(Math.abs(Math.sin(a)),.58)*(r+fold)*.80;
   const y=.02+.105*Math.cos(b)+.032*Math.sin(a*4+v*5)*v;
   const stripe=Math.abs(Math.sin(a*2))<.30&&v>.22&&v<.85;
   return [x,y,z,stripe?'#3d88ab':'#dff1f7',F_BAG];
  },{wrapU:true,flip:true});
  // Twin organic ribbon loop handles drifting softly on the water
  for(const side of [-1,1]){
   const pts=[];
   for(let j=0;j<=14;j++){
    const t=j/14,ang=t*Math.PI;
    pts.push([side*(.22+.12*Math.cos(ang)),.055+.032*Math.sin(ang*2)+.018*Math.sin(ang),.36+.28*Math.sin(ang)]);
   }
   k.tube(pts,[.026,.010],'#c9e4ee',6,F_BAG);
  }
  return k.build();
 })());

 // Type 2: Crinkled metallic foil snack pouch with crimped flat seals & stray coral bottle cap
 const wrapperGeo=trackGeo((()=>{
  const k=createMeshKit(),TAU=Math.PI*2;
  k.grid(24,18,(u,v)=>{
   const a=u*TAU;
   const x=(v-.5)*.74;
   const crimp=Math.abs(v-.5)>.40;
   const puff=Math.sin(v*Math.PI);
   const zSpan=(.21+.045*Math.sin(v*Math.PI)+.014*Math.sin(a*6+v*9))*(crimp?1.08:1);
   const ySpan=(crimp?.018:.105*Math.pow(Math.max(0,puff),.65))+.012*Math.sin(a*9+v*13);
   const brand=Math.abs(v-.5)<.16&&Math.cos(a)>0;
   const col=crimp?'#d5e6ee':(brand?'#fff4d2':(Math.sin(v*12)>0?'#2b7ea6':'#1c5c7e'));
   return [x,.085+ySpan*Math.cos(a),zSpan*Math.sin(a),col,brand?F_PAPER:F_FOIL];
  },{wrapU:true});
  k.rod([.28,.04,.24],[.28,.12,.24],.11,.11,'#ee7434',14,F_CAP);
  return k.build();
 })());

 // Type 3: Warped 3D six-pack plastic beverage rings with organic wave curl & torn hanging tab
 const sixPackGeo=trackGeo((()=>{
  const k=createMeshKit(),TAU=Math.PI*2;
  const warp=(x,z)=>[x+.025*Math.sin(4*z),.048+.048*Math.sin(x*3.6)+.030*Math.cos(z*4.2),z+.022*Math.sin(3.5*x)];
  for(const row of [-1,1])for(let col=-1;col<=1;col++){
   const pts=[];
   for(let j=0;j<20;j++){
    const a=j/20*TAU;
    pts.push(warp(col*.335+Math.cos(a)*.168,row*.172+Math.sin(a)*.158));
   }
   k.tube(pts,[.020,.010],'#f7f4e4',6,F_BAG,{closed:true});
  }
  // Torn hanging pull strip
  const torn=Array.from({length:10},(_,j)=>{
   const t=j/9;return warp(.50+t*.22,.16+t*.18+.05*Math.sin(t*7));
  });
  k.tube(torn,[.016,.008],'#eaf4f6',5,F_BAG);
  return k.build();
 })());

 // Type 4: Sculpted takeaway cold-drink cup with rolled rim, snap-on dome lid, sleeve & corrugated bent straw!
 const cupGeo=trackGeo((()=>{
  const k=createMeshKit(),TAU=Math.PI*2;
  k.lathe([
   [-.30,.175],[-.12,.210],[.06,.245],[.24,.276],[.33,.290],
  ],20,(u,v)=>{
   if(v>.28&&v<.72)return '#fff2d2';
   return Math.sin(u*TAU*14)>0?'#f07c3c':'#df6a2c';
  },(u,v)=>v>.28&&v<.72?F_PAPER:F_PET);
  // Rolled white rim + snap-on translucent dome lid
  k.ring([0,.33,0],[0,1,0],.295,.295,.026,'#f6f8f4',20,6,F_PET);
  k.lathe([[.33,.292],[.38,.272],[.43,.210],[.465,.115],[.475,.045]],20,'#e8f6fa',F_PET);
  // Bent corrugated straw poking out of dome lid
  k.tube([[.05,.18,.02],[.05,.48,.02],[.07,.57,.02],[.21,.64,.05]],.026,'#1f6280',9,F_CAP);
  for(let r=0;r<4;r++)k.ring([.055+r*.008,.51+r*.020,.02],[.3,1,0],.030,.030,.005,'#ffffff',10,4,F_CAP);
  return k.build();
 })());

 const plasticMats=[kitPlasticMat,kitPlasticMat,kitPlasticMat,kitPlasticMat,kitPlasticMat];
 const plasticGeos=[bottleGeo,bagGeo,wrapperGeo,sixPackGeo,cupGeo];
 const plasticSlots=plasticGeos.map((g,type)=>{
  const count=Math.max(1,world.plasticZones.length*2);
  const inst=new THREE.InstancedMesh(g,plasticMats[type],count);
  inst.receiveShadow=true;inst.frustumCulled=false;scene.add(inst);instancedMeshes.push(inst);
  return inst;
 });
 const plasticDummy=new THREE.Object3D();
 plasticDummy.rotation.order='YXZ';
 function part(parent,geometry,material,x,y,z,sx,sy,sz){
  const object=new THREE.Mesh(geometry,material);
  object.position.set(x,y,z);object.scale.set(sx,sy,sz);object.receiveShadow=true;parent.add(object);
  return object;
 }
 function group(){const node=new THREE.Group();scene.add(node);return node;}
 function title(root,words,color,y,width,maxDepth=30){
  const sign=label(words,color,width,maxDepth);sign.position.set(0,y,-.7);root.add(sign);return sign;
 }
 const plastics=world.plasticZones.map((_,index)=>{
  const root=group(),pieces=[];
  const plank=part(root,disc,marker,0,.002,0,1,1,1);
  const sign=title(root,'漂浮塑料','#e0fff0',3.9,7,20);
  for(let i=0;i<10;i++){
   const angle=i*2.399+index*.62,radius=i===0?0:.35+(i%4)*.13;
   const type=i%5,modelRadius=[.83,.78,.47,.64,.55][type];
   pieces.push({x:Math.cos(angle)*radius,z:Math.sin(angle)*radius,angle,modelRadius,type});
  }
  return {root,pieces,plank,sign};
 });
 const netGeometry=trackGeo(new THREE.BufferGeometry());
 // Organic contour wobble + subtle underwater sag keeps the net matching its hitbox without looking like a flat oval trampoline.
 const netWobble=(px,pz)=>{
  const a=Math.atan2(pz,px);
  return 1+.048*Math.sin(3*a)+.031*Math.cos(5*a+.7)+.018*Math.sin(7*a-.4);
 };
 const segments=[],triangles=[],colors=[];
 const lightThread=new THREE.Color('#ffe8ab'),darkThread=new THREE.Color('#e5a059'),knot=new THREE.Color('#9d6936');
 for(const side of [-1,1])for(let i=-8;i<=8;i++){
  const a=i/9,b=Math.sqrt(1-a*a);
  const half=Math.floor(9*b-.084);
  let first=true;
  const weave=(v,tied=false)=>{
   const base=segments.length/3,edge=a*a+v*v;
   const up=side*Math.cos((v*9+i)*Math.PI);
   const center=a+.012*Math.sin(v*14+i)*(1-edge);
   const halfWidth=tied?.0086:.0042;
   for(const u of [center-halfWidth,center+halfWidth]){
    const wx=(u+side*v)*.7071,wz=(v-side*u)*.7071;
    const scale=1+(netWobble(wx,wz)-1)*Math.min(1,Math.sqrt(edge));
    const billow=.026*Math.sin(wx*7+wz*5+i)*(1-edge*.5);
    const y=.036+.115*edge+.014*up+billow;
    segments.push(wx*scale,y,wz*scale);
    const shade=tied?knot:(u<center)===(up>0)?lightThread:darkThread;
    colors.push(shade.r,shade.g,shade.b);
   }
   if(!first)triangles.push(base-2,base-1,base,base,base-1,base+1);
   first=false;
  };
  weave(-b);
  for(let j=-half;j<=half;j++){
   const v=j/9;
   weave(v-.009);
   weave(v,true);
   weave(v+.009);
  }
  weave(b);
 }
 netGeometry.setAttribute('position',new THREE.Float32BufferAttribute(segments,3));
 netGeometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 netGeometry.setIndex(triangles);
 const rimGeometry=trackGeo(ropeLoop(.012,68,1).rotateX(-Math.PI/2));
 const rimMaterial=trackMat(clipWater(mat('#ffffff',{vertexColors:true})));
 // Sculpted ribbed maritime net float buoys with equatorial rope groove, impact ribs & top mooring eyelet
 const buoyGeos=[0,1].map(parity=>trackGeo((()=>{
  const k=createMeshKit(),TAU=Math.PI*2;
  const mainCol=parity===0?'#f07a3b':'#fff2d0',bandCol=parity===0?'#fff2d0':'#f07a3b';
  k.grid(24,14,(u,v)=>{
   const a=u*TAU,phi=(v-.5)*Math.PI;
   const groove=1-.10*Math.exp(-Math.pow((v-.5)*11,2));
   const rib=1+.042*Math.pow(Math.max(0,Math.cos(a*8)),3)*Math.cos(phi);
   const rx=Math.cos(phi)*groove*rib,y=.88*Math.sin(phi);
   const isBand=Math.abs(v-.5)<.15;
   return [Math.cos(a)*rx,y,Math.sin(a)*rx,isBand?bandCol:mainCol,F_BUOY];
  },{wrapU:true});
  // Top mooring neck + eyelet shackle + rope knot loop
  k.rod([0,.78,0],[0,.95,0],.26,.22,'#21546b',10,F_STEEL);
  k.ring([0,1.06,0],[0,0,1],.20,.20,.065,'#21546b',14,5,F_STEEL);
  k.ring([0,0,0],[0,1,0],.94,.94,.065,'#c79156',18,5,F_PAPER);
  return k.build();
 })()));
 const netFillGeo=trackGeo(new THREE.CircleGeometry(1,48).rotateX(-Math.PI/2));
 const nfPos=netFillGeo.getAttribute('position');
 for(let i=0;i<nfPos.count;i++){
  const px=nfPos.getX(i),pz=nfPos.getZ(i);
  if(px||pz){const sc=netWobble(px,pz);nfPos.setXYZ(i,px*sc,0,pz*sc);}
 }
 const nets=world.nets.map(()=>{
  const root=group(),shape=new THREE.Group();
  root.add(shape);
  part(shape,netFillGeo,fill,0,.025,0,1,1,1);
  shape.add(new THREE.Mesh(netGeometry,threads));
  part(shape,rimGeometry,rimMaterial,0,.157,0,1,4,1);
  const buoys=Array.from({length:8},(_,i)=>{
   const buoy=part(root,buoyGeos[i%2],kitPlasticMat,0,0,0,1,1,1);
   buoy.rotation.y=i*Math.PI/4;
   return buoy;
  });
  const sign=title(root,'废弃渔网','#ffe1af',3.65,7.7,21);
  return {root,shape,buoys,sign};
 });
 // Shared sculpted visitor barrier geometries (bolted cast-iron pedestal, banded bollard post, caged lamps & striped tubular gate arm)
 const gateBaseGeo=trackGeo((()=>{
  const k=createMeshKit();
  k.bevelBox([0,.075,0],[.72,.15,.72],.04,'#214b60',F_STEEL);
  for(const sx of [-.24,.24])for(const sz of [-.24,.24])k.rod([sx,.14,sz],[sx,.19,sz],.032,.032,'#a4bac6',6,F_STEEL);
  return k.build();
 })());
 const gatePostGeo=trackGeo((()=>{
  const k=createMeshKit();
  k.lathe([[-.50,.185],[-.44,.160],[.44,.145],[.50,.165]],16,(u,v)=>{
   if((v>.20&&v<.34)||(v>.66&&v<.80))return '#fff3cf';
   return '#205168';
  },(u,v)=>((v>.20&&v<.34)||(v>.66&&v<.80))?[.22,.28,.22]:F_STEEL);
  return k.build();
 })());
 const makeLampGeo=(col,fin)=>trackGeo((()=>{
  const k=createMeshKit();
  k.rod([0,-.06,0],[0,.02,0],.20,.20,'#1c3949',12,F_STEEL);
  k.ball([0,.11,0],[.17,.15,.17],col,fin,12,8);
  k.rod([0,.25,0],[0,.29,0],.16,.10,'#1c3949',12,F_STEEL);
  for(let i=0;i<4;i++){
   const a=i*Math.PI/2;
   k.rod([Math.cos(a)*.19,0,Math.sin(a)*.19],[Math.cos(a)*.15,.26,Math.sin(a)*.15],.014,.014,'#89a3b2',5,F_STEEL,false);
  }
  return k.build();
 })());
 const lampClosedGeo=makeLampGeo('#ff8a3c',F_LAMP_R);
 const lampOpenGeo=makeLampGeo('#45e0a2',F_LAMP_G);
 const visitors=world.visitors.map(item=>{
  const root=group();root.position.set(item.x,.31,item.z);
  const trail=new THREE.InstancedMesh(box,mat('#89adbb',{transparent:true,opacity:.34,depthWrite:false}),64);
  instancedMeshes.push(trail);
  const step=new THREE.Object3D();
  for(let i=0;i<trail.count;i++){
    const row=i%32,path=Math.floor(i/32),side=row%2?1:-1;
    step.position.set((row/31-.5)*item.rx*1.74,.001,.5+1.09*path+.175*side+.09*Math.sin(i*1.13));
    step.rotation.y=.13*side+.05*Math.cos(i*4);
    step.scale.set(.39,.007,.208);
    step.updateMatrix();trail.setMatrixAt(i,step.matrix);
  }
  root.add(trail);
  const guide=fieldWorkers.create({role:'guide',coat:'#367a69'});
  guide.root.scale.setScalar(1.55);
  root.add(guide.root);
  const tourists=touristCoats.map((coat,index)=>{
   const actor=fieldWorkers.create({role:'visitor',coat,skin:['#c29474','#94664e','#dda58f'][index]});
   actor.root.scale.setScalar(1.43+index*.06);
   root.add(actor.root);
   return actor;
  });
  const gates=[-1,1].map(side=>{
   const edge=side*item.rx*.95,leafWidth=item.rx*.95;
   part(root,gateBaseGeo,kitGateMat,edge,0,-item.rz,1,1,1);
   const post=part(root,gatePostGeo,kitGateMat,edge,.52,-item.rz,1,1.04,1);
   const closedLamp=part(root,lampClosedGeo,kitGateMat,edge,1.04,-item.rz,1,1,1);
   const openLamp=part(root,lampOpenGeo,kitGateMat,edge,1.04,-item.rz,1,1,1);
   const hinge=new THREE.Group();
   hinge.position.set(edge,.78,-item.rz);root.add(hinge);
   const armGeo=trackGeo((()=>{
    const k=createMeshKit();
    // Industrial hinge actuator housing + striped tubular barrier boom + cushioned lower trim + end reflector cap
    k.bevelBox([0,0,0],[.28,.30,.28],.04,'#1c3b4d',F_STEEL);
    const segs=12,stepW=leafWidth/segs;
    for(let s=0;s<segs;s++){
     const x0=-side*s*stepW,x1=-side*(s+1)*stepW;
     const isWhite=s%2===1;
     k.rod([x0,0,0],[x1,0,0],.085,.082,isWhite?'#fff2cf':'#f07b3c',12,isWhite?[.24,.20,.25]:F_PAINT,false);
    }
    k.rod([-side*.14,-.095,0],[-side*(leafWidth-.08),-.095,0],.028,.028,'#213b4a',6,F_STEEL);
    k.ball([-side*leafWidth,0,0],.092,'#214a60',F_STEEL,10,8);
    return k.build();
   })());
   const armMesh=part(hinge,armGeo,kitGateMat,0,0,0,1,1,1);
   armMesh.castShadow=true;
   return {side,hinge,post,closedLamp,openLamp};
  });
  const wait=title(root,'游客经过 · 请稍等','#ffd1a2',6.2,9.4,25);
  const open=title(root,'向导让行 · 可以通过','#c9f6d7',6.2,9.4,25);
  return {root,guide,tourists,gates,wait,open};
 });
 const snagRing=new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1,.065,6,36)),rope);
 snagRing.rotation.x=-1.22;scene.add(snagRing);
 const retreatShape=new THREE.Shape();
 retreatShape.moveTo(-.18,0);retreatShape.lineTo(.18,0);retreatShape.lineTo(.18,-.82);
 retreatShape.lineTo(.46,-.82);retreatShape.lineTo(0,-1.42);retreatShape.lineTo(-.46,-.82);
 retreatShape.lineTo(-.18,-.82);retreatShape.closePath();
 const retreatArrow=new THREE.Mesh(trackGeo(new THREE.ShapeGeometry(retreatShape).rotateX(-Math.PI/2)),
  trackMat(new THREE.MeshBasicMaterial({color:'#ffe3ab',toneMapped:false})));
 scene.add(retreatArrow);
 function fitFloating(item,x,z,radius){
  const fits=scale=>waterClearanceAt(item.x+x*scale,item.z+z*scale,world,radius);
  let scale=1;
  if(!fits(scale)){
   if(!fits(0))return null;
   let high=1;scale=0;
   for(let i=0;i<7;i++){
    const middle=(scale+high)*.5;
    if(fits(middle))scale=middle;else high=middle;
   }
  }
  return scale;
 }
 function placeFloating(object,item,x,z,y,radius){
  const scale=fitFloating(item,x,z,radius);
  if(scale===null){object.visible=false;return;}
  object.visible=true;
  object.position.set(x*scale,y,z*scale);
 }
 const animate=(state,viewZ,time,motion,firstPerson=false)=>{
  const counts=[0,0,0,0,0];
  plastics.forEach(({root,pieces,plank,sign},index)=>{
   const item=state.plastics?.[index];root.visible=!!item&&Math.abs(item.z-viewZ)<62;
   if(!root.visible)return;
   root.position.set(item.x,WATER_LEVEL+.035,item.z);plank.scale.set(item.rx,1,item.rz);
   sign.position.y=firstPerson?1.62:3.9;sign.visible=waterClearanceAt(item.x,item.z,world);
   pieces.forEach(({x,z,angle,modelRadius,type},i)=>{
    const wave=Math.sin(time*1.7+i)*motion;
    const isBottle=type===0,isCup=type===4,raised=isBottle||isCup;
    const height=(isCup?.015:isBottle?.035:type===3?.018:-.015)+wave*(raised?.048:.019);
    const dx=x*item.rx+wave*.23,dz=z*item.rz+Math.sin(time+i)*.19*motion;
    const scale=fitFloating(item,dx,dz,modelRadius);
    if(scale===null)return;
    plasticDummy.position.set(item.x+dx*scale,WATER_LEVEL+.035+height,item.z+dz*scale);
    plasticDummy.rotation.set(isBottle?1.27+.19*wave:isCup?.42+.14*wave:.06*wave,angle+time*(.17+i*.013)*motion,raised?.12*wave:.03*wave);
    plasticDummy.scale.set(1,1,1);
    plasticDummy.updateMatrix();
    plasticSlots[type].setMatrixAt(counts[type]++,plasticDummy.matrix);
   });
  });
  for(let type=0;type<plasticSlots.length;type++){
   plasticSlots[type].count=counts[type];
   plasticSlots[type].visible=counts[type]>0;
   if(counts[type]>0)plasticSlots[type].instanceMatrix.needsUpdate=true;
  }
  nets.forEach(({root,shape,buoys,sign},index)=>{
   const item=state.nets?.[index];root.visible=!!item&&Math.abs(item.z-viewZ)<64;
   if(!root.visible)return;
   root.position.set(item.x,WATER_LEVEL+.032,item.z);shape.scale.set(item.rx,1,item.rz);
   sign.position.y=firstPerson?1.65:3.65;sign.visible=waterClearanceAt(item.x,item.z,world);
   buoys.forEach((buoy,i)=>{
    buoy.visible=firstPerson||i<5;
    if(!buoy.visible)return;
    const a=i/4*Math.PI+.14*Math.sin(i*1.9);
    const ux=Math.cos(a),uz=-Math.sin(a),wobble=netWobble(ux,uz);
    const size=(firstPerson?.34:.28)*(0.94+.12*(i%3)/2);
    buoy.scale.set(size,firstPerson?.28:.21,size);
    buoy.rotation.z=Math.sin(time*1.6+i*.85)*.14*motion;
    buoy.rotation.x=Math.cos(time*1.3+i*1.1)*.08*motion;
    placeFloating(buoy,item,ux*wobble*item.rx,uz*wobble*item.rz,(firstPerson?.19:.15)+Math.sin(time*1.7+i*1.1)*.054*motion,size*1.02);
   });
  });
  visitors.forEach(({root,guide,tourists,gates,wait,open},index)=>{
   const item=state.visitors?.[index];root.visible=!!item&&Math.abs(item.z-viewZ)<69;
   if(!root.visible)return;
   wait.visible=item.blocked;open.visible=!item.blocked;
   wait.position.set(firstPerson?-item.rx*.42:0,firstPerson?3.35:6.2,-.7);
   open.position.set(firstPerson?-item.rx*.42:0,firstPerson?3.35:6.2,-.7);
   for(const {side,hinge,post,closedLamp,openLamp} of gates){
    hinge.rotation.y=item.blocked?0:-side*Math.PI/2;
    const postHeight=firstPerson?1.34:1.04;
    post.position.y=postHeight*.5;post.scale.y=postHeight;
    closedLamp.position.y=openLamp.position.y=postHeight;
    closedLamp.visible=item.blocked;openLamp.visible=!item.blocked;
   }
   guide.root.position.set(-item.rx*.75,0,-1.12);
   guide.root.rotation.y=item.blocked?2.75:2.12;
   guide.pose({kind:'signal',time,motion,phase:item.blocked?0:2.5});
   tourists.forEach((actor,i)=>{
    actor.root.position.set(item.blocked?(-.95+1.9*item.progress)*item.rx+(i-1)*1.58:item.rx-.1+i*1.20,0,.6+(i%2)*1.26);
    actor.root.rotation.y=item.blocked?1.32:-2.3;
    const takingPicture=!item.blocked&&i===0;
    actor.pose({kind:item.blocked?'walk':takingPicture?'photo':'idle',time,motion,phase:i*2.3});
   });
  });
  const snag=state.snag;
  snagRing.visible=!!snag;
  retreatArrow.visible=!!snag&&Number.isFinite(snag.escapeX)&&Number.isFinite(snag.escapeZ);
  if(snagRing.visible)snagRing.position.set(state.x,.37,state.z);
  if(retreatArrow.visible){
   retreatArrow.position.set(state.x+snag.escapeX*1.36,.42,state.z+snag.escapeZ*1.36);
   retreatArrow.rotation.y=Math.atan2(snag.escapeX,snag.escapeZ);
  }
 };
 animate.dispose=(release=r=>r?.dispose?.())=>{
  for(const g of ownedGeos)release(g);
  for(const mt of ownedMats)release(mt);
  for(const inst of instancedMeshes)inst.dispose();
 };
 return animate;
}
