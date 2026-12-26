import * as THREE from './vendor/three.module.js';

// The profiles describe height, half-width, half-depth and forward offset.
// Body, neck and head share one surface, with the markings following its curvature.
const speciesModels = {
  gentoo: {
    profile: [[.13,.002,.002,0],[.25,.38,.35,-.06],[.52,.66,.57,-.05],[.88,.79,.66,-.02],[1.17,.80,.67,0],[1.45,.72,.62,.02],[1.7,.59,.53,.04],[1.9,.49,.45,.08],[2.04,.49,.46,.10],[2.22,.59,.52,.11],[2.42,.60,.53,.10],[2.59,.49,.45,.08],[2.73,.29,.29,.07],[2.80,.002,.002,.06]],
    coat:'#182932', shoulder:'#334750', belly:'#f5efe2', eyeY:2.398, eyeAngle:.93, iris:'#643a2c', eyeSize:.082,
    bill:[2.252,.565,.55,.155,.11,'#dc542b','#9a3020','#ff9c56'],
    flipper:[.70,1.735,1.42,.34,.135], foot:[.325,1.06,'#e69548','#95674e'], tail:1.24,
    bellyMark:[1.035,.865,1.4],
  },
  adelie: {
    profile: [[.12,.002,.002,0],[.24,.40,.36,-.06],[.46,.66,.57,-.05],[.76,.78,.65,-.025],[1.06,.79,.65,0],[1.34,.71,.61,.018],[1.55,.56,.53,.03],[1.71,.48,.46,.06],[1.83,.50,.48,.075],[2.01,.58,.51,.09],[2.18,.57,.50,.077],[2.34,.42,.40,.06],[2.46,.22,.23,.052],[2.50,.002,.002,.04]],
    coat:'#17242e', shoulder:'#344654', belly:'#f5f1e8', eyeY:2.177, eyeAngle:.85, iris:'#4a3228', eyeSize:.085,
    bill:[2.017,.517,.33,.132,.093,'#31383e','#22272b','#6e6760'],
    flipper:[.695,1.565,1.24,.292,.129], foot:[.313,.94,'#d49184','#635056'], tail:.93,
    bellyMark:[.939,.77,1.45],
  },
  chinstrap: {
    profile: [[.12,.002,.002,0],[.23,.34,.32,-.055],[.45,.54,.49,-.05],[.74,.66,.56,-.022],[1.04,.68,.58,0],[1.33,.64,.55,.018],[1.58,.54,.48,.047],[1.79,.43,.405,.075],[1.94,.435,.42,.107],[2.10,.50,.46,.13],[2.27,.525,.465,.12],[2.43,.46,.42,.105],[2.57,.29,.29,.083],[2.64,.002,.002,.062]],
    coat:'#1d303b', shoulder:'#3a4f59', belly:'#fbf5e7', eyeY:2.298, eyeAngle:.93, iris:'#733e32', eyeSize:.077,
    bill:[2.142,.515,.41,.13,.085,'#242d35','#16212a','#626d70'],
    flipper:[.591,1.633,1.39,.277,.104], foot:[.279,.90,'#ce9188','#53424a'], tail:1.12,
    bellyMark:[.981,.82,1.44],
  },
  chick: {
    profile: [[.13,.002,.002,0],[.25,.40,.37,-.06],[.50,.61,.54,-.035],[.86,.72,.60,0],[1.18,.71,.59,.02],[1.47,.61,.53,.04],[1.67,.54,.49,.075],[1.82,.56,.51,.107],[2.04,.62,.55,.117],[2.24,.56,.51,.104],[2.41,.36,.37,.077],[2.50,.002,.002,.062]],
    coat:'#728699', shoulder:'#9badb7', belly:'#ece9df', eyeY:2.132, eyeAngle:.69, iris:'#53372e', eyeSize:.116,
    bill:[1.981,.60,.27,.134,.086,'#313741','#231f2a','#656974'],
    flipper:[.62,1.47,.97,.26,.145], foot:[.29,.73,'#786669','#4b4247'], tail:.65,
    bellyMark:[.97,.79,1.38],
  },
  // 5 additional real Antarctic & coastal penguin species for 3v3 Hero Roster:
  emperor: {
    profile: [[.14,.002,.002,0],[.28,.43,.39,-.06],[.58,.74,.64,-.05],[.98,.88,.74,-.02],[1.32,.88,.74,0],[1.66,.78,.68,.02],[1.96,.64,.57,.04],[2.20,.53,.48,.075],[2.38,.52,.48,.095],[2.58,.61,.54,.105],[2.80,.60,.53,.095],[2.98,.48,.45,.075],[3.11,.28,.28,.065],[3.18,.002,.002,.055]],
    coat:'#182534', shoulder:'#556d84', belly:'#f8f3e4', eyeY:2.76, eyeAngle:.90, iris:'#4c3224', eyeSize:.080,
    bill:[2.59,.56,.58,.145,.100,'#1a222b','#d8643a','#6d7d8c'],
    flipper:[.78,1.98,1.62,.36,.140], foot:[.35,1.14,'#2b3440','#181e26'], tail:1.30,
    bellyMark:[1.18,1.02,1.38],
  },
  macaroni: {
    profile: [[.12,.002,.002,0],[.24,.38,.35,-.06],[.50,.64,.56,-.05],[.84,.76,.64,-.02],[1.13,.77,.64,0],[1.41,.70,.60,.02],[1.65,.57,.52,.045],[1.85,.48,.44,.08],[2.00,.49,.46,.10],[2.19,.59,.53,.11],[2.38,.60,.53,.095],[2.54,.47,.44,.075],[2.67,.28,.28,.062],[2.73,.002,.002,.05]],
    coat:'#141d26', shoulder:'#2d3c4a', belly:'#f6f2e8', eyeY:2.33, eyeAngle:.92, iris:'#a62626', eyeSize:.082,
    bill:[2.18,.56,.44,.168,.125,'#c94b28','#942e1b','#f28a46'],
    flipper:[.68,1.68,1.34,.32,.130], foot:[.31,1.02,'#e89c94','#8a5858'], tail:1.18,
    bellyMark:[1.00,.84,1.38],
  },
  littleblue: {
    profile: [[.11,.002,.002,0],[.21,.34,.32,-.05],[.42,.56,.50,-.04],[.68,.66,.56,-.018],[.93,.66,.56,0],[1.16,.59,.51,.02],[1.36,.49,.44,.045],[1.52,.42,.39,.075],[1.65,.44,.42,.095],[1.81,.52,.48,.10],[1.97,.51,.47,.088],[2.10,.38,.37,.068],[2.19,.21,.22,.052],[2.23,.002,.002,.042]],
    coat:'#1f558c', shoulder:'#4b8ec9', belly:'#f7fbff', eyeY:1.93, eyeAngle:.86, iris:'#6d8aa6', eyeSize:.088,
    bill:[1.79,.49,.33,.118,.082,'#2a3a4a','#1c2834','#6a849c'],
    flipper:[.58,1.38,1.06,.27,.115], foot:[.27,.84,'#f0c0bc','#7d6066'], tail:.82,
    bellyMark:[.84,.69,1.46],
  },
  yelloweyed: {
    profile: [[.12,.002,.002,0],[.25,.39,.35,-.06],[.51,.66,.57,-.05],[.86,.78,.65,-.02],[1.16,.79,.66,0],[1.44,.71,.61,.02],[1.69,.58,.52,.04],[1.89,.48,.45,.075],[2.04,.49,.46,.095],[2.23,.59,.53,.105],[2.42,.59,.52,.092],[2.59,.47,.44,.074],[2.72,.28,.28,.062],[2.79,.002,.002,.052]],
    coat:'#263848', shoulder:'#4f6678', belly:'#f8f4e8', eyeY:2.38, eyeAngle:.91, iris:'#f0c93a', eyeSize:.086,
    bill:[2.23,.55,.49,.138,.094,'#b96c5e','#8a4c45','#e4a188'],
    flipper:[.69,1.72,1.38,.32,.130], foot:[.32,1.04,'#e3a49c','#7c5858'], tail:1.14,
    bellyMark:[1.02,.86,1.42],
  },
  galapagos: {
    profile: [[.11,.002,.002,0],[.23,.35,.32,-.055],[.45,.56,.50,-.045],[.74,.67,.57,-.02],[1.03,.68,.58,0],[1.30,.62,.54,.02],[1.54,.52,.47,.045],[1.74,.43,.40,.075],[1.89,.44,.42,.10],[2.06,.52,.47,.115],[2.23,.52,.47,.105],[2.38,.43,.40,.085],[2.51,.26,.26,.068],[2.57,.002,.002,.055]],
    coat:'#1b2630', shoulder:'#3b4d5c', belly:'#f8f4ea', eyeY:2.22, eyeAngle:.90, iris:'#4d3324', eyeSize:.080,
    bill:[2.08,.50,.44,.128,.088,'#1d242c','#e6955a','#596773'],
    flipper:[.60,1.58,1.28,.28,.114], foot:[.28,.90,'#2c333c','#171c22'], tail:1.00,
    bellyMark:[.96,.80,1.48],
  },
};

const detail = {low:[42,48], medium:[64,72], high:[88,96]};
const forward = new THREE.Vector3(0,0,1);
const tau = 2*Math.PI;
const lerp = THREE.MathUtils.lerp;
const smooth = (value,low,high) => THREE.MathUtils.smoothstep(value,low,high);
const color = hex => new THREE.Color(hex);
const white = color('#fff7e3');
const black = color('#101a24');
const pigment = color('#31323e');
const rgba = (c,a=1) => [c.r,c.g,c.b,a];

function profileSampler(sections){
  const slopes=sections.map((section,index)=>section.slice(1).map((_,axis)=>{
    const i=axis+1,prev=sections[index-1],next=sections[index+1];
    const left=prev?(section[i]-prev[i])/(section[0]-prev[0]):null;
    const right=next?(next[i]-section[i])/(next[0]-section[0]):null;
    return left===null?right:right===null?left:left*right<=0?0:2*left*right/(left+right);
  }));
  return y=>{
    let i=0;
    while(i<sections.length-2&&y>sections[i+1][0])i++;
    const a=sections[i],b=sections[i+1],span=b[0]-a[0];
    const t=THREE.MathUtils.clamp((y-a[0])/span,0,1),t2=t*t,t3=t2*t;
    return a.slice(1).map((value,j)=>(2*t3-3*t2+1)*value+(t3-2*t2+t)*span*slopes[i][j]+(-2*t3+3*t2)*b[j+1]+(t3-t2)*span*slopes[i+1][j]);
  };
}

function surface(rows, columns, sample, {wrap=true, reverse=false}={}){
  const positions=[],colors=[],indices=[],count=columns+(wrap?0:1);
  for(let row=0;row<=rows;row++){
    for(let column=0;column<count;column++){
      const [x,y,z,paint]=sample(row/rows,column/columns);
      positions.push(x,y,z);
      colors.push(...paint);
      if(row===rows||column===columns)continue;
      const a=row*count+column,b=row*count+(column+1)%count,c=a+count,d=b+count;
      if(reverse)indices.push(a,c,b,b,c,d);
      else indices.push(a,b,c,b,d,c);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function merge(parts){
  const position=[],normal=[],paint=[],indices=[];
  for(const geometry of parts){
    const offset=position.length/3;
    position.push(...geometry.attributes.position.array);
    normal.push(...geometry.attributes.normal.array);
    paint.push(...geometry.attributes.color.array);
    for(const index of geometry.index.array)indices.push(index+offset);
    geometry.dispose();
  }
  const combined=new THREE.BufferGeometry();
  combined.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
  combined.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));
  combined.setAttribute('color',new THREE.Float32BufferAttribute(paint,4));
  combined.setIndex(indices);
  combined.computeBoundingSphere();
  return combined;
}

function ellipsoid(size, location, paint, orientation, segments=10){
  const geometry=new THREE.SphereGeometry(1,segments,7);
  geometry.scale(...size);
  if(orientation)geometry.applyQuaternion(orientation);
  geometry.translate(...location);
  const data=[];
  for(let i=0;i<geometry.attributes.position.count;i++)data.push(...paint);
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(data,4));
  return geometry;
}

function bodySurface(model){
  const profile=profileSampler(model.profile);
  return (y,angle,offset=0)=>{
    const [width,depth,forwardOffset]=profile(y);
    const grain=Math.sin(38*y+Math.cos(angle*19)*.75)*.0022*Math.min(1,width*12);
    return [Math.sin(angle)*(width+offset+grain),y,forwardOffset+Math.cos(angle)*(depth+offset+grain)];
  };
}

function buildBody(model,name,point,rows,sides){
  const dark=color(model.coat),light=color(model.shoulder),belly=color(model.belly),down=color('#253346'),mix=new THREE.Color();
  const [mid,vertical,angular]=model.bellyMark;
  const min=model.profile[0][0],max=model.profile.at(-1)[0];
  return surface(rows,sides,(v,u)=>{
    const y=lerp(min,max,v),angle=(u-.5)*tau,side=Math.abs(angle);
    const grain=.975+.017*Math.cos(38*y+Math.cos(angle*19)*.75)+.019*Math.sin(y*101+angle*37);
    const bib=smooth(1-((y-mid)/vertical)**2-(side/angular)**2,-.065,.055);
    const face=name==='chinstrap'
      ? smooth(y,1.55+side*.10,1.68+side*.10)*(1-smooth(y,2.19+.17*Math.sin(side),2.235+.17*Math.sin(side)))*(1-smooth(side,1.76,1.93))
      : name==='chick'?smooth(1-((y-2.045)/.30)**2-((side-.52)/.855)**2,-.09,.115):0;
    mix.copy(dark).lerp(light,.21+.28*Math.sin(side)**2+.16*smooth(y,.9,2.2));
    if(name==='chick')mix.lerp(down,smooth(y,1.67,2.15));
    mix.lerp(belly,Math.max(bib,face));
    // Signature museum-grade plumage markings for expanded 3v3 hero species!
    if(name==='emperor'){
      // Luminous burnt-orange-to-lemon auricular ear patches + warm golden-apricot upper breast + slate-silver mantle!
      const earCore=smooth(1-((y-2.50)/.22)**2-((side-1.22)/.42)**2,-.12,.18);
      const earRim=smooth(1-((y-2.42)/.32)**2-((side-1.15)/.56)**2,-.14,.18);
      const chestApricot=bib*smooth(y,1.52,2.14)*(1-smooth(y,2.22,2.46));
      const silverBack=(1-bib)*smooth(y,.85,2.28)*smooth(side,1.2,2.6)*.34;
      mix.lerp(color('#6b859c'),silverBack);
      mix.lerp(color('#ffd868'),earRim*.72);
      mix.lerp(color('#ff9524'),earCore*.95);
      mix.lerp(color('#ffcf6e'),chestApricot*.68);
    }else if(name==='yelloweyed'){
      // Golden forehead flecking + luminous amber-gold nape transitions
      const crownGold=smooth(y,2.26,2.66)*smooth(side,.12,1.65)*(.42+.22*Math.sin(angle*22+y*35));
      mix.lerp(color('#f2d65e'),Math.min(1,crownGold));
    }else if(name==='littleblue'){
      // Iridescent sapphire-cobalt marine dorsal sheen + crisp snowy cheek highlight
      const blueSheen=(1-bib)*smooth(y,.55,2.15)*(.38+.25*Math.sin(side));
      const cheekWhite=smooth(1-((y-1.82)/.16)**2-((side-.98)/.40)**2,-.10,.16);
      mix.lerp(color('#3d94e6'),blueSheen).lerp(belly,cheekWhite*.78);
    }else if(name==='galapagos'){
      // Iconic double black horseshoe breast bands + sharp white crescent cheek stripe!
      const band1=bib*smooth(y,1.62,1.68)*(1-smooth(y,1.78,1.84));
      const band2=bib*smooth(y,1.42,1.47)*(1-smooth(y,1.53,1.58));
      const flankStripe=bib*smooth(side,.80,.94)*(1-smooth(side,1.08,1.20))*(1-smooth(y,1.72,1.84))*smooth(y,.36,.48);
      const cheekArc=smooth(1-((y-2.10)/.18)**2-((side-1.08)/.28)**2,-.08,.12);
      mix.lerp(color('#101820'),Math.max(band1,band2*.85,flankStripe)*.94).lerp(belly,cheekArc*.90);
    }else if(name==='macaroni'){
      // Rich jet-obsidian plumage with subtle crimson-tinted crest root
      const browGlow=smooth(1-((y-2.46)/.12)**2-((side-.34)/.32)**2,-.10,.15);
      mix.lerp(color('#ff8d24'),browGlow*.65);
    }
    mix.multiplyScalar(grain);
    return [...point(y,angle),rgba(mix)];
  });
}

// Small fans at the silhouette catch the side light. They borrow the normals
// and colours of the skin and are batched into the same mesh as the body.
function chickDown(body,rows,sides){
  const {position,normal,color}=body.attributes,xyz=[],normals=[],paint=[],indices=[];
  const p=new THREE.Vector3(),n=new THREE.Vector3(),right=new THREE.Vector3(),up=new THREE.Vector3();
  for(let i=2*sides;i<rows*sides;i++){
    p.fromBufferAttribute(position,i);n.fromBufferAttribute(normal,i);
    if((p.y>1.7&&p.z>.08&&p.y<2.42)||n.lengthSq()<.5)continue;
    right.set(n.z,0,-n.x).normalize();up.crossVectors(n,right);
    const seed=.5+.5*Math.sin(i*631.37),base=xyz.length/3;
    const width=.018+.018*seed,tip=.012+.023*seed;
    const add=(x,y,z,light)=>{
      for(const axis of ['x','y','z'])xyz.push(p[axis]+x*right[axis]+y*up[axis]+z*n[axis]);
      normals.push(n.x,n.y,n.z);
      paint.push(color.getX(i)*light,color.getY(i)*light,color.getZ(i)*light,1);
    };
    add(-width,.012,-.004,.95);add(width,.012,-.004,.95);
    add((seed-.5)*.027,-.036,tip,1.21);
    indices.push(base,base+2,base+1);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(paint,4));
  g.setIndex(indices);
  return g;
}

// Ribbons and rings use the same body profile as the skin and sit just above it.
function headRibbon(point, width, top, bottom, paint){
  return surface(5,48,(v,u)=>{
    const angle=(2*u-1)*width,y=lerp(bottom(Math.abs(angle)),top(Math.abs(angle)),v);
    return [...point(y,angle,.006),paint];
  },{wrap:false});
}

function headMarkings(model,name,point){
  if(name==='gentoo'){
    const band=a=>2.658-.247*smooth(a,.06,1.25)+.030*smooth(a,1.26,1.75);
    const half=a=>(.054+.078*smooth(a,.16,1.10))*(1-.95*smooth(a,1.45,1.94));
    return [headRibbon(point,1.94,a=>band(a)+half(a),a=>band(a)-half(a),rgba(white))];
  }
  if(name==='chinstrap'){
    const band=a=>1.957+.223*(a/1.86)**1.5;
    return [headRibbon(point,1.86,a=>band(a)+.029,a=>band(a)-.027,rgba(black))];
  }
  if(name==='adelie')return [-1,1].map(side=>surface(4,32,(v,u)=>{
    const a=u*tau;
    return [...point(model.eyeY+Math.sin(a)*lerp(.075,.120,v),side*model.eyeAngle+Math.cos(a)*lerp(.160,.246,v),.007),rgba(white)];
  },{reverse:true}));
  if(name==='yelloweyed'){
    // Sculpted layered golden eye-crown ribbon wrapping around the occiput + glowing brow accents!
    const gold=color('#f8da42'),brightGold=color('#fff199');
    const band=a=>2.44-.08*smooth(a,.35,1.35)+.05*smooth(a,1.35,2.4);
    const half=a=>.068+.032*smooth(a,.4,1.2);
    return [
      headRibbon(point,2.62,a=>band(a)+half(a),a=>band(a)-half(a),rgba(gold)),
      headRibbon(point,2.25,a=>band(a)+half(a)*.45,a=>band(a)-half(a)*.25,rgba(brightGold)),
    ];
  }
  if(name==='littleblue'){
    // Delicate sapphire forehead crest tufts giving the Little Blue Penguin unmistakable charm!
    const tufts=[],colA=color('#52b4ff'),colB=color('#266ec2'),sh=new THREE.Color();
    for(let k=-2;k<=2;k++){
      const [rx,ry,rz]=point(2.12,k*.14,.012);
      tufts.push(surface(6,6,(v,u)=>{
        const a=u*tau,r=(.018-.014*v);
        sh.copy(colA).lerp(colB,v);
        return [rx+k*.045*v+Math.cos(a)*r,ry+(.14-.02*Math.abs(k))*v-.05*v*v+Math.sin(a)*r,rz-.12*v+Math.sin(a)*r,rgba(sh)];
      }));
    }
    return tufts;
  }
  if(name==='macaroni'){
    // Dual-layer sculpted 3D flaming golden-orange royal crest plumes (10 primary + 6 luminous golden under-plumes + forehead bridge)!
    const plumes=[];
    const goldA=color('#ffe248'),goldB=color('#ff6a14'),goldTip=color('#fff4a8'),shade=new THREE.Color();
    const bridge=headRibbon(point,.58,a=>2.52-.04*a,a=>2.44-.04*a,rgba(color('#ffb224')));
    plumes.push(bridge);
    for(const side of [-1,1]){
      for(let k=0;k<9;k++){
        const spread=k/8;
        const isInner=k%2===1;
        const rootAngle=side*(.16+spread*.42);
        const rootY=2.45+spread*.05+(isInner?.018:0);
        const [rx,ry,rz]=point(rootY,rootAngle,.015);
        plumes.push(surface(9,8,(v,u)=>{
          const a=u*tau;
          const r=((isInner?.022:.030)*(1-.76*v))*(.85+.25*Math.sin(v*Math.PI));
          const flare=side*(.22+.48*spread)*v+side*(isInner?.12:.20)*v*v;
          const lift=(.26-.11*spread+(isInner?.08:0))*v-.20*v*v;
          const back=-(.16+.26*spread)*v-.28*v*v;
          shade.copy(isInner?goldTip:goldA).lerp(goldB,v*.72+spread*.22);
          return [rx+flare+Math.cos(a)*r,ry+lift+Math.sin(a)*r*.65,rz+back+Math.sin(a)*r*.65,rgba(shade)];
        }));
      }
    }
    return plumes;
  }
  return [];
}

function buildEyes(model,point){
  const iris=color(model.iris),irisRim=iris.clone().multiplyScalar(.55),irisGlow=iris.clone().lerp(white,.28);
  const dark=color('#050b10'),lidCol=color(model.coat).lerp(color(model.shoulder),.32);
  const glint=rgba(color('#fffdf0'));
  const parts=[];
  for(const side of [-1,1]){
    const angle=side*model.eyeAngle,y=model.eyeY;
    const across=new THREE.Vector3(...point(y,angle+.018)).sub(new THREE.Vector3(...point(y,angle-.018)));
    const up=new THREE.Vector3(...point(y+.018,angle)).sub(new THREE.Vector3(...point(y-.018,angle)));
    const normal=across.cross(up).normalize();
    const orientation=new THREE.Quaternion().setFromUnitVectors(forward,normal);
    const base=new THREE.Vector3(...point(y,angle,-.020));
    const local=(x,y,z)=>new THREE.Vector3(x,y,z).applyQuaternion(orientation).add(base).toArray();
    const size=model.eyeSize;
    // Sculpted orbital socket, glossy multi-ring iris, deep pupil & dual corneal catchlights (matching turtle hero eye craft)
    parts.push(ellipsoid([size*1.26,size*1.15,size*.46],base.toArray(),rgba(dark),orientation,14));
    parts.push(ellipsoid([size*1.00,size*.96,size*.42],local(0,0,size*.12),rgba(irisRim),orientation,14));
    parts.push(ellipsoid([size*.86,size*.84,size*.35],local(0,0,size*.22),rgba(iris),orientation,14));
    parts.push(ellipsoid([size*.74,size*.70,size*.24],local(0,-size*.06,size*.30),rgba(irisGlow),orientation,12));
    parts.push(ellipsoid([size*.58,size*.62,size*.14],local(-.002,0,size*.45),rgba(dark),orientation,12));
    parts.push(ellipsoid([size*.23,size*.24,size*.07],local(-size*.22,size*.28,size*.54),glint,orientation,10));
    parts.push(ellipsoid([size*.10,size*.10,size*.05],local(size*.26,-size*.22,size*.55),glint,orientation,8));
    // Sculpted upper & lower eyelid folds hugging the eyeball curvature
    const lid=(upper)=>surface(6,20,(v,u)=>{
      const arc=lerp(upper?.16:Math.PI+.22,upper?Math.PI-.16:tau-.22,u);
      const t=v*Math.PI;
      const thick=size*(upper?.16:.11)*Math.pow(Math.max(0,Math.sin(Math.PI*u)),.55);
      const r=size*(upper?1.08:1.04)+thick*Math.cos(t);
      const lx=Math.cos(arc)*r,ly=Math.sin(arc)*r*(upper?1.04:.96);
      const lz=size*(.22+.16*Math.sin(t))-(upper?0:size*.04);
      const p=new THREE.Vector3(lx,ly,lz).applyQuaternion(orientation).add(base);
      return [p.x,p.y,p.z,rgba(lidCol)];
    },{wrap:false});
    parts.push(lid(true),lid(false));
  }
  return merge(parts);
}

function buildBill(model,part='both'){
  const [baseY,baseZ,length,baseWidth,depth,upper,lower,ridge]=model.bill;
  const top=color(upper),bottom=color(lower),highlight=color(ridge),gape=bottom.clone().multiplyScalar(.62),shade=new THREE.Color();
  const shell=isUpper=>surface(20,26,(v,u)=>{
    const a=u*tau,ca=Math.cos(a),sa=Math.sin(a);
    // Subtle dorsal culmen ridge & lateral nasal groove on upper mandible; sleek tucked lower mandible
    const widthScale=isUpper?1:.80;
    const lenScale=isUpper?1:.92;
    const width=baseWidth*widthScale*(.90+.26*Math.sin(Math.PI*v))*Math.pow(Math.max(0,1-v),.62)+.002;
    const culmen=isUpper?Math.pow(Math.max(0,ca),5)*depth*.24*(1-v*.55):0;
    const groove=isUpper?-Math.exp(-Math.pow((Math.abs(sa)-.72)*8.5,2))*smooth(v,.10,.30)*(1-smooth(v,.56,.82))*depth*.14:0;
    const thickness=depth*(isUpper?1.02:.46)*Math.pow(Math.max(0,1-v),.59)+.0015;
    const hook=isUpper&&v>.68?-.048*Math.pow((v-.68)/.32,2.1):0;
    const join=baseY-.078*v*v+hook;
    const y=join+(isUpper?thickness+.002:-thickness*.58)+ca*(thickness+groove)+culmen;
    const seamDark=1-smooth(Math.abs(ca),0,.24)*(isUpper?ca<0?1:0:ca>0?1:0);
    shade.copy(isUpper?top:bottom)
      .lerp(highlight,.42*smooth(ca,.12,1)*(1-v*.65))
      .lerp(gape,(1-seamDark)*.42);
    if(isUpper&&groove<-.001)shade.multiplyScalar(.82);
    shade.multiplyScalar(.94+.08*Math.sin(Math.PI*v));
    return [sa*(width+groove*.35),y,baseZ+length*lenScale*v,rgba(shade)];
  },{reverse:true});
  if(part==='lower'){
    const tongue=surface(10,14,(v,u)=>{
      const a=u*tau,w=baseWidth*.44*Math.sin(Math.PI*(.12+v*.84));
      const y=baseY-.012-.022*v+.012*Math.cos(a)*Math.sin(Math.PI*v);
      return [Math.sin(a)*w,y,baseZ+length*(.08+v*.46),rgba(color('#cf645c').multiplyScalar(.92+.10*Math.cos(a)))];
    },{reverse:true});
    return merge([shell(false),tongue]).translate(0,-baseY,-baseZ);
  }
  const parts=[shell(true)];
  if(part==='both')parts.push(shell(false));
  for(const side of [-1,1]){
    // Recessed elongated nostril slit along the upper mandible
    parts.push(ellipsoid([.011,.012,length*.085],[side*baseWidth*.74,baseY+depth*.98,baseZ+length*.24],rgba(gape),null,10));
  }
  return merge(parts);
}

function buildTail(model){
  const dark=color(model.coat),edges=color(model.shoulder),shaft=edges.clone().lerp(white,.18),shade=new THREE.Color();
  // 7 overlapping layered stiff tail rectrices with subtle quill highlight and fanned splay
  return [-3,-2,-1,0,1,2,3].map(index=>surface(10,14,(v,u)=>{
    const a=tau*u,edgeFactor=Math.abs(index)/3;
    const width=(.076-.014*edgeFactor)*Math.sin(Math.PI*(.10+v*.88));
    const quill=Math.pow(Math.max(0,Math.cos(a)),8);
    shade.copy(dark).lerp(edges,.32*Math.max(0,Math.cos(a))).lerp(shaft,quill*.28).multiplyScalar(.88+.14*(1-v));
    const reach=model.tail-.48-edgeFactor*.14;
    return [index*(.044+v*.020)+Math.sin(a)*width,.40-.18*v-.04*v*v+Math.cos(a)*width*.62,-.49-reach*v,rgba(shade)];
  }));
}

const wingProfile=profileSampler([[0,.044,.14,-.078],[.10,.102,.72,-.018],[.24,.130,1.00,.072],[.42,.113,1.02,.160],[.64,.088,.84,.218],[.84,.050,.54,.248],[1,.008,.026,.248]]);
function wingPoint(model,side,t,a,offset=0){
  const [, ,length,chord,thickness]=model.flipper;
  const [width,outline,curve]=wingProfile(t);
  const relief=(Math.sin(21*Math.sin(a)+4*t)*.0038+Math.sin(9*t+a*2)*.0020)*smooth(t,.12,.92);
  return [side*(curve+Math.cos(a)*(width*thickness/.126+offset+relief)),-t*length,.035+.09*Math.sin(t*3)-.32*t*t+Math.sin(a)*(outline*chord+offset)];
}

function buildWing(model,name,side){
  const dark=color(model.coat),edge=color(model.shoulder),light=color(model.belly),shade=new THREE.Color();
  return surface(24,24,(t,u)=>{
    const a=tau*u,inside=1-smooth(Math.cos(a),-.70,name==='chinstrap'?.04:-.19);
    const trailingEdge=smooth(-Math.sin(a),.62,.96);
    shade.copy(dark).lerp(edge,.30+.28*Math.sin(a)**2).lerp(light,Math.max(inside*(name==='chick'?.62:.92),trailingEdge*.48*(1-t*.25)));
    shade.multiplyScalar(.95+.05*Math.cos(21*Math.sin(a)+4*t));
    return [...wingPoint(model,side,t,a),rgba(shade)];
  },{reverse:side<0});
}

const footOutline=new THREE.CatmullRomCurve3([
  [-.14,-.18],[-.224,.005],[-.244,.20],[-.294,.365],[-.253,.463],[-.17,.435],[-.111,.397],[-.063,.495],[-.005,.548],[.065,.527],[.104,.444],[.15,.395],[.23,.458],[.28,.421],[.258,.311],[.215,.14],[.20,-.02],[.125,-.182],[0,-.222],
].map(([x,z])=>new THREE.Vector3(x,0,z)),true,'catmullrom',.22);

function buildFoot(model){
  const [,scale,tone,sole]=model.foot,skin=color(tone),shadow=color(sole),clawCol=shadow.clone().multiplyScalar(.45),shade=new THREE.Color();
  const levels=[[.002,-.052],[.79,-.051],[1,-.018],[.99,.016],[.82,.061],[.53,.082],[.002,.090]];
  const web=surface(levels.length-1,52,(v,u)=>{
    const [width,y]=levels[Math.round(v*(levels.length-1))],edge=footOutline.getPointAt(u);
    const scalePattern=.96+.06*Math.cos(edge.x*26+edge.z*18);
    shade.copy(shadow).lerp(skin,smooth(y,-.048,.07)).multiplyScalar(scalePattern);
    return [edge.x*width*scale,y*scale,(.08+(edge.z-.08)*width)*scale,rgba(shade)];
  });
  const ankle=ellipsoid([.132*scale,.155*scale,.140*scale],[0,.132*scale,-.036*scale],rgba(skin.clone().lerp(shadow,.24)),null,12);
  const parts=[web,ankle];
  // Sculpted dorsal toe ridges + curved keratin claws on all three toes
  const toes=[[-.245,.451,-.22],[.013,.540,0],[.239,.448,.22]];
  for(const [tx,tz,yaw] of toes){
    const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,yaw,0));
    parts.push(ellipsoid([.046*scale,.024*scale,.148*scale],[tx*.66*scale,.068*scale,(tz-.20)*scale],rgba(skin.clone().multiplyScalar(1.07)),q,10));
    parts.push(ellipsoid([.036*scale,.022*scale,.075*scale],[tx*.88*scale,.050*scale,(tz-.06)*scale],rgba(skin.clone().multiplyScalar(1.02)),q,10));
    // Curved dark keratin claw tapering forward & downward
    const claw=surface(8,10,(v,u)=>{
      const a=u*tau,r=(.026*(1-v*.78)+.003)*scale;
      const lx=Math.sin(a)*r,ly=(Math.cos(a)*r*.85-.048*v*v*scale);
      const lz=v*.105*scale;
      const p=new THREE.Vector3(lx,ly,lz).applyQuaternion(q);
      return [tx*scale+p.x,.028*scale+p.y,(tz-.005)*scale+p.z,rgba(clawCol.clone().multiplyScalar(.9+.2*(1-v)))];
    },{reverse:true});
    parts.push(claw);
  }
  return merge(parts);
}

function stain(point,center,width,height,phase,reverse=true){
  return surface(9,30,(r,u)=>{
    const a=tau*u,shape=.84+.10*Math.sin(a*3+phase)+.068*Math.cos(a*5+phase)+.042*Math.sin(a*9+phase*.8);
    const x=center[0]+(Math.cos(a)+.24*Math.sin(a))*width*r*shape,y=center[1]+Math.sin(a)*height*r*shape;
    const sheen=.65+.21*Math.sin(y*43+2*Math.sin(x*19)+phase)+.14*Math.cos(13*x+8*y+phase);
    const edge=.76+.06*Math.cos(3*a+phase);
    const tint=pigment.clone().multiplyScalar(sheen).lerp(color('#5c5396'),.42*smooth(sheen,.76,1));
    return [...point(x,y),rgba(tint,(1-smooth(r,edge,1))*(.94+.05*Math.sin(y*29+x*17+phase)))];
  },{reverse});
}

function buildOil(point,model){
  const skin=(a,y)=>point(y,a,.016);
  const body=merge([
    stain(skin,[-.34,.98],.32,.47,1),stain(skin,[.39,1.30],.38,.29,2),
    stain(skin,[1.02,.69],.39,.35,3),stain(skin,[.07,.53],.37,.21,5),
    stain(skin,[-1.09,.81],.34,.36,4),
    stain(skin,[2.73,.83],.53,.40,5),stain(skin,[2.08,1.3],.33,.27,4),
    stain(skin,[-2.71,1.34],.61,.54,8),stain(skin,[-.37,1.58],.26,.33,6),
    stain(skin,[.94,1.12],.24,.21,7),stain(skin,[.44,.78],.20,.19,4),
  ]);
  const wings=[-1,1].map(side=>{
    const onWing=(a,t)=>wingPoint(model,side,t,a,.017);
    return merge([stain(onWing,[1.73,.54],.96,.36,side+2,side>0),stain(onWing,[4.9,.47],.66,.29,side+4,side>0),
      stain(onWing,[3.11,.63],.84,.28,side+1,side>0),stain(onWing,[3.2,.21],.55,.11,side+3,side>0)]);
  });
  return [body,...wings];
}

function buildModel(name,quality){
  const model=speciesModels[name],point=bodySurface(model),[rows,sides]=detail[quality];
  const [x,y]=model.flipper;
  const [foot]=model.foot;
  const body=buildBody(model,name,point,rows,sides);
  const tufts=name==='chick'?[chickDown(body,rows,sides)]:[];
  return {
    body:merge([body,...tufts,...headMarkings(model,name,point),...buildTail(model)]),
    bill:buildBill(model,'upper'),
    lowerBill:buildBill(model,'lower'),eyes:buildEyes(model,point),
    wings:[buildWing(model,name,-1),buildWing(model,name,1)],feet:buildFoot(model),oil:buildOil(point,model),
    wingPosition:[x-.084,y,-.055],footPosition:[foot,.058,.17],
  };
}

// Thread the local position through the standard material so the barbs keep
// their direction when a wing folds, including on the first-person model.
function plumage(material,oiled=false){
  material.customProgramCacheKey=()=>oiled?'slick-plumage-v2':'dry-plumage-v2';
  const uWetness={value:0};
  material.userData=material.userData||{};
  material.userData.uWetness=uWetness;
  material.onBeforeCompile=shader=>{
    if(!oiled)shader.uniforms.uWetness=uWetness;
    shader.vertexShader='varying vec3 quill;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n quill=position;');
    shader.fragmentShader=`${oiled?'':'uniform float uWetness;\n'}varying vec3 quill;\n`+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 axis=mat2(.82,-.57,.57,.82)*quill.xz;
      vec2 grain=axis*vec2(341.,392.)+quill.y*vec2(20.,-18.)+sin(axis.yx*37.+quill.y*33.)*.72;
      vec2 detail=1.-smoothstep(vec2(1.25),vec2(3.25),fwidth(grain));
      float barbs=dot(sin(grain),detail)*.5;
      vec2 strand=axis*vec2(116.,149.)+quill.y*vec2(6.,-9.)+sin(axis.yx*16.+quill.y*24.);
      float clump=dot(sin(strand),1.-smoothstep(vec2(1.),vec2(3.),fwidth(strand)))*.5;
      ${oiled?`
        float region=quill.y<0.? .47+quill.y*.37 : (quill.y-.42)*.36;
        float edge=region+.095*clump+.055*barbs+.075*sin(quill.z*23.+quill.y*13.);
        float wet=smoothstep(0.,.26,opacity)*smoothstep(edge-.28,edge+.17,opacity);
        diffuseColor.a=vColor.a*wet;
        diffuseColor.rgb*=.68+.18*barbs+.50*clump;
      `:`
        // Richer velvet plumage grain & subtle darkened wet-feather tone when emerging from water!
        diffuseColor.rgb*=1.+.18*barbs+.085*clump;
        diffuseColor.rgb*=mix(1.0,0.82+0.12*clump,uWetness);
      `}
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      ${oiled?'':`roughnessFactor=clamp(mix(0.76-0.10*barbs,0.18+0.06*clump,uWetness),0.08,0.92);`}
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      ${oiled?'':`{
        // Fine feather-barb micro-normal perturbation attenuated by fwidth detail (zero moire!)
        vec3 rawB=vec3(cos(grain.x)*detail.x*0.09+sin(strand.x)*0.045, cos(grain.y)*detail.y*0.07, sin(strand.y)*0.045);
        vec3 barbN=(viewMatrix*vec4(rawB,0.0)).xyz;
        normal=normalize(normal+barbN*(0.55*(1.0-0.32*uWetness)));
      }`}
    `).replace('#include <opaque_fragment>',`
      vec3 viewDirF=normalize(vViewPosition);
      float fuzz=1.-clamp(dot(normal,viewDirF),0.,1.);
      float rimPow=pow(fuzz,2.4);
      ${oiled?`
        float sheenPhase=6.2*fuzz+quill.y*5.5+quill.x*4.0;
        vec3 oilIridesce=.5+.5*cos(sheenPhase+vec3(.2,2.1,4.2));
        outgoingLight+=oilIridesce*fuzz*fuzz*(.18+.09*barbs)*diffuseColor.a;
      `:`
        // Cinema velvet rim sheen on silhouette feathers + cool wet-water specular glint when wet!
        vec3 rimTint=mix(vec3(.46,.78,1.),vec3(1.,.92,.78),smoothstep(-.1,.65,normal.y));
        outgoingLight+=rimTint*rimPow*(.20+barbs*.045);
        outgoingLight+=vec3(.78,.94,1.0)*pow(fuzz,4.0)*uWetness*(.26+.10*clump);
      `}
      #include <opaque_fragment>
    `);
  };
  return material;
}

export function createPenguinFactory(){
  const cached=new Map(),stains=new Set();
  const feathers=plumage(new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.72,sheen:.28,sheenRoughness:.72,sheenColor:new THREE.Color('#dceeff'),envMapIntensity:.42}));
  const keratin=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.28,clearcoat:.56,clearcoatRoughness:.20,envMapIntensity:1.25});
  const eyes=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.03,metalness:.02,clearcoat:1.,clearcoatRoughness:.02,envMapIntensity:2.05});
  const materials=[feathers,keratin,eyes];
  function template(name,quality){
    const key=`${name}:${quality}`;
    if(!cached.has(key))cached.set(key,buildModel(name,quality));
    return cached.get(key);
  }
  function createPenguin({species='gentoo',scale=1,chick=false,quality='medium'}={}){
    const root=new THREE.Group(),torso=new THREE.Group(),left=new THREE.Group(),right=new THREE.Group();
    root.add(torso);root.scale.setScalar(scale);torso.add(left,right);
    left.rotation.z=-.29;right.rotation.z=.29;
    const feet=[new THREE.Group(),new THREE.Group()];torso.add(...feet);
    const stainMat=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.14,metalness:.22,clearcoat:.85,clearcoatRoughness:.16,transparent:true,side:THREE.DoubleSide,opacity:0,visible:false,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,envMapIntensity:1.35});
    stains.add(plumage(stainMat,true));
    let name=chick?'chick':Object.hasOwn(speciesModels,species)&&species!=='chick'?species:'gentoo';
    let level=Object.hasOwn(detail,quality)?quality:'medium';
    const first=template(name,level);
    const makeMesh=(geometry,material,parent,shadow=true)=>{
      const mesh=new THREE.Mesh(geometry,material);
      mesh.castShadow=shadow;mesh.receiveShadow=true;parent.add(mesh);return mesh;
    };
    const body=makeMesh(first.body,feathers,torso),bill=makeMesh(first.bill,keratin,torso),ocular=makeMesh(first.eyes,eyes,torso,false);
    const jaw=first.lowerBill?makeMesh(first.lowerBill,keratin,torso):null;
    const wings=[makeMesh(first.wings[0],feathers,left),makeMesh(first.wings[1],feathers,right)];
    const pads=feet.map(foot=>makeMesh(first.feet,keratin,foot));
    const oil=first.oil.map((geometry,index)=>makeMesh(geometry,stainMat,[torso,left,right][index],false));
    let wetness=0;
    const syncWet=()=>{
      if(feathers.userData?.uWetness)feathers.userData.uWetness.value=wetness;
    };
    body.onBeforeRender=syncWet;
    wings[0].onBeforeRender=syncWet;
    wings[1].onBeforeRender=syncWet;
    function applyModel(model){
      body.geometry=model.body;bill.geometry=model.bill;ocular.geometry=model.eyes;
      if(jaw){
        jaw.geometry=model.lowerBill;
        jaw.position.set(0,speciesModels[name].bill[0],speciesModels[name].bill[1]);
      }
      const [x,y,z]=model.wingPosition,[fx,fy,fz]=model.footPosition;
      left.position.set(-x,y,z);right.position.set(x,y,z);
      for(let i=0;i<2;i++){
        const side=i?1:-1;
        wings[i].geometry=model.wings[i];pads[i].geometry=model.feet;
        feet[i].position.set(side*fx,fy,fz);feet[i].rotation.y=side*.12;
      }
      oil.forEach((mesh,i)=>{mesh.geometry=model.oil[i];});
    }
    applyModel(first);
    return {
      root,torso,left,right,feet,stainMat,
      blink(amount){
        const eyeHeight=speciesModels[name].eyeY;
        ocular.scale.y=1-.93*THREE.MathUtils.clamp(amount,0,1);
        ocular.position.y=eyeHeight*(1-ocular.scale.y);
      },
      billTip(target){
        const [baseY,baseZ,length]=speciesModels[name].bill;
        return torso.localToWorld(target.set(0,baseY-.078,baseZ+length));
      },
      setBillOpen(amount){
        if(jaw)jaw.rotation.x=THREE.MathUtils.clamp(amount,0,1)*(chick?.64:.28);
      },
      setSpecies(next){
        if(chick||next===name||next==='chick'||!Object.hasOwn(speciesModels,next))return;
        name=next;applyModel(template(name,level));
      },
      setQuality(next){
        if(next===level||!Object.hasOwn(detail,next))return;
        level=next;applyModel(template(name,level));
      },
      setOilOpacity(value){
        stainMat.opacity=THREE.MathUtils.clamp(Number.isFinite(value)?value:0,0,1);
        stainMat.visible=stainMat.opacity>.001;
      },
      setWetness(value){
        wetness=THREE.MathUtils.clamp(Number.isFinite(value)?value:0,0,1);
      },
    };
  }
  function dispose(disposed=new Set()){
    for(const {body,bill,lowerBill,eyes,wings,feet,oil} of cached.values()){
      for(const geometry of [body,bill,lowerBill,eyes,...wings,feet,...oil])if(geometry&&!disposed.has(geometry)){
        disposed.add(geometry);geometry.dispose();
      }
    }
    for(const material of [...materials,...stains])if(!disposed.has(material)){
      disposed.add(material);material.dispose();
    }
    cached.clear();stains.clear();
  }
  return {createPenguin,dispose};
}
