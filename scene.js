import {createReunion} from './sunrise.js?v=4.0.0-release';
import * as THREE from './vendor/three.module.js';
import { getWorld,laneAt,waterClearanceAt,FISH_CLEARANCE,campLayout,shelterRock } from './world.js?v=4.0.0-release';
import { tr, getLanguage } from './i18n.js?v=4.0.0-release';
import { CAMERA_OFFSET } from './controls.js?v=4.0.0-release';
import { createPenguinFactory } from './penguin.js?v=4.0.0-release';
import { createSky, paintSwells, paintSnowBump, createPolarEnvironment, createPostFX, createPolarLandmarks, createPolarWildlife, buildRescueStation, createRange, oceanLight, glazeIce, createResponse, createInlet, createFlock, createStaticBatch, createMeshKit, createKitMaterial } from './polar-art.js?v=4.0.0-release';
import { createFieldWorkerFactory } from './field-worker.js?v=4.0.0-release';
import { WATER_LEVEL,createWaterClipping,addPassageBanks,formBerg,iceLip,ropeLoop,addHazardModels } from './hazard-scene.js?v=4.0.0-release';

const PREVIEW_Z=-72;
export const HOME_FEEDING_MS=9200;
export const HOME_CELEBRATION_START=6.45;
const HOME_APPROACH=1.35;
const HOME_LAST_TRANSFER=6.3;
const FISH_LEAVES_PARENT=.18;
const FISH_REACHES_CHICK=.79;
const smooth=THREE.MathUtils.smoothstep;
const lerp=THREE.MathUtils.lerp;
const headingTo=(from,to)=>Math.atan2(to.x-from.x,to.z-from.z);
const turnTo=(from,to,amount)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*amount;

export function homeFeedingProgress(food,elapsedSeconds){
  const total=THREE.MathUtils.clamp(Number.isFinite(food)?Math.floor(food):0,0,10);
  const elapsed=Number.isFinite(elapsedSeconds)?elapsedSeconds:0;
  const turns=THREE.MathUtils.clamp((elapsed-HOME_APPROACH)/(HOME_LAST_TRANSFER-HOME_APPROACH),0,1)*total;
  const index=Math.floor(turns);
  const serving=elapsed>=HOME_APPROACH&&index<total;
  const phase=serving?turns-index:0;
  const delivered=serving&&phase>=FISH_REACHES_CHICK;
  return {total,served:index+Number(delivered),phase,recipient:serving?index%2:-1,
    visible:serving&&!delivered,celebrating:elapsed>=HOME_CELEBRATION_START};
}

function surfaceTexture(paint,size=256){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  paint(canvas.getContext('2d'),canvas.width);
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  return texture;
}

function paintSlick(ctx,size){
  const center=size/2;
  const oil=ctx.createRadialGradient(106,109,8,center,center,center);
  oil.addColorStop(0,'#233244');
  oil.addColorStop(.78,'#17242f');
  oil.addColorStop(1,'#101b25');
  ctx.fillStyle=oil;
  ctx.fillRect(0,0,size,size);
  for(let i=0;i<11;i++){
    const y=58+i*12;
    const sheen=ctx.createLinearGradient(32,y-12,228,y+31);
    sheen.addColorStop(0,'rgba(99,130,167,0)');
    sheen.addColorStop(.27,'rgba(63,157,207,.78)');
    sheen.addColorStop(.52,'rgba(205,113,194,.72)');
    sheen.addColorStop(.73,'rgba(220,166,72,.70)');
    sheen.addColorStop(1,'rgba(88,151,144,0)');
    ctx.strokeStyle=sheen;
    ctx.lineWidth=i%4===0?9:2+i%3;
    ctx.beginPath();
    ctx.moveTo(21+(i%4)*12,y);
    ctx.bezierCurveTo(61,y-28+i*6,87,y+26,125,y+8);
    ctx.bezierCurveTo(172,y-17,176,y+31-i*6,235-(i%3)*14,y-1);
    ctx.stroke();
  }
  ctx.strokeStyle='rgba(111,143,167,.36)';
  ctx.lineWidth=2;
  ctx.beginPath();
  ctx.arc(center,center,center-2,0,Math.PI*2);
  ctx.stroke();
}

// Longitudinal sections are [z, half-width, half-height, spine height].
// All fish share the same four opaque meshes including the two moving fins.
function goldenFish(){
  const sections=[
    [-.61,.041,.067,.018],[-.53,.062,.085,.021],[-.39,.122,.149,.017],
    [-.19,.211,.213,.012],[.04,.258,.247,.005],[.23,.257,.233,.004],
    [.39,.231,.199,.003],[.56,.162,.137,-.009],[.686,.075,.067,-.031],[.739,.004,.004,-.047],
  ];
  const profile=z=>{
    const i=Math.max(1,sections.findIndex(r=>r[0]>=z)),a=sections[i-1],b=sections[i];
    const prev=sections[Math.max(i-2,0)],next=sections[Math.min(i+1,sections.length-1)];
    const span=b[0]-a[0],u=THREE.MathUtils.clamp((z-a[0])/span,0,1),v=1-u;
    return [1,2,3].map(c=>a[c]*v*v*(1+2*u)+b[c]*u*u*(1+2*v)
      +span*u*v*(v*(b[c]-prev[c])/(b[0]-prev[0])-u*(next[c]-a[c])/(next[0]-a[0])));
  };
  let pos=[],paint=[],index=[];
  const point=(x,y,z,color)=>{pos.push(x,y,z);paint.push(color.r,color.g,color.b);};
  function patch(rows,cols,sample,reverse=false){
    const offset=pos.length/3;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      sample(i/cols,j/rows,i,j);
      if(!i||!j)continue;
      const d=offset+j*(cols+1)+i,c=d-1,b=d-cols-1,a=b-1;
      if(reverse)index.push(a,c,b,c,d,b);else index.push(a,b,c,c,b,d);
    }
  }
  function finish(){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(paint,3));
    g.setIndex(index);g.computeVertexNormals();
    pos=[];paint=[];index=[];
    return g;
  }
  const dorsal=new THREE.Color('#b7531c'),sideGold=new THREE.Color('#ffb633'),cream=new THREE.Color('#fff6cc');
  const rim=new THREE.Color('#d27b35'),ink=new THREE.Color('#261525'),glint=new THREE.Color('#fffdf6');
  const shade=new THREE.Color(),tint=new THREE.Color(),circle=Math.PI*2;
  function skin(z,angle,offset,paint){
    const [w,h,y]=profile(z);
    point((w+offset)*Math.sin(angle),y+(h+offset)*Math.cos(angle),z,paint);
  }
  patch(36,26,(u,v,i,j)=>{
    const a=u*circle,up=Math.cos(a),z=lerp(-.61,.739,v);
    const scales=smooth(z,-.6,-.35)*(1-smooth(z,.1,.24));
    const row=(i+j*2)%4;
    shade.copy(sideGold).lerp(dorsal,smooth(up,.21,1)).lerp(cream,1-smooth(up,-.93,-.04));
    shade.lerp(cream,.47*(1-smooth(Math.abs(up-.43),.02,.17)));
    shade.multiplyScalar(1+scales*(row===0?.23:row===2?-.15:0));
    if(i%26===0)shade.lerp(rim,.4);
    skin(z,a,0,shade);
  });
  // Curved operculum with a dark recess and gold leading edge. The eye
  // follows the slope of the head, keeping the catchlight visible from above.
  for(const side of [-1,1]){
    patch(12,4,(u,v,i)=>{
      const z=.191+.105*(2*v-1)**2+u*.074,angle=side*(.56+1.94*v);
      skin(z,angle,.004+.013*Math.sin(Math.PI*u),[rim,ink,rim,cream,sideGold][i]);
    },side===1);
    const eye=(x,y,z,rx,ry,rz,col)=>patch(7,12,(u,v)=>{
      const front=Math.sin(Math.PI*v)*Math.cos(circle*u),along=Math.sin(Math.PI*v)*Math.sin(circle*u);
      point(side*(x+rx*front*.91-rz*along*.41),y+ry*Math.cos(Math.PI*v),z+rx*front*.41+rz*along*.91,col);
    },side<0);
    eye(.184,.065,.479,.046,.086,.092,ink);
    eye(.197,.069,.485,.046,.075,.08,cream);
    eye(.214,.072,.488,.045,.056,.061,ink);
    eye(.245,.097,.508,.019,.02,.019,glint);
    patch(8,1,(u,v)=>{
      skin(.739-v*.121,side*(1.84+.17*u-.29*v),.005,ink);
    },side>0);
  }
  const amber=new THREE.Color('#ef6825'),tip=new THREE.Color('#ffdf74');
  // Rays run from the root to the trailing edge, with a scalloped fringe.
  function fin(rays,shape){
    patch(4,rays*2,(u,v,i)=>{
      const edge=v*(1-(i%2)*.038);
      tint.copy(amber).lerp(tip,.2+.55*v).multiplyScalar(i%2?.61:1.19);
      if(v===1)tint.lerp(rim,.48);
      shape(u,edge,tint);
    });
  }
  fin(9,(u,v,col)=>{
    const z=lerp(.13,-.415,u),height=profile(z)[1];
    point(.028*Math.sin(Math.PI*v),height-.027+v*(.051+.173*Math.sin(u**.63*Math.PI)),-v*.124+z,col);
  });
  fin(5,(u,v,col)=>point(.015*v,-.158+.069*u-v*(.047+.11*Math.sin(Math.PI*u)),lerp(-.15,-.41,u)-v*.101,col));
  const body=finish();
  fin(18,(u,v,col)=>{
    const s=u*2-1,end=Math.abs(s);
    point(.032*Math.sin(Math.PI*v)*s,.02+s*lerp(.062,.306,v),.045-v*(.24+.22*end**1.66),col);
  });
  const tail=finish();
  const fins=[-1,1].map(side=>{
    fin(7,(u,v,col)=>point(side*(v*(.076+.107*Math.sin(Math.PI*u))-.018),
      .026-u*.068+v*(.113-.106*u),-.10*u-v*(.18+.135*Math.sin(u*Math.PI*.82)),col));
    return finish();
  });
  return {body,tail,fins};
}

// All geometry, character details and textures are local. Gameplay geometry comes
// from the same map as the simulation; decoration never disguises a safe route.
export function createScene(canvas, options = {}) {
  const WORLD=options.world||getWorld(options.mode),zScale=WORLD.zScale||1;
  const clipWater=createWaterClipping(WORLD);
  const settings = { quality: 'medium', reducedMotion: false, ...options };
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const postFX = createPostFX(renderer);
  const scene = new THREE.Scene();
  const polarEnv = createPolarEnvironment(renderer, 'polar');
  scene.environment = polarEnv.texture;
  scene.environmentIntensity = .62;
  scene.background = new THREE.Color('#b8dfe4');
  scene.fog = new THREE.Fog('#b8dfe4', 65, 145);
  const camera = new THREE.OrthographicCamera(-28, 28, 21, -21, .1, 230);
  const eyeCamera = new THREE.PerspectiveCamera(65, 1, .08, 230);
  const titleCamera=new THREE.PerspectiveCamera(31,1,.08,165);
  const sky=createSky(scene);
  const hemisphere = new THREE.HemisphereLight('#d6f1ff', '#1e4b62', 1.18);
  scene.add(hemisphere);
  const sun = new THREE.DirectionalLight('#fff0d2', 3.05);
  const daylight=new THREE.Color('#fff0d2'),homeLight=new THREE.Color('#ffce92');
  sun.position.set(-25, 55, -35); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 28, bottom: -28, near: 2, far: 135 });
  sun.shadow.bias = -.0005; sun.shadow.normalBias = .032;
  const rimLight = new THREE.DirectionalLight('#9ad5ff', .48);
  rimLight.position.set(28, 22, 34);
  scene.add(sun, sun.target, rimLight, rimLight.target);
  const geo = {
    sphere: new THREE.SphereGeometry(1, 20, 14), small: new THREE.SphereGeometry(1, 12, 8),
    rock: new THREE.IcosahedronGeometry(1, 0), crystal: new THREE.IcosahedronGeometry(1, 1),
    cylinder: new THREE.CylinderGeometry(1, 1, 1, 36), cone: new THREE.ConeGeometry(1, 1, 8),
    box: new THREE.BoxGeometry(1, 1, 1), circle: new THREE.CircleGeometry(1, 48),floe:new THREE.CircleGeometry(1,96),
    fishRipple:new THREE.RingGeometry(.001,1,56,6),braid:ropeLoop(.044,41),
    slickRim: new THREE.RingGeometry(.963,1,48).rotateX(-Math.PI/2),
    ring: new THREE.TorusGeometry(1, .08, 6, 32), plane: new THREE.PlaneGeometry(1, 1),
  };
  const material = (color, extra={}) => new THREE.MeshStandardMaterial({ color, roughness: .78, ...extra });
  const basic = (color, opacity=1) => new THREE.MeshBasicMaterial({color, transparent:opacity<1,opacity,depthWrite:opacity===1});
  const maxAniso=Math.min(4,renderer.capabilities.getMaxAnisotropy?.()||1);
  const seaTexture=surfaceTexture(paintSwells,512);
  seaTexture.colorSpace=THREE.NoColorSpace;
  seaTexture.anisotropy=maxAniso;
  const snowBump=surfaceTexture(paintSnowBump,512);
  snowBump.colorSpace=THREE.NoColorSpace;
  snowBump.wrapS=snowBump.wrapT=THREE.RepeatWrapping;
  snowBump.repeat.set(9,9);
  snowBump.anisotropy=maxAniso;
  const snowTexture=surfaceTexture((ctx,size)=>{
    ctx.fillStyle='#f5fafb';ctx.fillRect(0,0,size,size);
    for(let i=0;i<7200;i++){
      const x=(i*317.3)%size,y=(Math.sin(i*5.62)*3754+4096)%size;
      ctx.fillStyle=i%2?'rgba(105,179,212,.18)':'rgba(255,255,255,.88)';
      ctx.fillRect(x,y,1+(i%6)*.32,1);
    }
    // Blue ice seen under a thin cover of snow. Red stays nearly constant
    // because the fine surface grain reads it separately from the fissures.
    function fracture(x,y,length,angle,depth,seed){
      for(let k=0;k<8;k++){
        const a=angle+.44*Math.sin(k*19.8+seed);
        const px=x+length*Math.cos(a)/8,py=y+length*Math.sin(a)/8;
        for(const [offset,width,tint] of [[0,3.2,'#eee7ef'],[-1.1,1.4,'#fffefe'],[0,1.8,'#f068fc']]){
          ctx.lineWidth=width*(.4+depth*.31)*(1-k*.083);
          ctx.strokeStyle=tint;ctx.beginPath();ctx.moveTo(x+offset,y);ctx.lineTo(px+offset,py);ctx.stroke();
        }
        if(depth&&k===3)fracture(px,py,length*.46,a+1.12,depth-1,seed+9);
        x=px;y=py;
      }
    }
    fracture(22,178,216,.86,2,31);
    fracture(368,456,210,-1.26,2,53);
    fracture(472,44,112,2.96,1,13);
  },512);
  snowTexture.wrapS=snowTexture.wrapT=THREE.RepeatWrapping;
  snowTexture.repeat.set(5,5);
  snowTexture.anisotropy=maxAniso;
  seaTexture.wrapS=seaTexture.wrapT=THREE.RepeatWrapping;
  seaTexture.repeat.set(420/17,(WORLD.bounds.maxZ+240)/17);
  const slick=new THREE.MeshBasicMaterial({map:surfaceTexture(paintSlick),toneMapped:false,transparent:true,depthWrite:false});
  const m = {
    ice:new THREE.MeshPhysicalMaterial({color:'#bceef8',roughness:.18,clearcoat:.75,clearcoatRoughness:.18,opacity:.88,transparent:true,envMapIntensity:1.1}),
    side:material('#4a8fb5',{roughness:.58,envMapIntensity:.7}),
    snow:material('#eef6fa',{map:snowTexture,bumpMap:snowBump,bumpScale:.095,roughness:.88,envMapIntensity:.28}),
    orange:new THREE.MeshPhysicalMaterial({color:'#e87c32',roughness:.46,metalness:.06,clearcoat:.24,clearcoatRoughness:.36,envMapIntensity:.85}),
    white:material('#f5faf8',{roughness:.68,envMapIntensity:.5}),
    rock:material('#738e98',{roughness:.76,metalness:.08,envMapIntensity:.7}),
    navy:material('#1b3c4f',{roughness:.38,metalness:.42,envMapIntensity:1.15}),
    glass:new THREE.MeshPhysicalMaterial({color:'#163a4f',roughness:.06,metalness:.26,clearcoat:1.,clearcoatRoughness:.05,envMapIntensity:1.85}),
    warmGlow:new THREE.MeshStandardMaterial({color:'#ffe8b0',emissive:'#ffaa38',emissiveIntensity:2.4,roughness:.20}),
    solar:new THREE.MeshPhysicalMaterial({color:'#133658',roughness:.14,metalness:.55,clearcoat:.9,clearcoatRoughness:.12,envMapIntensity:1.65}),
    redCross:new THREE.MeshStandardMaterial({color:'#d83a2e',emissive:'#7a1812',emissiveIntensity:.35,roughness:.45}),
    fish:new THREE.MeshPhysicalMaterial({color:'#ffffff',vertexColors:true,metalness:.34,roughness:.20,clearcoat:.72,clearcoatRoughness:.16,side:THREE.DoubleSide,envMapIntensity:1.45}),
    oil:material('#0e1722',{metalness:.66,roughness:.16,envMapIntensity:1.25}),
    slick,waterSlick:clipWater(slick.clone()),slickRim:clipWater(basic('#c49bae',.76)),
    foam:clipWater(basic('#c8f6f2',.36)),glimmer:clipWater(new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false})),
    contact:basic('#12374a',.26), tracks:basic('#66a0b5',.28),
    water:material('#1a6f87',{roughness:.34,metalness:.10,map:seaTexture,envMapIntensity:.22}),
    safe:basic('#8fcfc2',.3), warm:basic('#e3bb7d',.4), cleanup:basic('#d5fcf5',.62),
  };
  const fishModel=goldenFish();
  // Match the ripple to the swimming direction and tuck a soft contact
  // shadow under the fish. Both use the same single clipped surface.
  const ripple=geo.fishRipple.attributes.position,tones=[];
  const shadowBlue=new THREE.Color('#073853'),goldLight=new THREE.Color('#ffdc83');
  for(let i=0;i<ripple.count;i++){
    const row=Math.floor(i/57),angle=i%57/56*Math.PI*2;
    const rx=[.001,.202,.42,.85,.945,.988,1.018][row];
    const rz=[.001,.4,.8,.96,.973,1,1.027][row];
    ripple.setXYZ(i,rx*Math.cos(angle),rz*Math.sin(angle),0);
    const shade=row<3?shadowBlue:goldLight;
    tones.push(shade.r,shade.g,shade.b,[.49,.34,0,0,.16,.72,0][row]);
  }
  geo.fishRipple.setAttribute('color',new THREE.Float32BufferAttribute(tones,4));
  const netBraid=material('#ffffff',{vertexColors:true,roughness:.72});
  const roots=[];
  const chunk=(z,span=30)=>{const g=new THREE.Group();scene.add(g);roots.push({g,z,span});return g;};
  function mesh(g,mat,parent,x=0,y=0,z=0,sx=1,sy=1,sz=1,shadow=false){
    const o=new THREE.Mesh(g,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.receiveShadow=true;o.castShadow=shadow;parent.add(o);return o;
  }
  const box=(mat,p,x,y,z,sx,sy,sz,shadow=false)=>mesh(geo.box,mat,p,x,y,z,sx,sy,sz,shadow);
  const oval=(mat,p,x,y,z,sx,sy,sz,shadow=false)=>mesh(geo.sphere,mat,p,x,y,z,sx,sy,sz,shadow);
  function disc(mat,p,x,y,z,rx,rz){const o=mesh(geo.circle,mat,p,x,y,z,rx,rz,1);o.rotation.x=-Math.PI/2;return o;}
  let seed=140814;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const labelCache=new Map(),sceneLabels=[];
  function paintLabel(entry,language=getLanguage()){
    const ctx=entry.canvas.getContext('2d'),text=tr(entry.text,language);
    ctx.clearRect(0,0,512,112);
    const bg=ctx.createLinearGradient(0,6,0,106);
    bg.addColorStop(0,'rgba(16,52,65,.88)');bg.addColorStop(1,'rgba(9,31,42,.92)');
    ctx.fillStyle=bg;ctx.beginPath();ctx.roundRect(6,8,500,96,26);ctx.fill();
    ctx.strokeStyle='rgba(196,238,248,.34)';ctx.lineWidth=2.5;ctx.stroke();
    ctx.strokeStyle='rgba(255,255,255,.16)';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(36,11);ctx.lineTo(476,11);ctx.stroke();
    ctx.shadowColor='rgba(4,16,24,.55)';ctx.shadowBlur=6;ctx.shadowOffsetY=2;
    ctx.fillStyle=entry.color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 35px "Segoe UI","Microsoft YaHei",sans-serif';
    const size=Math.min(35,35*456/Math.max(1,ctx.measureText(text).width));
    ctx.font=`600 ${size}px "Segoe UI","Microsoft YaHei",sans-serif`;ctx.fillText(text,256,57);
    ctx.shadowColor='transparent';
    if(entry.material)entry.material.map.needsUpdate=true;
  }
  function label(text,color='#f0f5e8',width=8,maxDepth=30){
    const key=text+color;
    if(!labelCache.has(key)){
      const c=document.createElement('canvas');c.width=512;c.height=112;
      const entry={text,color,canvas:c};paintLabel(entry);
      const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
      entry.material=new THREE.SpriteMaterial({map:tex,depthWrite:false,transparent:true});labelCache.set(key,entry);
    }
    const sprite=new THREE.Sprite(labelCache.get(key).material);
    sprite.scale.set(width,width*112/512,1);
    sceneLabels.push({sprite,width,maxDepth});
    return sprite;
  }
  // Keep the existing sprite, material and texture when the player switches language.
  function setLanguage(language=getLanguage()){for(const entry of labelCache.values())paintLabel(entry,language);}
  function flag(p,x,z,scale=1){box(m.navy,p,x,2*scale,z,.1,4*scale,.1);const f=box(m.orange,p,x+.65*scale,3.5*scale,z,1.3*scale,.68*scale,.05);return f;}
  const water=mesh(geo.plane,m.water,scene,0,WATER_LEVEL,WORLD.goal.z/2,420,WORLD.bounds.maxZ+240,1);water.rotation.x=-Math.PI/2;
  const seaClock=oceanLight(m.water,m.slick,m.waterSlick,m.snow),flock=createFlock(scene),range=createRange(scene);
  const glacier=new THREE.MeshPhysicalMaterial({color:'#ffffff',roughness:.52,clearcoat:.24,clearcoatRoughness:.46,map:seaTexture,vertexColors:true,side:THREE.DoubleSide,envMapIntensity:.62});
  glazeIce(glacier,seaClock);
  const inlet=createInlet({scene,mesh,oval,disc,m,geo});
  const landmarks=createPolarLandmarks({world:WORLD,scene,glacier,formBerg,m,geo});
  const wildlifeEco=createPolarWildlife({world:WORLD,scene,waterClearanceAt,waterLevel:WATER_LEVEL});
  // Faceted glacial crystal clusters and expedition marker pennants hugging the cliff base (zero collision change).
  const shelfDecor=createStaticBatch();
  const pennantGeo=new THREE.ConeGeometry(.34,.72,3);
  for(const shape of WORLD.ice){
    const g=chunk(shape.z,shape.type==='rect'?shape.length/2:shape.rz);
    const inset=.43,round=shape.type==='ellipse';
    iceLip(g,glacier,shape,inset);
    const top=round?mesh(geo.floe,m.snow,g,shape.x,.29,shape.z,shape.rx-inset,shape.rz-inset,1):
      mesh(geo.plane,m.snow,g,shape.x,.29,shape.z,shape.width,shape.length-2*inset,1);
    top.rotation.x=-Math.PI/2;
    if(!round&&shape.length>14){
      const zMin=shape.z-shape.length/2+3.2,zMax=Math.min(shape.z+shape.length/2-3.2,555*zScale);
      for(let dz=zMin;dz<=zMax;dz+=9.0*zScale){
        const lane=laneAt(dz,WORLD);
        for(const side of [-1,1]){
          const edgeX=lane.x+side*(lane.halfWidth-.62);
          const busy=(WORLD.rescues||[]).some(p=>Math.hypot(p.x-edgeX,p.z-dz)<6.5)
            ||(WORLD.shelters||[]).some(p=>Math.hypot(p.x-edgeX,p.z-dz)<5.5)
            ||(WORLD.signals||[]).some(p=>Math.hypot(p.x-edgeX,p.z-dz)<5.5)
            ||(WORLD.obstacles||[]).some(p=>Math.hypot(p.x-edgeX,p.z-dz)<5.5)
            ||Math.hypot(WORLD.goal.x-edgeX,WORLD.goal.z-dz)<14;
          if(busy)continue;
          const r1=rand(),r2=rand();
          // Sparkling glacial ice crystal cluster tucked right against the cliff foot.
          if(r1>.28){
            const cx=edgeX+side*.15,cz=dz+(r2-.5)*2.4;
            shelfDecor.add(geo.crystal,m.ice,cx,.36,cz,.28+r2*.22,.36+r1*.32,.26+r2*.18,.14*side,r1*5,.12*side,true);
            shelfDecor.add(geo.crystal,m.ice,cx-side*.24,.30,cz+.28,.18+r1*.12,.22+r2*.16,.18,-.1,r2*4,.18*side);
          }
          // Subtle polar route marker stake on occasional corners.
          if(r2>.74&&dz>14*zScale&&dz<540*zScale){
            shelfDecor.add(geo.cylinder,m.navy,edgeX-side*.42,1.02,dz,.04,1.45,.04);
            shelfDecor.add(pennantGeo,m.orange,edgeX-side*.19,1.56,dz,.42,.26,.06,0,0,-Math.PI/2);
          }
        }
      }
    }
  }
  const decorRoot=new THREE.Group();scene.add(decorRoot);
  shelfDecor.build(decorRoot);
  pennantGeo.dispose();
  // Solid obstacles have the same ellipse footprint as the physics map.
  for(const o of WORLD.obstacles||[]){
    const g=chunk(o.z,o.rz+3),height=o.height??Math.max(2.4,o.rx*.7);
    const berg=formBerg(g,glacier,o.x,o.z,o.rx,o.rz,height,o.z*3.72);
    berg.userData.obstacle=true;
  }
  addPassageBanks(WORLD,chunk,glacier);
  const fieldWorkers=createFieldWorkerFactory();
  const animateHazards=addHazardModels(WORLD,scene,label,clipWater,fieldWorkers);
  for(const chapter of WORLD.chapters){
    const z=chapter.start+6,lane=laneAt(z,WORLD),g=chunk(z,5),sign=label(chapter.title,'#e7f1df',9.5);
    sign.position.set(lane.x-lane.halfWidth-1,4.1,z);g.add(sign);
    if(chapter.start>0)for(const side of [-1,1])flag(g,lane.x+side*(lane.halfWidth+.4),z,.66);
  }
  const shipZ=267*zScale,shipRoot=chunk(shipZ,25),ship=new THREE.Group();
  shipRoot.add(ship);ship.position.set(-33,1,shipZ);ship.rotation.z=-.055;
  // Source slick sits outside the game boundary; all playable oil comes from state.
  disc(m.slick,shipRoot,-33,-.06,shipZ+8,6.5,15);
  const shipLabel=label('泄漏源 · 围油作业','#ffcf98',12);shipLabel.position.set(-31,10.5,shipZ);shipRoot.add(shipLabel);
  const response=createResponse({ship,shipRoot,shipZ,worker,mesh,box,oval,m,geo});
  const shipPivot=new THREE.Vector3();

  const penguins=createPenguinFactory();
  const penguin=(options={})=>penguins.createPenguin({quality:'low',...options});
  const penguinSpecies=['adelie','chinstrap','gentoo'];
  const player=penguin({scale:1.3,quality:settings.quality});scene.add(player.root);
  // Mount copies of the actual articulated flippers in eye space. They share
  // feather and stain materials with the avatar, including species changes.
  const sleeves=new THREE.Group();
  scene.add(eyeCamera);eyeCamera.add(sleeves);
  const fins=[player.left,player.right].map(wing=>{
    const fin=wing.clone();sleeves.add(fin);
    fin.children.forEach(mesh=>{mesh.castShadow=false;mesh.receiveShadow=false;mesh.renderOrder=8;});
    return fin;
  });
  function updateFins(active,swim,sliding,moving,oil,cold,motion){
    sleeves.visible=active;
    if(!active)return;
    const distance=.42,height=distance*Math.tan(THREE.MathUtils.degToRad(eyeCamera.fov*.5));
    sleeves.position.z=-distance;sleeves.scale.set(height*aspect,height,height*.42);
    const beat=Math.sin(t*(swim?6.5:4.3))*motion;
    const stroke=swim?.92-oil*.38:sliding?.66:.34;
    const shiver=cold*Math.sin(t*32)*.16*motion;
    for(const [i,fin] of fins.entries()){
      const side=i?1:-1;
      const wing=i?player.right:player.left;
      for(let j=0;j<fin.children.length;j++)fin.children[j].geometry=wing.children[j].geometry;
      const reach=moving?stroke*beat*(swim?1:side):beat*.14;
      fin.position.set(side*(.92-reach*.045),-1.25+reach*.10-(swim||sliding?0:.10)+shiver,-.08);
      fin.rotation.set(.16+reach*.16,side*1.46,Math.PI+side*(.72+reach*.22),'ZXY');
      fin.scale.setScalar(.43+reach*.025);
    }
  }
  const shadow=disc(m.contact,scene,0,.32,0,1.25,.9);
  const previewChick=penguin({chick:true,scale:.56});scene.add(previewChick.root);
  const wildlife=[];
  const positions=[];for(const ice of WORLD.ice.filter(i=>i.z<180*zScale&&i.type==='ellipse').slice(0,4))positions.push([ice.x,ice.z]);
  positions.push([-8,5]);
  for(const [i,[x,z]]of positions.entries()){const g=chunk(z,5),p=penguin({scale:.68,species:penguinSpecies[i%penguinSpecies.length]});p.root.position.set(x,.31,z);p.root.rotation.y=.6+rand()*4;g.add(p.root);wildlife.push(p);}
  const goal=WORLD.goal;
  const home=chunk(goal.z,25),nest=new THREE.Group();nest.position.set(goal.x,.33,goal.z);home.add(nest);
  const homeApron=mesh(geo.plane,m.snow,home,goal.x,.288,goal.z,58,46,1);
  homeApron.rotation.x=-Math.PI/2;homeApron.visible=false;
  disc(basic('#82a3a9',.2),nest,0,.005,0,4.4,3.48);
  const nestBatch=createStaticBatch();
  const pebbleMat=new THREE.MeshPhysicalMaterial({color:'#8ca6b2',roughness:.52,clearcoat:.28,clearcoatRoughness:.38,envMapIntensity:1.05});
  const pebbleDark=new THREE.MeshPhysicalMaterial({color:'#54829c',roughness:.44,clearcoat:.36,clearcoatRoughness:.30,envMapIntensity:1.15});
  for(let i=0;i<24;i++){
    const angle=i*Math.PI/12,spacing=.95+Math.sin(i*2.42)*.08;
    nestBatch.add(geo.sphere,i%4===0?pebbleDark:i%5===2?m.rock:pebbleMat,
      Math.cos(angle)*4.5*spacing,.085,Math.sin(angle)*3.6*spacing,
      .45+(i%4)*.065,.12+(i%3)*.055,.29+(i%5)*.038,0,angle+Math.sin(i*1.51),0,true);
  }
  nestBatch.build(nest);
  const adultSpot=new THREE.Vector3(goal.x-1.65,.31,goal.z-.7);
  const chicks=[penguin({chick:true,scale:.72,quality:'medium'}),penguin({chick:true,scale:.61,quality:'medium'})];
  const chickSpots=[new THREE.Vector3(goal.x+1.33,.31,goal.z-1.32),new THREE.Vector3(goal.x+2.03,.31,goal.z+1.25)];
  const chickFeedingHeadings=chicks.map((chick,index)=>{
    home.add(chick.root);
    chick.root.position.copy(chickSpots[index]);
    return headingTo(chickSpots[index],adultSpot);
  });
  const adultFeedingHeadings=chickSpots.map(spot=>headingTo(adultSpot,spot));
  const familyLook=new THREE.Vector3(goal.x+8,3.6,goal.z-9);
  const homeNeighbors=Array.from({length:4},(_,i)=>{
    const neighbor=penguin({scale:.75+rand()*.2,species:penguinSpecies[i%penguinSpecies.length]});
    neighbor.root.position.set(goal.x+(i<2?-1:1)*(7.4+rand()*2),.3,goal.z-3+rand()*14);
    neighbor.root.rotation.y=rand()*6;
    home.add(neighbor.root);
    return neighbor.root;
  });
  const nestLabel=label('你终于回来了','#ffdda7',10);nestLabel.position.set(goal.x,6,goal.z+4);home.add(nestLabel);
  const companion=penguin({scale:.85});
  home.add(companion.root);
  const iceGlow=new THREE.Color('#6887bf'),skyGlow=new THREE.Color('#92ffde');
  const glow=new THREE.DirectionalLight('#74ffd7',0);
  glow.position.set(goal.x-3,7,goal.z+4);
  glow.target=nest;scene.add(glow);
  function homeVisitors(state,light,motion){
    const friend=state.signals?.find(s=>s.reported);
    companion.root.visible=!!friend&&wonTime>6.54;
    if(companion.root.visible){
      const arrive=smooth(wonTime,6.54,8.92);
      companion.setSpecies(friend.x<0?'chinstrap':'adelie');
      companion.root.position.set(goal.x+.38+4*(1-arrive),.31+Math.abs(Math.sin(wonTime*9))*.12*(1-arrive)*motion,goal.z+2.88+3*(1-arrive));
      companion.root.rotation.y=lerp(-2.43,-3.88,arrive);
      companion.torso.rotation.z=Math.sin(wonTime*9)*.084*(1-arrive)*motion;
      companion.left.rotation.z=-.29-arrive*(.46+motion*.28*Math.sin(wonTime*6));
    }
    glow.intensity=light*2.1;
    hemisphere.color.set('#e6f8ff').lerp(iceGlow,light);
    hemisphere.groundColor.set('#285567').lerp(skyGlow,.23*light);
    sun.intensity=3.1-light*1.33;
  }
  const feedFish=makeFish();
  feedFish.userData.ring.visible=false;
  feedFish.visible=false;
  home.add(feedFish);
  const adultBill=new THREE.Vector3(),chickBill=new THREE.Vector3(),fishDirection=new THREE.Vector3();

  const fishMeshes=new Map(),oilMeshes=[],rescueMeshes=[],shelterMeshes=[],signalMeshes=[];
  function makeFish(){
    const g=new THREE.Group(),body=mesh(fishModel.body,m.fish,g);
    const tail=mesh(fishModel.tail,m.fish,body,0,0,-.585);
    const fins=fishModel.fins.map((geometry,i)=>mesh(geometry,m.fish,body,i?.236:-.236,.025,.175));
    const ring=mesh(geo.fishRipple,m.glimmer,g);ring.rotation.x=-Math.PI/2;ring.scale.set(1.15,1.15,1);
    g.userData={ring,body,tail,fins};scene.add(g);return g;
  }
  function drawOilPatches(patches,viewZ,firstPerson){
    patches.forEach((patch,index)=>{
      if(!oilMeshes[index]){
        const group=new THREE.Group();scene.add(group);
        const surface=disc(m.waterSlick,group,0,0,0,1,1);
        const sign=label('油污','#f5d0e0',2.7,18);sign.position.y=1.18;group.add(sign);
        oilMeshes[index]={group,surface,sign};
      }
      const {group,surface,sign}=oilMeshes[index];
      const distance=Math.abs(patch.z-viewZ);
      group.visible=distance<90;
      if(!group.visible)return;
      group.position.set(patch.x,WATER_LEVEL+.026,patch.z);
      surface.scale.set(patch.rx*1.06,patch.rz*1.06,1);
      sign.visible=firstPerson&&distance>2.8&&distance<17&&waterClearanceAt(patch.x,patch.z,WORLD);
    });
    for(let index=patches.length;index<oilMeshes.length;index++)oilMeshes[index].group.visible=false;
  }
  function worker(parent,x,z,lookX,lookZ,alternate=false){
    const actor=fieldWorkers.create(alternate?{coat:'#d58238',skin:'#98694f'}:{});
    actor.root.position.set(x,0,z);
    actor.root.rotation.y=Math.atan2(lookX-x,lookZ-z);
    parent.add(actor.root);
    return actor;
  }
  const campSide=camp=>camp.x>=laneAt(camp.z,WORLD).x?1:-1;
  // Two soft panels unfurl from behind the shoulders. Drawing a growing
  // section of the existing mesh keeps the animation free of allocations.
  function rescueTowel(parent){
    const cloth=material('#ffffff',{vertexColors:true,side:THREE.DoubleSide});
    const wrap=new THREE.Group();parent.add(wrap);wrap.visible=false;
    const blue=new THREE.Color('#56b4ba'),stripe=new THREE.Color('#fff3cb'),shade=new THREE.Color();
    const rows=16,columns=44;
    for(const side of [-1,1]){
      const xyz=[],colors=[],indices=[];
      for(let i=0;i<=columns;i++)for(let j=0;j<=rows;j++){
        const u=i/columns,v=j/rows,angle=side*(Math.PI*(1-u)-.28*u);
        const fold=.017*Math.sin(23*angle+v*3)+.014*Math.sin(11*angle-v*5);
        const brim=.055*(1-smooth(v,0,.19))+.022*smooth(v,.88,1);
        const rx=.933+.142*smooth(v,.01,.49)+fold+brim;
        const rz=.697+.14*Math.sin(v*2.56)+fold+brim+side*.023;
        xyz.push(rx*Math.sin(angle),1.66-1.23*v-.24*u**5+.035*side*u+.02*Math.cos(9*angle),rz*Math.cos(angle));
        const hem=j===1||j===14||i===columns-1;
        shade.copy(hem?stripe:blue).multiplyScalar(.85+.1*Math.cos(17*angle)+.19*Math.sin(j*.7));
        colors.push(shade.r,shade.g,shade.b);
        if(i===columns||j===rows)continue;
        const a=i*(rows+1)+j,b=a+rows+1;
        indices.push(a,b,a+1,b,b+1,a+1);
      }
      const panel=new THREE.BufferGeometry();
      panel.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
      panel.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      panel.setIndex(indices);panel.computeVertexNormals();
      mesh(panel,cloth,wrap);
    }
    return amount=>{
      wrap.visible=amount>.01;
      if(!wrap.visible)return;
      for(const panel of wrap.children)panel.geometry.setDrawRange(0,Math.round(columns*amount)*6*rows);
    };
  }
  const dryPlayer=rescueTowel(player.torso);
  const campTurbines=[];
  function makeRescue(r){
    const g=chunk(r.z,8);g.position.set(r.x,.3,r.z);
    const layout=campLayout(r,WORLD),side=layout.side;
    const hx=layout.hut.x-r.x,hz=layout.hut.z-r.z;
    const padX=layout.pad.x-r.x,padZ=layout.pad.z-r.z;
    const {staticMesh,rotor}=buildRescueStation({hx,hz,padX,padZ,side});
    g.add(staticMesh,rotor);
    campTurbines.push(rotor);
    const sign=label(WORLD.mode==='booth'?'救援营地 · 互动':'专业救援 · R','#ffd6a0',7.6,25);sign.position.set(hx,4.65,hz);g.add(sign);
    const used=label('物资已使用','#c2d8d6',7.6,25);used.position.copy(sign.position);used.visible=false;g.add(used);
    const staff=[worker(g,padX-side*1.32,padZ-.35,padX,padZ),worker(g,padX+side*1.36,padZ-.12,padX,padZ,true)];
    for(const actor of staff)actor.root.scale.setScalar(1.25);
    const halo=disc(m.warm,g,padX,.015,padZ,2.0,2.0);
    g.userData={sign,used,staff,halo,layout};return g;
  }
  const icicleMat=createKitMaterial({clearcoat:.95,clearcoatRoughness:.08,envMapIntensity:1.55,key:'polar-icicle-v3',microGrain:.01});
  function makeShelter(s,index){
    const g=chunk(s.z,7);g.position.set(s.x,.3,s.z);
    const rock=shelterRock(s,WORLD,index);
    const rx0=rock.x-s.x,rz0=rock.z-s.z;
    const berg=formBerg(g,glacier,rx0,rz0,rock.rx,rock.rz,rock.height,s.z*2.91+index);
    berg.position.y=-.08;
    // Natural clustered crystalline icicles hanging snugly beneath the snow overhang + basal glacial shards (strictly inside rock footprint)
    const ik=createMeshKit();
    const clusters=[-2.35,-1.58,-.82,.15,1.25];
    for(let c=0;c<clusters.length;c++){
      for(let k=0;k<4;k++){
        const a=clusters[c]+(k-1.5)*.14;
        const dist=.74+.035*Math.sin(c*3.1+k*1.7);
        const ix=rx0+Math.cos(a)*rock.rx*dist,iz=rz0+Math.sin(a)*rock.rz*dist;
        const topY=rock.height*(.74+.04*Math.cos(k*2.1));
        const len=rock.height*(.20+.22*Math.abs(Math.sin(c*2.7+k*1.9+index)));
        const rTop=.048+.022*(k%2);
        ik.rod([ix,topY,iz],[ix,Math.max(.12,topY-len),iz],rTop,.007,k%2?'#a2e8fb':'#d8f8ff',6,[.08,.12,0]);
      }
    }
    // Sculpted ice crystal spurs nestled cleanly against the shelter rock base
    for(let i=0;i<5;i++){
      const a=-Math.PI*.88+(i/4)*Math.PI*1.15;
      const bx=rx0+Math.cos(a)*rock.rx*.82,bz=rz0+Math.sin(a)*rock.rz*.82;
      const tx=bx+Math.cos(a)*.14,tz=bz+Math.sin(a)*.14;
      ik.rod([bx,0,bz],[tx,.36+.22*(i%3),tz],.15,.035,'#7fdaf2',6,[.12,.10,0]);
    }
    const icicles=new THREE.Mesh(ik.build(),icicleMat);
    icicles.castShadow=true;
    g.add(icicles);
    disc(m.safe,g,0,.015,0,3.4,2.6);
    const sign=label('背风处 · 休息','#d0f4e3',7.2,20);
    sign.position.set(rx0,index===0?3.45:4.3,rz0);
    sign.visible=index>0&&!(WORLD.signals||[]).some(friend=>Math.hypot(friend.x-s.x,friend.z-s.z)<8);
    g.add(sign);return g;
  }
  function makeSignal(s){
    const g=chunk(s.z,10);g.position.set(s.x,.3,s.z);
    const p=penguin({scale:.9,species:s.x<0?'chinstrap':'adelie'});p.setOilOpacity(s.cause==='net'?0:.7);p.root.rotation.y=2.5;g.add(p.root);
    const towel=rescueTowel(p.torso);
    const rope=mesh(geo.braid,netBraid,g,0,.083,0,1.16,1.12,.91);rope.rotation.x=-Math.PI/2;
    const strands=new THREE.Group();g.add(strands);
    const cords=[],colors=[],ties=[];
    for(let i=0;i<24;i++){
      for(let j=0;j<=30;j++){
        const a=i*Math.PI/6+j*Math.PI/30*(i<12?1:-1)*.5;
        const radius=1.14-j*.0064+.009*Math.sin(i+j*1.94),offset=cords.length/3;
        const knot=j%5===0,r=knot?.021:.012;
        for(const turn of [a-r,a+r]){
          cords.push(Math.sin(turn)*radius,.083+j*.046,Math.cos(turn)*radius);
          if(knot)colors.push(.36,.115,.038);
          else if(turn<a)colors.push(.92,.42,.083);
          else colors.push(1,.69,.28);
        }
        if(j)ties.push(offset-2,offset-1,offset,offset,offset-1,offset+1);
      }
    }
    const net=new THREE.BufferGeometry();
    net.setAttribute('position',new THREE.Float32BufferAttribute(cords,3));
    net.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    net.setIndex(ties);net.computeVertexNormals();
    strands.add(new THREE.Mesh(net,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.77})));
    const hem=mesh(geo.braid,netBraid,strands,0,1.47,0,.95,.95,.76);hem.rotation.x=-Math.PI/2;
    const sign=label(WORLD.mode==='booth'?'受困企鹅 · 互动求助':'发现受困同伴 · F','#ffce9a',11);sign.position.set(0,5.1,0);g.add(sign);
    const done=label('已通知救援人员','#caf1d6',10);done.position.copy(sign.position);done.visible=false;g.add(done);
    const staff=worker(g,2.2,-.8,0,0);staff.root.visible=false;staff.root.scale.setScalar(1.22);
    const cleaning=disc(m.cleanup,g,0,.025,0,1.5,1.3);cleaning.visible=false;
    const halo=disc(m.warm,g,0,.015,0,3,2.2);g.userData={p,sign,done,staff,halo,cleaning,rope,strands,towel};return g;
  }
  // Reused effects do not allocate geometry during gameplay.
  const wake=new THREE.Group();scene.add(wake);
  const wakeRings=Array.from({length:3},()=>{const o=mesh(geo.ring,m.foam,wake);o.rotation.x=-Math.PI/2;return o;});
  const trace=new THREE.Shape();
  trace.moveTo(0,-.24);
  trace.quadraticCurveTo(.14,-.23,.21,.13);
  trace.lineTo(.095,.096);trace.lineTo(0,.25);
  trace.lineTo(-.095,.096);trace.lineTo(-.21,.13);
  trace.quadraticCurveTo(-.14,-.23,0,-.24);
  const imprint=new THREE.ShapeGeometry(trace);
  const trails=Array.from({length:48},()=>{const p=mesh(imprint,m.tracks,scene);p.visible=false;return p;});
  // Ballistic droplets and kicked-up powder share one instanced draw.
  const spray=new THREE.InstancedMesh(geo.crystal,basic('#ecffff',.84),44);
  spray.frustumCulled=false;scene.add(spray);
  const particle=new THREE.Object3D();
  let lastSwim=false,splashTime=-3,splashX=0,splashZ=0;
  function sprayAt(x,z,swim,sliding,moving,reset,motion){
    if(swim&&!lastSwim&&!reset){splashTime=t;splashX=x;splashZ=z;}
    if(reset)splashTime=-3;
    lastSwim=swim;
    const age=t-splashTime;
    spray.visible=!!motion&&(swim&&(age<.72||moving)||sliding);
    if(!spray.visible)return;
    let count=0;
    for(let i=0;i<spray.instanceMatrix.count;i++){
      const landing=swim&&age<.72;
      const life=landing?age/.72:(t*2.36+i*.836)%1;
      const jump=life*(1-life)*4;
      const angle=i*2.39996;
      const side=i%2?1:-1;
      const across=landing?(1.23+i%4*.19)*Math.sin(angle)*life:side*(.41+life*(.58+.34*Math.cos(angle)));
      const back=landing?(1.28+i%3*.24)*Math.cos(angle)*life:.6+(2+Math.sin(angle))*life;
      const px=(landing?splashX:x)+across*Math.cos(smoothHeading)-back*Math.sin(smoothHeading);
      const pz=(landing?splashZ:z)-across*Math.sin(smoothHeading)-back*Math.cos(smoothHeading);
      if(swim&&!waterClearanceAt(px,pz,WORLD,.045))continue;
      particle.position.set(px,(swim?WATER_LEVEL:.31)+jump*(landing?.65+i%5*.15:.17+i%4*.067),pz);
      particle.scale.setScalar((1-life)*(.034+(i%5)*.012));
      particle.scale.y*=landing?1.86:1;
      particle.updateMatrix();
      spray.setMatrixAt(count++,particle.matrix);
    }
    spray.count=count;spray.instanceMatrix.needsUpdate=true;
  }
  let trailIndex=0,lastTrailX=-100,lastTrailZ=-100;
  const cleanup=new THREE.Group();scene.add(cleanup);
  for(let i=0;i<14;i++)mesh(geo.small,m.cleanup,cleanup,0,0,0,.08,.08,.08);
  // A single draw for wind-blown snow. Half the flakes skim the ground and
  // stretch into streaks as the wind picks up. The player moves through the
  // field, so flakes don't follow the camera when it turns or slides.
  const snowCount=1350,snowGeo=new THREE.InstancedBufferGeometry().copy(geo.plane);
  const seeds=new Float32Array(snowCount*4);
  for(let i=0;i<seeds.length;i++)seeds[i]=rand();
  snowGeo.setAttribute('flake',new THREE.InstancedBufferAttribute(seeds,4));
  const weather={clock:{value:0},blow:{value:0},gust:{value:0}};
  const snow=new THREE.Mesh(snowGeo,new THREE.ShaderMaterial({
    uniforms:weather,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`
      attribute vec4 flake;
      uniform float clock,blow,gust;
      varying vec2 spot;
      varying float strength;
      void main(){
        bool low=flake.w<.54;
        float speed=.76+.42*flake.z;
        float x=flake.x*42.+blow*speed;
        vec3 center=modelMatrix[3].xyz;
        float z=mod(flake.z*54.+sin(clock*.55+flake.y*32.)-center.z+27.,54.)-27.;
        x=mod(x-center.x+21.,42.)-21.;
        float y=low?.37+flake.y*flake.y*1.24+.046*sin(clock*4.+flake.x*62.) :
          .42+mod(flake.y*11.-clock*1.6*speed,11.);
        vec3 p=vec3(x+center.x,y,z+center.z);
        vec4 eye=viewMatrix*vec4(p,1.);
        float lengthX=.044+(low?.69:.22)*gust;
        vec2 d=(mat3(viewMatrix)*vec3(lengthX,low?-.014:-.087,.029)).xy;
        vec2 crossWind=normalize(vec2(-d.y,d.x)+vec2(.0001));
        eye.xy+=(position.x*d+position.y*.044*crossWind)*(.46+flake.w);
        spot=position.xy*2.;
        strength=smoothstep(1.3,4.,-eye.z)*(1.-smoothstep(12.,25.,max(abs(x),abs(z))))*(.49+.4*gust);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying vec2 spot;
      varying float strength;
      void main(){
        gl_FragColor=vec4(.95,.99,1.,(1.-smoothstep(.06,1.,dot(spot,spot)))*strength);
      }`
  }));
  snow.frustumCulled=false;scene.add(snow);
  // Subtle polar diamond-dust motes drifting through crisp sunlit air (1 draw call).
  const dustCount=420,dustGeo=new THREE.InstancedBufferGeometry().copy(geo.plane);
  const dustSeeds=new Float32Array(dustCount*4);
  for(let i=0;i<dustSeeds.length;i++)dustSeeds[i]=rand();
  dustGeo.setAttribute('mote',new THREE.InstancedBufferAttribute(dustSeeds,4));
  const dustUniforms={clock:{value:0},tint:{value:new THREE.Color('#fff9ee')}};
  const ambientDust=new THREE.Mesh(dustGeo,new THREE.ShaderMaterial({
    uniforms:dustUniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
    vertexShader:`
      attribute vec4 mote;
      uniform float clock;
      varying vec2 uvM;
      varying float glow;
      void main(){
        vec3 center=modelMatrix[3].xyz;
        float x=mod(mote.x*34.+clock*(.22+.32*mote.w)+sin(clock*.6+mote.y*19.)*.8-center.x+17.,34.)-17.;
        float z=mod(mote.z*42.+cos(clock*.4+mote.x*17.)*.7-center.z+21.,42.)-21.;
        float y=.45+mod(mote.y*9.5-clock*(.14+.22*mote.w),9.5);
        vec4 eye=viewMatrix*vec4(x+center.x,y,z+center.z,1.);
        float sz=(.026+.042*mote.w)*(.75+.25*sin(clock*3.6+mote.x*41.));
        eye.xy+=position.xy*sz;
        uvM=position.xy*2.;
        float twinkle=.45+.55*pow(max(0.,sin(clock*(2.1+mote.w*2.4)+mote.y*63.)),4.);
        glow=smoothstep(1.2,4.5,-eye.z)*(1.-smoothstep(13.,24.,max(abs(x),abs(z))))*twinkle*.38;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      uniform vec3 tint;
      varying vec2 uvM;
      varying float glow;
      void main(){
        float a=exp(-dot(uvM,uvM)*4.2)*glow;
        if(a<.01)discard;
        gl_FragColor=vec4(tint,a);
      }`
  }));
  ambientDust.frustumCulled=false;scene.add(ambientDust);
  const currentArrows=[];
  for(let i=0;i<3;i++){
    const g=new THREE.Group();scene.add(g);box(m.foam,g,0,0,0,.13,.03,1.6);
    const tip=mesh(geo.cone,m.foam,g,0,0,1.05,.38,.62,.025);tip.rotation.x=Math.PI/2;currentArrows.push(g);
  }
  const target=new THREE.Vector3(),desired=new THREE.Vector3(),targetColor=new THREE.Color();
  const eyeTarget=new THREE.Vector3(),eyeDirection=new THREE.Vector3(),labelPosition=new THREE.Vector3();
  const homeOpeningPosition=new THREE.Vector3(),homeOpeningTarget=new THREE.Vector3();
  let t=0,wonTime=0,previousZ=0,smoothHeading=0,firstFrame=true,lastPreview=false,lastSpecies='',halfHeight=21,short=0,aspect=1,lastViewHeight=0;
  let lastFirstPerson=false,lastWon=false,eyeHeight=3.05,approachHeading=0,homeOpeningHeight=0;
  const skyColors=['#addef8','#b8dee8','#a4c4de','#ffd9ba','#a5bacb'];
  const waterColors=['#0f98ad','#088491','#0b5b80','#2d7097','#365986'];
  function setOptions(next={}){
    Object.assign(settings,next);if(!['high','medium','low'].includes(settings.quality))settings.quality='medium';
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,settings.quality==='high'?2:settings.quality==='low'?1:1.5));
    renderer.shadowMap.enabled=settings.quality!=='low';
    player.setQuality(settings.quality);
    snowGeo.instanceCount=settings.quality==='low'?420:settings.quality==='medium'?900:snowCount;
    dustGeo.instanceCount=settings.quality==='low'?120:settings.quality==='medium'?260:dustCount;
    resize();
  }
  function resize(){
    const w=canvas.clientWidth||window.innerWidth,h=canvas.clientHeight||window.innerHeight;
    renderer.setSize(w,h,false);aspect=w/h;halfHeight=aspect<.9?25:21;lastViewHeight=0;firstFrame=true;
    camera.left=-halfHeight*aspect;camera.right=halfHeight*aspect;camera.top=halfHeight;camera.bottom=-halfHeight;camera.updateProjectionMatrix();
    eyeCamera.aspect=aspect;
    const portraitFov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(Math.PI/6)/aspect));
    eyeCamera.fov=THREE.MathUtils.clamp(portraitFov,65,94);
    eyeCamera.updateProjectionMatrix();
    short=aspect<.95?THREE.MathUtils.clamp((746-h)/165,0,1):0;
    titleCamera.aspect=aspect;
    titleCamera.updateProjectionMatrix();
  }
  setOptions(settings);
  function positionEye(state,x,z,sliding,moving,dt){
    if(state.treatment){
      // Keep camera control state untouched throughout the five-second cutaway.
      const place=player.root.position,side=campSide(state.rescues[state.treatment.campIndex]);
      const distance=Math.max(4.94,2.67/(aspect*Math.tan(eyeCamera.fov*Math.PI/360)));
      eyeCamera.position.set(place.x-side*.67,place.y+2.2,place.z-distance);
      eyeTarget.set(place.x,place.y+1.37,place.z);
      eyeDirection.copy(eyeTarget).sub(eyeCamera.position).normalize();
      eyeCamera.lookAt(eyeTarget);
      return;
    }
    const water=state.terrain==='water';
    const height=water?.79:sliding?1.36:3.05;
    const bob=settings.reducedMotion||!moving?0:Math.sin(t*(water?5.5:7))*(sliding?.014:.032);
    eyeHeight=firstFrame||!lastFirstPerson||settings.reducedMotion?height:THREE.MathUtils.lerp(eyeHeight,height,1-Math.exp(-7*dt));
    eyeCamera.position.set(x,eyeHeight+bob,z);
    const yaw=Number.isFinite(state.viewYaw)?state.viewYaw:0;
    const pitch=THREE.MathUtils.clamp(Number.isFinite(state.viewPitch)?state.viewPitch:-.14,-1.49,1.49);
    const horizontal=Math.cos(pitch);
    eyeDirection.set(Math.sin(yaw)*horizontal,Math.sin(pitch),Math.cos(yaw)*horizontal);
    eyeTarget.copy(eyeCamera.position).add(eyeDirection);
    eyeCamera.lookAt(eyeTarget);
  }
  function resizeSceneLabels(firstPerson){
    if(!firstPerson&&!lastFirstPerson)return;
    const viewWidth=2*Math.tan(THREE.MathUtils.degToRad(eyeCamera.fov*.5))*eyeCamera.aspect;
    for(const {sprite,width,maxDepth=30} of sceneLabels){
      let visibleWidth=width;
      if(firstPerson){
        if(!sprite.visible||sprite.parent?.visible===false)continue;
        sprite.getWorldPosition(labelPosition).sub(eyeCamera.position);
        const depth=labelPosition.dot(eyeDirection);
        if(depth<1.6||depth>maxDepth){
          sprite.layers.disable(0);
          continue;
        }
        visibleWidth=Math.min(width,depth*viewWidth*.21);
      }
      sprite.layers.enable(0);
      sprite.scale.set(visibleWidth,visibleWidth*112/512,1);
    }
  }
  function homeAdultHeading(feeding){
    const last=adultFeedingHeadings[Math.max(0,feeding.total-1)%chicks.length];
    if(wonTime<HOME_APPROACH){
      return turnTo(approachHeading,adultFeedingHeadings[0],smooth(wonTime,.49,HOME_APPROACH));
    }
    if(feeding.celebrating)return turnTo(last,headingTo(adultSpot,familyLook),smooth(wonTime,HOME_CELEBRATION_START,HOME_CELEBRATION_START+.72));
    if(feeding.recipient<0)return last;
    const current=adultFeedingHeadings[feeding.recipient];
    if(feeding.served===0||feeding.phase>=FISH_LEAVES_PARENT)return current;
    return turnTo(adultFeedingHeadings[1-feeding.recipient],current,smooth(feeding.phase,0,FISH_LEAVES_PARENT));
  }
  function animateHomeFeeding(feeding,motion){
    for(const [index,chick] of chicks.entries()){
      const phase=feeding?.recipient===index?feeding.phase:0;
      const ready=smooth(phase,.2,.58)*(1-smooth(phase,FISH_REACHES_CHICK,.9));
      const swallow=smooth(phase,.72,.83)*(1-smooth(phase,.88,1));
      const heading=chickFeedingHeadings[index];
      chick.root.position.copy(chickSpots[index]);
      chick.root.rotation.y=heading;
      chick.root.rotation.z=feeding?swallow*(index===0?.09:-.09)*motion:Math.sin(t*2+index)*.035*motion;
      chick.torso.rotation.x=(ready*.2-swallow*.36)*motion;
      chick.root.position.y+=ready*.14*motion;
      const spread=.25+ready*.4+swallow*.16;
      chick.left.rotation.z=-spread;
      chick.right.rotation.z=spread;
      chick.setBillOpen(ready);
      if(!feeding?.celebrating)continue;

      const elapsed=wonTime-HOME_CELEBRATION_START,beat=elapsed-index*.19;
      const hop=(start,length)=>Math.sin(Math.PI*THREE.MathUtils.clamp((beat-start)/length,0,1));
      const bounce=hop(.14,.56)*.7+hop(.8,.49)*.53+hop(1.5,.4)*.21;
      const cheer=Math.max(hop(.08,.72),hop(.77,.64),hop(1.42,.57));
      const together=smooth(elapsed,1.4,2.48),showJoy=smooth(elapsed,0,.34);
      chick.root.position.x-=together*(index===0?.73:1.2);
      chick.root.position.z+=together*(index===0?.25:-.25);
      chick.root.position.y+=bounce*motion;
      chick.root.rotation.y=turnTo(heading,headingTo(chick.root.position,familyLook)+(index===0?-.17:.33),showJoy);
      chick.root.rotation.z=(index===0?1:-1)*(.085*showJoy+cheer*.18*motion);
      chick.torso.rotation.x=-.08*showJoy-cheer*.19*motion;
      const flap=(.54+Math.cos(beat*25)*.36)*cheer*motion;
      chick.left.rotation.z=-.25-.4*showJoy-flap;
      chick.right.rotation.z=.25+.4*showJoy+flap;
      chick.setBillOpen(.28*showJoy+cheer*.69*motion);
    }
    feedFish.visible=feeding?.visible??false;
    if(!feedFish.visible)return;
    player.billTip(adultBill);
    chicks[feeding.recipient].billTip(chickBill);
    const travel=smooth(feeding.phase,FISH_LEAVES_PARENT,FISH_REACHES_CHICK);
    const lift=motion*.42;
    feedFish.position.lerpVectors(adultBill,chickBill,travel);
    feedFish.position.y+=4*travel*(1-travel)*lift;
    fishDirection.subVectors(chickBill,adultBill);
    fishDirection.y+=4*(1-2*travel)*lift;
    feedFish.rotation.set(-Math.atan2(fishDirection.y,Math.hypot(fishDirection.x,fishDirection.z)),Math.atan2(fishDirection.x,fishDirection.z),.15*Math.sin(travel*Math.PI)*motion,'YXZ');
    const size=lerp(.64,.07,smooth(travel,.68,1));
    feedFish.scale.setScalar(size);
    // Follow the nose into the bill, then scale into the bite while the chick swallows.
    feedFish.position.addScaledVector(fishDirection.normalize(),-.51*size);
    feedFish.userData.tail.rotation.y=Math.sin(wonTime*23)*.3*motion;
  }
  function applyViewHeight(height){
    if(Math.abs(height-lastViewHeight)<=.001&&lastViewHeight)return;
    camera.left=-height*aspect;camera.right=height*aspect;camera.top=height;camera.bottom=-height;
    camera.updateProjectionMatrix();lastViewHeight=height;
  }
  function positionHomeCamera(x,z,light){
    const opening=smooth(wonTime,0,HOME_APPROACH);
    const reunion=smooth(wonTime,HOME_CELEBRATION_START-.25,HOME_CELEBRATION_START+1.24);
    if(!lastWon||firstFrame){
      const haveOverhead=!firstFrame&&!lastFirstPerson;
      homeOpeningPosition.set(x+9,8.8,z-12);
      if(haveOverhead)homeOpeningPosition.copy(camera.position);
      homeOpeningTarget.set(x,.7,(z+goal.z)/2);
      if(haveOverhead)homeOpeningTarget.copy(camera.position).sub(CAMERA_OFFSET);
      homeOpeningHeight=haveOverhead?lastViewHeight:Math.max(6.4,4.3/aspect);
    }
    target.set(goal.x+lerp(.19,-.05,reunion),lerp(1.69,1.83,reunion),goal.z+lerp(-.43,-.45,reunion));
    target.y+=light*(.53+Math.max(0,1/aspect-1)*1.12);
    target.lerpVectors(homeOpeningTarget,target,opening);
    desired.set(goal.x+lerp(5.5,8,reunion),lerp(4.2,3.6,reunion),goal.z+lerp(-12,-9,reunion));
    desired.y+=light*.3;
    const sceneHeight=lerp(Math.max(3.95,3.86/aspect),Math.max(3.58,(4.28-.4*smooth(aspect,.55,1.3))/aspect),reunion);
    const finalHeight=lerp(homeOpeningHeight,sceneHeight,opening)+.35*light;
    // Keep wide-screen orthographic home camera above the snow surface so its bottom edge never slices below the ice into the water strip.
    if(aspect>=1)desired.y=Math.max(desired.y,finalHeight+.52);
    camera.position.lerpVectors(homeOpeningPosition,desired,opening);
    camera.lookAt(target);
    applyViewHeight(finalHeight);
  }
  let reunion;
  function render(state,delta=.016){
    const dt=Math.max(0,Math.min(.05,Number.isFinite(delta)?delta:0));
    const preview=!!state.preview,won=state.won||state.status==='won',animating=!state.paused;
    const treatingPlayer=!!state.treatment&&!preview&&!won;
    const firstPerson=(state.view==='first'||treatingPlayer)&&!preview&&!won;
    if(animating)t+=dt;
    wonTime=won?(Number.isFinite(state.homeFeedingTime)?state.homeFeedingTime:wonTime+(animating?dt:0)):0;
    // Prewarm the sunrise reunion scene before the player reaches the nest to avoid a frame hitch on finish.
    if(!reunion&&((won&&state.familyEnding)||(WORLD.mode==='booth'&&!preview&&state.stage>=3))){
      reunion=createReunion(penguin);
    }
    if(won&&state.familyEnding&&wonTime>=6.26){
      reunion.draw(renderer,state,wonTime,aspect,settings.quality,postFX);
      firstFrame=true;
      return;
    }
    const feeding=won?homeFeedingProgress(state.food,wonTime):null;
    const aurora=won&&state.auroraEnding?smooth(wonTime,6.48,9.27):0;
    const celebrating=feeding?.celebrating??false;
    const motion=settings.reducedMotion||state.reducedHomecoming?0:1,x=state.x||0,z=state.z||0,viewZ=preview?4:z;
    const reset=preview!==lastPreview||Math.abs(z-previousZ)>50;
    if(reset){firstFrame=true;for(const p of trails)p.visible=false;lastTrailX=-100;}
    const species=state.species||'gentoo';if(species!==lastSpecies){player.setSpecies(species);lastSpecies=species;}
    const swim=state.terrain==='water'&&!state.treatment&&!preview&&!won,moving=state.moving&&!state.treatment&&!won&&!preview,sliding=!swim&&state.slide&&moving;
    let heading=preview?2.63+Math.sin(t*.72)*.13*motion:Number.isFinite(state.heading)?state.heading:0;
    if(won){
      if(!lastWon)approachHeading=Math.hypot(x-adultSpot.x,z-adultSpot.z)>.2?headingTo({x,z},adultSpot):heading;
      heading=homeAdultHeading(feeding);
    }
    if(treatingPlayer)heading=3.02;
    const angle=Math.atan2(Math.sin(heading-smoothHeading),Math.cos(heading-smoothHeading));smoothHeading+=angle*Math.min(1,dt*12);
    if(firstFrame||won)smoothHeading=heading;
    player.root.visible=!firstPerson||treatingPlayer;
    player.root.scale.setScalar(preview?1.18:treatingPlayer?1.03:1.25);
    player.root.position.set(preview?0:x,preview?.37:swim?.1+Math.sin(t*3)*.05*motion:.31,preview?PREVIEW_Z:z);
    const treatmentProgress=treatingPlayer?1-state.treatment.remaining/state.treatment.duration:0;
    const drying=smooth(treatmentProgress,.53,.77)*(1-smooth(treatmentProgress,.91,1));
    dryPlayer(drying);
    if(treatingPlayer){const camp=state.rescues[state.treatment.campIndex];if(camp){const {pad}=campLayout(camp,WORLD);player.root.position.set(pad.x,.84,pad.z);}}
    if(won){
      player.root.position.lerp(adultSpot,smooth(wonTime,0,HOME_APPROACH));
    }
    player.root.rotation.y=smoothHeading;
    const feedingPhase=feeding?.phase??0;
    const feedBend=smooth(feedingPhase,.02,FISH_LEAVES_PARENT)*(1-smooth(feedingPhase,.51,.98))*.27;
    const familyTurn=celebrating?smooth(wonTime,HOME_CELEBRATION_START,HOME_CELEBRATION_START+.62):0;
    const tilt=swim||sliding?Math.PI/2:feedBend+familyTurn*.1;
    const tiltBlend=won?1:Math.min(1,dt*12);
    player.torso.rotation.x+=(tilt-player.torso.rotation.x)*tiltBlend;
    player.torso.position.z=swim||sliding?-1:0;
    const cold=won?0:Math.max(0,(65-(state.insulation??100))/65)*.045+Math.max(0,(35-(state.temperature??100))/35)*.04;
    player.torso.rotation.z=(moving&&!swim&&!sliding?Math.sin(t*10)*.08:0)*motion+Math.sin(t*43)*cold*motion;
    const stepTime=won?wonTime*13:t*10;
    const gait=won?1-smooth(wonTime,HOME_APPROACH-.28,HOME_APPROACH):Number(moving&&!swim&&!sliding);
    player.torso.position.y=swim||sliding?.2:(gait*Math.abs(Math.sin(stepTime))*.07+(!won?Math.sin(t*2)*.018:0))*motion;
    const oil=smooth(state.oil||0,5,92);
    player.blink(Math.max(drying*.87,Math.max(0,Math.sin((won?wonTime:t)*1.77))**340)*motion);
    updateFins(firstPerson&&!state.treatment,swim,sliding,moving,oil,cold,motion);
    const swing=swim?.7+Math.sin(t*(9-oil*2.8))*(.45-oil*.22)*motion:Math.sin(stepTime)*.2*gait*motion;
    player.left.rotation.z=-.3-swing-familyTurn*.24;
    player.right.rotation.z=.3+swing+familyTurn*.24;
    if(treatingPlayer){
      player.right.rotation.z=.04+(1-drying)*.17;
      player.left.rotation.z=-player.right.rotation.z;
    }
    if(!won){
      const beat=t*(9-oil*2.8),stride=swim&&moving?(1-oil*.58)*motion:0;
      player.left.rotation.x=player.right.rotation.x=Math.cos(beat)*.36*stride;
      player.left.rotation.y=-Math.cos(beat+.8)*.27*stride;
      player.right.rotation.y=-player.left.rotation.y;
    }else{
      player.left.rotation.x=player.right.rotation.x=player.left.rotation.y=player.right.rotation.y=0;
    }
    player.feet.forEach((f,i)=>f.rotation.x=Math.sin(stepTime+i*Math.PI)*.4*gait*motion);
    const rinse=1-smooth(treatmentProgress,.31,.57);
    player.setOilOpacity(preview?0:Math.min(.995,Math.pow((state.oil||0)/85,.7))*rinse);
    shadow.position.set(player.root.position.x,preview?.371:.315,player.root.position.z);shadow.visible=!swim&&!firstPerson;shadow.scale.set(preview?1.18:1.3,preview?.83:sliding?1.6:.85,1);
    previewChick.root.visible=preview;previewChick.root.position.set(-2.19,.37,PREVIEW_Z-.48);previewChick.root.rotation.y=1.98;previewChick.torso.rotation.z=Math.sin(t*2)*.05*motion;
    if(preview){
      const wave=.5+.5*Math.sin(t*2.6);
      previewChick.blink(Math.max(0,Math.cos(t*2.16))**146*motion);
      previewChick.torso.rotation.x=-.13*wave*motion;
      previewChick.root.scale.setScalar(.69);
      previewChick.left.rotation.z=-.26-wave*.55*motion;
      previewChick.right.rotation.z=.26+wave*.55*motion;
      previewChick.setBillOpen(.48*wave*motion);
      player.left.rotation.z-=motion*Math.max(0,Math.sin(t*.93))**3*(.91+.14*Math.sin(t*7));
    }
    for(const p of wildlife){p.torso.rotation.z=Math.sin(t*1.7+p.root.position.z)*.045*motion;p.left.rotation.z=-.25+Math.sin(t*2)*.12*motion;}
    wake.position.set(x,-.02,z);wake.visible=swim&&moving;
    for(let i=0;i<wakeRings.length;i++){const o=wakeRings[i],a=(t*.8+i/3)%1;o.scale.set(.6+a*2,.45+a*1.5,.1);o.position.y=i*.003;}
    sprayAt(x,z,swim,sliding,moving,reset||firstFrame||preview||won,motion);
    if(moving&&!swim&&Math.hypot(x-lastTrailX,z-lastTrailZ)>(sliding?.68:.54)){
      const side=trailIndex%2?1:-1;
      const p=trails[trailIndex++%trails.length];
      const offset=sliding?0:side*.34;
      p.position.set(x+Math.cos(smoothHeading)*offset,.305,z-Math.sin(smoothHeading)*offset);
      p.geometry=sliding?geo.circle:imprint;
      p.rotation.set(-Math.PI/2,0,Math.PI-smoothHeading);
      p.scale.set(sliding?.53:1,sliding?.59:1,1);
      p.visible=true;
      lastTrailX=x;lastTrailZ=z;
    }
    for(const p of trails)if(Math.abs(p.position.z-viewZ)>48)p.visible=false;
    cleanup.visible=!!state.treatment;cleanup.position.copy(player.root.position);
    if(cleanup.visible)cleanup.children.forEach((p,i)=>{
      const a=t*1.2*motion+i*2.4,cycle=(t*.81*motion+i*.17)%1;
      p.position.set(Math.cos(a)*.88,.31+cycle*1.32,Math.sin(a)*.74);
      p.scale.setScalar((.024+.065*Math.sin(Math.PI*cycle))*(1-smooth(treatmentProgress,.48,.67)));
      p.visible=treatmentProgress<.67;
    });
    for(const f of state.fish||[]){
      if(!fishMeshes.has(f.id))fishMeshes.set(f.id,makeFish());const g=fishMeshes.get(f.id);
      g.visible=f.active!==false&&Math.abs(f.z-viewZ)<80&&waterClearanceAt(f.x,f.z,WORLD,FISH_CLEARANCE);
      if(!g.visible)continue;
      const phase=t*(f.polluted?4.9:9.4+f.id%5*.41)+f.id;
      const beat=Math.sin(phase)*motion,roll=Math.cos(phase*.5)*motion;
      const height=WATER_LEVEL+(f.polluted?-.11:.105+.039*roll);
      g.position.set(f.x,height,f.z);
      g.rotation.y=f.heading??0;
      g.scale.setScalar(f.polluted?.65:1);
      g.userData.ring.visible=!f.polluted;g.userData.ring.position.y=WATER_LEVEL+.05-height;
      const {body,tail,fins}=g.userData;
      body.rotation.set(.072*roll,-.108*beat,.17*roll);
      tail.rotation.y=.54*Math.sin(phase-.94)*motion;
      for(let i=0;i<2;i++)fins[i].rotation.set(.22*roll,(i?1:-1)*(.28*beat-.08),0);
    }
    drawOilPatches(state.oilPatches||[],viewZ,firstPerson);
    (state.rescues||[]).forEach((r,i)=>{
      if(!rescueMeshes[i])rescueMeshes[i]=makeRescue(r);
      const d=rescueMeshes[i].userData,treating=state.treatment?.campIndex===i;
      d.sign.visible=!r.used&&!treating;d.used.visible=r.used&&!treating;d.halo.visible=!r.used||treating;
      d.sign.position.y=d.used.position.y=firstPerson?4.45:5.0;
      d.staff.forEach((actor,index)=>actor.pose({kind:treating?'treat':'idle',time:t,motion,phase:index*1.8,
        bend:smooth(treatmentProgress,0,.16)*(1-smooth(treatmentProgress,.91,1)),wrap:treating?drying:0}));
    });
    (state.shelters||[]).forEach((s,i)=>{if(!shelterMeshes[i])shelterMeshes[i]=makeShelter(s,i);});
    (state.signals||[]).forEach((s,i)=>{
      if(!signalMeshes[i])signalMeshes[i]=makeSignal(s);const d=signalMeshes[i].userData;
      const progress=s.reported?(s.careProgress??1):0,working=s.reported&&progress<1;
      d.sign.visible=!s.reported;d.done.visible=!!s.reported;d.staff.root.visible=!!s.reported;d.halo.visible=!s.reported;
      const arriving=progress<.31,care=smooth(progress,.31,.95),wave=smooth(progress,.86,1);
      const release=s.cause==='net',clear=smooth(progress,.36,.71),wrap=smooth(progress,.67,.84)*(1-smooth(progress,.9,1));
      d.p.setOilOpacity(release?0:.92*(1-clear));d.strands.visible=d.rope.visible=release&&progress<.72;
      d.strands.scale.y=1-clear*.94;
      d.towel(wrap);
      d.p.blink(Math.max(Math.max(0,Math.sin(t*2.12+i))**97,wrap*.95)*motion);
      d.p.torso.rotation.z=Math.sin(t*29+i)*.045*(1-care)*motion;
      d.p.torso.rotation.x=.16*(1-clear)-.105*wave*motion;
      d.p.left.rotation.z=-.16+wrap*.12;
      d.p.right.rotation.z=.16-wrap*.12+wave*(.82+.23*Math.sin(t*5)*motion);
      if(s.reported){
        const approach=motion?1-smooth(progress,0,.31):0;
        const side=s.x>0?-1:1;
        d.staff.root.position.set(side*(1.54+approach*3.15+wave*.49),0,-.45+approach*1.97);
        d.staff.root.rotation.y=Math.atan2(-d.staff.root.position.x,-d.staff.root.position.z);
        d.staff.pose({kind:arriving?'walk':working?'kneel':'signal',time:t,motion,phase:i*1.9,
          bend:smooth(progress,.31,.42)*(1-wave),release,wrap});
      }
      d.cleaning.visible=working&&!arriving;d.cleaning.scale.setScalar(1+Math.sin(t*5)*.12*motion);
    });
    for(const {g,z:cz,span}of roots)g.visible=!preview&&Math.abs(cz-viewZ)<span+(settings.quality==='low'?68:90);
    // At the nest the camera drops close to the ground. Extend the snow apron while keeping remote cliffs out.
    homeApron.visible=won;
    const far=won?lerp(230,34,smooth(wonTime,.66,1.52)):230;
    if(camera.far!==far){camera.far=far;camera.updateProjectionMatrix();}
    inlet(preview,PREVIEW_Z,t,motion);
    decorRoot.visible=!preview;
    landmarks.update(preview,viewZ,t,motion);
    wildlifeEco.update(preview,viewZ,t,motion);
    for(const rotor of campTurbines)rotor.rotation.z-=dt*(2.6+4.2*(state.wind||0))*motion;
    flock(preview||(firstPerson&&state.stage!==4),t*motion,preview,preview?PREVIEW_Z:viewZ);
    shipLabel.visible=!preview&&!treatingPlayer;
    if(preview){
      shipRoot.visible=true;
      shipRoot.rotation.y=1.26;
      shipRoot.scale.setScalar(.43);
      shipPivot.set(-33,0,shipZ).multiplyScalar(.43).applyQuaternion(shipRoot.quaternion);
      shipRoot.position.set(-2,0,PREVIEW_Z+16).sub(shipPivot);
    }else if(lastPreview){
      shipRoot.position.set(0,0,0);
      shipRoot.rotation.y=0;
      shipRoot.scale.setScalar(1);
    }
    if(shipRoot.visible)response(t,motion,preview);
    animateHazards(state,viewZ,t,motion,firstPerson);
    const late=state.stage===4&&!preview,wind=state.wind||0;
    const squall=late&&!won?(.23+.77*wind)*(state.inShelter?.45:1):0;
    snow.visible=!!squall&&!settings.reducedMotion;
    if(snow.visible){
      snow.position.set(x,0,z);
      weather.clock.value=t;
      weather.gust.value=squall;
      if(animating)weather.blow.value+=dt*(1.7+14.*squall);
    }
    const haze=squall*(firstPerson?1:.24);
    scene.fog.near=65-55*haze;
    scene.fog.far=145-92*haze;
    sun.intensity=3.05-1.55*squall;
    hemisphere.intensity=1.18-.22*squall;
    const stage=preview?0:Math.max(0,Math.min(4,state.stage||0));targetColor.set(skyColors[stage]);
    if(won){targetColor.lerp(homeLight,.25*smooth(wonTime,0,HOME_CELEBRATION_START));scene.background.copy(targetColor);}
    else scene.background.lerp(targetColor,Math.min(1,dt*1.2));
    scene.fog.color.copy(scene.background);
    targetColor.set(waterColors[stage]);m.water.color.lerp(targetColor,firstFrame?1:Math.min(1,dt*1.3));
    if(motion&&animating){
      seaTexture.offset.x=(seaTexture.offset.x-(state.current?.x??.45)*dt*.022)%1;
      seaTexture.offset.y=(seaTexture.offset.y+(state.current?.z??.15)*dt*.022)%1;
    }
    currentArrows.forEach((g,i)=>{g.visible=(stage===2||stage===3)&&!preview;g.position.set(-10+i*10,.045,z+8+i*2);g.rotation.y=Math.atan2(state.current?.x||0,state.current?.z||.001);});
    nestLabel.visible=!won;
    for(const neighbor of homeNeighbors)neighbor.visible=!won;
    homeVisitors(state,aurora,motion);
    animateHomeFeeding(feeding,motion);
    const narrow=aspect<.95,cameraOffset=CAMERA_OFFSET;
    if(preview){
      const center=narrow?-.87:aspect*1.21;
      const portraitDistance=THREE.MathUtils.clamp(9.1/aspect,15,23)+7.8*short;
      titleCamera.position.set(center,narrow?6.6:5.54,PREVIEW_Z-(narrow?portraitDistance:11));
      titleCamera.lookAt(center,narrow?1.91-(.14+.025*short)*portraitDistance:2.46,PREVIEW_Z);
    }else if(won){
      positionHomeCamera(x,z,aurora);
      if(state.showPodium){
        // Orthographic offsets reserve a score column, or a row on tall phones.
        // positionHomeCamera resets the pose before every render.
        const wide=aspect>1;
        const height=wide?Math.max(4.12,6.85/aspect):Math.max(5.9,4.42/aspect);
        applyViewHeight(height);
        if(wide)camera.translateX(-height*aspect*.42);
        else camera.translateY(height*.285);
      }
    }
    else{
      target.set(x,0,z+9);
      desired.copy(target).add(cameraOffset);
      const height=halfHeight;
      const cut=firstFrame||lastWon||settings.reducedMotion;
      applyViewHeight(cut||!lastViewHeight?height:lerp(lastViewHeight,height,Math.min(1,dt*3)));
      if(cut)camera.position.copy(desired);else camera.position.lerp(desired,Math.min(1,dt*5));
      camera.lookAt(camera.position.x-cameraOffset.x,camera.position.y-cameraOffset.y,camera.position.z-cameraOffset.z);
    }
    if(firstPerson)positionEye(state,x,z,sliding,moving,dt);
    resizeSceneLabels(firstPerson);
    if(treatingPlayer)for(const {sprite} of sceneLabels)sprite.layers.disable(0);
    sun.position.set(player.root.position.x-25,55,player.root.position.z-35);sun.target.position.copy(player.root.position);
    rimLight.position.set(player.root.position.x+28,22,player.root.position.z+34);rimLight.target.position.copy(player.root.position);
    sun.color.copy(daylight).lerp(homeLight,won?.65*smooth(wonTime,0,HOME_CELEBRATION_START):0);
    firstFrame=false;previousZ=z;lastPreview=preview;lastFirstPerson=firstPerson;lastWon=won;
    const storm=late&&!won?.53+.35*wind:0;
    scene.environmentIntensity=THREE.MathUtils.lerp(.62-.24*storm,.30,aurora);
    rimLight.intensity=THREE.MathUtils.lerp(.48-.26*storm,.75,aurora);
    ambientDust.visible=!settings.reducedMotion&&(preview||(firstPerson&&!snow.visible)||aurora>.05);
    if(ambientDust.visible){
      ambientDust.position.set(preview?0:x,0,preview?PREVIEW_Z:z);
      dustUniforms.clock.value=won?wonTime:t;
      dustUniforms.tint.value.set(aurora>.2?'#9effe4':'#fff9ee');
    }
    range(preview||firstPerson&&!won,preview?PREVIEW_Z:viewZ,storm);
    sky(firstPerson||preview||won,(won?wonTime:t)*motion,aurora,scene.background,aspect,preview?-.12:state.viewPitch||0,storm);
    seaClock.value=(won?wonTime:t)*motion;
    if(seaClock.oilView)seaClock.oilView.value=firstPerson?1:0;
    if(seaClock.weather)seaClock.weather.value=storm;
    const activeCam=preview?titleCamera:firstPerson?eyeCamera:camera;
    postFX.render(scene,activeCam,{
      bloom:THREE.MathUtils.lerp(.32-.08*storm,.56,aurora)*(settings.quality==='low'?.65:1),
      threshold:THREE.MathUtils.lerp(.90,.74,aurora),
      exposure:THREE.MathUtils.lerp(1.03-.04*storm,1.08,aurora),
      warmth:won?.18:preview?.08:.05,
      vignette:preview?.12:THREE.MathUtils.lerp(.15+.08*storm,.22,aurora),
    });
  }
  function dispose(){
    const disposed=new Set();
    function release(resource){if(resource&&!disposed.has(resource)){resource.dispose();disposed.add(resource);}}
    function releaseMaterial(mat){release(mat?.map);release(mat);}
    reunion?.dispose(release);
    landmarks.dispose(release);
    wildlifeEco.dispose(release);
    animateHazards.dispose?.(release);
    fieldWorkers.dispose?.(release);
    release(icicleMat);
    scene.traverse(o=>{
      release(o.geometry);
      if(Array.isArray(o.material))o.material.forEach(releaseMaterial);else releaseMaterial(o.material);
    });
    for(const entry of labelCache.values())releaseMaterial(entry.material);
    labelCache.clear();
    for(const g of Object.values(geo))release(g);
    for(const mat of Object.values(m))releaseMaterial(mat);
    release(seaTexture);release(snowTexture);release(snowBump);release(imprint);
    polarEnv?.dispose();postFX.dispose();
    spray.dispose();
    penguins.dispose(disposed);sun.shadow.map?.dispose();renderer.dispose();
  }
  const getStats=()=>({draws:postFX.stats.draws||renderer.info.render.calls,triangles:postFX.stats.triangles||renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,quality:settings.quality,visibleChunks:roots.filter(c=>c.g.visible).length,totalChunks:roots.length});
  const getSharedContext=()=>({renderer,postFX,polarEnv,penguins,canvas});
  return {render,resize,setOptions,setLanguage,getStats,getSharedContext,dispose};
}
