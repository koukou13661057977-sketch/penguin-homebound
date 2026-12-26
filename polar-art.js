import * as THREE from './vendor/three.module.js';

const {smoothstep:smooth}=THREE.MathUtils;

// Precision procedural mesh builder inspired by marine meshKit:
// merges curved parametric surfaces, bevelled industrial parts, pipes, valves,
// portholes, chains and organic forms into a single PBR draw call with per-vertex
// color + finish (roughness, metalness, emissive boost).
export function createMeshKit(){
  const pos=[],nrm=[],col=[],fin=[],idx=[];
  const tmpC=new THREE.Color(),eul=new THREE.Euler(),quat=new THREE.Quaternion();
  const vec=new THREE.Vector3(),nvec=new THREE.Vector3();
  const TAU=Math.PI*2;
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
  const scaleV=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
  const mixV=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const unit=a=>{const m=Math.hypot(a[0],a[1],a[2]);return m>1e-7?[a[0]/m,a[1]/m,a[2]/m]:[0,1,0];};
  const basis=dir=>{
    const d=unit(dir);
    const ref=Math.abs(d[1])>.92?[1,0,0]:[0,1,0];
    const u=unit(cross(ref,d)),w=unit(cross(d,u));
    return [u,w,d];
  };
  const colorOf=c=>{
    if(Array.isArray(c))return c;
    tmpC.set(c);return [tmpC.r,tmpC.g,tmpC.b];
  };
  const DEF_FIN=[.62,.08,0];
  function v(p,n,c,f=DEF_FIN){
    const id=pos.length/3,rgb=colorOf(c);
    const px=Number.isFinite(p[0])?p[0]:0,py=Number.isFinite(p[1])?p[1]:0,pz=Number.isFinite(p[2])?p[2]:0;
    const nx=Number.isFinite(n[0])?n[0]:0,ny=Number.isFinite(n[1])?n[1]:1,nz=Number.isFinite(n[2])?n[2]:0;
    pos.push(px,py,pz);
    nrm.push(nx,ny,nz);
    col.push(rgb[0],rgb[1],rgb[2]);
    fin.push(f[0],f[1],f[2]);
    return id;
  }
  function tri(a,b,c){idx.push(a,b,c);}
  function quad(a,b,c,d){idx.push(a,b,c,a,c,d);}
  function makeXform(center,rot){
    const hasRot=rot&&(rot[0]||rot[1]||rot[2]);
    if(hasRot)quat.setFromEuler(eul.set(rot[0],rot[1],rot[2],'XYZ'));
    const tx=p=>{
      if(!hasRot)return [p[0]+center[0],p[1]+center[1],p[2]+center[2]];
      vec.set(p[0],p[1],p[2]).applyQuaternion(quat);
      return [vec.x+center[0],vec.y+center[1],vec.z+center[2]];
    };
    const tn=n=>{
      if(!hasRot)return n;
      nvec.set(n[0],n[1],n[2]).applyQuaternion(quat).normalize();
      return [nvec.x,nvec.y,nvec.z];
    };
    return {tx,tn};
  }
  // Smooth parametric surface grid with automatic analytical tangent normals.
  function grid(cols,rows,sample,{flip=false,wrapU=false,wrapV=false}={}){
    const pts=new Array((rows+1)*(cols+1));
    const colsArr=new Array((rows+1)*(cols+1));
    const finsArr=new Array((rows+1)*(cols+1));
    for(let i=0;i<=rows;i++){
      for(let j=0;j<=cols;j++){
        const res=sample(j/cols,i/rows,j,i);
        const k=i*(cols+1)+j;
        pts[k]=[res[0],res[1],res[2]];
        colsArr[k]=colorOf(res[3]??'#ffffff');
        finsArr[k]=res[4]??DEF_FIN;
      }
    }
    const base=pos.length/3;
    for(let i=0;i<=rows;i++){
      for(let j=0;j<=cols;j++){
        const jl=j>0?j-1:(wrapU?cols-1:0);
        const jr=j<cols?j+1:(wrapU?1:cols);
        const il=i>0?i-1:(wrapV?rows-1:0);
        const ir=i<rows?i+1:(wrapV?1:rows);
        const du=sub(pts[i*(cols+1)+jr],pts[i*(cols+1)+jl]);
        const dv=sub(pts[ir*(cols+1)+j],pts[il*(cols+1)+j]);
        let nn=cross(du,dv);
        const m=Math.hypot(nn[0],nn[1],nn[2]);
        if(m<1e-7){
          const du2=sub(pts[i*(cols+1)+Math.min(cols,j+1)],pts[i*(cols+1)+Math.max(0,j-1)]);
          const dv2=sub(pts[Math.min(rows,i+1)*(cols+1)+j],pts[Math.max(0,i-1)*(cols+1)+j]);
          nn=cross(du2,dv2);
        }
        nn=unit(flip?[-nn[0],-nn[1],-nn[2]]:nn);
        const k=i*(cols+1)+j;
        pos.push(pts[k][0],pts[k][1],pts[k][2]);
        nrm.push(nn[0],nn[1],nn[2]);
        col.push(colsArr[k][0],colsArr[k][1],colsArr[k][2]);
        fin.push(finsArr[k][0],finsArr[k][1],finsArr[k][2]);
      }
    }
    for(let i=0;i<rows;i++){
      for(let j=0;j<cols;j++){
        const a=base+i*(cols+1)+j,b=a+1,c=a+cols+1,d=c+1;
        if(flip)quad(a,c,d,b);else quad(a,b,d,c);
      }
    }
  }
  // Organic ellipsoid or textured sphere supporting color/finish callbacks.
  function ball(center,radii,c,f=DEF_FIN,segs=14,rings=10,rot=null){
    const [rx,ry,rz]=Array.isArray(radii)?radii:[radii,radii,radii];
    const {tx,tn}=makeXform(center,rot);
    const base=pos.length/3;
    for(let i=0;i<=rings;i++){
      const phi=Math.PI*(i/rings-.5),sp=Math.sin(phi),cp=Math.cos(phi);
      for(let j=0;j<=segs;j++){
        const a=TAU*j/segs,ca=Math.cos(a),sa=Math.sin(a);
        const lp=[rx*ca*cp,ry*sp,rz*sa*cp];
        const ln=unit([ca*cp/(rx||1),sp/(ry||1),sa*cp/(rz||1)]);
        const cc=typeof c==='function'?c(j/segs,i/rings):c;
        const ff=typeof f==='function'?f(j/segs,i/rings):f;
        v(tx(lp),tn(ln),cc,ff);
      }
    }
    for(let i=0;i<rings;i++){
      for(let j=0;j<segs;j++){
        const a=base+i*(segs+1)+j,b=a+1,cc=a+segs+1,d=cc+1;
        quad(a,cc,d,b);
      }
    }
  }
  // Rounded-corner superellipsoid cushion (soft bevelled shapes: down puffer panels, packs, boots, pads).
  function pill(center,radii,c,f=DEF_FIN,{exp=.34,segs=16,rings=10,rot=null}={}){
    const [rx,ry,rz]=Array.isArray(radii)?radii:[radii,radii,radii];
    const {tx,tn}=makeXform(center,rot);
    const spow=(x,e)=>Math.sign(x)*Math.pow(Math.abs(x),e);
    const base=pos.length/3;
    for(let i=0;i<=rings;i++){
      const phi=Math.PI*(i/rings-.5),s=Math.sin(phi),co=Math.cos(phi);
      for(let j=0;j<=segs;j++){
        const a=TAU*j/segs,ca=Math.cos(a),sa=Math.sin(a);
        const x=rx*spow(co,exp)*spow(ca,exp);
        const y=ry*spow(s,exp);
        const z=rz*spow(co,exp)*spow(sa,exp);
        const nx=spow(co,2-exp)*spow(ca,2-exp)/(rx||1);
        const ny=spow(s,2-exp)/(ry||1);
        const nz=spow(co,2-exp)*spow(sa,2-exp)/(rz||1);
        const cc=typeof c==='function'?c(j/segs,i/rings,x,y,z):c;
        const ff=typeof f==='function'?f(j/segs,i/rings):f;
        v(tx([x,y,z]),tn(unit([nx,ny,nz])),cc,ff);
      }
    }
    for(let i=0;i<rings;i++){
      for(let j=0;j<segs;j++){
        const a=base+i*(segs+1)+j,b=a+1,cc=a+segs+1,d=cc+1;
        quad(a,cc,d,b);
      }
    }
  }
  // Crisp chamfered mechanical box with sharp shaded faces + gleaming 45-deg bevels.
  function bevelBox(center,size,bevel,c,f=DEF_FIN,rot=null){
    const [sx,sy,sz]=size;
    const b=Math.min(bevel,sx*.38,sy*.38,sz*.38);
    const hx=sx*.5,hy=sy*.5,hz=sz*.5,ix=hx-b,iy=hy-b,iz=hz-b;
    const {tx,tn}=makeXform(center,rot);
    const cc=colorOf(c);
    const emitQuad=(p0,p1,p2,p3,nn)=>{
      const fn=tn(unit(nn));
      quad(v(tx(p0),fn,cc,f),v(tx(p1),fn,cc,f),v(tx(p2),fn,cc,f),v(tx(p3),fn,cc,f));
    };
    const emitTri=(p0,p1,p2,nn)=>{
      const fn=tn(unit(nn));
      tri(v(tx(p0),fn,cc,f),v(tx(p1),fn,cc,f),v(tx(p2),fn,cc,f));
    };
    // 6 main faces
    emitQuad([-ix,-iy,hz],[ix,-iy,hz],[ix,iy,hz],[-ix,iy,hz],[0,0,1]);
    emitQuad([ix,-iy,-hz],[-ix,-iy,-hz],[-ix,iy,-hz],[ix,iy,-hz],[0,0,-1]);
    emitQuad([hx,-iy,iz],[hx,-iy,-iz],[hx,iy,-iz],[hx,iy,iz],[1,0,0]);
    emitQuad([-hx,-iy,-iz],[-hx,-iy,iz],[-hx,iy,iz],[-hx,iy,-iz],[-1,0,0]);
    emitQuad([-ix,hy,iz],[ix,hy,iz],[ix,hy,-iz],[-ix,hy,-iz],[0,1,0]);
    emitQuad([-ix,-hy,-iz],[ix,-hy,-iz],[ix,-hy,iz],[-ix,-hy,iz],[0,-1,0]);
    if(b<=1e-5)return;
    // 12 edge chamfers
    emitQuad([-ix,iy,hz],[ix,iy,hz],[ix,hy,iz],[-ix,hy,iz],[0,1,1]);
    emitQuad([ix,-iy,hz],[-ix,-iy,hz],[-ix,-hy,iz],[ix,-hy,iz],[0,-1,1]);
    emitQuad([ix,iy,-hz],[-ix,iy,-hz],[-ix,hy,-iz],[ix,hy,-iz],[0,1,-1]);
    emitQuad([-ix,-iy,-hz],[ix,-iy,-hz],[ix,-hy,-iz],[-ix,-hy,-iz],[0,-1,-1]);
    emitQuad([hx,iy,iz],[hx,iy,-iz],[ix,hy,-iz],[ix,hy,iz],[1,1,0]);
    emitQuad([-hx,iy,-iz],[-hx,iy,iz],[-ix,hy,iz],[-ix,hy,-iz],[-1,1,0]);
    emitQuad([hx,-iy,-iz],[hx,-iy,iz],[ix,-hy,iz],[ix,-hy,-iz],[1,-1,0]);
    emitQuad([-hx,-iy,iz],[-hx,-iy,-iz],[-ix,-hy,-iz],[-ix,-hy,iz],[-1,-1,0]);
    emitQuad([ix,-iy,hz],[hx,-iy,iz],[hx,iy,iz],[ix,iy,hz],[1,0,1]);
    emitQuad([-hx,-iy,iz],[-ix,-iy,hz],[-ix,iy,hz],[-hx,iy,iz],[-1,0,1]);
    emitQuad([hx,-iy,-iz],[ix,-iy,-hz],[ix,iy,-hz],[hx,iy,-iz],[1,0,-1]);
    emitQuad([-ix,-iy,-hz],[-hx,-iy,-iz],[-hx,iy,-iz],[-ix,iy,-hz],[-1,0,-1]);
    // 8 corner bevel triangles
    emitTri([ix,iy,hz],[hx,iy,iz],[ix,hy,iz],[1,1,1]);
    emitTri([-ix,iy,hz],[-ix,hy,iz],[-hx,iy,iz],[-1,1,1]);
    emitTri([ix,-iy,hz],[ix,-hy,iz],[hx,-iy,iz],[1,-1,1]);
    emitTri([-ix,-iy,hz],[-hx,-iy,iz],[-ix,-hy,iz],[-1,-1,1]);
    emitTri([ix,iy,-hz],[ix,hy,-iz],[hx,iy,-iz],[1,1,-1]);
    emitTri([-ix,iy,-hz],[-hx,iy,-iz],[-ix,hy,-iz],[-1,1,-1]);
    emitTri([ix,-iy,-hz],[hx,-iy,-iz],[ix,-hy,-iz],[1,-1,-1]);
    emitTri([-ix,-iy,-hz],[-ix,-hy,-iz],[-hx,-iy,-iz],[-1,-1,-1]);
  }
  // Smooth variable-radius tube along 3D path with rotation-minimizing frame & crisp flat caps.
  function tube(path,radii,c,segs=10,f=DEF_FIN,{closed=false,capStart=true,capEnd=true}={}){
    const nPts=path.length;
    if(nPts<2)return;
    const dirs=path.map((p,i)=>{
      if(closed){
        const prev=path[(i-1+nPts)%nPts],next=path[(i+1)%nPts];
        return unit(sub(next,prev));
      }
      const prev=path[Math.max(0,i-1)],next=path[Math.min(nPts-1,i+1)];
      return unit(sub(next,prev));
    });
    let [u,w]=basis(dirs[0]);
    const frames=[[u,w]];
    for(let i=1;i<nPts;i++){
      const d=dirs[i];
      const proj=dot(u,d);
      const ortho=sub(u,scaleV(d,proj));
      if(Math.hypot(ortho[0],ortho[1],ortho[2])<1e-5){
        [u,w]=basis(d);
      }else{
        u=unit(ortho);
        w=unit(cross(d,u));
      }
      frames.push([u,w]);
    }
    const constEllipse=Array.isArray(radii)&&radii.length===2&&typeof radii[0]==='number'&&typeof radii[1]==='number'&&nPts>2;
    const radAt=k=>{
      if(!Array.isArray(radii))return [radii,radii];
      if(constEllipse)return [radii[0],radii[1]];
      const r=radii[Math.min(k,radii.length-1)];
      return Array.isArray(r)?[r[0],r[1]]:[r,r];
    };
    const isRgbColor=Array.isArray(c)&&c.length===3&&typeof c[0]==='number';
    const colAt=k=>{
      if(typeof c==='function')return c(nPts>1?k/(nPts-1):0);
      if(Array.isArray(c)&&!isRgbColor)return c[Math.min(k,c.length-1)];
      return c;
    };
    const finAt=k=>(Array.isArray(f)&&Array.isArray(f[0]))?f[Math.min(k,f.length-1)]:f;
    const base=pos.length/3;
    const count=closed?nPts+1:nPts;
    for(let i=0;i<count;i++){
      const k=i%nPts,p=path[k],[fu,fw]=frames[k];
      const [rx,ry]=radAt(k),cc=colAt(k),ff=finAt(k);
      for(let j=0;j<=segs;j++){
        const a=TAU*j/segs,ca=Math.cos(a),sa=Math.sin(a);
        const offset=add(scaleV(fu,ca*rx),scaleV(fw,sa*ry));
        const nn=unit(add(scaleV(fu,ca/(rx||1)),scaleV(fw,sa/(ry||1))));
        v(add(p,offset),nn,cc,ff);
      }
    }
    for(let i=0;i<count-1;i++){
      for(let j=0;j<segs;j++){
        const a=base+i*(segs+1)+j,b=a+1,cc=a+segs+1,d=cc+1;
        quad(a,b,d,cc);
      }
    }
    if(!closed&&capStart){
      const p=path[0],[fu,fw]=frames[0],dn=scaleV(dirs[0],-1);
      const [rx,ry]=radAt(0),cc=colAt(0),ff=finAt(0);
      const ctr=v(p,dn,cc,ff),ring0=pos.length/3;
      for(let j=0;j<segs;j++){
        const a=TAU*j/segs;
        v(add(p,add(scaleV(fu,Math.cos(a)*rx),scaleV(fw,Math.sin(a)*ry))),dn,cc,ff);
      }
      for(let j=0;j<segs;j++)tri(ctr,ring0+(j+1)%segs,ring0+j);
    }
    if(!closed&&capEnd){
      const last=nPts-1,p=path[last],[fu,fw]=frames[last],dn=dirs[last];
      const [rx,ry]=radAt(last),cc=colAt(last),ff=finAt(last);
      const ctr=v(p,dn,cc,ff),ring0=pos.length/3;
      for(let j=0;j<segs;j++){
        const a=TAU*j/segs;
        v(add(p,add(scaleV(fu,Math.cos(a)*rx),scaleV(fw,Math.sin(a)*ry))),dn,cc,ff);
      }
      for(let j=0;j<segs;j++)tri(ctr,ring0+j,ring0+(j+1)%segs);
    }
  }
  function rod(a,b,r1,r2,c,segs=10,f=DEF_FIN,caps=true){
    tube([a,b],[r1,r2],c,segs,f,{closed:false,capStart:caps,capEnd:caps});
  }
  function ring(center,norm,rx,ry,r,c,segs=20,n=7,f=DEF_FIN){
    const [u,w]=basis(norm);
    const pts=Array.from({length:segs},(_,i)=>{
      const a=TAU*i/segs;
      return add(center,add(scaleV(u,rx*Math.cos(a)),scaleV(w,ry*Math.sin(a))));
    });
    tube(pts,r,c,n,f,{closed:true});
  }
  // Oriented structural beam/plank/strut between two 3D points with crisp face normals.
  function beam(a,b,w,h,c,f=DEF_FIN,roll=0){
    const d=unit(sub(b,a));
    const [u0,w0]=basis(d);
    const cr=Math.cos(roll),sr=Math.sin(roll);
    const u=add(scaleV(u0,cr),scaleV(w0,sr));
    const vAx=unit(cross(d,u));
    const hw=w*.5,hh=h*.5;
    const corner=(p,sx,sy)=>add(p,add(scaleV(u,sx*hw),scaleV(vAx,sy*hh)));
    const cc=colorOf(c);
    const emitQ=(p0,p1,p2,p3,nn)=>quad(v(p0,nn,cc,f),v(p1,nn,cc,f),v(p2,nn,cc,f),v(p3,nn,cc,f));
    const a0=corner(a,-1,-1),a1=corner(a,1,-1),a2=corner(a,1,1),a3=corner(a,-1,1);
    const b0=corner(b,-1,-1),b1=corner(b,1,-1),b2=corner(b,1,1),b3=corner(b,-1,1);
    emitQ(a0,a1,b1,b0,scaleV(vAx,-1));
    emitQ(a1,a2,b2,b1,u);
    emitQ(a2,a3,b3,b2,vAx);
    emitQ(a3,a0,b0,b3,scaleV(u,-1));
    emitQ(a3,a2,a1,a0,scaleV(d,-1));
    emitQ(b0,b1,b2,b3,d);
  }
  // Lathe / body-of-revolution along local Y axis: profile = [[y, rx, rz, zOffset], ...]
  function lathe(profile,segs,c,f=DEF_FIN,{center=[0,0,0],rot=null,capBottom=true,capTop=true}={}){
    const {tx,tn}=makeXform(center,rot);
    const rows=profile.length-1;
    const pts=new Array((rows+1)*(segs+1));
    for(let i=0;i<=rows;i++){
      const row=profile[i],y=row[0],rx=row[1],rz=row[2]??rx,zOff=row[3]??0,xOff=row[4]??0;
      for(let j=0;j<=segs;j++){
        const a=TAU*j/segs;
        pts[i*(segs+1)+j]=[xOff+Math.sin(a)*rx,y,zOff+Math.cos(a)*rz];
      }
    }
    const base=pos.length/3;
    for(let i=0;i<=rows;i++){
      for(let j=0;j<=segs;j++){
        const jl=j>0?j-1:segs-1,jr=j<segs?j+1:1;
        const il=Math.max(0,i-1),ir=Math.min(rows,i+1);
        const du=sub(pts[i*(segs+1)+jr],pts[i*(segs+1)+jl]);
        const dv=sub(pts[ir*(segs+1)+j],pts[il*(segs+1)+j]);
        const lp=pts[i*(segs+1)+j];
        let nn=cross(du,dv);
        if(Math.hypot(nn[0],nn[1],nn[2])<1e-6)nn=[lp[0],i===0?-1:1,lp[2]];
        const cc=typeof c==='function'?c(j/segs,i/rows,lp):c;
        const ff=typeof f==='function'?f(j/segs,i/rows,lp):f;
        v(tx(lp),tn(unit(nn)),cc,ff);
      }
    }
    for(let i=0;i<rows;i++){
      for(let j=0;j<segs;j++){
        const a=base+i*(segs+1)+j,b=a+1,cc=a+segs+1,d=cc+1;
        quad(a,b,d,cc);
      }
    }
    if(capBottom&&profile[0][1]>1e-4){
      const y=profile[0][0],zOff=profile[0][3]??0,xOff=profile[0][4]??0;
      const dn=tn([0,-1,0]),cc=typeof c==='function'?c(.5,0,[xOff,y,zOff]):c,ff=typeof f==='function'?f(.5,0):f;
      const ctr=v(tx([xOff,y,zOff]),dn,cc,ff),r0=pos.length/3;
      for(let j=0;j<segs;j++)v(tx(pts[j]),dn,cc,ff);
      for(let j=0;j<segs;j++)tri(ctr,r0+(j+1)%segs,r0+j);
    }
    if(capTop&&profile[rows][1]>1e-4){
      const y=profile[rows][0],zOff=profile[rows][3]??0,xOff=profile[rows][4]??0;
      const dn=tn([0,1,0]),cc=typeof c==='function'?c(.5,1,[xOff,y,zOff]):c,ff=typeof f==='function'?f(.5,1):f;
      const ctr=v(tx([xOff,y,zOff]),dn,cc,ff),r0=pos.length/3;
      for(let j=0;j<segs;j++)v(tx(pts[rows*(segs+1)+j]),dn,cc,ff);
      for(let j=0;j<segs;j++)tri(ctr,r0+j,r0+(j+1)%segs);
    }
  }
  // Harbour-grade brass/steel riveted porthole with recessed glass/emissive pane.
  function porthole(center,norm,radius,frameCol='#9c7d4a',glassCol='#153244',glow=0,rivets=10){
    const [u,w,d]=basis(norm);
    const frameFin=[.26,.78,0];
    const glassFin=glow>0?[.16,.05,glow]:[.06,.35,0];
    ring(add(center,scaleV(d,radius*.10)),d,radius,radius,radius*.16,frameCol,18,6,frameFin);
    ring(add(center,scaleV(d,radius*.02)),d,radius*.82,radius*.82,radius*.07,'#21313d',14,5,[.45,.6,0]);
    const paneCtr=add(center,scaleV(d,radius*.02));
    const ctr=v(paneCtr,d,glassCol,glassFin),r0=pos.length/3;
    for(let j=0;j<14;j++){
      const a=TAU*j/14;
      const p=add(paneCtr,add(scaleV(u,Math.cos(a)*radius*.80),scaleV(w,Math.sin(a)*radius*.80)));
      v(p,d,glassCol,glassFin);
    }
    for(let j=0;j<14;j++)tri(ctr,r0+j,r0+(j+1)%14);
    for(let i=0;i<rivets;i++){
      const a=TAU*i/rivets;
      const rp=add(center,add(scaleV(d,radius*.22),add(scaleV(u,Math.cos(a)*radius*1.0),scaleV(w,Math.sin(a)*radius*1.0))));
      ball(rp,radius*.068,frameCol,frameFin,6,4);
    }
  }
  // Harbour-grade 6-spoke industrial valve wheel with stem and flange.
  function valve(center,norm,radius,col='#d84830'){
    const [u,w,d]=basis(norm);
    const finV=[.34,.45,0];
    ring(center,d,radius,radius,radius*.13,col,16,6,finV);
    rod(sub(center,scaleV(d,radius*.95)),add(center,scaleV(d,radius*.14)),radius*.16,radius*.14,'#536775',8,[.35,.75,0]);
    ring(sub(center,scaleV(d,radius*.82)),d,radius*.42,radius*.42,radius*.12,'#536775',10,5,[.35,.75,0]);
    for(let i=0;i<6;i++){
      const a=TAU*i/6;
      const rim=add(center,add(scaleV(u,Math.cos(a)*radius*.92),scaleV(w,Math.sin(a)*radius*.92)));
      rod(center,rim,radius*.075,radius*.075,col,5,finV,false);
    }
  }
  // Harbour-grade interlocking 90-degree alternating metal chain with optional gravity sag.
  function chain(a,b,links,linkR,col='#3a4c59',f=[.44,.78,0],sag=0){
    const d=unit(sub(b,a)),[u,w]=basis(d);
    for(let i=0;i<links;i++){
      const t=(i+.5)/links;
      const p=mixV(a,b,t);
      p[1]-=sag*4*t*(1-t);
      const norm=i%2?u:w;
      ring(p,norm,linkR*1.38,linkR*.78,linkR*.29,col,12,5,f);
    }
  }
  // Harbour-grade slatted expedition cargo crate with steel corner framing, diagonal braces & latches.
  function crate(center,size,woodCol='#c8965c',trimCol='#284354',rot=null){
    const [sx,sy,sz]=size,{tx}=makeXform(center,rot);
    const xform=p=>tx(p);
    bevelBox(center,[sx*.94,sy*.94,sz*.94],Math.min(sx,sy,sz)*.04,woodCol,[.74,.05,0],rot);
    const hx=sx*.5,hy=sy*.5,hz=sz*.5,t=Math.min(sx,sy,sz)*.075;
    const fM=[.38,.62,0],fS=[.72,.04,0];
    // Corner edge posts & horizontal frame bars
    for(const sx1 of [-1,1])for(const sz1 of [-1,1]){
      beam(xform([sx1*(hx-t*.5),-hy,sz1*(hz-t*.5)]),xform([sx1*(hx-t*.5),hy,sz1*(hz-t*.5)]),t,t,trimCol,fM);
    }
    for(const sy1 of [-1,1]){
      for(const sz1 of [-1,1])beam(xform([-hx,sy1*(hy-t*.5),sz1*(hz-t*.5)]),xform([hx,sy1*(hy-t*.5),sz1*(hz-t*.5)]),t,t,trimCol,fM);
      for(const sx1 of [-1,1])beam(xform([sx1*(hx-t*.5),sy1*(hy-t*.5),-hz]),xform([sx1*(hx-t*.5),sy1*(hy-t*.5),hz]),t,t,trimCol,fM);
    }
    // Slats & diagonal X-brace on front/back faces
    for(const sz1 of [-1,1]){
      beam(xform([-hx+t,-hy+t,sz1*(hz-t*.25)]),xform([hx-t,hy-t,sz1*(hz-t*.25)]),t*.78,t*.42,woodCol,fS);
      for(const sx1 of [-.28,.28])bevelBox(xform([sx1*sx,hy*.52,sz1*(hz+t*.12)]),[t*1.1,t*1.8,t*.5],t*.12,'#d4e4ea',[.26,.85,0],rot);
    }
    // Recessed carrying handle on top
    for(const sx1 of [-.18,.18])rod(xform([sx1*sx,hy,0]),xform([sx1*sx,hy+t*1.3,0]),t*.42,t*.42,trimCol,6,fM);
    rod(xform([-.20*sx,hy+t*1.3,0]),xform([.20*sx,hy+t*1.3,0]),t*.45,t*.45,'#e2833c',6,[.48,.12,0]);
  }
  function build(){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(nrm,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
    g.setAttribute('aFinish',new THREE.Float32BufferAttribute(fin,3));
    g.setIndex(idx);
    g.computeBoundingSphere();
    return g;
  }
  return {v,tri,quad,grid,ball,pill,bevelBox,tube,rod,ring,beam,lathe,porthole,valve,chain,crate,build,
    add,sub,scaleV,mixV,cross,dot,unit,basis};
}

// PBR material driven by per-vertex color + aFinish (roughness, metalness, emissive boost).
// Optional procedural 3D analytic normal bump & cavity AO (default 0 keeps legacy scenes identical).
let _cachedDetailTex=null;
// Offline procedural tileable PBR surface detail texture (R: rock/rust FBM height, G: brushed/wood grain, B: Worley cavity AO, A: roughness variance).
export function createProceduralDetailMaps(size=512){
  if(_cachedDetailTex)return _cachedDetailTex;
  const n=Math.max(128,Math.min(512,size));
  const data=new Uint8Array(n*n*4);
  const hash=(ix,iy,p)=>{
    const wx=((ix%p)+p)%p,wy=((iy%p)+p)%p;
    let h=(wx*374761393+wy*668265263)>>>0;
    h=Math.imul(h^(h>>>13),1274126177)>>>0;
    return((h^(h>>>16))>>>0)/4294967295;
  };
  const vnoise=(u,v,p)=>{
    const x=u*p,y=v*p,ix=Math.floor(x),iy=Math.floor(y);
    const fx=x-ix,fy=y-iy,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);
    const a=hash(ix,iy,p),b=hash(ix+1,iy,p),c=hash(ix,iy+1,p),d=hash(ix+1,iy+1,p);
    return(a+(b-a)*sx)+(c-a+(a-b-c+d)*sx)*sy;
  };
  const worley=(u,v,p)=>{
    const x=u*p,y=v*p,ix=Math.floor(x),iy=Math.floor(y);
    let md=2.0;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      const cx=ix+dx,cy=iy+dy;
      const px=cx+hash(cx,cy,p)*.82+.09;
      const py=cy+hash(cx+17,cy+53,p)*.82+.09;
      const dd=(px-x)*(px-x)+(py-y)*(py-y);
      if(dd<md)md=dd;
    }
    return Math.min(1,Math.sqrt(md));
  };
  for(let y=0;y<n;y++){
    const v=y/n;
    for(let x=0;x<n;x++){
      const u=x/n;
      const f1=vnoise(u,v,8),f2=vnoise(u,v,16),f3=vnoise(u,v,32),f4=vnoise(u,v,64);
      const rock=f1*.46+f2*.28+f3*.16+f4*.10;
      const streak=vnoise(u*1.0,v*0.25+f1*.08,16)*.55+vnoise(u,v*.5,32)*.30+Math.sin((u*24+f2*2.2)*Math.PI)*.075+.075;
      const wCell=worley(u,v,10);
      const wFine=worley(u,v,20);
      const cavity=1-Math.min(1,Math.pow(wCell,1.35)*.68+Math.pow(wFine,1.4)*.32);
      const roughVar=Math.max(0,Math.min(1,rock*.55+streak*.25+(1-cavity)*.20));
      const idx=(y*n+x)*4;
      data[idx]=Math.round(Math.max(0,Math.min(1,rock))*255);
      data[idx+1]=Math.round(Math.max(0,Math.min(1,streak))*255);
      data[idx+2]=Math.round(Math.max(0,Math.min(1,cavity))*255);
      data[idx+3]=Math.round(roughVar*255);
    }
  }
  const tex=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.minFilter=THREE.LinearMipmapLinearFilter;
  tex.magFilter=THREE.LinearFilter;
  tex.generateMipmaps=true;
  tex.needsUpdate=true;
  _cachedDetailTex=tex;
  return tex;
}

export function createKitMaterial({clearcoat=.24,clearcoatRoughness=.24,envMapIntensity=1.18,side=THREE.FrontSide,key='polar-kit-v1',microGrain=.024,bumpStrength=0,cavityAO=0,noiseFreq=3.2,detailTex=null,detailScale=.18,detailStrength=0}={}){
  const useDetail=Boolean(detailTex&&detailStrength>0.001);
  const m=new THREE.MeshPhysicalMaterial({
    vertexColors:true,roughness:.55,metalness:.15,clearcoat,clearcoatRoughness,envMapIntensity,side,
  });
  m.customProgramCacheKey=()=>`${key}-b${Math.round(bumpStrength*100)}-a${Math.round(cavityAO*100)}-d${useDetail?Math.round(detailStrength*100):0}`;
  m.onBeforeCompile=shader=>{
    if(useDetail)shader.uniforms.uDetailTex={value:detailTex};
    shader.vertexShader='attribute vec3 aFinish;\nvarying vec3 vFinish;\nvarying vec3 vKitPos;\nvarying vec3 vWorldPos;\nvarying vec3 vKitWorldN;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n vFinish=aFinish; vKitPos=position; vWorldPos=(modelMatrix*vec4(transformed,1.0)).xyz; vKitWorldN=normalize(mat3(modelMatrix)*objectNormal);');
    let frag=`${useDetail?'uniform sampler2D uDetailTex;\n':''}varying vec3 vFinish;\nvarying vec3 vKitPos;\nvarying vec3 vWorldPos;\nvarying vec3 vKitWorldN;\n`+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float micro=1.+${microGrain.toFixed(4)}*(sin(vKitPos.y*68.+sin(vKitPos.x*44.))*.6+cos(vKitPos.z*56.+vKitPos.x*32.)*.4);
        float nonGlow=1.-smoothstep(.15,.55,vFinish.z);
        diffuseColor.rgb*=mix(1.,micro,nonGlow);
        ${useDetail?`
        vec3 _tw=pow(abs(normalize(vKitWorldN)),vec3(4.0));
        _tw/=max(_tw.x+_tw.y+_tw.z,0.0001);
        float _ds=${detailScale.toFixed(4)};
        vec4 _dxy=texture2D(uDetailTex,vWorldPos.xy*_ds);
        vec4 _dyz=texture2D(uDetailTex,vWorldPos.yz*_ds);
        vec4 _dzx=texture2D(uDetailTex,vWorldPos.zx*_ds);
        vec4 _dt=_dxy*_tw.z+_dyz*_tw.x+_dzx*_tw.y;
        float _dMask=smoothstep(.10,.58,vFinish.x)*nonGlow;
        float _dVar=(_dt.r*.52+_dt.g*.28+.20)*0.48+0.76;
        float _dCavity=mix(1.0,0.68+0.32*_dt.b,${(detailStrength*0.85).toFixed(4)}*_dMask);
        diffuseColor.rgb*=mix(1.0,_dVar,${detailStrength.toFixed(4)}*_dMask)*_dCavity;`:''}
        ${cavityAO>0.001?`
        vec3 aoP=vWorldPos*${noiseFreq.toFixed(3)};
        float aoN1=sin(aoP.x*1.7+sin(aoP.y*1.3)*1.4)*cos(aoP.z*1.5-sin(aoP.x*1.1));
        float aoN2=sin(aoP.y*3.8+aoP.z*3.1)*cos(aoP.x*3.4);
        float aoN3=.5+.5*(aoN1*.65+aoN2*.35);
        float roughMask=smoothstep(.10,.62,vFinish.x)*nonGlow;
        float aoFactor=1.-${cavityAO.toFixed(4)}*roughMask*(.32+.68*clamp(aoN3,0.,1.));
        diffuseColor.rgb*=aoFactor;`:''}
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(vFinish.x${useDetail?`+(_dt.a-0.5)*${(detailStrength*0.36).toFixed(4)}*nonGlow`:''},.04,.98);
      `)
      .replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        metalnessFactor=clamp(vFinish.y,0.,1.);
      `)
      .replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*vFinish.z;
      `);
    if(bumpStrength>0.001||useDetail){
      frag=frag.replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        {
          float bMask=(1.-smoothstep(.15,.55,vFinish.z))*smoothstep(.12,.65,vFinish.x);
          if(bMask>0.005){
            vec3 grad=vec3(0.0);
            ${bumpStrength>0.001?`
            vec3 bp=vWorldPos*${noiseFreq.toFixed(3)};
            vec3 bp2=bp*2.37+vec3(1.7,-2.3,3.1);
            vec3 bp3=bp*4.91+vec3(-3.2,2.1,1.4);
            grad+=(vec3(
              cos(bp.x+sin(bp.y*1.3))*sin(bp.z*1.1)+.55*cos(bp2.x-bp2.z*.7)*cos(bp2.y)+.28*cos(bp3.x+bp3.y*.8),
              cos(bp.y+sin(bp.z*1.2))*sin(bp.x*1.1)+.55*cos(bp2.y+bp2.x*.6)*sin(bp2.z)+.28*cos(bp3.y-bp3.z*.9),
              cos(bp.z+sin(bp.x*1.3))*sin(bp.y*1.1)+.55*cos(bp2.z-bp2.y*.8)*sin(bp2.x)+.28*cos(bp3.z+bp3.x*.7)
            ))*${bumpStrength.toFixed(4)};`:''}
            ${useDetail?`
            float _eps=0.004;
            float _hx1=texture2D(uDetailTex,vWorldPos.zy*${detailScale.toFixed(4)}+vec2(_eps,0.0)).r-texture2D(uDetailTex,vWorldPos.zy*${detailScale.toFixed(4)}-vec2(_eps,0.0)).r;
            float _hy1=texture2D(uDetailTex,vWorldPos.xz*${detailScale.toFixed(4)}+vec2(0.0,_eps)).r-texture2D(uDetailTex,vWorldPos.xz*${detailScale.toFixed(4)}-vec2(0.0,_eps)).r;
            float _hz1=texture2D(uDetailTex,vWorldPos.xy*${detailScale.toFixed(4)}+vec2(_eps,0.0)).r-texture2D(uDetailTex,vWorldPos.xy*${detailScale.toFixed(4)}-vec2(_eps,0.0)).r;
            grad+=vec3(_hz1,_hy1,_hx1)*${(detailStrength*2.1).toFixed(4)};`:''}
            vec3 bumpView=(viewMatrix*vec4(grad,0.0)).xyz;
            normal=normalize(normal+bumpView*bMask);
          }
        }
      `);
    }
    shader.fragmentShader=frag;
  };
  return m;
}

// Full-screen HDR Post-Processing pipeline:
// Ultra path adds non-MSAA DepthTexture RT -> half-res SSAO + edge-aware blur -> quarter-res Screen-Space God Rays
// -> dual-scale Gaussian Bloom -> lightweight FXAA + Anamorphic Flare + subtle distant DoF + Storm Rain-on-Lens + ACES Filmic.
export function createPostFX(renderer){
  const isWebGL2=renderer.capabilities.isWebGL2;
  const useHalfFloat=isWebGL2&&(renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float'));
  const rtType=useHalfFloat?THREE.HalfFloatType:THREE.UnsignedByteType;
  const makeRT=(w,h,samples=0,type=rtType)=>new THREE.WebGLRenderTarget(Math.max(2,w),Math.max(2,h),{
    type,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,
    depthBuffer:samples>0,stencilBuffer:false,samples:isWebGL2?samples:0,
  });
  let width=2,height=2;
  let sceneRT=new THREE.WebGLRenderTarget(2,2,{type:rtType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:true,samples:isWebGL2?4:0});
  let fastRT=new THREE.WebGLRenderTarget(2,2,{type:rtType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:true,samples:0});
  let ultraDepthTex=null,ultraRT=null;
  if(isWebGL2){
    ultraDepthTex=new THREE.DepthTexture(2,2);
    ultraDepthTex.type=THREE.UnsignedIntType;
    ultraDepthTex.format=THREE.DepthFormat;
    ultraDepthTex.minFilter=THREE.NearestFilter;
    ultraDepthTex.magFilter=THREE.NearestFilter;
    ultraRT=new THREE.WebGLRenderTarget(2,2,{
      type:rtType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,
      depthBuffer:true,stencilBuffer:false,samples:0,depthTexture:ultraDepthTex,
    });
  }
  let bloomA=makeRT(2,2,0),bloomB=makeRT(2,2,0),bloomC=makeRT(2,2,0),bloomD=makeRT(2,2,0);
  let aoA=makeRT(2,2,0,THREE.UnsignedByteType),aoB=makeRT(2,2,0,THREE.UnsignedByteType);
  let rayRT=makeRT(2,2,0,THREE.UnsignedByteType);
  const tmpSize=new THREE.Vector2();
  const quadGeo=new THREE.BufferGeometry();
  quadGeo.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0],3));
  quadGeo.setAttribute('uv',new THREE.Float32BufferAttribute([0,0, 2,0, 0,2],2));
  const quadCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const quadScene=new THREE.Scene();
  const baseVert='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';

  const extractMat=new THREE.ShaderMaterial({
    uniforms:{tInput:{value:null},threshold:{value:.86},knee:{value:.38}},
    depthTest:false,depthWrite:false,vertexShader:baseVert,
    fragmentShader:`
      uniform sampler2D tInput; uniform float threshold,knee; varying vec2 vUv;
      void main(){
        vec3 c=texture2D(tInput,vUv).rgb;
        float br=max(c.r,max(c.g,c.b));
        float soft=clamp(br-threshold+knee,0.,2.*knee);
        soft=(soft*soft)/(4.*knee+.0001);
        float contrib=max(soft,br-threshold)/max(br,.0001);
        gl_FragColor=vec4(min(c*max(contrib,0.),vec3(4.)),1.);
      }`
  });

  const blurMat=new THREE.ShaderMaterial({
    uniforms:{tInput:{value:null},texel:{value:new THREE.Vector2()},dir:{value:new THREE.Vector2(1,0)}},
    depthTest:false,depthWrite:false,vertexShader:baseVert,
    fragmentShader:`
      uniform sampler2D tInput; uniform vec2 texel,dir; varying vec2 vUv;
      void main(){
        vec2 step=texel*dir;
        vec3 s=texture2D(tInput,vUv).rgb*.227027;
        s+=(texture2D(tInput,vUv+step*1.3846).rgb+texture2D(tInput,vUv-step*1.3846).rgb)*.316216;
        s+=(texture2D(tInput,vUv+step*3.2308).rgb+texture2D(tInput,vUv-step*3.2308).rgb)*.070270;
        gl_FragColor=vec4(s,1.);
      }`
  });

  const aoMat=new THREE.ShaderMaterial({
    uniforms:{tDepth:{value:null},texel:{value:new THREE.Vector2()},uNear:{value:.25},uFar:{value:240.}},
    depthTest:false,depthWrite:false,vertexShader:baseVert,
    fragmentShader:`
      uniform sampler2D tDepth; uniform vec2 texel; uniform float uNear,uFar; varying vec2 vUv;
      float linDepth(float d){ float z=d*2.-1.; return (2.*uNear*uFar)/max(uFar+uNear-z*(uFar-uNear),.0001); }
      void main(){
        float d0=texture2D(tDepth,vUv).r;
        if(d0>.9985){ gl_FragColor=vec4(1.); return; }
        float z0=linDepth(d0);
        float radius=clamp(14./max(z0,2.5),2.2,11.5);
        float occ=0.;
        for(int i=0;i<10;i++){
          float fi=float(i);
          float ang=fi*2.399963+fract(sin(dot(vUv,vec2(12.9898,78.233)))*43758.5453)*6.28318;
          float rr=(0.25+0.75*(fi/10.))*radius;
          vec2 suv=clamp(vUv+vec2(cos(ang),sin(ang))*texel*rr,vec2(0.002),vec2(0.998));
          float sz=linDepth(texture2D(tDepth,suv).r);
          float dz=z0-sz;
          float range=smoothstep(3.2,0.12,abs(dz))*smoothstep(0.04,0.22,dz);
          occ+=range*smoothstep(0.0,1.0,1.0-dz/max(z0*0.25,1.2));
        }
        float ao=clamp(1.-occ*0.18*(1.-smoothstep(55.,135.,z0)),0.42,1.0);
        gl_FragColor=vec4(ao,ao,ao,1.);
      }`
  });

  const aoBlurMat=new THREE.ShaderMaterial({
    uniforms:{tAO:{value:null},tDepth:{value:null},texel:{value:new THREE.Vector2()},uNear:{value:.25},uFar:{value:240.}},
    depthTest:false,depthWrite:false,vertexShader:baseVert,
    fragmentShader:`
      uniform sampler2D tAO,tDepth; uniform vec2 texel; uniform float uNear,uFar; varying vec2 vUv;
      float linDepth(float d){ float z=d*2.-1.; return (2.*uNear*uFar)/max(uFar+uNear-z*(uFar-uNear),.0001); }
      void main(){
        float z0=linDepth(texture2D(tDepth,vUv).r);
        float sum=0.,wt=0.;
        for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
          vec2 uv=vUv+vec2(float(x),float(y))*texel*1.5;
          float zd=abs(linDepth(texture2D(tDepth,uv).r)-z0);
          float w=exp(-zd*zd*.35);
          sum+=texture2D(tAO,uv).r*w; wt+=w;
        }
        float v=sum/max(wt,.0001);
        gl_FragColor=vec4(v,v,v,1.);
      }`
  });

  const rayMat=new THREE.ShaderMaterial({
    uniforms:{tScene:{value:null},tDepth:{value:null},uSun:{value:new THREE.Vector2(.5,.75)},uVis:{value:0.}},
    depthTest:false,depthWrite:false,vertexShader:baseVert,
    fragmentShader:`
      uniform sampler2D tScene,tDepth; uniform vec2 uSun; uniform float uVis; varying vec2 vUv;
      void main(){
        if(uVis<0.01){ gl_FragColor=vec4(0.); return; }
        vec2 delta=(uSun-vUv)*(0.72/14.);
        vec2 uv=vUv; float illum=1.0; vec3 acc=vec3(0.);
        for(int i=0;i<14;i++){
          uv+=delta;
          if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)break;
          float d=texture2D(tDepth,uv).r;
          vec3 sc=texture2D(tScene,uv).rgb;
          float skyMask=smoothstep(0.955,0.996,d);
          float bright=smoothstep(0.42,1.25,max(sc.r,max(sc.g,sc.b)));
          acc+=sc*skyMask*(0.45+0.55*bright)*illum*0.095;
          illum*=0.90;
        }
        float fall=1.-smoothstep(0.05,1.05,length((vUv-uSun)*vec2(1.1,0.9)));
        gl_FragColor=vec4(min(acc*uVis*(0.35+0.65*fall),vec3(1.6)),1.);
      }`
  });

  const compositeMat=new THREE.ShaderMaterial({
    uniforms:{
      tScene:{value:null},tBloom1:{value:null},tBloom2:{value:null},tAO:{value:null},tRays:{value:null},tDepth:{value:null},
      bloomStrength:{value:.36},exposure:{value:1.06},warmth:{value:0},
      vignette:{value:.20},chroma:{value:0},frost:{value:0},fury:{value:0},speed:{value:0},uTime:{value:0},
      uUseDepth:{value:0},uSSAO:{value:0},uGodRays:{value:0},uFlare:{value:0},uRainLens:{value:0},uDoF:{value:0},
      uSun:{value:new THREE.Vector2(.5,.75)},uRayColor:{value:new THREE.Color('#ffe6b0')},
      uNear:{value:.25},uFar:{value:240.},
      texel:{value:new THREE.Vector2()},
    },
    depthTest:false,depthWrite:false,vertexShader:baseVert,
    fragmentShader:`
      uniform sampler2D tScene,tBloom1,tBloom2,tAO,tRays,tDepth;
      uniform float bloomStrength,exposure,warmth,vignette,chroma,frost,fury,speed,uTime;
      uniform float uUseDepth,uSSAO,uGodRays,uFlare,uRainLens,uDoF,uNear,uFar;
      uniform vec2 texel,uSun; uniform vec3 uRayColor;
      varying vec2 vUv;
      vec3 aces(vec3 x){
        const float a=2.51,b=.03,c=2.43,d=.59,e=.14;
        return clamp((x*(a*x+b))/(x*(c*x+d)+e),0.,1.);
      }
      float linDepth(float d){ float z=d*2.-1.; return (2.*uNear*uFar)/max(uFar+uNear-z*(uFar-uNear),.0001); }
      float lumOf(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
      void main(){
        vec2 vp=(vUv-.5)*vec2(1.15,1.);
        float r2=dot(vp,vp);
        vec2 sampleUv=vUv;
        float rainGlint=0.0;
        if(uRainLens>.01){
          float edgeM=smoothstep(0.32,0.72,length(vp));
          vec2 rg=vUv*vec2(16.,9.);
          vec2 cell=floor(rg);
          vec2 f=fract(rg)-.5;
          float h=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);
          float dropY=fract(h+uTime*(0.24+0.36*h));
          vec2 dp=vec2(sin(h*23.4)*.24,(dropY-.5)*1.12);
          float dd=length((f-dp)*vec2(1.0,0.62));
          float drop=smoothstep(0.20,0.03,dd)*step(0.50,h)*edgeM;
          rainGlint=drop*smoothstep(-0.02,0.14,(f.y-dp.y));
          sampleUv=clamp(vUv+(f-dp)*drop*uRainLens*0.036,vec2(0.002),vec2(0.998));
        }
        vec3 col;
        if(chroma>.0005){
          vec2 off=(sampleUv-.5)*chroma*r2*.018;
          col=vec3(
            texture2D(tScene,sampleUv+off).r,
            texture2D(tScene,sampleUv).g,
            texture2D(tScene,sampleUv-off).b
          );
        }else{
          col=texture2D(tScene,sampleUv).rgb;
        }
        vec3 cN=texture2D(tScene,sampleUv+vec2(0.,texel.y)).rgb;
        vec3 cS=texture2D(tScene,sampleUv-vec2(0.,texel.y)).rgb;
        vec3 cE=texture2D(tScene,sampleUv+vec2(texel.x,0.)).rgb;
        vec3 cW=texture2D(tScene,sampleUv-vec2(texel.x,0.)).rgb;
        vec3 blurN=(cN+cS+cE+cW)*.25;
        if(uUseDepth>0.5){
          float lM=lumOf(col),lMin=min(lM,min(min(lumOf(cN),lumOf(cS)),min(lumOf(cE),lumOf(cW))));
          float lMax=max(lM,max(max(lumOf(cN),lumOf(cS)),max(lumOf(cE),lumOf(cW))));
          if(lMax-lMin>max(0.06,lMax*0.14)){
            col=mix(col,blurN,0.42);
          }else{
            col+=clamp(col-blurN,-.10,.10)*.24;
          }
          if(uDoF>.01){
            float z0=linDepth(texture2D(tDepth,sampleUv).r);
            float dBlur=smoothstep(68.,178.,z0)*uDoF;
            if(dBlur>0.01){
              vec2 offD=texel*2.4*dBlur;
              vec3 farAvg=(texture2D(tScene,sampleUv+offD).rgb+texture2D(tScene,sampleUv-offD).rgb
                          +texture2D(tScene,sampleUv+vec2(offD.x,-offD.y)).rgb+texture2D(tScene,sampleUv+vec2(-offD.x,offD.y)).rgb)*.25;
              col=mix(col,farAvg,dBlur*0.52);
            }
          }
        }else{
          col+=clamp(col-blurN,-.12,.12)*.26;
        }
        if(uUseDepth>0.5&&uSSAO>.01){
          float ao=texture2D(tAO,sampleUv).r;
          col*=mix(1.0,ao,uSSAO*0.58);
        }
        vec3 b1=texture2D(tBloom1,sampleUv).rgb;
        vec3 b2=texture2D(tBloom2,sampleUv).rgb;
        col+=(b1*.58+b2*.42)*bloomStrength;
        if(uUseDepth>0.5&&uGodRays>.01){
          col+=texture2D(tRays,sampleUv).rgb*uRayColor*uGodRays*0.62;
        }
        if(uFlare>.01&&uSun.x>-0.15&&uSun.x<1.15&&uSun.y>-0.15&&uSun.y<1.15){
          float dy=abs(vUv.y-uSun.y);
          float dx=abs(vUv.x-uSun.x);
          float hStreak=exp(-dy*52.)*exp(-dx*2.4);
          col+=mix(vec3(0.45,0.78,1.0),uRayColor,0.55)*hStreak*uFlare*0.32;
        }
        if(rainGlint>0.001){
          col+=vec3(0.76,0.92,1.0)*rainGlint*uRainLens*0.28;
        }
        col=aces(col*exposure);
        float luma=dot(col,vec3(.2126,.7152,.0722));
        vec3 shadowTint=mix(vec3(.94,.99,1.05),vec3(1.00,.93,1.04),warmth);
        vec3 hiTint=mix(vec3(1.03,1.01,.97),vec3(1.08,1.00,.91),warmth);
        col*=mix(shadowTint,hiTint,smoothstep(.15,.85,luma));
        float sat=1.10+.07*warmth;
        col=mix(vec3(luma),col,sat);
        float vig=1.-smoothstep(.38,.98,r2)*vignette;
        col*=vig;
        if(speed>.01){
          float ang=atan(vp.y,vp.x);
          float streak=pow(max(.5+.5*sin(ang*38.+uTime*12.)*cos(ang*23.-uTime*9.),.0001),5.);
          float edgeMask=smoothstep(.26,.78,r2);
          col+=vec3(.78,.96,1.)*streak*edgeMask*speed*.22;
        }
        if(frost>.01){
          float ang=atan(vp.y,vp.x);
          float iceCryst=.5+.5*sin(ang*18.+sin(r2*26.)*2.4)*cos(vUv.x*42.-vUv.y*38.);
          float rim=smoothstep(.24,.82,r2)*(0.55+0.45*iceCryst);
          col=mix(col,vec3(.76,.94,1.02),rim*frost*.42);
        }
        if(fury>.01){
          float rim=smoothstep(.30,.88,r2)*(.75+.25*sin(uTime*9.));
          col+=vec3(.95,.28,.08)*rim*fury*.28;
        }
        col=pow(max(col,vec3(0.)),vec3(1./2.2));
        gl_FragColor=vec4(col,1.);
      }`
  });

  const quad=new THREE.Mesh(quadGeo,compositeMat);
  quad.frustumCulled=false;quadScene.add(quad);
  const stats={draws:0,triangles:0};

  function syncSize(){
    const sz=renderer.getDrawingBufferSize(tmpSize);
    const w=Math.max(2,Math.floor(sz.x)),h=Math.max(2,Math.floor(sz.y));
    if(w===width&&h===height)return;
    width=w;height=h;
    sceneRT.setSize(w,h);
    fastRT.setSize(w,h);
    if(ultraRT)ultraRT.setSize(w,h);
    const w1=Math.max(2,w>>1),h1=Math.max(2,h>>1);
    const w2=Math.max(2,w>>2),h2=Math.max(2,h>>2);
    bloomA.setSize(w1,h1);bloomB.setSize(w1,h1);
    bloomC.setSize(w2,h2);bloomD.setSize(w2,h2);
    aoA.setSize(w1,h1);aoB.setSize(w1,h1);
    rayRT.setSize(w2,h2);
  }

  function render(scene,camera,{
    bloom=.34,threshold=.84,exposure=1.06,warmth=0,vignette=.18,chroma=0,frost=0,fury=0,speed=0,time=0,
    enabled=true,lite=false,ultra=false,ssao=0,godRays=0,sunScreen=[.5,.75],sunVis=0,rayColor='#ffe6b0',
    flare=0,rainLens=0,dof=0,near=.25,far=240,
  }={}){
    if(!enabled){
      renderer.toneMapping=THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure=exposure;
      renderer.setRenderTarget(null);
      renderer.render(scene,camera);
      stats.draws=renderer.info.render.calls;
      stats.triangles=renderer.info.render.triangles;
      return;
    }
    syncSize();
    renderer.toneMapping=THREE.NoToneMapping;
    const useUltra=Boolean(ultra&&ultraRT&&ultraDepthTex);
    const activeRT=useUltra?ultraRT:(lite?fastRT:sceneRT);
    renderer.setRenderTarget(activeRT);
    renderer.clear();
    renderer.render(scene,camera);
    stats.draws=renderer.info.render.calls;
    stats.triangles=renderer.info.render.triangles;

    if(useUltra){
      if(ssao>.01){
        aoMat.uniforms.tDepth.value=ultraDepthTex;
        aoMat.uniforms.texel.value.set(1/aoA.width,1/aoA.height);
        aoMat.uniforms.uNear.value=near;aoMat.uniforms.uFar.value=far;
        quad.material=aoMat;renderer.setRenderTarget(aoA);renderer.render(quadScene,quadCam);
        aoBlurMat.uniforms.tAO.value=aoA.texture;aoBlurMat.uniforms.tDepth.value=ultraDepthTex;
        aoBlurMat.uniforms.texel.value.set(1/aoB.width,1/aoB.height);
        aoBlurMat.uniforms.uNear.value=near;aoBlurMat.uniforms.uFar.value=far;
        quad.material=aoBlurMat;renderer.setRenderTarget(aoB);renderer.render(quadScene,quadCam);
      }
      if(godRays>.01&&sunVis>.01){
        rayMat.uniforms.tScene.value=activeRT.texture;
        rayMat.uniforms.tDepth.value=ultraDepthTex;
        rayMat.uniforms.uSun.value.set(sunScreen[0],sunScreen[1]);
        rayMat.uniforms.uVis.value=sunVis;
        quad.material=rayMat;renderer.setRenderTarget(rayRT);renderer.render(quadScene,quadCam);
      }
    }

    if(lite&&!useUltra){
      extractMat.uniforms.tInput.value=activeRT.texture;
      extractMat.uniforms.threshold.value=threshold;
      quad.material=extractMat;
      renderer.setRenderTarget(bloomC);
      renderer.render(quadScene,quadCam);
      blurMat.uniforms.texel.value.set(1/bloomC.width,1/bloomC.height);
      blurMat.uniforms.tInput.value=bloomC.texture;blurMat.uniforms.dir.value.set(1.8,0);
      quad.material=blurMat;
      renderer.setRenderTarget(bloomD);renderer.render(quadScene,quadCam);
      blurMat.uniforms.tInput.value=bloomD.texture;blurMat.uniforms.dir.value.set(0,1.8);
      renderer.setRenderTarget(bloomC);renderer.render(quadScene,quadCam);
      compositeMat.uniforms.tScene.value=activeRT.texture;
      compositeMat.uniforms.tBloom1.value=bloomC.texture;
      compositeMat.uniforms.tBloom2.value=bloomC.texture;
    }else{
      extractMat.uniforms.tInput.value=activeRT.texture;
      extractMat.uniforms.threshold.value=threshold;
      quad.material=extractMat;
      renderer.setRenderTarget(bloomA);
      renderer.render(quadScene,quadCam);
      blurMat.uniforms.texel.value.set(1/bloomA.width,1/bloomA.height);
      blurMat.uniforms.tInput.value=bloomA.texture;blurMat.uniforms.dir.value.set(1.2,0);
      quad.material=blurMat;
      renderer.setRenderTarget(bloomB);renderer.render(quadScene,quadCam);
      blurMat.uniforms.tInput.value=bloomB.texture;blurMat.uniforms.dir.value.set(0,1.2);
      renderer.setRenderTarget(bloomA);renderer.render(quadScene,quadCam);
      blurMat.uniforms.texel.value.set(1/bloomC.width,1/bloomC.height);
      blurMat.uniforms.tInput.value=bloomA.texture;blurMat.uniforms.dir.value.set(1.6,0);
      renderer.setRenderTarget(bloomC);renderer.render(quadScene,quadCam);
      blurMat.uniforms.tInput.value=bloomC.texture;blurMat.uniforms.dir.value.set(0,1.6);
      renderer.setRenderTarget(bloomD);renderer.render(quadScene,quadCam);
      blurMat.uniforms.tInput.value=bloomD.texture;blurMat.uniforms.dir.value.set(2.4,0);
      renderer.setRenderTarget(bloomC);renderer.render(quadScene,quadCam);
      blurMat.uniforms.tInput.value=bloomC.texture;blurMat.uniforms.dir.value.set(0,2.4);
      renderer.setRenderTarget(bloomD);renderer.render(quadScene,quadCam);
      compositeMat.uniforms.tScene.value=activeRT.texture;
      compositeMat.uniforms.tBloom1.value=bloomA.texture;
      compositeMat.uniforms.tBloom2.value=bloomD.texture;
    }
    compositeMat.uniforms.tAO.value=aoB.texture;
    compositeMat.uniforms.tRays.value=rayRT.texture;
    compositeMat.uniforms.tDepth.value=ultraDepthTex;
    compositeMat.uniforms.uUseDepth.value=useUltra?1:0;
    compositeMat.uniforms.uSSAO.value=useUltra?ssao:0;
    compositeMat.uniforms.uGodRays.value=useUltra?godRays*sunVis:0;
    compositeMat.uniforms.uFlare.value=flare*Math.max(sunVis,.35);
    compositeMat.uniforms.uRainLens.value=rainLens;
    compositeMat.uniforms.uDoF.value=useUltra?dof:0;
    compositeMat.uniforms.uSun.value.set(sunScreen[0],sunScreen[1]);
    compositeMat.uniforms.uRayColor.value.set(rayColor);
    compositeMat.uniforms.uNear.value=near;
    compositeMat.uniforms.uFar.value=far;
    compositeMat.uniforms.bloomStrength.value=bloom;
    compositeMat.uniforms.exposure.value=exposure;
    compositeMat.uniforms.warmth.value=warmth;
    compositeMat.uniforms.vignette.value=vignette;
    compositeMat.uniforms.chroma.value=chroma;
    compositeMat.uniforms.frost.value=frost;
    compositeMat.uniforms.fury.value=fury;
    compositeMat.uniforms.speed.value=speed;
    compositeMat.uniforms.uTime.value=time;
    compositeMat.uniforms.texel.value.set(1/width,1/height);
    quad.material=compositeMat;
    renderer.setRenderTarget(null);
    renderer.render(quadScene,quadCam);
  }

  function prewarm(scene,camera,{ultra=true,lite=false}={}){
    syncSize();
    const prevTarget=renderer.getRenderTarget();
    const prevTM=renderer.toneMapping;
    renderer.toneMapping=THREE.NoToneMapping;
    const useUltra=Boolean(ultra&&ultraRT&&ultraDepthTex);
    const activeRT=useUltra?ultraRT:(lite?fastRT:sceneRT);
    renderer.setRenderTarget(activeRT);
    renderer.clear();
    renderer.render(scene,camera);
    if(useUltra){
      aoMat.uniforms.tDepth.value=ultraDepthTex;
      aoMat.uniforms.texel.value.set(1/aoA.width,1/aoA.height);
      quad.material=aoMat;renderer.setRenderTarget(aoA);renderer.render(quadScene,quadCam);
      aoBlurMat.uniforms.tAO.value=aoA.texture;aoBlurMat.uniforms.tDepth.value=ultraDepthTex;
      aoBlurMat.uniforms.texel.value.set(1/aoB.width,1/aoB.height);
      quad.material=aoBlurMat;renderer.setRenderTarget(aoB);renderer.render(quadScene,quadCam);
      rayMat.uniforms.tScene.value=activeRT.texture;rayMat.uniforms.tDepth.value=ultraDepthTex;
      rayMat.uniforms.uVis.value=1;
      quad.material=rayMat;renderer.setRenderTarget(rayRT);renderer.render(quadScene,quadCam);
    }
    extractMat.uniforms.tInput.value=activeRT.texture;
    quad.material=extractMat;renderer.setRenderTarget(bloomA);renderer.render(quadScene,quadCam);
    blurMat.uniforms.texel.value.set(1/bloomA.width,1/bloomA.height);
    blurMat.uniforms.tInput.value=bloomA.texture;blurMat.uniforms.dir.value.set(1.2,0);
    quad.material=blurMat;renderer.setRenderTarget(bloomB);renderer.render(quadScene,quadCam);
    renderer.setRenderTarget(prevTarget);
    renderer.toneMapping=prevTM;
  }

  function dispose(){
    sceneRT.dispose();fastRT.dispose();ultraRT?.dispose();ultraDepthTex?.dispose();
    bloomA.dispose();bloomB.dispose();bloomC.dispose();bloomD.dispose();
    aoA.dispose();aoB.dispose();rayRT.dispose();
    quadGeo.dispose();extractMat.dispose();blurMat.dispose();aoMat.dispose();aoBlurMat.dispose();rayMat.dispose();compositeMat.dispose();
  }
  return {render,prewarm,resize:syncSize,dispose,stats};
}

// Procedural HDR-feel equirectangular PMREM environments for all 6 ocean & polar biomes!
export function createPolarEnvironment(renderer,kind='polar'){
  const pmrem=new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=256;
  const ctx=canvas.getContext('2d');
  const palettes={
    sunrise:    ['#1a2558','#5c4680','#ee8454','#ffddb2','#d4b9c8','#90a6cc','#4d628c'],
    polar:      ['#114b98','#4294d4','#b4e2f6','#eef9ff','#b5e1ee','#5394b0','#16445f'],
    coral:      ['#0e68bc','#38b8e6','#96eaf2','#fff0c4','#7ad8d8','#18889c','#084a5e'],
    kelp:       ['#0a3632','#1c6448','#869c4c','#f8d46c','#4e723c','#124432','#09221c'],
    abyss:      ['#040814','#0a1e38','#10405a','#227084','#162038','#0a1428','#03060e'],
    scrap_port: ['#2d1538','#8c2f34','#e06636','#ffbd64','#a84434','#5c2224','#281014'],
    stormy_cape:['#0b1828','#193044','#2a4e64','#60889a','#284c5c','#123240','#081822'],
  };
  const pal=palettes[kind]||palettes.polar;
  const sky=ctx.createLinearGradient(0,0,0,256);
  [0,.24,.44,.51,.58,.76,1].forEach((stop,i)=>sky.addColorStop(stop,pal[i]));
  ctx.fillStyle=sky;
  ctx.fillRect(0,0,512,256);
  if(kind==='abyss'){
    for(const [x,w,col] of [[90,54,'rgba(48,232,255,.85)'],[360,48,'rgba(255,68,182,.82)'],[230,36,'rgba(255,168,54,.65)']]){
      const g=ctx.createLinearGradient(x-w,0,x+w,0);
      g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.5,col);g.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle=g;ctx.fillRect(x-w,68,w*2,110);
    }
  }else{
    for(let i=0;i<28;i++){
      const x=(i*73+29)%512,y=24+(i*23)%84,rx=36+(i%5)*16,ry=6+(i%3)*5;
      const g=ctx.createRadialGradient(x,y,2,x,y,rx);
      const cA=kind==='scrap_port'?'rgba(255,152,78,.42)':kind==='stormy_cape'?'rgba(98,142,172,.38)':kind==='kelp'?'rgba(248,218,128,.34)':kind==='sunrise'?'rgba(255,222,182,.45)':'rgba(255,254,248,.52)';
      g.addColorStop(0,cA);
      g.addColorStop(.6,'rgba(220,235,245,.12)');
      g.addColorStop(1,'rgba(255,255,255,0)');
      ctx.save();ctx.translate(x,y);ctx.scale(1,ry/rx);
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,rx,0,Math.PI*2);ctx.fill();ctx.restore();
    }
  }
  const sunX=kind==='sunrise'?312:kind==='scrap_port'?256:kind==='stormy_cape'?360:142;
  const sunY=kind==='sunrise'?114:kind==='scrap_port'?116:kind==='stormy_cape'?104:84;
  const halo=ctx.createRadialGradient(sunX,sunY,4,sunX,sunY,kind==='sunrise'||kind==='scrap_port'?118:84);
  if(kind==='abyss'){
    halo.addColorStop(0,'rgba(120,248,255,.95)');halo.addColorStop(.3,'rgba(36,162,224,.42)');halo.addColorStop(1,'rgba(0,0,0,0)');
  }else if(kind==='scrap_port'){
    halo.addColorStop(0,'rgba(255,242,190,1)');halo.addColorStop(.2,'rgba(255,148,58,.92)');halo.addColorStop(.55,'rgba(228,72,44,.38)');halo.addColorStop(1,'rgba(0,0,0,0)');
  }else if(kind==='stormy_cape'){
    halo.addColorStop(0,'rgba(232,248,255,.95)');halo.addColorStop(.24,'rgba(104,178,224,.55)');halo.addColorStop(1,'rgba(0,0,0,0)');
  }else{
    halo.addColorStop(0,'rgba(255,252,238,1)');
    halo.addColorStop(.16,kind==='sunrise'?'rgba(255,212,138,.95)':'rgba(255,244,214,.90)');
    halo.addColorStop(.45,kind==='sunrise'?'rgba(255,146,86,.36)':'rgba(232,246,255,.26)');
    halo.addColorStop(1,'rgba(255,255,255,0)');
  }
  ctx.fillStyle=halo;ctx.fillRect(0,0,512,256);
  if(kind==='stormy_cape'){
    const lh=ctx.createRadialGradient(148,118,2,148,118,38);
    lh.addColorStop(0,'rgba(255,232,142,.95)');lh.addColorStop(.4,'rgba(255,186,78,.28)');lh.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=lh;ctx.fillRect(0,0,512,256);
  }
  const bounce=ctx.createLinearGradient(0,128,0,220);
  bounce.addColorStop(0,kind==='scrap_port'?'rgba(255,142,88,.34)':kind==='abyss'?'rgba(42,198,238,.28)':'rgba(225,248,255,.32)');
  bounce.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=bounce;ctx.fillRect(0,128,512,92);
  const src=new THREE.CanvasTexture(canvas);
  src.mapping=THREE.EquirectangularReflectionMapping;
  src.colorSpace=THREE.SRGBColorSpace;
  const target=pmrem.fromEquirectangular(src);
  src.dispose();pmrem.dispose();
  return target;
}

// High-resolution tileable wave/ice detail field (used by glacier & ice details).
export function paintSwells(ctx,n){
  const img=ctx.createImageData(n,n),data=img.data;
  const f=2*Math.PI/n;
  let seed=67391;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const sum=new Float32Array(n*n*3);
  for(let i=0;i<36;i++){
    const freq=2+Math.floor(Math.pow(i,1.12)*.46),angle=random()*Math.PI,phase=random()*6.28;
    const kx=Math.round(Math.cos(angle)*freq),ky=Math.round(Math.sin(angle)*freq);
    if(!kx&&!ky)continue;
    const mag=Math.hypot(kx,ky),amp=1/(mag*Math.sqrt(mag));
    for(let y=0;y<n;y++){
      const yTerm=y*ky*f+phase,row=y*n*3;
      for(let x=0;x<n;x++){
        const a=x*kx*f+yTerm,c=Math.cos(a)*amp,s=Math.sin(a)*amp,p=row+x*3;
        sum[p]+=kx*c;sum[p+1]+=ky*c;sum[p+2]+=s;
      }
    }
  }
  for(let i=0,j=0;i<sum.length;i+=3,j+=4){
    data[j]=THREE.MathUtils.clamp(128+sum[i]*35,0,255);
    data[j+1]=THREE.MathUtils.clamp(128+sum[i+1]*35,0,255);
    data[j+2]=THREE.MathUtils.clamp(128+sum[i+2]*84+(random()-.5)*44,0,255);
    data[j+3]=255;
  }
  ctx.putImageData(img,0,0);
}

// Tileable wind-sculpted snow heightmap (sculpted sastrugi ridges + crystalline snow grain).
export function paintSnowBump(ctx,n){
  const img=ctx.createImageData(n,n),data=img.data;
  const f=2*Math.PI/n;
  let seed=91823;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let y=0;y<n;y++){
    const vy=y*f;
    for(let x=0;x<n;x++){
      const vx=x*f;
      const warp=Math.sin(vx*2+vy*3)*.72+Math.cos(vx*4-vy*2)*.38;
      const sastrugi=Math.sin(vy*6+vx*2+warp*1.7)*.45
        +Math.sin(vy*14-vx*3+warp*2.3)*.25
        +Math.cos(vx*10+vy*8+warp)*.16;
      const fine=Math.sin(vx*28+vy*22)*.07+(random()-.5)*.14;
      const val=THREE.MathUtils.clamp(128+(sastrugi+fine)*102,0,255);
      const p=(y*n+x)*4;
      data[p]=data[p+1]=data[p+2]=val;data[p+3]=255;
    }
  }
  ctx.putImageData(img,0,0);
}

function surfaceLight(material,clock,key,fragment,extraUniforms=null,extraHead=''){
  const prior=material.onBeforeCompile,priorKey=material.customProgramCacheKey();
  material.onBeforeCompile=shader=>{
    prior.call(material,shader);
    shader.uniforms.seaClock=clock;
    if(extraUniforms)Object.assign(shader.uniforms,extraUniforms);
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 seaPosition;')
      .replace('#include <project_vertex>','#include <project_vertex>\n seaPosition=(modelMatrix * vec4(transformed,1.)).xyz;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>\nvarying vec3 seaPosition; uniform float seaClock;${extraHead}`)
      .replace('#include <map_fragment>',fragment);
  };
  material.customProgramCacheKey=()=>key+priorKey;
}

// Sculpted glacial ice: deep crystalline strata, glowing subsurface turquoise translucency,
// crisp top snow-cap diamond sparkle and animated waterline caustic bounce.
export function glazeIce(material,clock){
  surfaceLight(material,clock,'glacier-v3',`
    float h=seaPosition.y;
    vec3 lookDir=normalize(cameraPosition-seaPosition);
    vec3 sunDir=normalize(vec3(-.57,.52,.64));
    vec2 p=vec2(seaPosition.x*.73+seaPosition.z,h);
    vec2 low=texture2D(map,p*vec2(.074,.041)).rg-.5;
    vec3 iceGrain=texture2D(map,p*vec2(.54,.38)+low*.055).rgb-.5;
    float camDist=length(cameraPosition-seaPosition);
    float nearFace=1.-smoothstep(10.,62.,camDist);
    float blue=1.-smoothstep(.70,.92,diffuseColor.r);
    float snowCap=smoothstep(.82,.97,diffuseColor.r);
    // Rich blue glacier strata and crisp internal fracture planes.
    float strata=p.y*15.+1.7*sin(p.x*.77)+.38*sin(p.x*2.91+p.y)+low.x*3.4;
    float shelves=smoothstep(.56,.98,cos(strata))*(.38+.62*nearFace);
    float vein=abs(sin(p.x*1.93+.46*h+low.y*1.85+iceGrain.x*.12));
    float fissure=(1.-smoothstep(.008,.062,vein))*smoothstep(-.04,.18,low.x)*nearFace;
    float microCrack=1.-smoothstep(.005,.024,abs(sin(p.x*6.8-h*4.8+iceGrain.y*2.6)));
    // Deep contact darkening right at the shelf base & crevices for sculptural punch.
    float creviceAO=.82+.18*smoothstep(-.18,.55,h);
    diffuseColor.rgb*=creviceAO*(.97+iceGrain.z*.09*nearFace+low.y*.32*blue);
    diffuseColor.rgb+=vec3(.085,.165,.195)*shelves*(.62+.58*low.x)*blue;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.003,.068,.185),fissure*.60);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.015,.13,.27),microCrack*.26*blue*nearFace);
    // Vivid subsurface glacial cyan-emerald glow on backlit ice walls.
    float backScatter=pow(clamp(dot(-lookDir,sunDir)*.5+.5,0.,1.),2.0);
    float depthBand=smoothstep(-.22,.35,h)*(1.-smoothstep(.95,4.8,h));
    diffuseColor.rgb+=vec3(.024,.185,.235)*blue*(.30+.55*backScatter)*depthBand;
    // Sparkling snow crystals on icy ledges (can trigger subtle HDR bloom).
    vec2 gCell=floor(seaPosition.xz*18.+seaPosition.y*10.);
    float gSeed=fract(sin(dot(gCell,vec2(127.1,311.7)))*43758.5453);
    float capGlint=step(.968,gSeed)*pow(max(0.,sin(gSeed*41.+dot(lookDir,vec3(15.,10.,12.)))),12.)*snowCap*nearFace;
    diffuseColor.rgb+=vec3(.95,1.05,1.15)*capGlint*.55;
    // Animated dancing ocean caustics reflecting up onto wet lower ice cliffs.
    vec2 wash=texture2D(map,p*vec2(.28,1.95)+vec2(seaClock*.048,-seaClock*.018)).rg-.5;
    vec2 wash2=texture2D(map,p*vec2(.52,2.8)-vec2(seaClock*.034,seaClock*.025)).rg-.5;
    float wet=1.-smoothstep(-.12,.40,h);
    float causticBand=smoothstep(-.16,.02,h)*(1.-smoothstep(.18,1.25,h));
    float causticWeb=pow(clamp(.5+.5*sin(p.x*11.+h*26.+wash.x*6.5+seaClock*1.9)*cos(p.x*7.8-wash2.y*5.4-seaClock*1.35),0.,1.),3.2);
    diffuseColor.rgb+=wet*vec3(.048,.22,.26)*(.35+.65*causticWeb);
    diffuseColor.rgb+=causticBand*vec3(.11,.34,.40)*causticWeb*nearFace*(.55+.45*blue);
  `);
}

// Merge static geometry instances grouped by material without changing a single vertex or normal.
export function createStaticBatch(){
  const groups=new Map();
  const pos=new THREE.Vector3(),nrm=new THREE.Vector3(),scl=new THREE.Vector3();
  const quat=new THREE.Quaternion(),euler=new THREE.Euler(),mat4=new THREE.Matrix4(),nmat=new THREE.Matrix3();
  function add(geometry,material,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,shadow=false){
    const key=shadow?'1':'0';
    let byMat=groups.get(material);
    if(!byMat){byMat=new Map();groups.set(material,byMat);}
    let bucket=byMat.get(key);
    if(!bucket){bucket={positions:[],normals:[],uvs:[],indices:[],shadow};byMat.set(key,bucket);}
    pos.set(x,y,z);scl.set(sx,sy,sz);quat.setFromEuler(euler.set(rx,ry,rz));
    mat4.compose(pos,quat,scl);nmat.getNormalMatrix(mat4);
    const p=geometry.attributes.position,n=geometry.attributes.normal,uv=geometry.attributes.uv;
    const base=bucket.positions.length/3;
    for(let i=0;i<p.count;i++){
      pos.fromBufferAttribute(p,i).applyMatrix4(mat4);
      bucket.positions.push(pos.x,pos.y,pos.z);
      if(n){nrm.fromBufferAttribute(n,i).applyNormalMatrix(nmat).normalize();bucket.normals.push(nrm.x,nrm.y,nrm.z);}
      if(uv)bucket.uvs.push(uv.getX(i),uv.getY(i));
    }
    if(geometry.index){
      for(const idx of geometry.index.array)bucket.indices.push(base+idx);
    }else{
      for(let i=0;i<p.count;i++)bucket.indices.push(base+i);
    }
  }
  function build(parent){
    const built=[];
    for(const [material,byMat] of groups){
      for(const bucket of byMat.values()){
        const g=new THREE.BufferGeometry();
        g.setAttribute('position',new THREE.Float32BufferAttribute(bucket.positions,3));
        if(bucket.normals.length)g.setAttribute('normal',new THREE.Float32BufferAttribute(bucket.normals,3));
        if(bucket.uvs.length)g.setAttribute('uv',new THREE.Float32BufferAttribute(bucket.uvs,2));
        g.setIndex(bucket.indices);
        const o=new THREE.Mesh(g,material);
        o.receiveShadow=true;o.castShadow=bucket.shadow;
        parent.add(o);built.push(o);
      }
    }
    groups.clear();
    return built;
  }
  return {add,build};
}

// Analytical multi-octave polar ocean (infinite crispness up close, zero tiled bitmap blur),
// physically inspired Fresnel sky/cloud/peak reflection, HDR solar glitter path, thin-film oil & sparkling snow.
export function oceanLight(material,oil,clippedOil,snow){
  const clock={value:0};
  const oilView={value:0};
  const weatherUniform={value:0};
  clock.oilView=oilView;
  clock.weather=weatherUniform;
  surfaceLight(material,clock,'swells-v3-analytic',`
    vec2 p=seaPosition.xz;
    vec3 look=normalize(cameraPosition-seaPosition);
    float dist=length(cameraPosition-seaPosition);
    float nearMask=1.-smoothstep(6.,52.,dist);
    float midMask=1.-smoothstep(24.,120.,dist);
    float t=seaClock;
    // 6-octave analytical Gerstner-style wave derivatives (silk-sharp at any distance, zero texture pixelation).
    vec2 dH=vec2(0.);
    float crest=0.;
    {
      vec2 d1=vec2(.86,.51); float ph1=dot(p,d1)*.48-t*1.15;
      float s1=sin(ph1),c1=cos(ph1); dH+=d1*(c1*.105); crest+=s1*.26;
      vec2 d2=vec2(-.42,.91); float ph2=dot(p,d2)*.82-t*1.55+s1*.45;
      float s2=sin(ph2),c2=cos(ph2); dH+=d2*(c2*.092); crest+=s2*.22;
      vec2 d3=vec2(.95,-.31); float ph3=dot(p,d3)*1.65-t*2.15+s2*.35;
      float s3=sin(ph3),c3=cos(ph3); dH+=d3*(c3*.115*midMask); crest+=s3*.20*midMask;
      vec2 d4=vec2(-.74,-.67); float ph4=dot(p,d4)*3.15-t*2.85+s3*.32;
      float s4=sin(ph4),c4=cos(ph4); dH+=d4*(c4*.098*midMask); crest+=s4*.16*midMask;
      vec2 d5=vec2(.28,.96); float ph5=dot(p,d5)*6.2-t*3.9+s4*.35;
      dH+=d5*(cos(ph5)*.082*nearMask); crest+=sin(ph5)*.12*nearMask;
      vec2 d6=vec2(-.88,.47); float ph6=dot(p,d6)*11.4+t*4.7+sin(ph5)*.28;
      dH+=d6*(cos(ph6)*.060*nearMask);
    }
    // Crisp high-frequency capillary ripples from procedural swell gradient field.
    vec2 micro1=(texture2D(map,p*.55+vec2(t*.045,-t*.06)).rg-.5)*.16*midMask;
    vec2 micro2=(texture2D(map,p*1.45+vec2(-t*.07,t*.05)).rg-.5)*.12*nearMask;
    vec3 seaNormal=normalize(vec3(-(dH.x+micro1.x+micro2.x),1.,-(dH.y+micro1.y+micro2.y)));
    vec3 refl=reflect(-look,seaNormal);
    vec3 sunDir=normalize(vec3(-.57,.34,.72));
    float ndv=clamp(dot(seaNormal,look),0.,1.);
    float fresnel=.025+.975*pow(1.-ndv,4.4);
    float bank=smoothstep(5.5,12.2,abs(p.x));
    // Deep jewel-like Antarctic ocean volume: midnight sapphire depths + glowing emerald-cyan wave crests.
    vec3 abyss=mix(vec3(.012,.068,.138),diffuseColor.rgb*vec3(.32,.66,.86),.55)*mix(.62,1.08,ndv);
    vec3 sssTint=vec3(.028,.40,.46);
    float sunThrough=pow(clamp(dot(-look,sunDir)*.5+.5,0.,1.),2.6);
    float crestLight=smoothstep(.06,.56,crest)*(0.26+0.55*sunThrough)*(1.-seaWeather*.55);
    vec3 waterBody=mix(abyss,sssTint,clamp(bank*.32+crestLight,0.,.72));
    // Crisp sunlit caustics flickering just below the surface near the viewer.
    float caust=.88+.12*sin(p.x*2.4+crest*5.+t*1.6)*cos(p.y*2.1-crest*4.-t*1.2);
    waterBody*=mix(caust,1.,smoothstep(10.,42.,dist));
    // Crisp sky, soft clouds and snow-peak reflection across the water surface.
    float skyY=clamp(refl.y,0.,1.);
    vec3 skyRefl=mix(vec3(.24,.56,.78),vec3(.032,.21,.56),pow(skyY,.55));
    vec3 stormRefl=mix(vec3(.26,.38,.48),vec3(.10,.18,.28),pow(skyY,.6));
    vec3 envCol=mix(skyRefl,stormRefl,seaWeather*.82);
    // Reflected alpine peaks silhouette along low reflection angles.
    float peakLine=.11+.06*abs(sin(atan(refl.x,refl.z)*6.+.9))+.03*sin(atan(refl.x,refl.z)*17.);
    float peakRefl=(1.-smoothstep(peakLine-.02,peakLine+.03,skyY))*smoothstep(-.02,.04,refl.y);
    envCol=mix(envCol,mix(vec3(.68,.84,.92),vec3(.42,.52,.60),seaWeather),peakRefl*.52);
    // Reflected sunlit cloud wisps.
    float rCloud=smoothstep(.25,.78,sin(refl.x*4.8+refl.z*2.7+t*.08)*cos(refl.z*3.6-refl.x*2.1)*.5+.5)*smoothstep(.06,.45,skyY);
    envCol=mix(envCol,vec3(.92,.97,1.),rCloud*.32*(1.-seaWeather*.7));
    diffuseColor.rgb=mix(waterBody,envCol,clamp(.08+.80*fresnel,0.,.84));
    // HDR solar glitter path (peaks exceed 1.0 to trigger soft cinematic Bloom sparkles!).
    float sunSpec=max(0.,dot(refl,sunDir));
    float broadGlow=pow(sunSpec,38.)*.16;
    float glint=pow(sunSpec,240.)*1.20+pow(sunSpec,1500.)*6.2;
    diffuseColor.rgb+=vec3(1.,.91,.74)*(broadGlow+glint)*(1.-seaWeather*.8);
    // Delicate lacy whitecaps on the sharpest swells and lapping ice-bank surf.
    float foamCap=smoothstep(.46,.72,crest+length(dH)*1.35);
    float bankFoam=smoothstep(.62,.96,sin(p.y*3.8+crest*4.2+t*1.4)*.5+.5+crest*.4)*bank;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.96,1.),clamp(foamCap*.34+bankFoam*.42,0.,.62));
  `,{seaWeather:weatherUniform},' uniform float seaWeather;');

  const petrol=`
    vec2 oilXY=seaPosition.xz;
    vec3 look=normalize(cameraPosition-seaPosition);
    float t=seaClock;
    vec2 centered=vMapUv-.5;
    float ang=atan(centered.y,centered.x);
    float dist=length(centered);
    float flow=sin(oilXY.x*.86+sin(oilXY.y*1.6+t*.51)+t*.14)+cos(oilXY.y*2.2-.19*t+sin(oilXY.x));
    float organicEdge=.455+.026*sin(ang*3.+t*.24+oilXY.y*.12)+.018*cos(ang*5.-t*.19)+.012*sin(ang*7.+flow*.7);
    float mask=1.-smoothstep(organicEdge-.062,organicEdge+.010,dist);
    if(mask<.015)discard;
    vec2 bend=vec2(sin(oilXY.y*3.+t*.45),flow);
    vec3 ink=texture2D(map,vMapUv+bend*.045).rgb;
    float thickness=3.0*flow+sin(4.4*flow+t*.42)+oilXY.x*.80+cos(oilXY.y*1.6-t*.25)*.85;
    float ndv=clamp(look.y,.08,1.);
    float phase=thickness+2.4*sqrt(max(.01,1.-.55*(1.-ndv*ndv)));
    vec3 film=.5+.5*cos(phase+vec3(.18,2.15,4.18));
    float bright=smoothstep(.04,.94,sin(flow+oilXY.y*.44+t*.28));
    float filament=smoothstep(.80,1.,sin(thickness*2.2+.75*sin(oilXY.x*4.4+t*.29)));
    float rimBand=smoothstep(organicEdge-.09,organicEdge-.022,dist)*smoothstep(organicEdge+.014,organicEdge-.028,dist);
    vec3 oilN=normalize(vec3(.09*cos(oilXY.x*2.5+flow),1.,.09*sin(oilXY.y*2.7-flow)));
    float oilFresnel=.06+.94*pow(1.-clamp(dot(oilN,look),0.,1.),3.5);
    float oilSpec=pow(max(0.,dot(reflect(-look,oilN),normalize(vec3(-.57,.34,.72)))),110.)*1.1;
    vec3 baseOil=vec3(.004,.008,.016)+ink*.22;
    diffuseColor.rgb=baseOil+film*(.045+bright*.25)*(.42+.58*filament)+vec3(.12,.22,.34)*oilFresnel*.32+vec3(1.15,1.02,.92)*oilSpec;
    diffuseColor.rgb+=mix(vec3(.20,.18,.32),vec3(.44,.32,.56),oilView)*rimBand*(.48+.42*flow*.25+.34*oilView);
    diffuseColor.a*=mask;
  `;
  function attachOil(mat,key){
    const prior=mat.onBeforeCompile,priorKey=mat.customProgramCacheKey();
    mat.onBeforeCompile=shader=>{
      prior.call(mat,shader);
      shader.uniforms.seaClock=clock;
      shader.uniforms.oilView=oilView;
      shader.vertexShader=shader.vertexShader
        .replace('#include <common>','#include <common>\nvarying vec3 seaPosition;')
        .replace('#include <project_vertex>','#include <project_vertex>\n seaPosition=(modelMatrix * vec4(transformed,1.)).xyz;');
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <common>','#include <common>\nvarying vec3 seaPosition; uniform float seaClock; uniform float oilView;')
        .replace('#include <map_fragment>',petrol);
    };
    mat.customProgramCacheKey=()=>key+priorKey;
  }
  attachOil(oil,'petrol-v3');
  attachOil(clippedOil,'petrol-clip-v3');

  // Sculpted sastrugi snow surface with crisp warm-sun/cool-trough contrast and HDR diamond sparkles.
  surfaceLight(snow,clock,'powder-v3',`
    vec2 p=seaPosition.xz;
    vec3 look=normalize(cameraPosition-seaPosition);
    float camDist=length(cameraPosition-seaPosition);
    float ridge=sin(p.y*1.35+.36*p.x+1.15*sin(p.x*.75-p.y*.58));
    float shade=.5+.5*cos(p.x*.52+.6*p.y+ridge);
    float drift=.5+.5*sin(.14*p.x+.38*p.y+sin(p.x*.54+p.y*.24)+.75*ridge);
    float grit=texture2D(map,p*.36).r;
    float crest=smoothstep(.68,1.,drift);
    float rough=1.-smoothstep(6.,44.,camDist);
    float detail=(grit-.88)*rough;
    // Pronounced polar snow palette: deep glacial sky-blue troughs vs warm creamy sunlit crests.
    vec3 coolShadow=vec3(.30,.54,.80);
    vec3 warmCrest=vec3(.97,.98,1.);
    diffuseColor.rgb*=mix(coolShadow,warmCrest,.26+.33*shade+.29*drift+.12*ridge);
    diffuseColor.rgb+=detail*.58+vec3(.13,.15,.16)*crest;
    float ridgelet=sin(p.y*21.+p.x*4.2+1.4*sin(p.x*3.+p.y*2.)+ridge*3.);
    float rime=smoothstep(.58,.99,cos(p.x*.24+p.y*.72+sin(p.y*1.2+p.x*.39)));
    diffuseColor.rgb-=vec3(.17,.14,.095)*rime*(.65+.35*ridgelet*rough);
    diffuseColor.rgb+=vec3(.14,.20,.29)*smoothstep(.74,.99,ridgelet)*crest*rough;
    diffuseColor.rgb*=.85+.14*cos(p.x*.36+p.y*.18+sin(p.y*.48));
    // Subsurface glacier blue ice veins showing through wind-swept patches.
    vec2 strata=texture2D(map,vec2(p.x+p.y*.46,p.y-.29*p.x)*.074).rg;
    float exposed=.38+.48*smoothstep(.07,.76,shade-drift*.31);
    float seam=1.-smoothstep(.15,.91,strata.g);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.44,.64),seam*exposed*rough);
    diffuseColor.rgb+=smoothstep(.90,.992,strata.r)*rough*.11;
    // Crisp HDR snow diamond glints (exceeding 1.0 slightly so Bloom gives delicate sunlit crystal twinkles).
    vec2 spCell=floor(p*17.);
    float spH1=fract(sin(dot(spCell,vec2(127.1,311.7)))*43758.5453);
    float spH2=fract(sin(dot(spCell,vec2(269.5,183.3)))*43758.5453);
    vec3 microN=normalize(vec3((spH1-.5)*1.45,1.,(spH2-.5)*1.45));
    vec3 halfV=normalize(look+normalize(vec3(-.57,.42,.70)));
    float glint=step(.915,spH1)*pow(max(0.,dot(microN,halfV)),56.)*rough;
    diffuseColor.rgb+=vec3(1.35,1.42,1.52)*glint;
  `);
  return clock;
}

// Cinematic polar skydome: Rayleigh zenith gradient, domain-warped volumetric sunlit clouds,
// 22-degree Antarctic ice halo, crisp volumetric sun shafts, three-curtain aurora & Milky Way stars.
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
      float fbm(vec2 p){
        float v=0.,a=.52;
        mat2 rot=mat2(.80,.60,-.60,.80);
        for(int i=0;i<5;i++){
          v+=a*cloudNoise(p);
          p=rot*p*2.04+vec2(17.1,9.3);
          a*=.49;
        }
        return v;
      }
      vec3 veil(vec2 p,float t,vec3 lowTint,vec3 highTint,float a,float scale){
        float fold=sin(4.6*scale*p.x+t+.32*sin(15.*p.x+t*1.2));
        float height=p.y-a-.068*fold-.030*sin(8.5*p.x-t*.9)-.052*cos(2.1*p.x+t*.7);
        float ray=.66+.22*sin(68.*p.x+t*3.8+3.4*fold)+.12*sin(195.*p.x-t*2.1);
        float broad=smoothstep(-.045,.048,height)*exp(-6.2*max(0.,height))*ray;
        float edge=exp(-54.*abs(height))*smoothstep(-.036,.004,height);
        return mix(lowTint,highTint,smoothstep(.008,.21,height))*(broad+edge*.62)*1.25;
      }
      vec3 nestDawn(vec2 p){
        if(p.y<.36){
          float w=sin(p.y*180.+1.7*sin(p.x*19.+polarTime*.43)+polarTime*.7);
          vec2 wave=vec2(p.x*7.+polarTime*.05,p.y*105.+w*.61);
          float swell=cloudNoise(wave)*.61+cloudNoise(wave*2.63)*.39;
          vec3 sea=mix(vec3(.012,.098,.178),vec3(.098,.272,.423),swell);
          sea+=vec3(.408,.583,.68)*smoothstep(.6,.855,swell)*(.62+.26*w);
          return mix(sea,horizon,smoothstep(.29,.36,p.y));
        }
        float sunX=-.28*min(screenAspect,1.46);
        float height=smoothstep(.64,1.06,p.y);
        vec3 col=mix(vec3(1.,.86,.74),vec3(.19,.45,.76),height);
        float warm=exp(-3.6*length((p-vec2(sunX,.76))*vec2(1.,1.85)));
        vec2 q=p*vec2(3.8,24.)+vec2(.016*polarTime,5.);
        float cloud=fbm(q);
        float litCloud=fbm(q+vec2(.14,-.18));
        vec3 cloudCol=mix(vec3(.86,.89,.95),vec3(1.,.96,.90),smoothstep(.35,.68,cloud-litCloud+.5));
        col=mix(col,cloudCol,.52*smoothstep(.47,.72,cloud)*smoothstep(.69,.90,p.y));
        col+=vec3(.42,.19,.06)*warm;
        float ridge=.612+.032*min(screenAspect,1.3)+.093*cloudNoise(vec2(6.*p.x,4.))
                    +.026*cloudNoise(vec2(21.*p.x,5.))+.011*cloudNoise(vec2(83.*p.x,7.));
        float cap=smoothstep(ridge-.027,ridge,p.y);
        cap*=.58+.39*sin(p.x*32.+2.*sin(p.x*20.));
        vec3 snow=mix(vec3(.52,.70,.82),vec3(.94,.96,.99),cap);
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
          float cosSun=dot(dir,sunDir);
          float d=length(dir-sunDir);
          float elevation=smoothstep(-.02,.72,y);
          vec3 zenith=vec3(.018,.18,.58);
          vec3 midSky=vec3(.20,.52,.84);
          day=mix(horizon,midSky,smoothstep(-.01,.24,y));
          day=mix(day,zenith,pow(elevation,.58));
          // Volumetric sun scatter + subtle shafts + 22-degree polar ice halo.
          float mie=.36*exp(-3.0*d)+.85*exp(-12.*d);
          float angSun=atan(dir.y-sunDir.y,dir.x-sunDir.x);
          float rays=(.11*pow(abs(sin(angSun*7.+polarTime*.05)),10.)+.06*pow(abs(sin(angSun*15.-1.)),16.))*exp(-d*2.4)*(1.-weather*.9);
          float iceHalo=exp(-pow((acos(clamp(cosSun,-1.,1.))-.384)/.040,2.))*.16*(1.-weather*.85);
          day+=vec3(1.1,.86,.56)*(mie+rays)+vec3(.96,.92,.88)*iceHalo;
          if(y>.008){
            vec2 layer=vec2(dir.x,dir.z)/(y+.11);
            vec2 cirrusUV=layer*vec2(1.1,2.6)+vec2(polarTime*.014,0.);
            float cirrus=fbm(cirrusUV+vec2(fbm(cirrusUV*.7)*.6,0.));
            float cirrusMask=smoothstep(.56,.78,cirrus)*smoothstep(.04,.22,y)*(1.-smoothstep(.45,.92,y));
            day=mix(day,vec3(.98,.99,1.04),cirrusMask*.38*(1.-weather*.5));
            vec2 cUV=layer*vec2(1.25,2.05)+vec2(polarTime*.024,.006*polarTime);
            vec2 warp=vec2(fbm(cUV*.65),fbm(cUV*.65+vec2(5.2,1.3)))*.45;
            float dens=fbm(cUV+warp);
            vec2 toSun=normalize(vec2(sunDir.x,sunDir.z))*.14;
            float litDens=fbm(cUV+warp+toSun);
            float selfLit=clamp(.54+(dens-litDens)*3.0,0.,1.);
            float cover=smoothstep(.48-weather*.08,.74-weather*.06,dens)*smoothstep(.024,.20,y)*(1.-smoothstep(.42,.88,y));
            vec3 cloudShade=mix(vec3(.42,.60,.76),vec3(.28,.38,.50),weather);
            vec3 cloudLight=mix(vec3(1.04,1.01,.96),vec3(.76,.82,.88),weather*.75);
            vec3 silverEdge=vec3(1.25,1.02,.76)*pow(max(0.,cosSun),6.)*(1.-dens)*1.25*(1.-weather*.8);
            vec3 cloudCol=mix(cloudShade,cloudLight,selfLit)+silverEdge;
            day=mix(day,cloudCol,cover*.93);
          }
          // HDR solar core triggering smooth filmic bloom.
          day+=vec3(1.85,1.68,1.34)*(1.-smoothstep(.025,.032,d))*(1.-weather*.85);
          vec3 stormDome=mix(horizon,vec3(.10,.19,.32),elevation);
          day=mix(day,stormDome,weather*.92);
        }
        if(night>.0){
          vec3 sky=mix(vec3(.10,.26,.38),vec3(.004,.016,.072),smoothstep(.34,.96,p.y));
          float mw=exp(-pow((p.x*.65+p.y-.92)*4.2,2.))*fbm(p*9.+vec2(3.,7.))*smoothstep(.42,.75,p.y);
          sky+=vec3(.09,.14,.26)*mw;
          for(int layer=0;layer<2;layer++){
            float sc=layer==0?62.:108.;
            vec2 cell=p*sc+float(layer)*19.3;
            float sparkle=hash21(floor(cell));
            float thresh=layer==0?.940:.964;
            float stars=(1.-smoothstep(.003,.085,length(fract(cell)-.5)))*step(thresh,sparkle);
            vec3 starCol=mix(vec3(.88,.96,1.15),vec3(1.15,1.02,.80),fract(sparkle*31.7));
            sky+=starCol*stars*(.75+.35*cos(polarTime*(2.2+float(layer))+sparkle*315.))*(layer==0?1.15:.72);
          }
          // Luminous HDR aurora curtains triggering ethereal emerald/violet bloom.
          sky+=veil(p,polarTime*.35,vec3(.08,1.05,.64),vec3(.34,.18,.78),.62,1.0);
          sky+=veil(p,polarTime*-.26+1.1,vec3(.14,.64,1.05),vec3(.52,.16,.74),.77,1.15)*.88;
          sky+=veil(p,polarTime*.19+2.4,vec3(.24,.98,.78),vec3(.62,.24,.78),.70,.82)*.52;
          float ridge=.529+.046*sin(11.*x)+.028*cos(18.*x)+.009*sin(81.*x);
          sky=mix(vec3(.036,.10,.20),sky,smoothstep(ridge-.002,ridge,p.y));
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
  for(let i=0;i<18;i++){
    const x=64+Math.sin(i*2.4)*i*1.9,y=64+Math.cos(i*2.4)*i*1.9;
    const g=ctx.createRadialGradient(x,y,2,x,y,34);
    g.addColorStop(0,'rgba(255,255,255,.86)');g.addColorStop(.62,'rgba(255,255,255,.24)');g.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  }
  return new THREE.CanvasTexture(canvas);
}

// Harbour-grade industrial Antarctic icebreaker oil tanker, continuous containment boom,
// sculpted RIB rescue launch (with twin outboards & twisted bronze propellers) and crew.
export function createResponse({ship,shipRoot,shipZ,worker,mesh,box,oval,m,geo}){
  const texture=smokeTexture();
  const plume=Array.from({length:16},()=>{
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,color:'#1a2632',transparent:true,depthWrite:false}));
    ship.add(sprite);return sprite;
  });
  const kitMat=createKitMaterial({clearcoat:.34,clearcoatRoughness:.20,envMapIntensity:1.28,key:'polar-vessel-v3',microGrain:.018});
  const F_HULL=[.54,.24,0],F_RED=[.62,.16,0],F_DECK=[.66,.14,0],F_WHITE=[.42,.10,0];
  const F_STEEL=[.26,.82,0],F_BRASS=[.24,.84,0],F_GLASS=[.05,.38,0],F_RUBBER=[.72,.04,0];
  const F_ORANGE=[.38,.12,0],F_CRANE=[.36,.28,0],F_OIL=[.12,.30,0],F_WARM=[.18,.04,1.65];
  const F_PORT=[.16,.05,2.2],F_STBD=[.16,.05,2.1];

  // --- 1. POLAR ICEBREAKER OIL TANKER (1 merged PBR Mesh + 1 spinning radar) ---
  const tk=createMeshKit();
  // Parametric double-curved icebreaker hull: flared raked bow, curved stern, anti-fouling bottom, waterline stripe & spill breach
  const hullHalfWidth=(u,v)=>{
    let w=4.05;
    if(u<.16){const t=u/.16;w=2.45+1.60*Math.sin(t*Math.PI*.5);}
    else if(u>.68){const t=(u-.68)/.32;w=4.05*Math.pow(Math.max(0,1-t*t),0.66);}
    const flare=.84+.16*Math.pow(v,.65)+(u>.70?.14*v*(u-.70)/.30:0);
    return w*flare;
  };
  const hullZ=(u,v)=>{
    const zBase=-13.3+u*29.5;
    const bowRake=u>.72?(u-.72)/.28*1.45*v:0;
    const sternRake=u<.12?(1-u/.12)*-.65*v:0;
    return zBase+bowRake+sternRake;
  };
  const hullY=(u,v)=>{
    const sheer=u>.72?((u-.72)/.28)**1.6*.72:(u<.14?((.14-u)/.14)**1.5*.28:0);
    return -1.42+v*(2.96+sheer);
  };
  for(const side of [-1,1]){
    tk.grid(34,14,(u,v)=>{
      const w=hullHalfWidth(u,v),z=hullZ(u,v),y=hullY(u,v);
      const plating=Math.sin(u*44)*.014;
      const rust=Math.sin(z*1.3+y*3.2)*.5+.5;
      let col='#1a3c50',fin=F_HULL;
      if(y<-.18){col='#7e2a23';fin=F_RED;}
      else if(y<-.02){col='#eef5f8';fin=F_WHITE;}
      else if(v>.91){col='#e5722e';fin=F_ORANGE;}
      else{
        const breach=side===1&&z>4.1&&z<6.5&&y<1.15;
        if(breach){col='#0d161f';fin=F_OIL;}
        else if(rust>.74&&y<.75){col='#3a3234';fin=F_HULL;}
        else col=plating>0?'#1d4257':'#173649';
      }
      return [side*w,y,z,col,fin];
    },{flip:side>0});
  }
  // Curved main weather deck & raised forecastle deck
  tk.grid(26,6,(u,v)=>{
    const side=2*v-1,w=hullHalfWidth(u,1)*.98,z=hullZ(u,1),y=hullY(u,1)-.04;
    const isFore=u>.78;
    return [side*w,y+(isFore?.52:0),z,isFore?'#2b4a5e':'#36647a',F_DECK];
  },{flip:true});
  // Transom stern closure & underwater bulbous bow
  tk.bevelBox([0,.10,-13.35],[5.1,2.7,.55],.16,'#18394c',F_HULL);
  tk.ball([0,-.42,15.8],[.92,.72,1.95],'#7e2a23',F_RED,14,10);
  // Forecastle bulkhead, anchor windlass, hawsepipes & Harbour-grade interlocking anchor chains + anchors
  tk.bevelBox([0,1.95,10.9],[6.4,.95,.32],.08,'#1d3e52',F_HULL);
  tk.rod([-1.15,2.58,12.2],[1.15,2.58,12.2],.36,.36,'#5b7382',14,F_STEEL);
  for(const side of [-1,1]){
    tk.bevelBox([side*1.25,2.42,12.2],[.30,.72,.68],.06,'#223c4d',F_HULL);
    tk.ring([side*.85,2.58,12.2],[1,0,0],.44,.44,.08,'#3a4d59',14,6,F_STEEL);
    // Hawsepipe collar + true alternating chain links + Hall stockless anchor on hull side
    const ax=side*2.72,az=12.6;
    tk.ring([ax,1.28,az],[side*.82,0,.57],.32,.32,.08,'#8c9aa4',12,5,F_STEEL);
    tk.chain([ax,1.25,az],[ax+side*.16,.15,az+.18],6,.11,'#32424d',F_STEEL);
    const ap=[ax+side*.16,-.05,az+.18];
    tk.rod([ap[0],ap[1]+.36,ap[2]],[ap[0],ap[1]-.42,ap[2]],.09,.11,'#2d3d49',8,F_STEEL);
    tk.beam([ap[0],ap[1]-.38,ap[2]-.44],[ap[0],ap[1]-.38,ap[2]+.44],.18,.22,'#2d3d49',F_STEEL);
    for(const fs of [-1,1]){
      tk.beam([ap[0],ap[1]-.36,ap[2]+fs*.36],[ap[0]+side*.06,ap[1]+.14,ap[2]+fs*.52],.15,.22,'#263440',F_STEEL);
    }
    // Rubber hull fenders & twin mooring bollards
    for(const z of [-4.5,-.5,3.5,7.5]){
      tk.rod([side*4.14,.62,z-.52],[side*4.14,.62,z+.52],.22,.22,'#19222b',10,F_RUBBER);
      tk.ring([side*4.14,.62,z-.30],[0,0,1],.24,.24,.04,'#455460',10,4,F_STEEL);
      tk.ring([side*4.14,.62,z+.30],[0,0,1],.24,.24,.04,'#455460',10,4,F_STEEL);
    }
    for(const z of [-2.8,2.2,8.4,11.6]){
      const bx=z>10?side*2.2:side*3.38,by=z>10?2.15:1.56;
      tk.bevelBox([bx,by,z],[.36,.12,.64],.03,'#203747',F_HULL);
      tk.rod([bx,by+.04,z-.16],[bx,by+.36,z-.16],.09,.10,'#223c4d',8,F_STEEL);
      tk.rod([bx,by+.04,z+.16],[bx,by+.36,z+.16],.09,.10,'#223c4d',8,F_STEEL);
    }
  }
  // Cargo tank domes, flanged oil manifold pipes & Harbour-grade 6-spoke red valve wheels
  for(let i=0;i<4;i++){
    const z=-2.2+i*3.65;
    tk.lathe([[1.50,1.28],[1.96,1.22],[2.16,1.12],[2.28,.75],[2.32,.12]],18,(u,v)=>v>.55?'#e4732d':'#446c80',F_ORANGE,{center:[0,0,z]});
    tk.ring([0,2.14,z],[0,1,0],1.14,1.14,.065,'#89a0ae',16,5,F_STEEL);
    // Cross-pipe + flange rings + red industrial valve
    tk.tube([[-2.35,1.88,z],[-1.25,2.08,z],[0,2.08,z],[1.25,2.08,z],[2.15,1.88,z]],.13,'#92a9b6',10,F_STEEL);
    for(const fx of [-1.85,-.95,.95,1.85])tk.ring([fx,fx===Math.sign(fx)*1.85?1.94:2.08,z],[1,0,0],.19,.19,.04,'#5d7482',10,4,F_STEEL);
    tk.valve([0,2.62,z],[0,1,0],.34,'#d9422e');
    if(i%2===0)tk.valve([-2.35,2.24,z],[0,1,0],.26,'#d9422e');
  }
  // Main longitudinal crude oil headers along port & starboard deck
  for(const [px,col,fin] of [[-2.35,'#98aebc',F_STEEL],[-1.88,'#839aa8',F_STEEL],[2.15,'#e06f2b',F_ORANGE]]){
    tk.rod([px,1.86,-4.2],[px,1.86,10.2],.15,.15,col,12,fin);
    for(let z=-3.2;z<=9.6;z+=2.55){
      tk.ring([px,1.86,z],[0,0,1],.21,.21,.045,'#516674',10,4,F_STEEL);
      tk.rod([px,1.52,z],[px,1.82,z],.07,.07,'#263f4f',6,F_HULL);
    }
  }
  // Elevated central anti-slip catwalk between bridge and forecastle
  tk.bevelBox([0,2.48,3.6],[.95,.08,14.6],.02,'#466678',F_STEEL);
  for(let z=-3.4;z<=10.6;z+=2.8){
    for(const side of [-1,1])tk.rod([side*.44,1.52,z],[side*.44,3.18,z],.035,.035,'#dce9f0',6,F_STEEL);
  }
  for(const side of [-1,1])for(const y of [2.84,3.18])tk.rod([side*.44,y,-3.4],[side*.44,y,10.6],.028,.028,'#e6f2f8',6,F_STEEL);

  // Midship marine lattice-boom cargo crane (pedestal, slewing ring, angled cab, true 4-chord Z-truss jib, sheaves & hook!)
  const cx=2.45,cz=5.2;
  tk.lathe([[1.50,.66],[2.85,.56],[3.02,.70],[3.26,.70],[3.38,.58]],16,'#e2a32e',F_CRANE,{center:[cx,0,cz]});
  tk.ring([cx,3.14,cz],[0,1,0],.74,.74,.07,'#324756',16,5,F_STEEL);
  tk.bevelBox([cx,4.08,cz-.15],[1.36,1.34,1.72],.14,'#e5a630',F_CRANE);
  tk.bevelBox([cx,4.22,cz+.72],[1.02,.66,.08],.03,'#14374d',F_GLASS);
  tk.bevelBox([cx+.69,4.22,cz+.10],[.08,.62,.96],.03,'#14374d',F_GLASS);
  // 4-chord open steel lattice jib boom angling up & forward toward the bow
  const jibA=[cx-.18,4.35,cz+.45],jibB=[cx-.65,7.65,cz+6.45];
  const jibOff=[[-.22,-.20],[.22,-.20],[.22,.20],[-.22,.20]];
  const jibPt=(t,ox,oy)=>{
    const taper=1-t*.48;
    return [jibA[0]+(jibB[0]-jibA[0])*t+ox*taper,jibA[1]+(jibB[1]-jibA[1])*t+oy*taper,jibA[2]+(jibB[2]-jibA[2])*t];
  };
  for(const [ox,oy] of jibOff)tk.rod(jibPt(0,ox,oy),jibPt(1,ox,oy),.055,.040,'#e2a32e',6,F_CRANE);
  for(let k=0;k<7;k++){
    const t0=k/7,t1=(k+1)/7;
    for(let c=0;c<4;c++){
      const [x0,y0]=jibOff[c],[x1,y1]=jibOff[(c+1)%4];
      tk.rod(jibPt(t0,x0,y0),jibPt(t0,x1,y1),.032,.032,'#d49226',5,F_CRANE,false);
      tk.rod(jibPt(t0,x0,y0),jibPt(t1,x1,y1),.028,.028,'#d49226',5,F_CRANE,false);
    }
  }
  // Sheave head, twin wire cables & heavy hook block
  tk.ring(jibB,[1,0,0],.26,.26,.06,'#314654',12,5,F_STEEL);
  tk.rod([cx-.15,4.78,cz-.72],jibB,.03,.03,'#445a68',5,F_STEEL);
  const hookY=4.25;
  tk.rod([jibB[0]-.08,jibB[1],jibB[2]],[jibB[0]-.08,hookY,jibB[2]],.025,.025,'#425663',5,F_STEEL);
  tk.rod([jibB[0]+.08,jibB[1],jibB[2]],[jibB[0]+.08,hookY,jibB[2]],.025,.025,'#425663',5,F_STEEL);
  tk.bevelBox([jibB[0],hookY-.12,jibB[2]],[.32,.42,.22],.05,'#e2a32e',F_CRANE);
  tk.tube([[jibB[0],hookY-.34,jibB[2]],[jibB[0]+.12,hookY-.56,jibB[2]],[jibB[0],hookY-.72,jibB[2]],[jibB[0]-.16,hookY-.58,jibB[2]]],.042,'#344856',7,F_STEEL);

  // --- 3-TIER POLAR SUPERSTRUCTURE & BRIDGE (chamfered decks, brass riveted portholes, stairs, lifeboats & funnel) ---
  tk.bevelBox([0,2.62,-8.35],[6.05,2.18,6.65],.22,'#edf5f8',F_WHITE);
  tk.bevelBox([0,4.08,-8.05],[5.55,1.25,5.35],.18,'#f3f9fc',F_WHITE);
  // Overhanging bridge deck + full-width bridge wings
  tk.bevelBox([0,4.74,-7.55],[8.35,.22,2.65],.06,'#e8f2f7',F_WHITE);
  tk.bevelBox([0,5.28,-7.55],[6.35,1.08,4.35],.16,'#f6fbfe',F_WHITE);
  tk.bevelBox([0,5.90,-7.55],[6.85,.22,4.85],.06,'#1f3e52',F_HULL);
  // Slanted panoramic bridge windows + warm interior glow + sun visor overhang
  for(let i=0;i<5;i++){
    const wx=-2.36+i*1.18;
    tk.bevelBox([wx,5.34,-5.36],[1.04,.58,.08],.02,'#113146',F_GLASS,[-.14,0,0]);
    tk.bevelBox([wx,5.26,-5.42],[.86,.26,.04],.01,'#ffe0a2',F_WARM);
  }
  for(const side of [-1,1]){
    // Bridge side windows & wing spotlights + red/green navigation lanterns
    tk.bevelBox([side*3.20,5.34,-7.50],[.08,.56,3.35],.02,'#113146',F_GLASS);
    tk.rod([side*4.02,4.84,-6.85],[side*4.02,5.52,-6.85],.09,.07,'#dce8f0',8,F_STEEL);
    tk.ball([side*4.02,5.60,-6.85],.16,'#ffe6a8',F_WARM,10,6);
    tk.bevelBox([side*4.06,5.34,-6.28],[.28,.34,.32],.04,'#1c3849',F_HULL);
    tk.ball([side*4.06,5.34,-6.10],.14,side===1?'#ff4428':'#2cf2bc',side===1?F_PORT:F_STBD,10,6);
    // Harbour-grade brass-framed riveted glowing portholes along both tiers of accommodation block!
    for(const z of [-10.6,-9.3,-8.0,-6.7,-5.7]){
      tk.porthole([side*3.03,2.78,z],[side,0,0],.26,'#b38d4c','#ffdfa2',1.35,8);
    }
    for(const z of [-9.9,-8.6,-7.3,-6.1]){
      tk.porthole([side*2.78,4.10,z],[side,0,0],.24,'#b38d4c','#ffe5b2',1.25,8);
    }
    // Exterior inclined steel stairway connecting weather deck to bridge wing
    const stA=[side*3.25,1.58,-5.2],stB=[side*3.25,3.72,-7.3];
    for(const sx of [-.24,.24]){
      tk.beam([stA[0]+sx,stA[1],stA[2]],[stB[0]+sx,stB[1],stB[2]],.06,.12,'#2a4658',F_STEEL);
      tk.rod([stA[0]+sx,stA[1]+.75,stA[2]],[stB[0]+sx,stB[1]+.75,stB[2]],.028,.028,'#e5f2f8',6,F_STEEL);
    }
    for(let s=1;s<8;s++){
      const ft=s/8;
      tk.bevelBox([stA[0],stA[1]+(stB[1]-stA[1])*ft,stA[2]+(stB[2]-stA[2])*ft],[.48,.05,.24],.01,'#627b8a',F_STEEL);
    }
    // Enclosed aerodynamic orange polar free-fall lifeboat hung in twin curved gravity davits!
    const lx=side*3.38,ly=3.45,lz=-9.75;
    tk.lathe([
      [-1.45,.04,.04],[-1.10,.34,.36],[-.40,.46,.48],[.40,.46,.48],[1.10,.32,.36],[1.45,.04,.04],
    ],14,(u,v)=>v>.42&&v<.68&&Math.cos(u*Math.PI*2)>.55?'#13344a':'#eb6724',(u,v)=>v>.42&&v<.68&&Math.cos(u*Math.PI*2)>.55?F_GLASS:F_ORANGE,{center:[lx,ly,lz],rot:[Math.PI/2,0,0]});
    for(const dz of [-.95,.95]){
      tk.tube([[side*2.78,3.72,lz+dz],[side*3.18,4.16,lz+dz],[lx,ly+.58,lz+dz],[lx,ly+.34,lz+dz]],.065,'#dce8f0',7,F_STEEL);
    }
    // Solid tubular double safety railings along entire hull gunwale (replaces flimsy lines!)
    for(let i=0;i<16;i++){
      const u0=.04+i*.058,u1=.04+(i+1)*.058;
      const x0=side*(hullHalfWidth(u0,1)-.14),z0=hullZ(u0,1),y0=hullY(u0,1)+(u0>.78?.50:0);
      const x1=side*(hullHalfWidth(u1,1)-.14),z1=hullZ(u1,1),y1=hullY(u1,1)+(u1>.78?.50:0);
      tk.rod([x0,y0,z0],[x0,y0+.78,z0],.032,.032,'#e2eff5',5,F_STEEL);
      tk.rod([x0,y0+.40,z0],[x1,y1+.40,z1],.024,.024,'#e2eff5',5,F_STEEL,false);
      tk.rod([x0,y0+.76,z0],[x1,y1+.76,z1],.028,.028,'#eef7fb',5,F_STEEL,false);
    }
    // Orange lifebuoy rings mounted on bridge wing rails
    tk.ring([side*3.15,3.45,-5.05],[0,0,1],.34,.34,.085,'#ef6826',14,6,F_ORANGE);
  }
  // Aerodynamic tapered marine funnel with maritime livery, heat louvers & twin exhaust stacks
  tk.lathe([
    [5.85,.92,1.32,0],[6.45,.86,1.22,-.06],[7.45,.76,1.08,-.14],[8.12,.68,.94,-.20],
  ],18,(u,v)=>v>.78?'#193345':(v>.36?'#e86f2a':'#f3f8fb'),F_WHITE,{center:[0,0,-9.85]});
  tk.rod([-.26,7.95,-10.05],[-.26,8.75,-10.12],.18,.16,'#687d8b',10,F_STEEL);
  tk.rod([.26,7.95,-10.05],[.26,8.75,-10.12],.18,.16,'#687d8b',10,F_STEEL);
  tk.ring([-.26,8.72,-10.12],[0,1,0],.20,.20,.03,'#2a3b47',10,4,F_STEEL);
  tk.ring([.26,8.72,-10.12],[0,1,0],.20,.20,.03,'#2a3b47',10,4,F_STEEL);
  // Lattice radar mast, satellite radome dome, forward mast & guy stays
  tk.rod([-.36,5.95,-6.65],[0,9.25,-6.95],.09,.05,'#dce9f0',8,F_STEEL);
  tk.rod([.36,5.95,-6.65],[0,9.25,-6.95],.09,.05,'#dce9f0',8,F_STEEL);
  tk.rod([0,5.95,-7.35],[0,9.25,-6.95],.09,.05,'#dce9f0',8,F_STEEL);
  tk.rod([-1.35,7.95,-6.82],[1.35,7.95,-6.82],.055,.055,'#eef6fa',8,F_STEEL);
  tk.ball([0,9.32,-6.95],.15,'#ffdfa2',F_WARM,8,6);
  // White satellite communications radome sphere on bridge roof
  tk.rod([-1.85,5.95,-8.15],[-1.85,6.45,-8.15],.14,.14,'#8096a4',10,F_STEEL);
  tk.ball([-1.85,6.92,-8.15],.56,'#f6fbfe',F_WHITE,16,10);
  // Radar pedestal + bow jackstaff mast + rigging stay cables
  tk.rod([0,5.95,-7.95],[0,6.42,-7.95],.28,.22,'#edf5f8',12,F_STEEL);
  tk.rod([0,2.15,13.1],[0,5.75,13.1],.09,.05,'#dce9f0',8,F_STEEL);
  tk.ball([0,5.84,13.1],.16,'#ffe6ab',F_WARM,8,6);
  tk.rod([0,8.85,-6.85],[0,5.68,13.1],.020,.020,'#cce0ea',5,F_STEEL);

  const shipMesh=new THREE.Mesh(tk.build(),kitMat);
  shipMesh.castShadow=true;shipMesh.receiveShadow=true;
  ship.add(shipMesh);
  // Animated rotating marine radar scanner bar
  const radarBar=new THREE.Mesh((()=>{
    const rk=createMeshKit();
    rk.bevelBox([0,0,0],[1.65,.12,.18],.03,'#f4fafd',F_WHITE);
    rk.bevelBox([0,.08,0],[.32,.08,.24],.02,'#e5722e',F_ORANGE);
    return rk.build();
  })(),kitMat);
  radarBar.position.set(0,6.50,-7.95);
  ship.add(radarBar);

  // --- 2. CONTINUOUS SEGMENTED CONTAINMENT BOOM AROUND TANKER (1 merged PBR Mesh!) ---
  const boomCurve=new THREE.CatmullRomCurve3([
    [-30.,-16.],[-25.,-17.],[-22.2,-12.],[-21.2,-3.5],[-21.4,5.5],[-22.8,13.5],[-26.,17.5],[-31.,18.5],
  ].map(([x,z])=>new THREE.Vector3(x,-.02,z+shipZ)));
  const bk=createMeshKit();
  const bSegs=64,bPts=[],bRad=[],bCol=[];
  for(let i=0;i<=bSegs;i++){
    const u=i/bSegs,pt=boomCurve.getPointAt(u);
    const pinch=Math.abs(Math.sin(u*Math.PI*16));
    bPts.push([pt.x,pt.y,pt.z]);
    bRad.push(.24+.065*Math.pow(pinch,.5));
    bCol.push(pinch<.14?'#223c4e':'#f86724');
  }
  bk.tube(bPts,bRad,bCol,12,F_ORANGE);
  // Underwater weighted curtain skirt & metallic coupler rings with reflective patches
  const skirtPts=bPts.map(p=>[p[0],p[1]-.24,p[2]]);
  bk.tube(skirtPts,[.08,.22],'#1a394c',6,F_HULL);
  for(let i=1;i<16;i++){
    const u=i/16,pt=boomCurve.getPointAt(u),tan=boomCurve.getTangentAt(u);
    bk.ring([pt.x,pt.y,pt.z],[tan.x,tan.y,tan.z],.30,.30,.048,'#89a0ae',12,5,F_STEEL);
    bk.ring([pt.x,pt.y+.03,pt.z],[tan.x,tan.y,tan.z],.31,.31,.028,'#fff0a6',12,4,[.20,.30,.35]);
  }
  const boomMesh=new THREE.Mesh(bk.build(),kitMat);
  boomMesh.receiveShadow=true;
  shipRoot.add(boomMesh);

  // --- 3. SCULPTED ARCTIC RIGID INFLATABLE RESCUE LAUNCH (RIB) WITH TWIN OUTBOARDS & PROPS ---
  const launch=new THREE.Group();shipRoot.add(launch);
  const lk=createMeshKit();
  // Deep-V rigid marine hull
  const ribW=u=>u>.55?1.78*Math.pow(Math.max(0,1-((u-.55)/.45)**2),.62):1.78;
  for(const side of [-1,1]){
    lk.grid(20,8,(u,v)=>{
      const z=-3.55+u*8.65;
      const w=ribW(u)*(.18+.82*Math.pow(v,.72));
      const y=-.36+v*1.12+(u>.65?(u-.65)/.35*.34*v:0);
      return [side*w,y,z,v<.38?'#1e3b4e':'#ea6c28',v<.38?F_HULL:F_ORANGE];
    },{flip:side>0});
  }
  lk.grid(16,4,(u,v)=>{
    const s=2*v-1,z=-3.50+u*8.25,w=ribW(u)*.90;
    return [s*w,.88,z,'#264356',F_DECK];
  },{flip:true});
  lk.bevelBox([0,.32,-3.55],[3.45,1.10,.26],.08,'#1d3a4d',F_HULL);
  // Multi-chamber inflatable orange/navy hypalon pontoon collar + rub strakes + grab ropes!
  const collarCurve=new THREE.CatmullRomCurve3([
    [-1.82,-3.62],[-1.88,-1.5],[-1.88,1.2],[-1.58,3.25],[0,5.22],[1.58,3.25],[1.88,1.2],[1.88,-1.5],[1.82,-3.62],
  ].map(([x,z])=>new THREE.Vector3(x,.76,z)));
  const cPts=Array.from({length:48},(_,i)=>{const p=collarCurve.getPointAt(i/47);return [p.x,p.y,p.z];});
  lk.tube(cPts,.36,'#ef6824',14,F_ORANGE);
  lk.tube(cPts.map(p=>[p[0]*1.03,p[1]-.24,p[2]*1.01]),.26,'#1c3242',10,F_RUBBER);
  // Chamber seam bands, lifelines & bow D-ring
  for(let i=2;i<46;i+=6){
    const u=i/47,p=collarCurve.getPointAt(u),tan=collarCurve.getTangentAt(u);
    lk.ring([p.x,p.y,p.z],[tan.x,tan.y,tan.z],.375,.375,.045,'#1b2e3c',12,5,F_RUBBER);
    lk.ball([p.x,p.y+.37,p.z],.055,'#d2e2eb',F_STEEL,6,4);
  }
  for(const side of [-1,1]){
    lk.tube([[side*1.86,1.12,-2.6],[side*1.90,1.08,-.6],[side*1.88,1.12,1.2],[side*1.58,1.16,2.9]],.032,'#edf5f8',6,F_WHITE);
  }
  // Streamlined rescue cabin with slanted wraparound windshield, helm console, steering wheel & roof rack
  lk.bevelBox([0,1.26,-.95],[2.38,.64,3.10],.14,'#edf5f8',F_WHITE);
  lk.bevelBox([0,2.08,-1.05],[2.22,1.12,2.45],.14,'#3c6f88',F_DECK);
  lk.bevelBox([0,2.74,-1.05],[2.66,.16,2.92],.06,'#f4fafd',F_WHITE);
  // Slanted marine windshield & side windows with dark mullions
  lk.bevelBox([0,2.14,.22],[1.96,.86,.08],.02,'#103044',F_GLASS,[-.20,0,0]);
  lk.bevelBox([0,2.14,.25],[.07,.88,.09],.01,'#edf5f8',F_WHITE,[-.20,0,0]);
  for(const side of [-1,1]){
    lk.bevelBox([side*1.12,2.14,-1.02],[.06,.78,1.94],.02,'#103044',F_GLASS);
    lk.ring([side*1.28,1.42,-1.65],[1,0,0],.34,.34,.085,'#ef6824',14,6,F_ORANGE);
    // Roof stainless handrails & twin HDR LED searchlights
    lk.rod([side*1.12,2.82,-2.25],[side*1.12,2.98,-2.25],.028,.028,'#dbe8f0',6,F_STEEL);
    lk.rod([side*1.12,2.82,.15],[side*1.12,2.98,.15],.028,.028,'#dbe8f0',6,F_STEEL);
    lk.rod([side*1.12,2.98,-2.25],[side*1.12,2.98,.15],.028,.028,'#dbe8f0',6,F_STEEL);
    lk.bevelBox([side*.68,2.94,.32],[.24,.20,.22],.05,'#213847',F_HULL);
    lk.ball([side*.68,2.94,.43],.095,'#fff1c2',F_WARM,8,6);
  }
  // Arched stainless radar/light A-frame gantry over aft roof
  lk.tube([[-1.12,2.76,-2.15],[-.98,3.64,-1.85],[0,3.78,-1.75],[.98,3.64,-1.85],[1.12,2.76,-2.15]],.055,'#d4e4ee',8,F_STEEL);
  lk.bevelBox([0,3.82,-1.75],[.52,.10,.44],.03,'#f4fafd',F_WHITE);
  // Twin sculpted outboard marine engines at stern with twisted 3-blade bronze propellers!
  for(const side of [-1,1]){
    const ex=side*.68,ez=-3.92;
    lk.pill([ex,1.02,ez],[.36,.44,.44],'#1c3242',F_HULL,{exp:.38});
    lk.bevelBox([ex,1.08,ez+.02],[.75,.14,.86],.04,'#eb6826',F_ORANGE);
    lk.bevelBox([ex,.32,ez+.06],[.24,.95,.36],.05,'#2a4150',F_STEEL);
    lk.rod([ex,-.14,ez-.34],[ex,-.14,ez+.18],.11,.13,'#304756',10,F_STEEL);
    // 3-blade twisted bronze propeller on each outboard
    for(let b=0;b<3;b++){
      const ba=b*Math.PI*2/3;
      lk.pill([ex+Math.cos(ba)*.19,-.14+Math.sin(ba)*.19,ez-.35],[.14,.065,.024],'#c79a4b',F_BRASS,{exp:.48,rot:[.42,0,ba]});
    }
  }
  const launchMesh=new THREE.Mesh(lk.build(),kitMat);
  launchMesh.castShadow=true;launchMesh.receiveShadow=true;
  launch.add(launchMesh);

  const beaconMat=new THREE.MeshStandardMaterial({color:'#ffa448',emissive:'#ff7314',emissiveIntensity:1.8,roughness:.2});
  const beacon=oval(beaconMat,launch,0,4.02,-1.75,.18,.22,.18);
  const lookout=worker(launch,.42,2.10,1.6,4.2);lookout.root.position.y=.88;
  const backup=worker(launch,-.64,1.38,-1.5,3.8,true);backup.root.position.y=.88;
  const bowFoam=new THREE.Group();launch.add(bowFoam);
  const foamBatch=createStaticBatch();
  for(const side of [-1,1]){
    for(let j=0;j<3;j++){
      foamBatch.add(geo.sphere,m.white,side*(1.92+.24*j),-.08,2.25-j*1.08,.22-j*.04,.045,1.05-j*.16,0,-side*.30,0);
    }
  }
  foamBatch.build(bowFoam);
  return (time,motion,preview)=>{
    const t=time*motion;
    plume.forEach((sprite,i)=>{
      const age=(t*.16+i/plume.length)%1;
      const diameter=1.8+age*9.8;
      sprite.position.set(.5+Math.sin(i+age*3)*age*1.9,8.75+age*9.4,-10.05-14.8*age*age);
      sprite.scale.set(diameter,diameter*.9,1);
      sprite.material.opacity=.74*(1-age*age)*smooth(age,0,.11);
      sprite.material.rotation=i+t*.21;
    });
    ship.rotation.z=-.055+Math.sin(t*.64)*.009;
    radarBar.rotation.y=t*2.4;
    launch.rotation.set(.026*Math.cos(t*2),preview?-.54:1.88,.035*Math.sin(t*1.34));
    launch.position.set((preview?-21.9:-17)+Math.sin(t*.4),.06*Math.cos(t*1.6),shipZ+(preview?5:-35)+Math.sin(t*.24)*2.9);
    beacon.scale.y=.22+Math.sin(t*4)*.07;
    beaconMat.emissiveIntensity=1.2+1.2*(.5+.5*Math.sin(t*5.5));
    backup.pose({kind:'idle',time,motion});
    bowFoam.position.y=Math.sin(t*3.4)*.075;
    lookout.pose({kind:'signal',time,motion});
  };
}

// Sculpted Antarctic research rescue outpost & treatment bed built with createMeshKit (1 PBR Mesh + 1 spinning turbine).
// Strictly respects campLayout(r, WORLD) footprint for hut & pad collisions.
export function buildRescueStation({hx,hz,padX,padZ,side}){
  const kitMat=createKitMaterial({clearcoat:.30,clearcoatRoughness:.24,envMapIntensity:1.22,side:THREE.DoubleSide,key:'polar-station-v3',microGrain:.018});
  const k=createMeshKit();
  const F_MOD=[.44,.12,0],F_STEEL=[.28,.78,0],F_SNOW=[.88,.02,0],F_GLASS=[.06,.32,0];
  const F_WARM=[.18,.04,1.95],F_SOLAR=[.12,.58,0],F_CROSS=[.34,.08,.45],F_PAD=[.68,.04,0];
  const F_SCREEN=[.12,.15,1.35],F_WOOD=[.74,.05,0];

  // 1. Elevated hydraulic Antarctic ski-foot stilt chassis & anti-slip grated steel platform
  k.bevelBox([hx,.24,hz],[3.38,.18,3.06],.04,'#223d50',F_STEEL);
  for(const sx of [-1.42,1.42])for(const sz of [-1.24,1.24]){
    // Ski-pad foundation foot + hydraulic leg + diagonal X-brace struts
    k.bevelBox([hx+sx,.03,hz+sz],[.48,.07,.62],.02,'#192d3b',F_STEEL);
    k.rod([hx+sx,.05,hz+sz],[hx+sx,.24,hz+sz],.10,.11,'#536d7c',10,F_STEEL);
    k.rod([hx+sx*.95,.08,hz+sz*.95],[hx+sx*.48,.24,hz+sz*.48],.045,.045,'#2a4658',6,F_STEEL);
  }
  // 2. Aerodynamic Halley-style chamfered insulated polar research pod + external steel ribs
  k.bevelBox([hx,1.16,hz],[2.98,1.66,2.68],.20,'#e8772e',F_MOD);
  k.bevelBox([hx,.44,hz],[3.08,.24,2.76],.06,'#1f3c4f',F_STEEL);
  k.bevelBox([hx,1.94,hz],[3.06,.14,2.78],.04,'#eff6fa',F_MOD);
  for(const rx of [-1.42,0,1.42]){
    k.bevelBox([hx+rx,1.16,hz],[.10,1.68,2.76],.025,'#254457',F_STEEL);
  }
  // 3. Double-pitched aerodynamic roof with overhanging snow eaves & sculpted drifted snow pillow
  for(const s of [-1,1]){
    k.bevelBox([hx+s*.78,2.22,hz],[1.96,.15,3.22],.04,'#edf5f8',F_MOD,[0,0,-s*.42]);
    k.pill([hx+s*.74,2.35,hz],[.86,.10,1.48],'#f4f9fc',F_SNOW,{exp:.38,rot:[0,0,-s*.42]});
    // Rounded double-pane panoramic observation windows with dark bolted frame, warm cabin glow & windowsill snow!
    k.bevelBox([hx+s*1.49,1.26,hz-.16],[.10,.68,1.40],.04,'#1c3748',F_STEEL);
    k.bevelBox([hx+s*1.52,1.26,hz-.16],[.06,.50,1.18],.02,'#ffe4a2',F_WARM);
    k.bevelBox([hx+s*1.54,1.26,hz-.16],[.05,.54,.07],.01,'#1c3748',F_STEEL);
    k.bevelBox([hx+s*1.54,1.26,hz-.16],[.05,.05,1.26],.01,'#dceaf0',F_STEEL);
    k.pill([hx+s*1.52,.92,hz-.16],[.07,.05,.66],'#f5fafd',F_SNOW,{exp:.45});
  }
  // 4. Framed photovoltaic solar array with cell grid ribs on roof slope
  k.bevelBox([hx-.72,2.46,hz-.46],[1.26,.06,1.56],.02,'#829ba9',F_STEEL,[0,0,.42]);
  k.bevelBox([hx-.71,2.49,hz-.46],[1.14,.04,1.44],.01,'#10345c',F_SOLAR,[0,0,.42]);
  for(let g=-2;g<=2;g++){
    k.bevelBox([hx-.70,2.52,hz-.46+g*.28],[1.12,.018,.025],.004,'#7a9cb8',F_STEEL,[0,0,.42]);
  }
  // 5. Parabolic satellite dish with tripod feed horn & structural ribs
  const dx=hx+.94,dy=2.45,dz=hz+.92;
  k.rod([dx,2.08,dz],[dx,dy+.32,dz],.065,.055,'#314d5e',8,F_STEEL);
  k.grid(16,6,(u,v)=>{
    const a=u*Math.PI*2,r=.04+v*.46,depth=r*r*.55;
    const lx=Math.cos(a)*r,ly=depth,lz=Math.sin(a)*r;
    // Tilt dish forward/skyward
    const ct=Math.cos(.68),st=Math.sin(.68);
    const ry=ly*ct-lz*st,rz=ly*st+lz*ct;
    return [dx+lx,dy+.36+ry,dz+rz,v>.88?'#254457':'#eef6fa',v>.88?F_STEEL:F_MOD];
  },{wrapU:true});
  const feed=[dx,dy+.62,dz-.26];
  k.ball(feed,.055,'#e5722e',F_MOD,8,6);
  for(let b=0;b<3;b++){
    const ba=b*Math.PI*2/3;
    k.rod([dx+Math.cos(ba)*.36,dy+.44+Math.sin(ba)*.22,dz+Math.sin(ba)*.26],feed,.015,.015,'#89a0ae',5,F_STEEL,false);
  }
  // 6. Armored thermal airlock door (with riveted porthole, heavy locking bar, weather hood, lantern & stepped metal walkway with handrails!)
  k.bevelBox([hx,1.06,hz-1.36],[1.12,1.56,.10],.04,'#1e3b4e',F_STEEL);
  k.porthole([hx,1.38,hz-1.42],[0,0,-1],.22,'#b89552','#ffe4a6',1.65,8);
  k.rod([hx+.36,.84,hz-1.44],[hx+.36,1.10,hz-1.44],.032,.032,'#c8dae4',8,F_STEEL);
  k.bevelBox([hx,1.90,hz-1.56],[1.42,.10,.46],.03,'#203d50',F_STEEL,[.14,0,0]);
  k.ball([hx,1.76,hz-1.56],.13,'#ffe9b2',F_WARM,10,6);
  // Dual stepped grated walkway with side steel handrails
  k.bevelBox([hx,.22,hz-1.64],[1.46,.14,.58],.03,'#234052',F_STEEL);
  k.bevelBox([hx,.10,hz-1.98],[1.46,.10,.40],.02,'#44677b',F_STEEL);
  for(const rs of [-.70,.70]){
    k.rod([hx+rs,.14,hz-2.12],[hx+rs,.92,hz-2.12],.028,.028,'#dbe9f0',6,F_STEEL);
    k.rod([hx+rs,.24,hz-1.40],[hx+rs,1.06,hz-1.40],.028,.028,'#dbe9f0',6,F_STEEL);
    k.rod([hx+rs,.92,hz-2.12],[hx+rs,1.06,hz-1.40],.030,.030,'#eef7fb',6,F_STEEL);
  }
  // 7. Illuminated medical cross lightbox on rear wall + warm weatherproof lantern post + wind turbine mast & nacelle
  k.bevelBox([hx,1.26,hz+1.36],[1.32,1.00,.08],.04,'#f3f9fc',F_MOD);
  k.bevelBox([hx,1.26,hz+1.41],[.90,.24,.04],.015,'#dd3c2e',F_CROSS);
  k.bevelBox([hx,1.26,hz+1.41],[.24,.76,.04],.015,'#dd3c2e',F_CROSS);
  // Warm field lantern post beside front porch
  const lx=hx-side*1.32,lz=hz-1.52;
  k.rod([lx,.02,lz],[lx,2.52,lz],.06,.048,'#213c4e',10,F_STEEL);
  k.bevelBox([lx,2.68,lz],[.34,.06,.34],.02,'#213c4e',F_STEEL);
  k.ball([lx,2.55,lz],[.13,.15,.13],'#ffe7a4',F_WARM,10,8);
  // Wind turbine mast + aerodynamic teardrop nacelle + tail vane
  const tx=hx-1.08,tz=hz+.65;
  k.rod([tx,2.08,tz],[tx,3.78,tz],.075,.050,'#eef6fa',10,F_STEEL);
  k.pill([tx,3.78,tz+.06],[.12,.12,.30],'#eef6fa',F_MOD,{exp:.48});
  k.bevelBox([tx,3.78,tz+.44],[.04,.28,.34],.01,'#e8772e',F_MOD);

  // 8. Harbour-grade slatted wooden & steel-bound expedition medical cargo crate behind cabin
  k.crate([hx,.40,hz+1.82],[1.16,.74,.82],'#c9965a','#233f52');

  // 9. Sculpted Polar Wildlife Care Table (stainless tubular frame, quilted heated cushion, warming lamp arch & vitals monitor!)
  for(const sx of [-.78,.78])for(const sz of [-.56,.56]){
    k.rod([padX+sx,0,padZ+sz],[padX+sx,.44,padZ+sz],.055,.055,'#98b0be',8,F_STEEL);
    k.ball([padX+sx,.03,padZ+sz],.07,'#213847',F_STEEL,6,4);
  }
  k.bevelBox([padX,.42,padZ],[1.84,.12,1.46],.03,'#486e82',F_STEEL);
  // Quilted heated white medical mattress cushion + safety orange restraint trim
  k.pill([padX,.52,padZ],[.84,.085,.66],'#f4fafc',F_PAD,{exp:.32});
  k.bevelBox([padX,.565,padZ+.48],[1.66,.035,.26],.012,'#ea772e',F_MOD);
  // Field vitals monitor station & stacked folded rescue towels beside the table
  k.bevelBox([padX,.36,padZ+1.16],[.76,.66,.60],.05,'#e9f3f7',F_MOD);
  k.bevelBox([padX,.72,padZ+1.16],[.80,.07,.64],.02,'#213c4e',F_STEEL);
  // Angled telemetry vitals monitor box with glowing cyan-green screen
  k.bevelBox([padX-.14,.92,padZ+1.18],[.36,.30,.20],.03,'#243d4d',F_STEEL,[-.22,0,0]);
  k.bevelBox([padX-.14,.93,padZ+1.07],[.28,.20,.03],.01,'#62f4d2',F_SCREEN,[-.22,0,0]);
  // Neatly folded aqua rescue towel stack on the cart
  for(let t=0;t<3;t++)k.pill([padX+.20,.80+t*.065,padZ+1.16],[.16,.032,.22],t===1?'#fff1c8':'#56b4ba',F_PAD,{exp:.36});

  const staticMesh=new THREE.Mesh(k.build(),kitMat);
  staticMesh.castShadow=true;staticMesh.receiveShadow=true;

  // Aerodynamic 3-blade twisted airfoil rotor for the roof wind turbine
  const rk=createMeshKit();
  rk.ball([0,0,0],.095,'#e8772e',F_MOD,10,8);
  for(let b=0;b<3;b++){
    const a=b*Math.PI*2/3;
    const ca=Math.cos(a),sa=Math.sin(a);
    rk.grid(4,12,(u,v)=>{
      const rad=.08+v*.74;
      const chord=(.092-.054*v)*Math.sin(Math.PI*(.12+u*.76));
      const twist=.28*(1-v);
      const lx=(u-.5)*chord*Math.cos(twist),lz=(u-.5)*chord*Math.sin(twist)+.012*Math.sin(u*Math.PI);
      return [lx*ca-rad*sa,lx*sa+rad*ca,lz,v>.82?'#e8772e':'#f5fafd',F_MOD];
    });
  }
  const rotor=new THREE.Mesh(rk.build(),kitMat);
  rotor.position.set(tx,3.78,tz-.24);
  rotor.castShadow=true;
  return {staticMesh,rotor};
}

// Sculpted title-screen floe with glittering ice crystals, drift brash ice and scalloped glacial wall.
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
  const pebbleBatch=createStaticBatch();
  for(let i=0;i<42;i++){
    const u=Math.sin(i*7.1),v=Math.cos(i*2.8),r=.06+.24*Math.abs(Math.sin(i*43));
    const pos=i<15?[3.37+u*1.25,v*1.35]:[-1.6+u*4.9,1.78+v*.45];
    pebbleBatch.add(geo.crystal,i%3===0?m.ice:m.snow,pos[0],.31,pos[1],r,r*.54,r*.84,0,i*.7,0,true);
  }
  // Larger faceted crystal floe ledges framing the foreground ice edge.
  for(const [cx,cz,sx,sy,sz,ry] of [[5.6,1.2,.44,.22,.38,.4],[6.3,.6,.30,.16,.28,1.2],[-5.1,1.5,.40,.20,.34,-.5]]){
    pebbleBatch.add(geo.crystal,m.ice,cx,.30,cz,sx,sy,sz,.08,ry,.06,true);
    pebbleBatch.add(geo.crystal,m.snow,cx,.30+sy*.48,cz,sx*.78,sy*.30,sz*.74,0,ry,0);
  }
  for(let i=0;i<64;i++){
    const x=(i%2?1:-1)*(5.4+Math.abs(Math.sin(i*13.2))*30),z=9.8+Math.sin(i*6.83)*7.8;
    const w=.26+(i%5)*.19;
    pebbleBatch.add(geo.crystal,m.ice,x,-.11,z,w,.11,w*.90,0,i*1.1,0);
    pebbleBatch.add(geo.crystal,m.snow,x,-.05,z,w*.84,.07,w*.76,0,i*1.1,0);
  }
  for(let i=0;i<6;i++){
    const x=-1.81+i*.73,z=-1.66+Math.sin(i*.96)*.22;
    pebbleBatch.add(geo.sphere,m.ice,x,.286,z,.24,.049,.065,0,-.3,0);
  }
  pebbleBatch.build(title);
  const slicks=[];
  for(const [x,z,rx,rz] of [[-7.4,6.4,5.2,2.7],[-5.2,8.6,5,1.66],[-8.1,3.76,2.03,.94],[-9.3,2.5,.5,.25],[-4,3.45,.45,.2],[-3,3.9,.56,.33],[1,8.9,3.63,1.75]]){
    const patch=disc(m.slick,title,x,-.12+slicks.length*.002,z,rx,rz);patch.userData={rx,rz};
    patch.rotation.z=.29*Math.sin(x);slicks.push(patch);
  }
  const verts=[],clrs=[],ids=[];
  const tint=new THREE.Color(),dark=new THREE.Color('#123d68');
  const shelf=[
    [0,.3,'#0c4980'],[.18,1.3,'#3883b0'],[.69,.35,'#70c9ea'],[.8,.36,'#cce9ee'],
    [.84,.11,'#a7c6e6'],[.9,0,'#fbfffe'],[1,.4,'#fffffe'],[1.08,2,'#fafcff'],[1.02,9,'#b4daf2']
  ];
  for(let i=0;i<260;i++){
    const x=(i-130)*.34,z=38+Math.sin(x*.37)*2.34+Math.sin(i*1.59)*.34;
    const h=5.2+Math.sin(x*.77)*.65+Math.sin(x*.28)*1.4+.26*Math.cos(x*2.46);
    const cleft=smooth(Math.sin(x*.76+1.3*Math.cos(x*.5)),.51,1);
    const crack=smooth(Math.cos(x*2.1+.08*Math.sin(4*x)),.62,.98);
    for(const [j,[v,offset,c]] of shelf.entries()){
      const id=verts.length/3;
      verts.push(x,h*v*(1-.85*cleft)-.42,z+offset+cleft*2+crack*.69);
      tint.set(c).lerp(dark,crack*(v<.88?.74:.09)).multiplyScalar(.92+.07*Math.cos(x*2.42+v*.45));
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
  mesh(coast,new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.44,clearcoat:.28,clearcoatRoughness:.36,side:THREE.DoubleSide,envMapIntensity:.75}),title);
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

// Offshore monumental sculpted Antarctic icebergs & sea-channel brash ice (strictly outside playable boundaries).
export function createPolarLandmarks({world,scene,glacier,formBerg,m,geo}){
  const zScale=world.zScale||1;
  const landmarkGroup=new THREE.Group();scene.add(landmarkGroup);
  const spires=[
    [-46,74,8.5,10.5,12.5,1.2],[45,108,10,9.5,14.5,2.7],[-52,168,11,13.5,16.5,4.1],[50,212,11.5,11,17.5,5.4],
    [48,302,11,14,15.5,6.8],[-54,364,10.5,12.5,14.5,8.2],[52,422,12,11,18.0,9.6],[-48,492,11.5,13,16.5,11.1],
    [50,552,10.5,12,17.0,12.5],[-44,602,9.5,11,14.0,13.9],
  ];
  for(const [x,z0,rx,rz,h,seed] of spires){
    const z=z0*zScale;
    formBerg(landmarkGroup,glacier,x,z,rx,rz,h,seed);
    formBerg(landmarkGroup,glacier,x+(x>0?-rx*.78:rx*.78),z+rz*.55,rx*.54,rz*.52,h*.58,seed+3.3);
  }
  formBerg(landmarkGroup,glacier,39,254*zScale,7.5,9.2,15.5,21.4);
  formBerg(landmarkGroup,glacier,45,263*zScale,6.2,7.8,10.2,27.8);

  const brashGeo=new THREE.DodecahedronGeometry(1,0);
  const bPos=brashGeo.attributes.position;
  for(let i=0;i<bPos.count;i++)bPos.setY(i,bPos.getY(i)*.26);
  brashGeo.computeVertexNormals();
  const brashMat=new THREE.MeshPhysicalMaterial({color:'#e8f8fd',roughness:.24,clearcoat:.72,clearcoatRoughness:.20,envMapIntensity:1.15});
  const items=[];
  let seed=42071;
  const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const laneXAt=z=>{
    const next=world.lane.findIndex(k=>k.z>=z);
    if(next<=0)return world.lane[0];
    const a=world.lane[next-1],b=world.lane[next],u=(z-a.z)/(b.z-a.z);
    return {x:a.x+(b.x-a.x)*u,halfWidth:a.halfWidth+(b.halfWidth-a.halfWidth)*u};
  };
  for(const [zStart,zEnd] of [[44,70],[92,149],[180,240],[257,314],[332,352]]){
    const a=zStart*zScale,b=zEnd*zScale;
    const count=Math.max(12,Math.floor((b-a)*1.3));
    for(let i=0;i<count;i++){
      const z=a+rnd()*(b-a),lane=laneXAt(z),side=i%2?1:-1;
      const nearBank=rnd()<.68;
      const x=nearBank?lane.x+side*(lane.halfWidth-.32-rnd()*1.85):lane.x+side*(lane.halfWidth+2.4+rnd()*11.5);
      const sx=.26+rnd()*.58,sz=sx*(.7+rnd()*.55),sy=.16+rnd()*.22;
      items.push({x,z,sx,sy,sz,ry:rnd()*6.28,phase:rnd()*6.28});
    }
  }
  const brash=new THREE.InstancedMesh(brashGeo,brashMat,items.length);
  brash.receiveShadow=true;brash.frustumCulled=false;scene.add(brash);
  const dummy=new THREE.Object3D();
  function update(preview,viewZ,time,motion){
    landmarkGroup.visible=!preview;
    brash.visible=!preview;
    if(preview)return;
    let count=0;
    for(let i=0;i<items.length;i++){
      const it=items[i];
      if(Math.abs(it.z-viewZ)>78)continue;
      const bob=Math.sin(time*1.8+it.phase)*motion;
      dummy.position.set(it.x,-.17+bob*.042,it.z);
      dummy.rotation.set(bob*.07,it.ry+time*.04*motion,Math.cos(time*1.5+it.phase)*.06*motion);
      dummy.scale.set(it.sx,it.sy,it.sz);
      dummy.updateMatrix();
      brash.setMatrixAt(count++,dummy.matrix);
    }
    brash.count=count;
    if(count>0)brash.instanceMatrix.needsUpdate=true;
  }
  function dispose(release=r=>r?.dispose?.()){
    landmarkGroup.traverse(o=>{release(o.geometry);release(o.material);});
    release(brashGeo);release(brashMat);brash.dispose();
  }
  return {update,dispose};
}

// Sculpted 3D Antarctic albatross seabird flock with articulated inner/outer wings, hooked bills & fanned tails.
export function createFlock(scene){
  const birds=[[0,0,0,1.08],[-2.4,.55,1.9,.86],[2.5,.88,2.5,.98],[-4.4,.35,4.6,.92],[4.3,.28,5.8,.86]];
  const kitMat=createKitMaterial({clearcoat:.20,clearcoatRoughness:.35,envMapIntensity:1.1,side:THREE.DoubleSide,key:'polar-albatross-v3',microGrain:.015});
  const F_FEATH=[.68,.02,0],F_BILL=[.34,.08,0],F_EYE=[.06,.1,0];
  // Build shared fuselage + articulated left/right wings once
  const bk=createMeshKit();
  bk.lathe([
    [-.46,.02,.02],[-.32,.07,.05],[-.12,.14,.11],[.10,.15,.12],[.26,.11,.09],[.38,.09,.085],[.48,.075,.075],[.54,.02,.02],
  ],12,(u,v)=>v>.72?'#f8fcfe':(Math.cos(u*Math.PI*2)>0?'#f6fafc':'#c8dae4'),F_FEATH,{rot:[Math.PI/2,0,0]});
  // Hooked golden albatross bill & tiny dark eyes
  bk.rod([0,.01,.50],[0,-.015,.72],.034,.010,'#e6b65a',7,F_BILL);
  for(const s of [-1,1])bk.ball([s*.065,.045,.44],.018,'#101922',F_EYE,6,4);
  // Fanned dark-tipped tail feathers
  bk.grid(6,4,(u,v)=>{
    const s=2*u-1,z=-.36-v*.34,w=.08+v*.22;
    return [s*w,.01-.015*v,z,v>.65?'#23394a':'#edf5f8',F_FEATH];
  });
  const bodyGeo=bk.build();

  const makeWing=side=>{
    const wk=createMeshKit();
    wk.grid(14,6,(u,v)=>{
      const span=u*1.42;
      const sweep=-.12*Math.sin(u*Math.PI)+.28*u*u;
      const chord=(.36*(1-u*.72)+.06*Math.sin(u*Math.PI));
      const z=.12-sweep-(v-.25)*chord;
      const camber=.042*Math.sin(v*Math.PI)*(1-u*.55);
      const droop=-.04*u*u;
      const darkTop=u>.52||v>.58;
      return [side*span,camber+droop,z,darkTop?'#253c4f':(v<.22?'#f6fbfe':'#6b8597'),F_FEATH];
    },{flip:side<0});
    return wk.build();
  };
  const wingGeos=[makeWing(-1),makeWing(1)];

  const flock=new THREE.Group();
  scene.add(flock);
  const actors=birds.map(([x,y,z,size])=>{
    const g=new THREE.Group();
    g.position.set(x,y,z);g.scale.setScalar(size);
    const body=new THREE.Mesh(bodyGeo,kitMat);g.add(body);
    const lw=new THREE.Mesh(wingGeos[0],kitMat),rw=new THREE.Mesh(wingGeos[1],kitMat);
    lw.position.set(-.09,.04,.04);rw.position.set(.09,.04,.04);
    g.add(lw,rw);flock.add(g);
    return {g,lw,rw,x,y,z,size};
  });
  return (enabled,time,title,originZ)=>{
    flock.visible=enabled;
    if(!enabled)return;
    const arc=time*.18;
    flock.position.set((title?4:0)+Math.sin(arc)*(title?6:17),title?3.4:7.8,originZ+(title?23:42)+4*Math.cos(arc));
    flock.rotation.y=-.85*Math.cos(arc);
    for(let i=0;i<actors.length;i++){
      const b=actors[i];
      const glide=.5+.5*Math.sin(time*.85+i*1.4);
      const flap=(.10+.36*glide)*Math.sin(time*(4.4+i*.12)+i*1.86);
      b.g.position.y=b.y+.28*Math.sin(time*.95+i*2.1);
      b.g.rotation.z=Math.sin(time*.6+i)*.14;
      b.lw.rotation.z=flap+.08;
      b.rw.rotation.z=-flap-.08;
    }
  };
}

// Polar wildlife ecosystem inspired by fauna.js:
// basking spotted Weddell seals along ice banks, offshore patrolling orcas with dorsal breach & subtle underwater icefish schools.
// Strictly outside playable paths / underwater decorative layer (zero gameplay or collision change, ultra-low draw calls).
export function createPolarWildlife({world,scene,waterClearanceAt,waterLevel=-.18}){
  const zScale=world.zScale||1;
  const kitMat=createKitMaterial({clearcoat:.42,clearcoatRoughness:.20,envMapIntensity:1.25,side:THREE.DoubleSide,key:'polar-fauna-v3',microGrain:.014});
  const F_SEAL=[.42,.04,0],F_WHISKER=[.35,.10,0],F_EYE=[.04,.15,0],F_ORCA=[.14,.08,0];

  // --- 1. WEDDELL SEAL (plump spotted tapered body + articulated curious head + whiskers + flippers) ---
  const sb=createMeshKit();
  // Organic reclining body loft along Z (-1.25 tail to +0.85 neck); note rotX(+pi/2) maps local +Z -> world -Y
  const sealProfile=[
    [-1.22,.10,.07,.06],[-.95,.22,.14,.04],[-.55,.42,.26,0],[-.10,.56,.34,-.02],
    [.32,.52,.33,-.04],[.68,.38,.27,-.06],[.86,.26,.22,-.08],
  ];
  sb.lathe(sealProfile,20,(u,v,lp)=>{
    const a=u*Math.PI*2;
    const up=-Math.cos(a);
    const belly=up<-.18;
    const spot=Math.sin(lp[0]*14+lp[1]*11)*Math.cos(lp[2]*12+lp[0]*7);
    if(belly)return '#c4d2d9';
    return spot>.38?'#95aab6':(spot<-.42?'#293a47':'#495e6d');
  },F_SEAL,{rot:[Math.PI/2,0,0],center:[0,.28,0]});
  // Swept fore-flippers & twin overlapping hind-flippers
  for(const side of [-1,1]){
    sb.grid(10,6,(u,v)=>{
      const span=u*.58,z=.36-u*.48+(v-.5)*(.28*(1-u*.45));
      const y=.14-.09*u+.04*Math.sin(v*Math.PI);
      return [side*(.42+span),y,z,'#3b4d5a',F_SEAL];
    },{flip:side<0});
    sb.grid(8,6,(u,v)=>{
      const span=u*.46,x=side*(.08+u*.26+(v-.5)*.22);
      const z=-1.18-span,y=.18+.05*Math.sin(v*Math.PI)+side*.02;
      return [x,y,z,'#344552',F_SEAL];
    },{flip:side>0});
  }
  const sealBodyGeo=sb.build();

  const sh=createMeshKit();
  // Cute round seal head, plump whisker muzzle, dark glossy eyes & 4 pairs of graceful curved whiskers
  sh.ball([0,.04,.12],[.25,.22,.28],(u,v)=>v<.42?'#9db0bc':'#475b69',F_SEAL,16,10);
  sh.pill([0,-.02,.36],[.13,.095,.11],'#8ba0ad',F_SEAL,{exp:.55});
  sh.ball([0,.01,.46],[.052,.038,.032],'#18222a',F_EYE,8,6);
  for(const side of [-1,1]){
    sh.ball([side*.15,.08,.29],[.046,.046,.038],'#091118',F_EYE,10,8);
    sh.ball([side*.162,.096,.318],[.015,.015,.010],'#ffffff',[.08,.05,1.2],6,4);
    for(let w=0;w<4;w++){
      const wy=-.03+w*.022,wz=.36+w*.012;
      sh.tube([[side*.11,wy,wz],[side*.26,wy-.015,wz+.02],[side*.38,wy-.045,wz-.01]],.006,'#e8f3f8',4,F_WHISKER);
    }
  }
  const sealHeadGeo=sh.build();

  const laneAtZ=z=>{
    const next=world.lane.findIndex(k=>k.z>=z);
    if(next<=0)return world.lane[0];
    const a=world.lane[next-1],b=world.lane[next],u=(z-a.z)/(b.z-a.z);
    return {x:a.x+(b.x-a.x)*u,halfWidth:a.halfWidth+(b.halfWidth-a.halfWidth)*u};
  };
  const sealGroup=new THREE.Group();scene.add(sealGroup);
  // Place 6 basking seals safely outside the playable ice corridor on flat scenic bank ledges (clear of bank bergs)
  const sealSpecs=[
    [16.5,1,1.22,-2.15],[86,-1,1.16,.72],[118,1,1.22,-2.42],[298,1,1.18,-2.3],[408,-1,1.22,.82],[476,1,1.15,-2.4],
  ];
  const seals=sealSpecs.map(([z0,side,sc,rotY],i)=>{
    const z=z0*zScale,lane=laneAtZ(z);
    const x=lane.x+side*(lane.halfWidth+1.06);
    const q=z+10*side;
    const wave=Math.sin(q*.33+Math.cos(q*.19)),fold=Math.sin(q*1.04)+.25*Math.sin(q*5.2);
    const shelfY=.78+.27*wave+.12*fold+.12*wave;
    const root=new THREE.Group();
    root.position.set(x,shelfY-.04,z);root.rotation.y=rotY;root.scale.setScalar(sc);
    const body=new THREE.Mesh(sealBodyGeo,kitMat);body.castShadow=true;body.receiveShadow=true;
    const head=new THREE.Mesh(sealHeadGeo,kitMat);head.position.set(0,.36,.82);head.castShadow=true;
    root.add(body,head);sealGroup.add(root);
    return {root,body,head,z,phase:i*1.7};
  });

  // --- 2. PATROLLING OFFSHORE ORCAS (classic black/white iconic silhouette with eye patch, saddle & dorsal fin) ---
  const ok=createMeshKit();
  // Streamlined 5.6m orca torso along Z (-2.9 tail to +2.7 snout); note rotX(+pi/2) maps local +Z -> world -Y
  const orcaProf=[
    [-2.85,.12,.14,0],[-2.15,.26,.34,0],[-1.25,.52,.66,0],[-.30,.74,.86,-.02],
    [.65,.78,.84,-.04],[1.55,.64,.62,-.02],[2.25,.38,.36,.04],[2.68,.12,.12,.08],
  ];
  ok.lathe(orcaProf,22,(u,v,lp)=>{
    const a=u*Math.PI*2,up=-Math.cos(a),side=Math.abs(Math.sin(a));
    // Classic white underside sweeping up on the flanks + crisp white oval eye patch + pale grey saddle behind dorsal fin
    const jawWhite=up<-.15&&lp[1]>-1.4;
    const flankSweep=lp[1]>-1.8&&lp[1]<-.4&&up<.32&&side>.65;
    const eyePatch=lp[1]>1.28&&lp[1]<1.95&&up>.05&&up<.46&&side>.72;
    const saddle=lp[1]>-.85&&lp[1]<-.15&&up>.42;
    if(jawWhite||flankSweep||eyePatch)return '#f6fbfe';
    if(saddle)return '#6f8594';
    return '#0f1822';
  },F_ORCA,{rot:[Math.PI/2,0,0]});
  // Sculpted solid dorsal fin (both sides) + paddle pectoral fins + crescent horizontal tail flukes
  for(const side of [-1,1]){
    ok.grid(8,10,(u,v)=>{
      const h=v*1.36,lead=.36-v*.55-.16*v*v,chord=.90*(1-v*.78);
      const z=lead-u*chord,thick=side*.11*(1-v*.76)*Math.sin(u*Math.PI);
      return [thick,.68+h,z,'#101a24',F_ORCA];
    },{flip:side>0});
    ok.grid(10,8,(u,v)=>{
      const span=u*1.12,chord=.64*Math.sin(Math.PI*(.12+u*.82));
      const z=.75-u*.58+(v-.5)*chord,y=-.24-u*.28+.05*Math.sin(v*Math.PI);
      return [side*(.66+span),y,z,'#101a24',F_ORCA];
    },{flip:side<0});
    ok.grid(10,6,(u,v)=>{
      const span=u*1.18,chord=.56*(1-u*.72);
      const z=-2.78-u*.46-(v-.5)*chord,y=.04*Math.sin(v*Math.PI);
      return [side*(.05+span),y,z,v>.5?'#101a24':'#e6f2f6',F_ORCA];
    },{flip:side>0});
  }
  const orcaGeo=ok.build();
  const wakeMat=new THREE.MeshBasicMaterial({color:'#daf6ff',transparent:true,opacity:.32,depthWrite:false});
  const wakeGeo=new THREE.RingGeometry(.75,1.25,28).rotateX(-Math.PI/2);
  // 2 offshore orcas patrolling well outside the playable ice corridor (open spill bay & deep channel east)
  const orcaSpecs=[
    {cx:-24,cz:228*zScale,rx:6.2,rz:14*zScale,speed:.18,phase:.35,scale:1.28},
    {cx:26,cz:122*zScale,rx:6.0,rz:14*zScale,speed:.15,phase:2.4,scale:1.15},
  ];
  const orcas=orcaSpecs.map(spec=>{
    const root=new THREE.Group();
    const mesh=new THREE.Mesh(orcaGeo,kitMat);mesh.castShadow=true;mesh.receiveShadow=true;
    const wake=new THREE.Mesh(wakeGeo,wakeMat);wake.position.y=.12;
    root.add(mesh);scene.add(root,wake);
    return {...spec,root,mesh,wake};
  });

  // --- 3. UNDERWATER ANTARCTIC ICEFISH DECORATIVE MICRO-SCHOOLS (1 InstancedMesh = 1 draw call!) ---
  const ik=createMeshKit();
  ik.lathe([[-.36,.01,.02],[-.20,.05,.09],[.02,.08,.12],[.22,.06,.08],[.34,.01,.02]],10,(u,v)=>Math.cos(u*Math.PI*2)>0?'#7fd8f0':'#e2f8ff',[.16,.55,0],{rot:[Math.PI/2,0,0]});
  ik.grid(4,4,(u,v)=>[(u-.5)*.02,(v-.5)*(.06+u*.16),-.32-u*.18,'#a4e8f8',[.22,.3,0]]);
  const icefishGeo=ik.build();
  const fishNodes=[];
  let fSeed=9137;
  const rnd=()=>{fSeed=(fSeed*1664525+1013904223)>>>0;return fSeed/4294967296;};
  for(const [z0,z1] of [[50,66],[104,142],[196,236],[264,308]]){
    const a=z0*zScale,b=z1*zScale;
    for(let g=0;g<2;g++){
      const cz=a+(b-a)*(g+.5)/2,lane=laneAtZ(cz),cx=lane.x+(g%2?1:-1)*lane.halfWidth*.35;
      for(let k=0;k<6;k++){
        fishNodes.push({cx,cz,r:.8+rnd()*2.2,ang:rnd()*6.28,sp:.45+rnd()*.35,sc:.55+rnd()*.32,phase:rnd()*6.28});
      }
    }
  }
  const school=new THREE.InstancedMesh(icefishGeo,kitMat,fishNodes.length);
  school.frustumCulled=false;scene.add(school);
  const dummy=new THREE.Object3D();

  function update(preview,viewZ,time,motion){
    sealGroup.visible=!preview;
    school.visible=!preview;
    for(const o of orcas){o.root.visible=!preview;o.wake.visible=!preview;}
    if(preview)return;
    for(const s of seals){
      s.root.visible=Math.abs(s.z-viewZ)<75;
      if(!s.root.visible)continue;
      const breath=Math.sin(time*1.6+s.phase)*motion;
      s.body.scale.set(1+breath*.022,1+breath*.032,1);
      s.head.rotation.y=Math.sin(time*.72+s.phase)*.34*motion;
      s.head.rotation.x=-.08+Math.sin(time*1.1+s.phase)*.10*motion;
    }
    for(const o of orcas){
      const vis=Math.abs(o.cz-viewZ)<95;
      o.root.visible=o.wake.visible=vis;
      if(!vis)continue;
      const ang=time*o.speed*motion+o.phase;
      const x=o.cx+Math.cos(ang)*o.rx,z=o.cz+Math.sin(ang)*o.rz;
      const vx=-Math.sin(ang)*o.rx,vz=Math.cos(ang)*o.rz;
      const breach=Math.sin(time*1.05*motion+o.phase);
      o.root.position.set(x,waterLevel-.48+.46*breach,z);
      o.root.rotation.set(-.22*Math.cos(time*1.05*motion+o.phase),Math.atan2(vx,vz),0,'YXZ');
      o.root.scale.setScalar(o.scale);
      o.wake.position.set(x,waterLevel+.04,z);
      const ws=1.2+Math.max(0,breach)*1.8;
      o.wake.scale.set(ws,1,ws*1.4);
      o.wake.rotation.y=Math.atan2(vx,vz);
    }
    let count=0;
    for(let i=0;i<fishNodes.length;i++){
      const f=fishNodes[i];
      if(Math.abs(f.cz-viewZ)>55)continue;
      const a=f.ang+time*f.sp*motion;
      const x=f.cx+Math.cos(a)*f.r,z=f.cz+Math.sin(a)*f.r;
      if(!waterClearanceAt(x,z,world,.45))continue;
      dummy.position.set(x,waterLevel-.32+Math.sin(time*2.2+f.phase)*.04,z);
      dummy.rotation.set(0,Math.atan2(-Math.sin(a),Math.cos(a))+Math.sin(time*6+f.phase)*.12*motion,0);
      dummy.scale.setScalar(f.sc);
      dummy.updateMatrix();
      school.setMatrixAt(count++,dummy.matrix);
    }
    school.count=count;
    if(count>0)school.instanceMatrix.needsUpdate=true;
  }
  function dispose(release=r=>r?.dispose?.()){
    release(sealBodyGeo);release(sealHeadGeo);release(orcaGeo);release(wakeGeo);release(wakeMat);
    release(icefishGeo);release(kitMat);school.dispose();
  }
  return {update,dispose};
}

// Sculpted Antarctic alpine range with crisp dark granite cliff strata, sunlit snow ridges & atmospheric mist.
export function createRange(scene){
  const colors=[],positions=[],faces=[];
  const count=560,levels=30;
  const peak=new THREE.Color('#fffcf2'),warmSnow=new THREE.Color('#fff1dc');
  const stone=new THREE.Color('#5a87b8'),haze=new THREE.Color('#c2e4f4');
  const glacier=new THREE.Color('#4a86ac'),blue=new THREE.Color('#214178');
  const tint=new THREE.Color();
  const TAU=2*Math.PI;
  const ridges=(a,n,off)=>Math.abs(Math.cos(a*n+off));
  for(let j=0;j<=levels;j++)for(let i=0;i<count;i++){
    const a=i*TAU/count;
    const f=j/levels;
    const at=a+.022*Math.sin(9.*a+5*f)+.007*Math.sin(42*a-11*f);
    const summit=1.-ridges(at,5,1.36);
    const knife=1.-ridges(at,11,.6);
    const rock=(.20+.66*knife+.14*Math.cos(at*68));
    const spur=1.-ridges(at,29,f*2.2+Math.sin(a*17+f));
    const height=9.5+summit*18.5+rock*7.8+Math.sin(a*6+.8)*4.5;
    const h=height*Math.pow(f,1.45)-3.2+spur*f*2.2+f*Math.sin(a*112+f*7)*1.05;
    const r=83+f*62+Math.cos(at*11+f*1.5)*11.5-6.8*spur;
    positions.push(r*Math.sin(a),h,r*Math.cos(a));
    const ridgeSlope=Math.cos(14*at+f*2.8);
    const sunlit=smooth(-.55*Math.cos(a)+.62*Math.sin(a)+ridgeSlope*.45,-.55,.65);
    const shade=(1.-ridgeSlope)*.5;
    tint.copy(glacier).lerp(stone,f).lerp(blue,.78*(1.-rock)*(1.-sunlit*.45));
    const dust=f+.12*Math.cos(28*at+f*6)+.18*spur-.10*shade+.10*sunlit;
    tint.lerp(peak,smooth(dust,.44,.78)).lerp(warmSnow,sunlit*smooth(h,8,28)*.42);
    const aerial=Math.max(.14,.74-.66*smooth(h,-3,26));
    tint.lerp(haze,aerial).multiplyScalar(.82+.24*sunlit-.22*shade*(1.-sunlit));
    colors.push(tint.r,tint.g,tint.b);
    if(j===0)continue;
    const v=j*count+i,u=j*count+(i+1)%count;
    faces.push(v-count,v,u-count,u-count,v,u);
  }
  const base=new THREE.BufferGeometry();
  base.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  base.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  base.setIndex(faces);base.computeVertexNormals();
  const rangeMat=new THREE.MeshStandardMaterial({
    side:THREE.DoubleSide,fog:false,roughness:.82,metalness:.04,vertexColors:true,envMapIntensity:.42,
  });
  rangeMat.customProgramCacheKey=()=>'alpine-range-v3';
  rangeMat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 mPos; varying vec3 mNorm;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n mPos=position; mNorm=normal;');
    shader.fragmentShader='varying vec3 mPos; varying vec3 mNorm;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 mn=normalize(mNorm);
      vec3 sunD=normalize(vec3(-.57,.44,.69));
      float lit=clamp(dot(mn,sunD)*.5+.5,0.,1.);
      float steep=1.-smoothstep(.34,.76,abs(mn.y));
      float crag=sin(mPos.x*.28+mPos.z*.24+sin(mPos.y*.65)*1.4)*.5+.5;
      float strata=sin(mPos.y*1.45+mPos.x*.12+crag*2.2)*.5+.5;
      vec3 granite=mix(vec3(.12,.22,.39),vec3(.26,.42,.60),strata);
      diffuseColor.rgb=mix(diffuseColor.rgb,granite,steep*(.50+.28*crag)*smoothstep(-1.,22.,mPos.y));
      diffuseColor.rgb*=mix(.68,1.16,lit);
      diffuseColor.rgb+=vec3(.14,.10,.05)*pow(lit,3.)*smoothstep(6.,24.,mPos.y)*(1.-steep*.6);
      float footMist=1.-smoothstep(-2.,12.,mPos.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.89,.96),footMist*.52);
    `);
  };
  const mountain=new THREE.Mesh(base,rangeMat);
  scene.add(mountain);
  return (enabled,z,storm)=>{
    mountain.visible=enabled;
    mountain.position.z=z;
    const mist=.94*smooth(storm,.32,.90);
    mountain.material.color.setRGB(1.-mist,1.-mist,1.-mist);
    mountain.material.emissive.copy(scene.fog.color).multiplyScalar(mist);
  };
}
