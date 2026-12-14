import * as T from './vendor/three.module.js';

const {smoothstep:s,lerp:mix,clamp}=T.MathUtils,PI=Math.PI;
const random=i=>T.MathUtils.euclideanModulo(Math.sin(i*17.17+.57)*43758.545,1);
const hop=x=>Math.sin(PI*clamp(x,0,1));
const snow=(x,z)=>{
  const bank=Math.min(12,Math.max(-z-2,0)),edge=Math.min(13,Math.max(Math.abs(x)-5,0));
  return .009*bank*bank+.021*edge*edge+.19*s(-z,1,8)*Math.sin(x*.51+z*.44)+.09*s(-z,2,15)*Math.cos(x*1.9+z*.51);
};
// The curves are mirror images on the snow. Arc-length samples keep the
// crowd evenly spaced on both the tight upper turn and the straight descent.
function track(side){
  const points=[];
  for(let k=0;k<=96;k++){
    const a=k*PI/96,x=side*(.36+11.2*Math.sin(a)**3);
    const z=-4.7-.79*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a));
    points.push(new T.Vector3(x,snow(x,z),z));
  }
  return new T.CatmullRomCurve3(points);
}
function landscape(scene,clock,light){
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{clock,light,ratio:{value:1},altitude:{value:0}},depthWrite:false,depthTest:false,
    vertexShader:`varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader:`
    varying vec2 v;
    uniform float ratio,clock,light,altitude;
    float ridge(float p){
      return .5*abs(sin(7.*p+.8))+.2*sin(21.*p)+.115*sin(43.*p+.62)+.06*sin(87.*p)+.024*sin(159.*p);
    }
    void main(){
      float x=(v.x-.5)*ratio;
      float y=v.y+altitude;
      vec3 apricot=mix(vec3(.48,.39,.74),vec3(.99,.35,.13),light);
      vec3 sky=mix(apricot,vec3(.063,.104,.34),smoothstep(.52,1.01,y));
      float cloud=y+sin(x*8.+clock*.13)*.019+.004*sin(45.*x);
      sky+=vec3(.26,.12,.12)*smoothstep(.81,.845,cloud)*(1.-smoothstep(.845,.88,cloud));
      vec2 p=vec2(x-min(.24,.26*ratio),y-.63-.072*light);
      float d=length(p);
      float phi=atan(p.y,p.x);
      float shafts=.26*pow(abs(sin(phi*6.)),14.)+.1*pow(abs(sin(phi*13.+1.)),20.);
      sky+=vec3(1.,.69,.31)*(exp(-d*6.)*.92+shafts*exp(-d*3.))*light;
      sky+=vec3(1.,1.,.72)*(1.-smoothstep(.052,.054,d))*light;
      for(int i=0;i<3;i++){
        float n=float(i);
        float q=x*(1.4+.4*n)+n*2.;
        float high=.5-.046*n+ridge(q)*.147+min(.13,abs(x)*.32);
        float ice=smoothstep(-.045,.04,y-high+ridge(q+y*.27)*.074);
        vec3 shade=mix(vec3(.14,.18,.42),vec3(.61,.43,.6),.8-n*.3);
        vec3 peak=mix(shade,vec3(1.,.83,.76),ice);
        peak+=vec3(.42,.19,.12)*light*exp(-abs(x)*5.);
        sky=mix(sky,peak,1.-smoothstep(high-.001,high+.001,y));
      }
      gl_FragColor=vec4(sky,1.);
      #include <colorspace_fragment>
    }`
  }));
  sky.frustumCulled=false;sky.renderOrder=-20;scene.add(sky);
  const ground=new T.PlaneGeometry(76,62,160,146).rotateX(-PI/2).translate(0,0,-4);
  const pos=ground.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setY(i,snow(pos.getX(i),pos.getZ(i)));
  ground.computeVertexNormals();
  const mat=new T.ShaderMaterial({
    uniforms:{clock,light},
    vertexShader:`varying vec3 v,n;void main(){v=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 v,n;uniform float clock,light;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.545);}
    void main(){
      vec2 q=v.xz;
      float bank=smoothstep(-1.,.2,dot(n,normalize(vec3(-.46,.6,-.81))));
      float frost=hash(floor(q*65.));
      float drift=sin(q.y*2.7+.7*sin(q.x*1.8+q.y*.45))+.4*sin(q.y*5.7+q.x*.3);
      float shine=exp(-.09*abs(q.x+.6))*light;
      vec3 c=mix(vec3(.135,.235,.55),vec3(.58,.68,.94),bank);
      c=mix(c,vec3(1.,.59,.32),.45*light+.08*drift*light);
      float sunset=smoothstep(-3.,14.,-q.y)*light;
      c+=vec3(.22,.15,.12)*shine+drift*.027+frost*.04;
      c=mix(c,vec3(1.,.72,.45),sunset*.45);
      float tint=smoothstep(.4,1.,length(vec2(q.x*.057,(q.y+3.)*.058)));
      c=mix(c,vec3(.16,.21,.49)+drift*.042+.15*bank,.58*tint);
      c+=.12*exp(-.7*abs(q.x-2.-.08*q.y))*sunset;
      c+=step(.984,frost)*pow(max(0.,sin(v.x*4.+clock*3.+v.z*1.8)),12.)*.36;
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  });
  scene.add(new T.Mesh(ground,mat));
  return (aspect,angle)=>{
    sky.material.uniforms.ratio.value=aspect;
    sky.material.uniforms.altitude.value=angle;
  };
}

// Several different pieces share a single instance buffer for the distant birds.
function makeColony(scene,paths){
  const count=56,part=new T.Object3D(),root=new T.Object3D();
  const mesh=new T.InstancedMesh(new T.SphereGeometry(1,10,7),new T.MeshStandardMaterial({roughness:.83}),count*9);
  mesh.frustumCulled=false;scene.add(mesh);
  const paints=['#182943','#f5f1db','#16263c','#ed7632','#172539','#172539','#ffa13c','#ef882e','#e5ecee'].map(c=>new T.Color(c));
  for(let i=0;i<count*9;i++)mesh.setColorAt(i,paints[i%9]);
  const tangent=new T.Vector3(),pt=new T.Vector3();
  const tracks=paths.map(path=>{
    const steps=176,coords=[],cols=[],index=[];
    for(let i=0;i<=steps;i++){
      path.getPointAt(i/steps,pt);path.getTangentAt(i/steps,tangent);
      for(let j=0;j<7;j++){
        const delta=(j-3)*.29,x=pt.x+tangent.z*delta,z=pt.z-tangent.x*delta;
        coords.push(x,snow(x,z)+.039+.056*(Math.abs(j-3)===2?1:0),z);
        cols.push(...new T.Color(['#ffebd1','#fff9ce','#ffb871','#ef9258','#ffbc83','#fff7ce','#ffebd3'][j]).toArray());
        const k=i*7+j;
        if(i&&j)index.push(k-8,k-1,k,k-8,k,k-7);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.setIndex(index);
    const track=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false,toneMapped:false}));
    scene.add(track);return track;
  });
  let n=0;
  function piece(x,y,z,sx,sy,sz,angle=0){
    part.position.set(x,y,z);part.rotation.set(0,0,angle);part.scale.set(sx,sy,sz);part.updateMatrix();
    part.matrix.premultiply(root.matrix);mesh.setMatrixAt(n++,part.matrix);
  }
  return (time,quality)=>{
    const perSide=quality==='low'?15:28;
    const progress=s(time,7.82,10.5),depart=s(time,10.96,11.8);
    n=0;
    for(const [side,curve] of paths.entries()){
      tracks[side].geometry.setDrawRange(0,36*Math.floor(176*progress));
      tracks[side].material.opacity=.96*(1-depart);
      for(let i=0;i<perSide;i++){
        const u=.986*progress-.976*i/perSide;
        if(progress<.002||u<.003)continue;
        curve.getPointAt(u,pt);curve.getTangentAt(u,tangent);
        const seed=i+side*31,wobble=Math.sin(time*5+seed*.78),phase=time*7+seed;
        const x=pt.x+.14*wobble+(side?1:-1)*depart*(1.3+7*s(u,.35,1)),
          z=pt.z+.16*Math.sin(phase)-depart*6*s(u,.25,.9);
        const size=(.42+.11*random(seed))*s(u,0,.035)*s(time,7.9+i*.021,8.42+i*.021)*(1-depart*s(u,.36,.73));
        root.position.set(x,snow(x,z)+size*(.11+.24*Math.abs(wobble)),z);
        root.rotation.set(.27+.12*wobble,Math.atan2(tangent.x,tangent.z),Math.sin(phase)*.13,'YXZ');
        root.scale.setScalar(size);root.updateMatrix();
        piece(0,.79,0,.58,.79,.54);piece(0,.78,.21,.51,.68,.42);
        piece(0,1.58,.07,.47,.47,.45);piece(0,1.53,.53,.14,.095,.21);
        const spread=1.22+Math.sin(phase)*.6;
        piece(-.69,1,.04,.11,.55,.17,-spread);piece(.69,1,.04,.11,.55,.17,spread);
        piece(-.22,.08,.14,.18,.085,.31);piece(.22,.08,.14,.18,.085,.31);piece(0,1.89,.14,.46,.095,.29);
      }
    }
    mesh.count=n;mesh.instanceMatrix.needsUpdate=true;
  };
}

// Both the gently falling crystals and the near-lens spray run on the
// shot clock. Scrubbing, frame drops and a change of orientation are safe.
function powder(scene,clock){
  const coords=[];
  for(let i=0;i<640;i++)coords.push(random(i+100),random(i+800),random(i+1500));
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  const mat=new T.ShaderMaterial({
    uniforms:{clock,ratio:{value:1},height:{value:1}},
    transparent:true,depthTest:false,depthWrite:false,
    vertexShader:`uniform float clock,ratio,height; varying float alpha;
    void main(){
      vec3 seed=position;
      float t=clock*.16;
      vec2 p=2.*(fract(seed.xy+vec2(t*.24+.06*sin(seed.z*36.+t*3.),-t*(.25+.48*seed.z)))-.5);
      float radius=height*(.001+.006*pow(seed.z,4.));
      alpha=.18+.42*seed.z;
      if(seed.z<.55){
        float age=(clock-11.63-seed.y*.67)*1.44;
        alpha=smoothstep(0.,.14,age)*(1.-smoothstep(.48,1.,age));
        p.x=(seed.x-.5)*age*6./ratio;
        p.y=-.68+age*(2.+seed.z*5.)-1.8*age*age;
        radius=height*(.005+.16*seed.z*seed.z)*max(.01,age);
      }
      gl_Position=vec4(p,0.,1.);
      gl_PointSize=max(radius,1.);
    }`,
    fragmentShader:`varying float alpha; void main(){
      float r=length(gl_PointCoord-.5);
      gl_FragColor=vec4(1.,.995,.97,alpha*(1.-smoothstep(.12,.49,r)));
    }`
  });
  const spray=new T.Points(g,mat);
  spray.frustumCulled=false;spray.renderOrder=300;scene.add(spray);
  const wipe=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{clock},transparent:true,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=vec4(q,0.,1.);}',
    fragmentShader:`varying vec2 q;uniform float clock;
      void main(){
        float d=length(q+vec2(0.,.43))*.066;
        float veil=smoothstep(12.22+d,12.43+d,clock)*(1.-smoothstep(12.58,12.99+d,clock));
        gl_FragColor=vec4(1.,.982,.956,veil);
      }`
  }));
  wipe.frustumCulled=false;wipe.renderOrder=301;scene.add(wipe);
  return (aspect,renderer)=>{mat.uniforms.ratio.value=aspect;mat.uniforms.height.value=renderer.domElement.height;};
}

export function createReunion(penguin){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1,.06,215);
  const clock={value:0},light={value:0};
  const sky=landscape(scene,clock,light);
  const march=makeColony(scene,[-1,1].map(track)),spray=powder(scene,clock);
  const rim=new T.DirectionalLight(0xffc681,3.8),fill=new T.DirectionalLight(0xffedde,1.95);
  fill.position.set(4,7,6);rim.position.set(-4,4,-6);
  scene.add(new T.HemisphereLight(0xfff0ed,0xc5d7ff,1.95),fill,rim);
  const unit=new T.PlaneGeometry(2,2).rotateX(-PI/2);
  const family=[{scale:1.14},{scale:.9,species:'adelie'},{scale:.88,species:'chinstrap'},
                {scale:.69,chick:true},{scale:.74,chick:true}].map(opts=>{
    const bird=penguin({...opts,quality:'medium'});
    const shadow=new T.Mesh(unit,new T.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:{light,fade:{value:1}},
      vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 q; uniform float light,fade;void main(){
        vec2 local=vec2(q.x*1.22,(q.y-.55)*3.);
        float contact=exp(-dot(local,local)*2.)*.7;
        float penumbra=(1.-smoothstep(.1,1.,length(q)))*(.19+.21*light);
        gl_FragColor=vec4(.18,.16,.37,(contact+penumbra)*fade);
      }`
    }));
    shadow.scale.set(opts.scale*1.18,1,opts.scale*1.84);
    scene.add(bird.root,shadow);
    return {...bird,shadow,size:opts.scale};
  });
  const tail=new T.Group();
  for(const sign of [-1,1]){
    const tip=new T.Mesh(new T.SphereGeometry(1,12,8),new T.MeshStandardMaterial({color:0x31aeca}));
    tip.position.set(sign*.09,0,.05);tip.scale.set(.082,.042,.18);tip.rotation.y=sign*.64;tail.add(tip);
  }
  scene.add(tail);
  function draw(renderer,state,time,aspect,quality){
    clock.value=time;
    const sunrise=light.value=s(time,8.3,10.6);
    rim.intensity=1.8+sunrise*3;
    const wide=s(time,6.35,8.39),up=s(time,8.62,10.28)*(1-s(time,10.93,11.97));
    const finale=time>=12.56;
    const rush=finale?0:s(time,11.38,12.6);
    const height=mix(Math.max(1.34,1.22/aspect),Math.max(2.89,4.5/aspect),wide);
    const half=height*(Math.max(14.45,13.36/aspect)/height)**up;
    const elevation=.022+up*1.341+(1-wide)*.045-.021*rush;
    const distance=half/Math.tan(camera.fov*PI/360);
    const targetX=.97*(1-wide)-.28*Math.sin(wide*PI);
    const targetY=mix(1.27,1.55,wide)*(1-up)+.1*up-.47*rush;
    const targetZ=mix(1.38,0,wide)-2.96*up;
    camera.position.set(targetX,targetY+Math.sin(elevation)*distance,targetZ+Math.cos(elevation)*distance);
    camera.aspect=aspect;camera.updateProjectionMatrix();camera.lookAt(targetX,targetY,targetZ);
    sky(aspect,.032+elevation*.74);spray(aspect,renderer);
    march(time,quality);
    family[0].setSpecies(state.species);
    family[0].setOilOpacity(Math.min(.995,((state.oil||0)/85)**.7));
    family.forEach((bird,i)=>{
      const {root,torso,shadow,size}=bird;
      bird.setQuality(quality==='low'?'low':i===1||i===2?'medium':quality);
      const side=i%2?-1:1,small=i>=3,friend=i===1||i===2;
      const beat=time-i*.073,step=beat*15.4,wave=Math.sin(beat*6);
      const present=s(time,6.26+(i-1)*.61,6.88+(i-1)*.61);
      const join=s(time,6.43+(i-1)*.58,8.62+(i-1)*.56);
      const look=s(time,6.32+(i-3)*.61,6.92+(i-3)*.61)*(1-s(time,7.86,8.83));
      const joy=hop((beat-12.65)/.51)+.56*hop((beat-13.21)/.54);
      const running=friend?hop(join):0;
      const jump=(.24+.21*small)*joy+running*Math.abs(Math.sin(step))*.31;
      const salute=hop((time-6.62-(i-1)*.58)/.91);
      const celebrate=hop((time-8.4-i*.052)/1.56)+joy;
      const slide=i===4?rush:0;
      const dive=i===4&&!finale?s(time,11.25,11.89):0;
      let x=0,z=-.51,yaw=-.32*(1-wide)+.053*wave,spread=.32+.09*wave+.93*celebrate;
      if(friend){
        x=side*mix(4.64,2.31,join)+.11*running*Math.sin(step);
        z=mix(-7.62,.02,join);
        yaw=-side*(.38+.06*wave);
        spread+=.58*running;
      }else if(small){
        x=side*1.02*(1-slide)+.07*Math.sin(slide*PI);
        z=mix(1.18,distance-2.96-Math.max(0,1/aspect-1)*.88,slide);
        yaw=side*(2.33*look-.12+.075*wave)*(1-slide);
        spread+=.42*look+.9*dive;
      }
      const base=snow(x,z);
      const y=base+jump+(friend?-.8*(1-present):0)+.34*dive;
      root.position.set(x,y,z);root.rotation.y=yaw;
      root.visible=!friend||present>.01;
      torso.rotation.x=.18*running-.12*celebrate+.066*wave-.61*up+1.06*dive-.62*slide**4;
      torso.rotation.z=side*(.058*wave+.14*look)+.2*running*Math.cos(step);
      if(i===4)torso.rotation.x-=.22*(1-s(time,6.26,6.52));
      bird.left.rotation.z=-spread-(friend&&side===-1?.94*salute:0);
      bird.right.rotation.z=spread+(friend&&side===1?.94*salute:0);
      bird.feet.forEach((foot,k)=>foot.rotation.x=.49*running*Math.sin(step+k*PI)+.54*dive);
      bird.blink(hop((beat-7.03)/.13)+hop((beat-11.37)/.14)+hop((beat-13.32)/.115));
      bird.setBillOpen(.27+.67*celebrate+.52*look+.7*dive+(i===4?1-s(time,6.26,6.53):0));
      shadow.position.set(x,base+.019,z+1.01*size);
      shadow.material.uniforms.fade.value=(friend?present:1)*(1-.52*jump);
    });
    tail.visible=time<6.54;
    if(tail.visible){
      family[4].billTip(tail.position);
      tail.rotation.z=Math.sin(time*43)*.94;tail.scale.setScalar(1-s(time,6.3,6.54));
    }
    renderer.render(scene,camera);
  }
  function dispose(release){
    scene.traverse(o=>{release(o.geometry);release(o.material);if(o.isInstancedMesh)o.dispose();});
  }
  return {draw,dispose};
}
