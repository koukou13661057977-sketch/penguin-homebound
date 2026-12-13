import * as THREE from './vendor/three.module.js';

const {smoothstep:smooth}=THREE.MathUtils;

// Use the map's flat water plane for every hazard. Only the light travels
// across it, so neither the fish nor the clipped slicks can go under a wave.
export function oceanLight(material){
  const clock={value:0};
  material.onBeforeCompile=shader=>{
    shader.uniforms.seaClock=clock;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 seaPosition;')
      .replace('#include <project_vertex>','#include <project_vertex>\n seaPosition = (modelMatrix * vec4(transformed,1.)).xyz;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec3 seaPosition; uniform float seaClock;')
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 p=seaPosition.xz;
        float wave=sin(p.x*.71+p.y*1.59+seaClock*.62)+sin(p.x*.34-p.y*.81+seaClock*.83);
        float wind=sin(p.y*3.86+p.x*.33+seaClock*1.21+wave*.96);
        float glitter=sin(p.y*9.85+p.x*.54+seaClock*1.48+wave*1.75);
        float sky=1.-clamp(normalize(cameraPosition-seaPosition).y,0.,1.);
        float d=1.-smoothstep(9.,43.,length(cameraPosition-seaPosition)*.5);
        diffuseColor.rgb*=.81+.13*wave+.12*wind*d;
        diffuseColor.rgb+=vec3(.05,.17,.21)*sky*sky;
        diffuseColor.rgb+=vec3(.57,.81,.78)*smoothstep(1.7,1.99,wind+glitter)*d*max(0.,wave);`);
  };
  material.customProgramCacheKey=()=> 'sea-v2';
  return clock;
}

// A quiet, camera-sized skydome. Fog and the sky meet at the horizon.
// Homecoming uses the orthographic camera; its curtain rises behind the nest.
export function createSky(scene){
  const uniforms={polarTime:{value:0},night:{value:0},horizon:{value:new THREE.Color()},screenAspect:{value:1},pitch:{value:0}};
  const sky=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    uniforms,depthWrite:false,transparent:true,
    vertexShader:`
      varying vec2 screen;
      void main(){
        screen=uv;
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
      varying vec2 screen;
      uniform float polarTime,night,screenAspect,pitch;
      uniform vec3 horizon;
      float hash21(vec2 p){
        vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      vec3 veil(vec2 p,float t,vec3 tint,float a){
        float fold=sin(5.*p.x+t+.24*sin(17.*p.x+t));
        float height=p.y-a-.065*fold-.028*sin(9.*p.x-t)-.055*cos(1.8*p.x+t);
        float ray=.7+.2*sin(77.*p.x+t*4.+3.*fold)+.1*sin(221.*p.x-t*2.);
        float broad=smoothstep(-.048,.05,height)*exp(-7.*max(0.,height))*ray;
        float edge=exp(-62.*abs(height))*smoothstep(-.04,.003,height);
        return mix(tint,vec3(.32,.13,.64),smoothstep(.01,.20,height))*(broad+edge*.38);
      }
      void main(){
        vec2 p=vec2((screen.x-.5)*screenAspect,screen.y);
        float x=p.x;
        float y=screen.y+pitch;
        float cloud=.013*sin(8.*x)+.026*sin(6.2*x+polarTime*.10);
        float band=smoothstep(.66,.7,y+cloud)*(1.-smoothstep(.7,.78,y+cloud));
        vec3 day=mix(horizon,vec3(.099,.462,.68),smoothstep(.45,1.,y));
        day+=vec3(.08,.06,.035)*band;
        vec2 sun=vec2(x-.45,y-.78);
        day+=vec3(.48,.32,.125)*exp(-4.6*length(sun));
        day+=vec3(.9,.7,.53)*(1.-smoothstep(.028,.033,length(sun)));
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
  return (enabled,time,dark,color,aspect,pitch)=>{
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
  const hull=new THREE.Shape();
  hull.moveTo(-1.8,-3.5);hull.lineTo(-1.8,2.2);hull.quadraticCurveTo(-1.6,4.5,0,5.18);
  hull.quadraticCurveTo(1.6,4.5,1.8,2.2);hull.lineTo(1.8,-3.5);hull.closePath();
  const shell=new THREE.ExtrudeGeometry(hull,{depth:1.04,bevelSize:.15,bevelThickness:.12,bevelSegments:2}).rotateX(Math.PI/2);
  mesh(shell,m.orange,launch,0,.84,0);
  box(m.navy,launch,0,.97,-.18,3.5,.11,6.34);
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
  const lookout=worker(launch,.45,2.37,2,4);lookout.root.position.y=1;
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
    launch.rotation.set(.026*Math.cos(t*2),preview?-.73:1.25,.035*Math.sin(t*1.34));
    launch.position.set(-21.9+Math.sin(t*.4),.06*Math.cos(t*1.6),shipZ+5+Math.sin(t*.24)*2.9);
    beacon.scale.y=.24+Math.sin(t*4)*.08;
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
  for(let i=0;i<30;i++){
    const x=i*2.69-36,z=46+Math.cos(i*2.65)*9;
    const h=1.5+(1.3+Math.sin(i*.71))*Math.abs(Math.sin(i*3.65))*2.26;
    const rock=mesh(geo.rock,m.side,title,x,.2,z,4,h,4);
    const cap=mesh(geo.rock,m.ice,title,x+.6,h*.39,z,3,h*.67,3);
    const snow=mesh(geo.rock,m.snow,title,x+.7,h*.82,z,2.1,h*.37,2.1);
    rock.rotation.y=cap.rotation.y=snow.rotation.y=i*.62;
    rock.rotation.z=cap.rotation.z=snow.rotation.z=.24*Math.sin(i);
  }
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
