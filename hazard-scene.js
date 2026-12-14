import * as THREE from './vendor/three.module.js';
import {laneAt,waterClearanceAt} from './world.js';

export const WATER_LEVEL=-.18;

// Clip surface effects against the same ice and coastline used by movement.
// Doing this per fragment preserves the wet part when a slick reaches a shelf.
export function createWaterClipping(world){
 const number=value=>Number(value).toFixed(5);
 const pair=(x,z)=>`vec2(${number(x)}, ${number(z)})`;
 const lane=knot=>pair(knot.x,knot.halfWidth);
 const bankSteps=world.lane.slice(1).map((end,i)=>{
  const start=world.lane[i];
  return `if (z <= ${number(end.z)}) return mix(${lane(start)}, ${lane(end)}, clamp((z - (${number(start.z)})) / ${number(end.z-start.z)}, 0.0, 1.0));`;
 }).join('\n');
 const ellipse=shape=>`onWaterEllipse(point, ${pair(shape.x,shape.z)}, ${pair(shape.rx,shape.rz)})`;
 const solids=[...world.ice.map(shape=>shape.type==='rect'
  ?`all(lessThanEqual(abs(point - ${pair(shape.x,shape.z)}), ${pair(shape.width/2,shape.length/2)}))`
  :ellipse(shape)),...world.obstacles.map(ellipse)];
 const source=`
 varying vec2 waterSurfacePoint;
 vec2 waterLane(float z) {
  ${bankSteps}
  return ${lane(world.lane.at(-1))};
 }
 bool onWaterEllipse(vec2 point, vec2 center, vec2 radius) {
  vec2 delta = (point - center) / radius;
  return dot(delta, delta) <= 1.0;
 }
 bool onWaterSurface(vec2 point) {
  vec2 bank = waterLane(point.y);
  if (point.y < ${number(world.bounds.minZ)} || point.y > ${number(world.bounds.maxZ)} || abs(point.x - bank.x) > bank.y) return false;
  ${solids.map(solid=>`if (${solid}) return false;`).join('\n')}
  return true;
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
export function ropeLoop(thickness,turns){
 const n=turns*6,loop=new THREE.TorusGeometry(1,thickness,8,n);
 const xyz=loop.getAttribute('position'),colors=[],tint=new THREE.Color(),sheen=new THREE.Color('#ffe3a5');
 for(let i=0;i<xyz.count;i++){
  const u=(i%(n+1))/n,v=Math.floor(i/(n+1))/8;
  const twist=.5+.5*Math.cos((u*turns+2*v)*Math.PI*2);
  const shade=.84+.16*Math.cos(u*12*Math.PI);
  tint.set('#a8592c').lerp(sheen,.28+twist*.6).multiplyScalar(shade);
  colors.push(tint.r,tint.g,tint.b);
 }
 loop.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 return loop;
}

export function addHazardModels(world,scene,label,clipWater,fieldWorkers){
 const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.73,...extra});
 const blue=mat('#235b72'), coral=mat('#f28043'), cream=mat('#fff1cf');
 const bottle=mat('#69d2d0',{roughness:.33}), bottleRib=mat('#3faeae',{roughness:.38});
 const cap=mat('#ee934a'), foil=mat('#d6e8ee',{side:THREE.DoubleSide,roughness:.31}), fold=mat('#a0b8c6');
 const rope=mat('#d8a875');
 const gateOpen=mat('#4aaf86',{emissive:'#1f674c',emissiveIntensity:.45});
 const gateClosed=mat('#fa904c',{emissive:'#8e4c25',emissiveIntensity:.45});
 const touristCoats=['#b1416d','#2c8396','#d88927'];
 const sphere=new THREE.SphereGeometry(1,12,8), box=new THREE.BoxGeometry(1,1,1);
 const cylinder=new THREE.CylinderGeometry(1,1,1,12);
 const tumbler=new THREE.CylinderGeometry(.28,.18,.66,14);
 const sixPack=new THREE.Shape();
 sixPack.moveTo(-.52,-.34);sixPack.lineTo(.52,-.34);sixPack.lineTo(.52,.34);sixPack.lineTo(-.52,.34);sixPack.closePath();
 for(let i=-1;i<2;i++)for(const side of [-1,1]){
  const hole=new THREE.Path();
  hole.absellipse(i*.332,side*.16,.141,.133,0,Math.PI*2,true);
  sixPack.holes.push(hole);
 }
 const rings=new THREE.ExtrudeGeometry(sixPack,{depth:.022,curveSegments:7,bevelEnabled:false});
 rings.rotateX(-Math.PI/2);
 const bag=new THREE.PlaneGeometry(.97,.88,9,8).rotateX(-Math.PI/2),sheet=bag.getAttribute('position');
 for(let i=0;i<sheet.count;i++){
  const x=sheet.getX(i),z=sheet.getZ(i);
  const crest=.134-.28*(x*x+z*z)+.038*Math.sin(25*x+3*z)+.026*Math.sin(z*20+x*2);
  sheet.setXYZ(i,x*(.93+.06*Math.sin(z*7)),crest,z+.026*Math.sin(16*x));
 }
 bag.computeVertexNormals();
 const flap=new THREE.BufferGeometry();
 flap.setAttribute('position',new THREE.Float32BufferAttribute([
  -.48,0,-.54, .44,.04,-.49, -.55,.02,.39, .48,0,.46, 0,.14,.01,
 ],3));
 flap.setIndex([0,4,1,1,4,3,3,4,2,2,4,0]);flap.computeVertexNormals();
 const fill=clipWater(new THREE.MeshBasicMaterial({color:'#c68557',transparent:true,opacity:.19,depthWrite:false,side:THREE.DoubleSide}));
 const threads=clipWater(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
 const marker=clipWater(new THREE.MeshBasicMaterial({color:'#facb8d',transparent:true,opacity:.17,depthWrite:false}));
 const disc=new THREE.CircleGeometry(1,40).rotateX(-Math.PI/2);
 function part(parent,geometry,material,x,y,z,sx,sy,sz){
  const object=new THREE.Mesh(geometry,material);
  object.position.set(x,y,z);object.scale.set(sx,sy,sz);object.receiveShadow=true;parent.add(object);
  return object;
 }
 function group(){const node=new THREE.Group();scene.add(node);return node;}
 function title(root,words,color,y,width){
  const sign=label(words,color,width);sign.position.set(0,y,-.7);root.add(sign);return sign;
 }
 const plastics=world.plasticZones.map((_,index)=>{
  const root=group(),pieces=[];
  const plank=part(root,disc,marker,0,.002,0,1,1,1);
  const sign=title(root,'漂浮塑料','#e0fff0',3.9,7);
  for(let i=0;i<10;i++){
   const object=new THREE.Group();root.add(object);
   const angle=i*2.399+index*.62,radius=i===0?0:.35+(i%4)*.13;
   const type=i%5,modelRadius=[.83,.78,.47,.64,.55][type];
   pieces.push({object,x:Math.cos(angle)*radius,z:Math.sin(angle)*radius,angle,modelRadius,type});
   object.rotation.order='YXZ';
   if(type===0){
    part(object,cylinder,bottle,0,.18,0,.24,.64,.24);
    part(object,sphere,bottle,0,.43,0,.232,.158,.232);
    part(object,cylinder,bottle,0,.548,0,.13,.14,.13);
    part(object,cylinder,cap,0,.66,0,.115,.19,.115);
    part(object,cylinder,cream,0,.16,0,.244,.20,.244);
    for(const height of [-.077,.3,.373])part(object,cylinder,bottleRib,0,height,0,.246,.036,.246);
    part(object,cylinder,blue,0,.213,0,.247,.052,.247);
   }else if(type===1){
    part(object,bag,foil,0,.06,0,1,1,1);
    for(const side of [-1,1])part(object,box,foil,side*.24,.067,.50,.093,.028,.25);
    part(object,box,foil,0,.076,.61,.56,.035,.081);
    part(object,box,fold,-.16,.126,-.06,.027,.025,.61).rotation.y=.29;
   }else if(type===3){
    part(object,rings,cream,0,.038,0,1,1,1);
   }else if(type===4){
    part(object,tumbler,coral,0,.018,0,1,1,1);
    part(object,cylinder,cream,0,.34,0,.30,.071,.30);
    part(object,cylinder,cream,0,.398,0,.245,.05,.245);
    part(object,cylinder,blue,0,.40,0,.032,.24,.032).rotation.x=.24;
    part(object,cylinder,cream,0,.065,0,.249,.095,.249);
   }else{
    part(object,flap,cap,0,.08,0,.47,1,.37);
    part(object,box,cream,-.05,.164,-.07,.27,.025,.069).rotation.y=-.12;
    part(object,cylinder,blue,.28,.03,.03,.17,.06,.17);
   }
  }
  return {root,pieces,plank,sign};
 });
 const netGeometry=new THREE.BufferGeometry();
 // A single mesh weaves both diagonals. Sag towards the middle and vary
 // over/under at each crossing. The same water mask clips every thread.
 const segments=[],triangles=[],colors=[];
 const lightThread=new THREE.Color('#ffe8ab'),darkThread=new THREE.Color('#e5a059'),knot=new THREE.Color('#9d6936');
 for(const side of [-1,1])for(let i=-8;i<=8;i++){
  const a=i/9,b=Math.sqrt(1-a*a);
  const half=Math.floor(9*b-.084);
  let first=true;
  const weave=(v,tied=false)=>{
   const base=segments.length/3,edge=a*a+v*v;
   const up=side*Math.cos((v*9+i)*Math.PI);
   const y=.044+.11*edge+.014*up;
   const center=a+.008*Math.sin(v*14+i)*(1-edge);
   const halfWidth=tied?.0083:.0041;
   for(const u of [center-halfWidth,center+halfWidth]){
    segments.push((u+side*v)*.7071,y,(v-side*u)*.7071);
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
 const rimGeometry=ropeLoop(.011,68).rotateX(-Math.PI/2);
 const rimMaterial=clipWater(mat('#ffffff',{vertexColors:true}));
 const eyelet=new THREE.TorusGeometry(.193,.061,5,12);
 const nets=world.nets.map(()=>{
  const root=group(),shape=new THREE.Group();
  root.add(shape);
  part(shape,disc,fill,0,.025,0,1,1,1);
  shape.add(new THREE.Mesh(netGeometry,threads));
  part(shape,rimGeometry,rimMaterial,0,.157,0,1,4,1);
  const buoys=Array.from({length:8},(_,i)=>{
   const buoy=new THREE.Group(),color=i%2===0?coral:cream;root.add(buoy);
   part(buoy,sphere,color,0,0,0,1,.87,1);
   part(buoy,cylinder,i%2===0?cream:coral,0,.072,0,1.005,.245,1.005);
   part(buoy,eyelet,blue,0,.913,0,1,1,1).rotation.y=i*Math.PI/4;
   return buoy;
  });
  const sign=title(root,'废弃渔网','#ffe1af',3.65,7.7);
  return {root,shape,buoys,sign};
 });
 const visitors=world.visitors.map(item=>{
  const root=group();root.position.set(item.x,.31,item.z);
  const trail=new THREE.InstancedMesh(box,mat('#89adbb',{transparent:true,opacity:.34,depthWrite:false}),64);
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
   part(root,box,blue,edge,.07,-item.rz,.65,.14,.65);
   const post=part(root,cylinder,blue,edge,.52,-item.rz,.19,1.04,.19);
   const closedLamp=part(root,sphere,gateClosed,edge,1.04,-item.rz,.19,.14,.19);
   const openLamp=part(root,sphere,gateOpen,edge,1.04,-item.rz,.19,.14,.19);
   const hinge=new THREE.Group();
   hinge.position.set(edge,.78,-item.rz);root.add(hinge);
   part(hinge,box,coral,-side*leafWidth*.5,0,0,leafWidth,.15,.16);
   for(const fraction of [.20,.40,.60,.80])part(hinge,box,cream,-side*leafWidth*fraction,0,0,.30,.157,.167);
   return {side,hinge,post,closedLamp,openLamp};
  });
  const wait=title(root,'游客经过 · 请稍等','#ffd1a2',6.7,10);
  const open=title(root,'向导让行 · 可以通过','#c9f6d7',6.7,10);
  return {root,guide,tourists,gates,wait,open};
 });
 const snagRing=new THREE.Mesh(new THREE.TorusGeometry(1,.065,6,36),rope);
 snagRing.rotation.x=-1.22;scene.add(snagRing);
 const retreatShape=new THREE.Shape();
 retreatShape.moveTo(-.18,0);retreatShape.lineTo(.18,0);retreatShape.lineTo(.18,-.82);
 retreatShape.lineTo(.46,-.82);retreatShape.lineTo(0,-1.42);retreatShape.lineTo(-.46,-.82);
 retreatShape.lineTo(-.18,-.82);retreatShape.closePath();
 const retreatArrow=new THREE.Mesh(new THREE.ShapeGeometry(retreatShape).rotateX(-Math.PI/2),
  new THREE.MeshBasicMaterial({color:'#ffe3ab',toneMapped:false}));
 scene.add(retreatArrow);
 function placeFloating(object,item,x,z,y,radius){
  const fits=scale=>waterClearanceAt(item.x+x*scale,item.z+z*scale,world,radius);
  let scale=1;
  if(!fits(scale)){
   if(!fits(0)){object.visible=false;return;}
   let high=1;
   scale=0;
   for(let i=0;i<7;i++){
    const middle=(scale+high)*.5;
    if(fits(middle))scale=middle;else high=middle;
   }
  }
  object.visible=true;
  object.position.set(x*scale,y,z*scale);
 }
 return (state,viewZ,time,motion,firstPerson=false)=>{
  plastics.forEach(({root,pieces,plank,sign},index)=>{
   const item=state.plastics?.[index];root.visible=!!item&&Math.abs(item.z-viewZ)<62;
   if(!root.visible)return;
   root.position.set(item.x,WATER_LEVEL+.035,item.z);plank.scale.set(item.rx,1,item.rz);
   sign.position.y=firstPerson?1.74:3.9;sign.visible=waterClearanceAt(item.x,item.z,world);
   pieces.forEach(({object,x,z,angle,modelRadius,type},i)=>{
    const wave=Math.sin(time*1.7+i)*motion;
    const raised=type===0||type===4;
    const height=(raised?.035:type===3?.018:-.015)+wave*(raised?.058:.019);
    placeFloating(object,item,x*item.rx+wave*.23,z*item.rz+Math.sin(time+i)*.19*motion,height,modelRadius);
    object.rotation.y=angle+time*(.17+i*.013)*motion;
    object.rotation.x=raised?1.27+.19*wave:.06*wave;
    object.rotation.z=raised?.12*wave:.03*wave;
   });
  });
  nets.forEach(({root,shape,buoys,sign},index)=>{
   const item=state.nets?.[index];root.visible=!!item&&Math.abs(item.z-viewZ)<64;
   if(!root.visible)return;
   root.position.set(item.x,WATER_LEVEL+.032,item.z);shape.scale.set(item.rx,1,item.rz);
   sign.position.y=firstPerson?1.82:3.65;sign.visible=waterClearanceAt(item.x,item.z,world);
   buoys.forEach((buoy,i)=>{
    buoy.visible=firstPerson||i<5;
    if(!buoy.visible)return;
    const a=i/4*Math.PI;
    const size=firstPerson?.35:.29;
    buoy.scale.set(size,firstPerson?.29:.21,size);
    buoy.rotation.z=Math.sin(time*1.6+i*.62)*.11*motion;
    placeFloating(buoy,item,Math.cos(a)*item.rx,-Math.sin(a)*item.rz,(firstPerson?.21:.16)+Math.sin(time*1.7+i)*.051*motion,size*1.02);
   });
  });
  visitors.forEach(({root,guide,tourists,gates,wait,open},index)=>{
   const item=state.visitors?.[index];root.visible=!!item&&Math.abs(item.z-viewZ)<69;
   if(!root.visible)return;
   wait.visible=item.blocked;open.visible=!item.blocked;
   wait.position.y=open.position.y=firstPerson?3.15:6.7;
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
}
