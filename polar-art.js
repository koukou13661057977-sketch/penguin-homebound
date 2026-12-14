import * as THREE from './vendor/three.module.js';

const {smoothstep:smooth}=THREE.MathUtils;

// Use the map's flat water plane for every hazard. Only the light travels
// across it, so neither the fish nor the clipped slicks can go under a wave.
// Red and green encode a tileable gradient field. Multiple octaves, with
// separate wave vectors, provide broad swells, cross-ripples and capillary light.
export function paintSwells(ctx,n){
  const img=ctx.createImageData(n,n),data=img.data;
  const f=2*Math.PI/n;
  let seed=67391;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const sum=new Float32Array(n*n*2);
  for(let i=0;i<29;i++){
    const freq=2+Math.floor(i*.62),angle=random()*Math.PI,phase=random()*6.28;
    const kx=Math.round(Math.cos(angle)*freq),ky=Math.round(Math.sin(angle)*freq);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const p=2*(x+y*n),w=Math.cos((x*kx+y*ky)*f+phase)/(freq*Math.sqrt(freq));
      sum[p]+=kx*w;sum[p+1]+=ky*w;
    }
  }
  for(let i=0;i<sum.length;i+=2){
    data[2*i]=128+sum[i]*37;data[2*i+1]=128+sum[i+1]*37;
    data[2*i+2]=128+random()*94;data[2*i+3]=255;
  }
  ctx.putImageData(img,0,0);
}

function surfaceLight(material,clock,key,fragment){
  // Playable oil has an existing clip shader from createWaterClipping.
  const prior=material.onBeforeCompile,priorKey=material.customProgramCacheKey();
  material.onBeforeCompile=shader=>{
    prior.call(material,shader);
    shader.uniforms.seaClock=clock;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 seaPosition;')
      .replace('#include <project_vertex>','#include <project_vertex>\n seaPosition=(modelMatrix * vec4(transformed,1.)).xyz;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec3 seaPosition; uniform float seaClock;')
      .replace('#include <map_fragment>',fragment);
  };
  material.customProgramCacheKey=()=>key+priorKey;
}

// Short blue strata and hairline compression cracks follow the world-space
// ice section. Reuse the ocean gradient texture, sampling fixed coordinates
// for glacial details so only reflections at the waterline are in motion.
export function glazeIce(material,clock){
  surfaceLight(material,clock,'glacier',`
    float h=seaPosition.y;
    vec2 p=vec2(seaPosition.x*.73+seaPosition.z,h);
    vec2 low=texture2D(map,p*vec2(.074,.041)).rg-.5;
    vec3 iceGrain=texture2D(map,p*vec2(.51,.34)+low*.052).rgb-.5;
    float nearFace=1.-smoothstep(8.,48.,length(cameraPosition-seaPosition));
    float blue=1.-smoothstep(.70,.92,diffuseColor.r);
    float strata=p.y*14.+1.6*sin(p.x*.77)+.33*sin(p.x*2.91+p.y)+low.x*3.1;
    float shelves=smoothstep(.62,.99,cos(strata))*(.34+.58*nearFace);
    float vein=abs(sin(p.x*1.93+.44*h+low.y*1.8+iceGrain.x*.097));
    float fissure=(1.-smoothstep(.012,.07,vein))*smoothstep(-.02,.19,low.x)*nearFace;
    float mist=iceGrain.z*.075+iceGrain.r*.19;
    diffuseColor.rgb*=.98+mist*nearFace+low.y*.32*blue;
    diffuseColor.rgb+=vec3(.063,.12,.13)*shelves*(.61+.6*low.x)*blue;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.005,.09,.19),fissure*.49);
    vec2 wash=texture2D(map,p*vec2(.26,1.9)+vec2(seaClock*.043,-seaClock*.014)).rg-.5;
    float wet=1.-smoothstep(-.11,.21,h);
    float glint=smoothstep(.62,.99,sin(p.x*14.+h*35.+wash.x*5.+seaClock*1.4));
    diffuseColor.rgb+=wet*vec3(.047,.18,.21)*(.36+glint*.64+wash.y*.47);
  `);
}

export function oceanLight(material,oil,clippedOil,snow){
  const clock={value:0};
  surfaceLight(material,clock,'swells',`
    vec2 p=seaPosition.xz;
    vec3 look=normalize(cameraPosition-seaPosition);
    float depth=length(cameraPosition-seaPosition);
    float t=seaClock*.022;
    vec2 chop=texture2D(map,p*.094+vec2(t*.44,-t*.78)).rg-.5;
    vec2 ripple=texture2D(map,vec2(.73*p.y-p.x,p.x+1.33*p.y)*.19+vec2(-t,t*.87)+chop*.034).rg-.5;
    vec2 glitter=texture2D(map,p*1.26+vec2(t*2.,t)+ripple*.05).rg-.5;
    vec2 slope=(chop*.5+ripple*.34+glitter*.265)*mix(1.,.38,smoothstep(6.,69.,depth));
    vec3 seaNormal=normalize(vec3(slope.x,1.,slope.y));
    vec3 reflection=reflect(-look,seaNormal);
    float fresnel=pow(1.-clamp(dot(seaNormal,look),0.,1.),3.);
    float shine=smoothstep(-.01,.28,reflection.y);
    float bank=smoothstep(6.,13.,abs(p.x));
    vec3 reflected=mix(vec3(.012,.057,.097),vec3(.19,.51,.74),shine);
    reflected=mix(reflected,vec3(.47,.76,.88),smoothstep(.21,.63,reflection.y)*bank);
    float sunspot=max(0.,dot(reflection,normalize(vec3(-.57,.34,.72))));
    float glint=pow(sunspot,83.)*.62+pow(sunspot,510.)*3.;
    float whitecap=smoothstep(.28,.42,chop.y-.32*ripple.x+.41*glitter.y);
    diffuseColor.rgb=mix(diffuseColor.rgb*(.62+slope.y*.56),reflected,.13+.73*fresnel);
    diffuseColor.rgb+=vec3(1.,.84,.69)*glint+vec3(.38,.68,.71)*whitecap;
    float caustic=.84+.16*sin(13.*chop.x+6.*ripple.x+glitter.y*1.6);
    diffuseColor.rgb*=mix(caustic,1.,smoothstep(11.,50.,depth));
    float bankFoam=smoothstep(.86,1.,sin(p.y*5.+2.*ripple.y+chop.x*3.));
    diffuseColor.rgb+=vec3(.19,.24,.27)*bankFoam*bank*whitecap;
  
  `);
  const petrol=`
    vec2 oilXY=seaPosition.xz;
    float t=seaClock;
    float flow=sin(oilXY.x*.86+sin(oilXY.y*1.6+t*.51)+t*.14)+cos(oilXY.y*2.2-.19*t+sin(oilXY.x));
    vec2 bend=vec2(sin(oilXY.y*3.+t*.45),flow);
    vec3 ink=texture2D(map,vMapUv+bend*.045).rgb;
    float thickness=2.7*flow+sin(4.*flow+t*.42)+oilXY.x*.76;
    vec3 film=.5+.5*cos(thickness+vec3(.23,2.22,4.21));
    float bright=smoothstep(.05,.95,sin(flow+oilXY.y*.42+t*.27));
    float line=smoothstep(.89,1.,sin(thickness*1.85+.64*sin(oilXY.x*4.+t*.27)));
    float rim=smoothstep(.43,.51,length(vMapUv-.5));
    diffuseColor.rgb=vec3(.006,.012,.03)+ink*.38+film*(.024+bright*.17)*(.42+.58*line);
    diffuseColor.rgb+=vec3(.27,.18,.3)*(rim*(.76+.24*flow));
  `;
  surfaceLight(oil,clock,'petrol',petrol);
  surfaceLight(clippedOil,clock,'petrol-clip',petrol);
  surfaceLight(snow,clock,'powder',`
    vec2 p=seaPosition.xz;
    float ridge=sin(p.y*1.4+.32*p.x+1.1*sin(p.x*.8-p.y*.61));
    float shade=.5+.5*cos(p.x*.52+.6*p.y+ridge);
    float drift=.5+.5*sin(.12*p.x+.35*p.y+sin(p.x*.56+p.y*.22)+.7*ridge);
    float grit=texture2D(map,p*.32).r;
    float crest=smoothstep(.76,1.,drift);
    float rough=1.-smoothstep(6.,36.,length(cameraPosition-seaPosition));
    float detail=(grit-.9)*rough;
    diffuseColor.rgb*=mix(vec3(.31,.53,.79),vec3(.89,.98,1.),.28+.33*shade+.28*drift+.11*ridge);
    diffuseColor.rgb+=detail*.64+vec3(.11,.138,.17)*crest;
    float ridgelet=sin(p.y*22.+p.x*4.+1.4*sin(p.x*3.+p.y*2.)+ridge*3.);
    float rime=smoothstep(.6,.99,cos(p.x*.23+p.y*.7+sin(p.y*1.2+p.x*.39)));
    diffuseColor.rgb-=vec3(.19,.163,.118)*rime*(.7+.3*ridgelet*rough);
    diffuseColor.rgb+=vec3(.12,.19,.29)*smoothstep(.77,.99,ridgelet)*crest*rough;
    diffuseColor.rgb*=.82+.16*cos(p.x*.36+p.y*.18+sin(p.y*.48));
    // Fractures in the blue subsurface show through patches of thinner snow.
    vec2 strata=texture2D(map,vec2(p.x+p.y*.46,p.y-.29*p.x)*.074).rg;
    float exposed=.37+.49*smoothstep(.07,.76,shade-drift*.31);
    float seam=1.-smoothstep(.14,.91,strata.g);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.133,.44,.62),seam*exposed*rough);
    diffuseColor.rgb+=smoothstep(.91,.992,strata.r)*rough*.093;
  
  `);
  return clock;
}

// A quiet, camera-sized skydome. Fog and the sky meet at the horizon.
// Homecoming uses the orthographic camera; its curtain rises behind the nest.
export function createSky(scene){
  const uniforms={weather:{value:0},polarTime:{value:0},night:{value:0},horizon:{value:new THREE.Color()},screenAspect:{value:1},pitch:{value:0}};
  const sky=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    uniforms,depthWrite:false,transparent:true,
    vertexShader:`
      varying vec2 screen;varying vec3 skyRay;varying float nestView;
      void main(){
        nestView=step(.5,projectionMatrix[3][3]);
        skyRay=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.)*mat3(viewMatrix);
        screen=uv;
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
      varying vec2 screen;varying vec3 skyRay;varying float nestView;uniform float weather;
      uniform float polarTime,night,screenAspect,pitch;
      uniform vec3 horizon;
      float hash21(vec2 p){
        vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float cloudNoise(vec2 p){
        vec2 base=floor(p),v=fract(p);
        vec2 w=v*v*(3.-2.*v);
        return mix(mix(hash21(base),hash21(base+vec2(1.,0.)),w.x),
                   mix(hash21(base+vec2(0.,1.)),hash21(base+1.),w.x),w.y);
      }
      vec3 veil(vec2 p,float t,vec3 tint,float a){
        float fold=sin(5.*p.x+t+.24*sin(17.*p.x+t));
        float height=p.y-a-.065*fold-.028*sin(9.*p.x-t)-.055*cos(1.8*p.x+t);
        float ray=.7+.2*sin(77.*p.x+t*4.+3.*fold)+.1*sin(221.*p.x-t*2.);
        float broad=smoothstep(-.048,.05,height)*exp(-7.*max(0.,height))*ray;
        float edge=exp(-62.*abs(height))*smoothstep(-.04,.003,height);
        return mix(tint,vec3(.32,.13,.64),smoothstep(.01,.20,height))*(broad+edge*.38);
      }
      // At the nest the orthographic camera has parallel rays. Anchor the
      // cloud banks and distant snow line to the frame, including portrait.
      vec3 nestDawn(vec2 p){
        // On phones the near clip plane can cut off the sea below the ice.
        // Extend the foreground water without bringing distant cliffs into view.
        if(p.y<.36){
          float w=sin(p.y*180.+1.7*sin(p.x*19.+polarTime*.43)+polarTime*.7);
          vec2 wave=vec2(p.x*7.+polarTime*.05,p.y*105.+w*.61);
          float swell=cloudNoise(wave)*.61+cloudNoise(wave*2.63)*.39;
          vec3 sea=mix(vec3(.012,.098,.178),vec3(.098,.272,.423),swell);
          sea+=vec3(.408,.583,.68)*smoothstep(.6,.855,swell)*(.62+.26*w);
          return mix(sea,horizon,smoothstep(.29,.36,p.y));
        }
        float sunX=-.28*min(screenAspect,1.46);
        float height=smoothstep(.66,1.07,p.y);
        vec3 col=mix(vec3(1.,.85,.73),vec3(.225,.476,.767),height);
        float warm=exp(-3.9*length((p-vec2(sunX,.76))*vec2(1.,1.9)));
        vec2 q=p*vec2(4.1,32.)+vec2(.019*polarTime,5.);
        float cloud=.58*cloudNoise(q)+.29*cloudNoise(q*2.15)+.13*cloudNoise(q*5.);
        col=mix(col,vec3(1.,.96,.915),.46*smoothstep(.46,.73,cloud)*smoothstep(.71,.90,p.y));
        col+=vec3(.34,.154,.04)*warm;
        float ridge=.612+.032*min(screenAspect,1.3)+.093*cloudNoise(vec2(6.*p.x,4.))
                    +.026*cloudNoise(vec2(21.*p.x,5.))+.011*cloudNoise(vec2(83.*p.x,7.));
        float cap=smoothstep(ridge-.027,ridge,p.y);
        cap*=.58+.39*sin(p.x*32.+2.*sin(p.x*20.));
        vec3 snow=mix(vec3(.54,.705,.81),vec3(.91,.929,.965),cap);
        col=mix(snow,col,smoothstep(ridge-.002,ridge+.001,p.y));
        return mix(horizon,col,smoothstep(.53,.68,p.y));
      }
      void main(){
        vec2 p=vec2((screen.x-.5)*screenAspect,screen.y);
        float x=p.x;
        vec3 day;
        if(nestView>.5){
          day=nestDawn(p);
        }else{
          vec3 dir=normalize(skyRay);
          float y=dir.y;
          vec3 sunDir=normalize(vec3(-.57,.34,.72));
          float d=length(dir-sunDir);
          float elevation=smoothstep(-.008,.6,y);
          day=mix(horizon,vec3(.007,.177,.65),pow(elevation,.34));
          if(y>.01){
            vec2 layer=vec2(dir.x,dir.z)/(y+.09);
            vec2 clouds=layer*vec2(1.47,2.7)+vec2(polarTime*.028,0.);
            float f=cloudNoise(clouds)*.57+.29*cloudNoise(clouds*2.12)+.14*cloudNoise(clouds*4.38);
            float white=smoothstep(.49,.68,f)*smoothstep(.032,.24,y)*(1.-smoothstep(.36,.87,y));
            day=mix(day,mix(vec3(.6,.78,.86),vec3(1.,.97,.88),smoothstep(.56,.75,f)),white*.89);
          }
          day+=vec3(.98,.76,.38)*(.37*exp(-3.3*d)+.75*exp(-14.*d));
          day+=vec3(1.,.94,.73)*(1.-smoothstep(.029,.032,d));
          day=mix(day,mix(horizon,vec3(.09,.193,.35),elevation),weather);
        }
        if(night>.0){
          vec3 sky=mix(vec3(.134,.309,.4),vec3(.009,.029,.106),smoothstep(.38,.95,p.y));
          vec2 cell=p*70.;
          float sparkle=hash21(floor(cell));
          float stars=(1.-smoothstep(.004,.092,length(fract(cell)-.5)))*step(.945,sparkle);
          sky+=vec3(1.,.93,.8)*stars*(.77+.23*cos(polarTime*2.+sparkle*315.));
          sky+=veil(p,polarTime*.37,vec3(.092,.87,.59),.65);
          sky+=veil(p,polarTime*-.28+1.,vec3(.15,.47,.88),.806)*.84;
          float ridge=.529+.046*sin(11.*x)+.028*cos(18.*x)+.009*sin(81.*x);
          sky=mix(vec3(.048,.121,.236),sky,smoothstep(ridge-.002,ridge,p.y));
          // The narrow portrait camera sees past the foot of the ice shelf.
          // Carry the aurora into the exposed strip of water below it.
          if(p.y<.34){
            float wave=sin(p.y*182.+sin(x*37.+polarTime*.27)*1.3+polarTime*.52);
            float glint=sin(p.y*415.+sin(x*24.+wave)+polarTime*.47);
            float shimmer=.5+.5*sin(21.*x+wave*.34-polarTime*.41);
            vec3 lake=mix(vec3(.008,.044,.115),vec3(.055,.274,.362),p.y*2.7);
            lake+=vec3(.054,.17,.14)*shimmer*(.35+.23*wave+.42*glint)*smoothstep(.01,.26,p.y);
            sky=mix(lake,sky,smoothstep(.275,.34,p.y));
          }
          day=mix(day,sky,night);
        }
        gl_FragColor=vec4(day,1.);
        #include <colorspace_fragment>
      }`
  }));
  sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
  return (enabled,time,dark,color,aspect,pitch,weather=0)=>{
    uniforms.weather.value=weather;
    sky.visible=enabled;
    uniforms.polarTime.value=time;
    uniforms.night.value=dark;
    uniforms.horizon.value.copy(color);
    uniforms.screenAspect.value=aspect;
    uniforms.pitch.value=pitch;
  };
}

function smokeTexture(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d');
  for(let i=0;i<15;i++){
    const x=64+Math.sin(i*2.4)*i*2,y=64+Math.cos(i*2.4)*i*2;
    const g=ctx.createRadialGradient(x,y,2,x,y,32);
    g.addColorStop(0,'rgba(255,255,255,.88)');g.addColorStop(.66,'rgba(255,255,255,.24)');g.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  }
  return new THREE.CanvasTexture(canvas);
}

export function createResponse({ship,shipRoot,shipZ,worker,mesh,box,oval,m,geo}){
  const texture=smokeTexture();
  const plume=Array.from({length:12},()=>{
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,color:'#233342',transparent:true,depthWrite:false}));
    ship.add(sprite);return sprite;
  });
  const launch=new THREE.Group();shipRoot.add(launch);
  // Deck rails, transfer tubes, swan-neck pipes and navigation lights.
  const rail=new THREE.LineBasicMaterial({color:'#e2f1f7'});
  const rails=[];
  const port=new THREE.MeshBasicMaterial({color:0xf6512e}),starboard=new THREE.MeshBasicMaterial({color:0x7ef6c2});
  for(const side of [-1,1]){
    const x=side*3.54;
    for(const z of [-11,-9.8,-8.6,-7.4,-6.2]){
      box(m.navy,ship,side*2.93,3.71,z,.082,.46,.64);
      box(m.orange,ship,side*2.99,3.46,z,.036,.065,.72);
    }
    for(let i=0;i<=16;i++){
      const z=-11.9+i*1.44;
      const edge=z>7.9?x-(z-8)*.29*side:x;
      rails.push(edge,1.54,z,edge,2.32,z);
      if(i===0)continue;
      const prevX=z-1.44>7.9?x-(z-9.44)*.29*side:x;
      for(const y of [1.93,2.32])rails.push(prevX,y,z-1.44,edge,y,z);
    }
    oval(side===1?port:starboard,ship,side*3.2,5.52,-5.53,.15,.14,.12);
    const vent=mesh(geo.cylinder,m.orange,ship,side*2.37,1.98,2.2,.14,13.5,.14);
    vent.rotation.x=Math.PI/2;
    box(m.white,ship,side*2.4,2.15,9,.32,.55,.3);
  }
  const wireGeo=new THREE.BufferGeometry();
  wireGeo.setAttribute('position',new THREE.Float32BufferAttribute(rails,3));
  ship.add(new THREE.LineSegments(wireGeo,rail));
  box(m.navy,ship,0,3.25,11.2,.11,3.45,.11);
  oval(m.white,ship,0,5.04,11.2,.19,.19,.19);
  const cable=new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0,8.53,-6.55),new THREE.Vector3(0,6.18,1.17),new THREE.Vector3(0,4.91,11.2)
  ]);
  ship.add(new THREE.Line(cable,rail));
  const hull=new THREE.Shape();
  hull.moveTo(-1.8,-3.5);hull.lineTo(-1.8,2.2);hull.quadraticCurveTo(-1.6,4.5,0,5.18);
  hull.quadraticCurveTo(1.6,4.5,1.8,2.2);hull.lineTo(1.8,-3.5);hull.closePath();
  const shell=new THREE.ExtrudeGeometry(hull,{depth:1.04,bevelSize:.15,bevelThickness:.12,bevelSegments:2}).rotateX(Math.PI/2);
  mesh(shell,m.orange,launch,0,.84,0);
  box(m.navy,launch,0,.97,-.18,3.5,.11,6.34);
  const railPath=new THREE.CatmullRomCurve3([[-1.87,-3.5],[-1.87,1.5],[-1.56,3.1],[0,5.13],[1.56,3.1],[1.87,1.5],[1.87,-3.5]].map(([x,z])=>new THREE.Vector3(x,.72,z)));
  mesh(new THREE.TubeGeometry(railPath,49,.26,9),m.orange,launch);
  mesh(new THREE.TubeGeometry(railPath,49,.28,9).translate(0,-.34,0),m.navy,launch);
  for(const side of [-1,1]){
    for(const z of [-2.7,-1.2,.3,1.8])box(m.navy,launch,side*1.91,.77,z,.52,.48,.136);
    box(m.navy,launch,side*.67,.39,-3.79,.76,1.29,.77);
    box(m.orange,launch,side*.67,.72,-3.81,.79,.24,.79);
  }
  box(m.white,launch,0,3.56,-1.17,.46,.08,.43);
  const float=mesh(geo.ring,m.orange,launch,0,.84,-3.62,.6,.6,.52);
  float.rotation.x=.1;
  box(m.white,launch,0,1.2,-.9,2.32,.48,2.9);
  box(m.side,launch,0,2.1,-.9,2.23,1.4,2.42);
  box(m.white,launch,0,2.77,-.9,2.63,.15,2.8);
  box(m.navy,launch,0,3.18,-1.17,.095,.73,.095);
  const beacon=oval(m.orange,launch,0,3.54,-1.17,.23,.26,.23);
  for(const side of [-1,1]){
    box(m.navy,launch,side*.54,2.13,.319,.91,.95,.06);
    box(m.navy,launch,side*1.13,2.13,-.8,.04,.88,1.89);
    box(m.white,launch,side*1.97,.69,-.28,.06,.16,6.49);
    const buoy=mesh(geo.ring,m.orange,launch,side*1.61,1.32,-1.65,.4,.4,.4);
    buoy.rotation.y=Math.PI/2;
  }
  const lookout=worker(launch,.61,2.37,2,4);lookout.root.position.y=1;
  const backup=worker(launch,-.79,1.52,-1.6,3.9,true);backup.root.position.y=1;
  const bowFoam=new THREE.Group();launch.add(bowFoam);
  for(const side of [-1,1]){
    for(let j=0;j<3;j++){
      const wave=oval(m.contact,bowFoam,side*(1.94+.37*j),-.12,1.62-j*.69,.24-j*.05,.21-j*.049,2.56);
      wave.material=m.white;
      wave.rotation.y=-side*.48;
    }
  }
  return (time,motion,preview)=>{
    const t=time*motion;
    plume.forEach((sprite,i)=>{
      const age=(t*.16+i/12)%1;
      const diameter=1.8+age*9;
      sprite.position.set(.5+Math.sin(i+age*3)*age*1.8,6.91+age*9,-9.73-14*age*age);
      sprite.scale.set(diameter,diameter*.9,1);
      sprite.material.opacity=.79*(1-age*age)*smooth(age,0,.11);
      sprite.material.rotation=i+t*.21;
    });
    ship.rotation.z=-.055+Math.sin(t*.64)*.009;
    launch.rotation.set(.026*Math.cos(t*2),preview?-.54:1.88,.035*Math.sin(t*1.34));
    launch.position.set((preview?-21.9:-17)+Math.sin(t*.4),.06*Math.cos(t*1.6),shipZ+(preview?5:-35)+Math.sin(t*.24)*2.9);
    beacon.scale.y=.24+Math.sin(t*4)*.08;
    backup.pose({kind:'idle',time,motion});
    bowFoam.position.y=Math.sin(t*3.4)*.075;
    lookout.pose({kind:'signal',time,motion});
  };
}

// Build the edge as three nested extrusions, with deep blue at the waterline.
export function createInlet({scene,mesh,oval,disc,m,geo}){
  const title=new THREE.Group();scene.add(title);
  const contour=new THREE.Shape();
  contour.moveTo(-8,-8);
  for(const [x,z] of [[-6,1],[-5.3,2.2],[-1.5,2.8],[.5,2.24],[3.2,2.84],[5.8,2.33],[7,1.65],[8.5,.4],[8.3,-.38],[10,-1.22],[11.25,-6],[9,-8],[2,-8.7]]){
    contour.lineTo(x,z);
  }
  contour.closePath();
  const floe=new THREE.ExtrudeGeometry(contour,{depth:.84,bevelThickness:.09,bevelSize:.1,bevelSegments:2}).rotateX(Math.PI/2);
  mesh(floe,m.side,title,0,-.04,0,1.06,.9,1.07);
  mesh(floe,m.ice,title,0,.164,0,1.03,.36,1.03);
  mesh(floe,m.snow,title,0,.277,0,1,.19,1);
  for(let i=0;i<32;i++){
    const u=Math.sin(i*7.1),v=Math.cos(i*2.8),r=.05+.23*Math.abs(Math.sin(i*43));
    const pos=i<13?[3.37+u*1.18,v*1.3]:[-1.6+u*4.7,1.78+v*.41];
    mesh(geo.crystal,i%3===0?m.ice:m.snow,title,pos[0],.31,pos[1],r,r*.54,r*.84,true);
  }
  const slicks=[];
  for(const [x,z,rx,rz] of [[-7.4,6.4,5.2,2.7],[-5.2,8.6,5,1.66],[-8.1,3.76,2.03,.94],[-9.3,2.5,.5,.25],[-4,3.45,.45,.2],[-3,3.9,.56,.33],[1,8.9,3.63,1.75]]){
    const patch=disc(m.slick,title,x,-.12+slicks.length*.002,z,rx,rz);patch.userData={rx,rz};
    patch.rotation.z=.29*Math.sin(x);slicks.push(patch);
  }
  for(let i=0;i<46;i++){
    const x=(i%2?1:-1)*(5+Math.abs(Math.sin(i*13.2))*30),z=11+Math.sin(i*6.83)*6;
    const w=.29+(i%4)*.18;
    mesh(geo.crystal,m.ice,title,x,-.09,z,w,.21,w*.93);
    mesh(geo.crystal,m.snow,title,x,.018,z,w*.84,.16,w*.76);
  }
  // A scalloped shelf behind the stranded tanker. One mesh carries
  // the blue firn, dark creases, lip and snow cap.
  const verts=[],clrs=[],ids=[];
  const tint=new THREE.Color(),dark=new THREE.Color('#184875');
  const shelf=[
    [0,.3,'#12538a'],[.18,1.3,'#438bb3'],[.69,.35,'#77c9e6'],[.8,.36,'#cce6e8'],
    [.84,.11,'#aac6e4'],[.9,0,'#fbfffe'],[1,.4,'#fffffe'],[1.08,2,'#fafcff'],[1.02,9,'#b6daef']
  ];
  for(let i=0;i<250;i++){
    const x=(i-125)*.34,z=38+Math.sin(x*.37)*2.34+Math.sin(i*1.59)*.34;
    const h=4.9+Math.sin(x*.77)*.6+Math.sin(x*.28)*1.3+.24*Math.cos(x*2.46);
    const cleft=smooth(Math.sin(x*.76+1.3*Math.cos(x*.5)),.51,1);
    const crack=smooth(Math.cos(x*2.1+.08*Math.sin(4*x)),.62,.98);
    for(const [j,[v,offset,c]] of shelf.entries()){
      const id=verts.length/3;
      verts.push(x,h*v*(1-.85*cleft)-.42,z+offset+cleft*2+crack*.69);
      tint.set(c).lerp(dark,crack*(v<.88?.72:.09)).multiplyScalar(.92+.07*Math.cos(x*2.42+v*.45));
      clrs.push(tint.r,tint.g,tint.b);
      if(!i||!j)continue;
      const prev=id-shelf.length;
      ids.push(prev-1,prev,id-1,id-1,prev,id);
    }
  }
  const coast=new THREE.BufferGeometry();
  coast.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  coast.setAttribute('color',new THREE.Float32BufferAttribute(clrs,3));
  coast.setIndex(ids);coast.computeVertexNormals();
  mesh(coast,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide}),title);
  for(let i=0;i<6;i++){
    const x=-1.81+i*.73,z=-1.66+Math.sin(i*.96)*.22;
    oval(m.ice,title,x,.286,z,.24,.049,.065).rotation.y=-.3;
  }
  disc(m.contact,title,-2.19,.312,-.48,.72,.47);
  return (preview,origin,time,motion)=>{
    title.visible=preview;
    if(!preview)return;
    title.position.z=origin;
    slicks.forEach((patch,i)=>{
      const growth=.9+.1*Math.sin(i+time*.49)*motion;
      patch.scale.set(patch.userData.rx*growth,patch.userData.rz*growth,1);
    });
  };
}


// One dynamic surface for the whole flock. Separate wingbeats settle into
// an occasional glide, with the dark primary feathers trailing each turn.
export function createFlock(scene){
  const birds=[[0,0,0,1],[-2.3,.5,1.8,.81],[2.35,.83,2.4,.94],[-4.2,.32,4.4,.9],[4.1,.26,5.6,.83]];
  const geometry=new THREE.BufferGeometry();
  const vertices=new THREE.BufferAttribute(new Float32Array(birds.length*24*3),3).setUsage(THREE.DynamicDrawUsage);
  const tones=['#253f53','#54697a','#fffaf0','#c0d8df'].map(hex=>new THREE.Color(hex));
  const colors=[];
  for(const bird of birds)for(let side=0;side<2;side++){
    for(const index of [0,3,2,2,3,1,1,3,0,0,2,1])colors.push(...tones[index].toArray());
  }
  geometry.setAttribute('position',vertices);
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const flock=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
  flock.frustumCulled=false;
  scene.add(flock);
  return (enabled,time,title,originZ)=>{
    flock.visible=enabled;
    if(!enabled)return;
    const arc=time*.18;
    flock.position.set((title?4:0)+Math.sin(arc)*(title?6:17),title?3.2:7.4,originZ+(title?23:42)+4*Math.cos(arc));
    flock.rotation.y=-.85*Math.cos(arc);
    let n=0;
    for(let i=0;i<birds.length;i++){
      const [x,y,z,size]=birds[i];
      const beat=time*(4.6+i*.1)+i*1.86;
      const pitch=.15+(.14+.34*Math.max(0,Math.sin(time*.91+i)))*Math.sin(beat);
      const h=y+.25*Math.sin(time*.93+i*2.1);
      for(const side of [-1,1]){
        const wing=side*size;
        const mid=x+wing*.53*Math.cos(pitch),rise=h+Math.sin(pitch+.14)*size*.53;
        vertices.setXYZ(n++,x,h,z-.31*size);
        vertices.setXYZ(n++,mid,rise,z-.11*size);
        vertices.setXYZ(n++,x+wing*.075,h+.065*size,z+.04*size);
        vertices.setXYZ(n++,x+wing*.075,h+.065*size,z+.04*size);
        vertices.setXYZ(n++,mid,rise,z-.11*size);
        vertices.setXYZ(n++,mid,rise,z+.085*size);
        vertices.setXYZ(n++,mid,rise,z+.085*size);
        vertices.setXYZ(n++,mid,rise,z-.11*size);
        vertices.setXYZ(n++,x+wing*.96*Math.cos(pitch),rise+Math.sin(pitch-.19)*.44*size,z+.25*size);
        vertices.setXYZ(n++,x,h,z-.31*size);
        vertices.setXYZ(n++,x+wing*.085,h+.064*size,z+.04*size);
        vertices.setXYZ(n++,x,h-.03*size,z+.38*size);
      }
    }
    vertices.needsUpdate=true;
  };
}

// The skyline follows the player, while the nearby cliffs are fixed to the
// map. The separate distances give the channel a strong depth cue on turns.
export function createRange(scene){
  const colors=[],positions=[],faces=[];
  const count=512,levels=27;
  const peak=new THREE.Color('#fffbf1'),stone=new THREE.Color('#6695c3');
  const haze=new THREE.Color('#c4e6f4'),glacier=new THREE.Color('#5f9abb'),blue=new THREE.Color('#294981');
  const tint=new THREE.Color();
  const TAU=2*Math.PI;
  const ridges=(a,n,off)=>Math.abs(Math.cos(a*n+off));
  for(let j=0;j<=levels;j++)for(let i=0;i<count;i++){
    const a=i*TAU/count;
    const f=j/levels;
    const at=a+.021*Math.sin(11.*a+6*f)+.006*Math.sin(52*a-13*f);
    const summit=1.-ridges(at,5,1.36);
    const knife=1.-ridges(at,13,.6);
    const rock=(.18+.70*knife+.12*Math.cos(at*86));
    const spur=1.-ridges(at,37,f*2.4+Math.sin(a*19+f));
    const height=9+summit*17+rock*8+Math.sin(a*6+.8)*4.7;
    const h=height*Math.pow(f,1.5)-3+spur*f*2.4+f*Math.sin(a*136+f*9)*1.3;
    const r=81+f*61+Math.cos(at*11+f*1.5)*12-7.3*spur;
    positions.push(r*Math.sin(a),h,r*Math.cos(a));
    const shade=(1.-Math.cos(16*at+f*3.))*.5;
    tint.copy(glacier).lerp(stone,f).lerp(blue,.74*(1.-rock));
    const dust=f+.11*Math.cos(33*at+f*7)+.17*spur-.11*shade;
    tint.lerp(peak,smooth(dust,.51,.82));
    tint.lerp(haze,.64-.58*smooth(h,-5,28)).multiplyScalar(1.-.44*shade);
    colors.push(tint.r,tint.g,tint.b);
    if(j===0)continue;
    const v=j*count+i,u=j*count+(i+1)%count;
    faces.push(v-count,v,u-count,u-count,v,u);
  }
  const base=new THREE.BufferGeometry();
  base.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  base.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  base.setIndex(faces);base.computeVertexNormals();
  const mountain=new THREE.Mesh(base,new THREE.MeshStandardMaterial({
    side:THREE.DoubleSide,fog:false,roughness:.92,vertexColors:true,flatShading:true,
  }));
  scene.add(mountain);
  return (enabled,z,storm)=>{
    mountain.visible=enabled;
    mountain.position.z=z;
    const mist=.96*smooth(storm,.36,.91);
    mountain.material.color.setRGB(1.-mist,1.-mist,1.-mist);
    mountain.material.emissive.copy(scene.fog.color).multiplyScalar(mist);
  };
}
