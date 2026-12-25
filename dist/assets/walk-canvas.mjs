import * as THREE from "./vendor/three.mjs?v=20261201-realism";

const near=.085, unitLight=new THREE.Vector3(-46,49,43).normalize();
const asByte=x=>Math.min(255,Math.max(0,x))|0;
const pack=(r,g,b)=>0xff000000|asByte(b)<<16|asByte(g)<<8|asByte(r);
const linearByte=x=>x<=.0031308?x*3294.6:255*(1.055*x**(1/2.4)-.055);
const pixelCache=new WeakMap(), geometryCache=new WeakMap();
function texels(map) {
  if(!map?.image?.getContext)return null;
  if(pixelCache.has(map))return pixelCache.get(map);
  const image=map.image, width=image.width,height=image.height;
  const bytes=image.getContext('2d').getImageData(0,0,width,height).data;
  const mips=[{width,height,bytes}];
  let last=mips[0];
  while(last.width>4&&last.height>4) {
    const c=document.createElement('canvas'); c.width=Math.ceil(last.width/2);c.height=Math.ceil(last.height/2);
    const ctx=c.getContext('2d');ctx.drawImage(image,0,0,c.width,c.height);
    last={width:c.width,height:c.height,bytes:ctx.getImageData(0,0,c.width,c.height).data};mips.push(last);
  }
  const result={mips,repeats:map.wrapS===THREE.RepeatWrapping,shade:map.userData.shade,contact:map.userData.contact,glow:map.userData.glow,
    metres:map.userData.metres,alpha:map.userData.foliageCutout,glazing:map.userData.glazing};
  pixelCache.set(map,result);return result;
}
function sourceFor(g) {
  if(geometryCache.has(g))return geometryCache.get(g);
  const p=g.attributes.position,uv=g.attributes.uv,vc=g.attributes.color;
  const index=g.index?.array??Uint32Array.from({length:p.count},(_,i)=>i);
  const color=vc?new Uint8Array(index.length):null;
  if(vc)for(let t=0;t<index.length;t+=3)for(let j=0;j<3;j++) {
    const a=vc.array,index0=index[t],index1=index[t+1],index2=index[t+2];
    color[t+j]=asByte(linearByte((a[index0*vc.itemSize+j]+a[index1*vc.itemSize+j]+a[index2*vc.itemSize+j])/3));
  }
  if(!g.boundingSphere)g.computeBoundingSphere();
  const source={p:p.array,normal:g.attributes.normal?.array,uv:uv?.array,index,color,sphere:g.boundingSphere};
  geometryCache.set(g,source);return source;
}
function inherited(node,key){for(let n=node;n;n=n.parent)if(n.userData[key])return n;return null}
function enabled(node){for(let n=node;n;n=n.parent)if(!n.visible)return false;return true}
const localV=new THREE.Vector3(), tempM=new THREE.Matrix4();
function sync(item,matrix) {
  const {src,xyz}=item, {p,index}=src,m=matrix.elements;
  for(let i=0;i<p.length;i+=3){
    const x=p[i],y=p[i+1],z=p[i+2];
    xyz[i]=m[0]*x+m[4]*y+m[8]*z+m[12];xyz[i+1]=m[1]*x+m[5]*y+m[9]*z+m[13];xyz[i+2]=m[2]*x+m[6]*y+m[10]*z+m[14];
  }
  item.center.copy(src.sphere.center).applyMatrix4(matrix);item.r=src.sphere.radius*matrix.getMaxScaleOnAxis();
  if(item.lights){
    const norm=src.normal,scale=1/matrix.getMaxScaleOnAxis();
    for(let i=0,k=0;i<norm.length;i+=3,k++){
      const a=norm[i],b=norm[i+1],c=norm[i+2];
      const nx=(m[0]*a+m[4]*b+m[8]*c)*scale,ny=(m[1]*a+m[5]*b+m[9]*c)*scale,nz=(m[2]*a+m[6]*b+m[10]*c)*scale;
      item.lights[k]=.84+Math.max(0,unitLight.x*nx+unitLight.y*ny+unitLight.z*nz)*.20+.061*ny;
    }
  }
  const normals=item.normals, uv=item.metricUV, metres=item.texture?.metres;
  for(let t=0;t<index.length;t+=3) {
    const i=index[t]*3,j=index[t+1]*3,k=index[t+2]*3;
    const ax=xyz[j]-xyz[i],ay=xyz[j+1]-xyz[i+1],az=xyz[j+2]-xyz[i+2],bx=xyz[k]-xyz[i],by=xyz[k+1]-xyz[i+1],bz=xyz[k+2]-xyz[i+2];
    const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
    const l=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);
    normals[t]=nx*l;normals[t+1]=ny*l;normals[t+2]=nz*l;
    if(uv) {
      const a=Math.abs(nx),b=Math.abs(ny),c=Math.abs(nz);
      for(let h=0;h<3;h++){const id=index[t+h]*3,off=(t+h)*2;
        if(b>=a&&b>=c){uv[off]=xyz[id]/metres[0];uv[off+1]=-xyz[id+2]/metres[1];}
        else if(a>=c){uv[off]=(nx>0?-xyz[id+2]:xyz[id+2])/metres[0];uv[off+1]=xyz[id+1]/metres[1];}
        else{uv[off]=(nz<0?-xyz[id]:xyz[id])/metres[0];uv[off+1]=xyz[id+1]/metres[1];}
      }
    }
  }
}
function compile(scene) {
  const items=[],shadows=[],sprites=[],actors=new Set(),transform=new THREE.Matrix4();
  scene.updateMatrixWorld(true);
  scene.traverse(mesh=>{
    if(mesh.isSprite){sprites.push(mesh);return;}
    if(!mesh.isMesh||mesh.material.isShaderMaterial||mesh.material.side===THREE.BackSide||Array.isArray(mesh.material))return;
    const m=mesh.material,texture=texels(m.map),src=sourceFor(mesh.geometry),actor=inherited(mesh,'streetActor');
    if(actor)actors.add(actor);
    if(m.transparent&&!texture?.shade&&!m.alphaTest&&m.opacity<.4)return;
    const base=new THREE.Color(m.color??0xffffff).getRGB({},THREE.SRGBColorSpace);
    for(let n=0;n<(mesh.isInstancedMesh?mesh.count:1);n++){
      if(mesh.isInstancedMesh)mesh.getMatrixAt(n,transform);else transform.identity();
      const item={src,mesh,actor,texture,base,center:new THREE.Vector3(),r:0,
        xyz:new Float32Array(src.p.length),normals:new Float32Array(src.index.length),
        metricUV:texture?.metres?new Float32Array(src.index.length*2):null,
        instance:actor&&mesh.isInstancedMesh?transform.clone():null};
      if(mesh.farGeometry){
        const coarse=sourceFor(mesh.farGeometry);
        item.distant={...item,src:coarse,xyz:new Float32Array(coarse.p.length),normals:new Float32Array(coarse.index.length)};
      }
      if(m.userData.figure&&texture&&src.normal)item.lights=new Float32Array(src.p.length/3);
      sync(item,tempM.multiplyMatrices(mesh.matrixWorld,transform));
      (texture?.shade?shadows:items).push(item);
    }
  });
  return {items,shadows,sprites,actors:[...actors],groundShadow:scene.fog?bakeGroundShadows(items):null};
}

// Orthographic projection of real silhouette triangles onto the street. The atlas
// is static, small and independent of camera position. Alpha-cut leaves retain holes.
function bakeGroundShadows(items) {
  const w=896,h=1632,s=6.8,minX=-60,minZ=-205,mask=new Uint8Array(w*h);
  for(const item of items){
    if(item.actor||item.mesh.userData.groundLayer!==undefined||item.mesh.userData.facadeDetail||item.r<.06)continue;
    const {xyz,src,texture}=item;
    for(let t=0;t<src.index.length;t+=3){
      const ids=[src.index[t],src.index[t+1],src.index[t+2]];
      if(ids.every(i=>xyz[3*i+1]<.83))continue;
      const X=ids.map(i=>(xyz[i*3]-xyz[i*3+1]*unitLight.x/unitLight.y-minX)*s),Y=ids.map(i=>(xyz[i*3+2]-xyz[i*3+1]*unitLight.z/unitLight.y-minZ)*s);
      const den=(Y[1]-Y[2])*(X[0]-X[2])+(X[2]-X[1])*(Y[0]-Y[2]);
      if(Math.abs(den)<.045)continue;
      const loX=Math.max(0,Math.floor(Math.min(...X))),hiX=Math.min(w-1,Math.ceil(Math.max(...X)));
      const loY=Math.max(0,Math.floor(Math.min(...Y))),hiY=Math.min(h-1,Math.ceil(Math.max(...Y)));
      for(let j=loY;j<=hiY;j++)for(let k=loX;k<=hiX;k++){
        if(mask[j*w+k]===255)continue;
        const a=((Y[1]-Y[2])*(k+.5-X[2])+(X[2]-X[1])*(j+.5-Y[2]))/den;
        const b=((Y[2]-Y[0])*(k+.5-X[2])+(X[0]-X[2])*(j+.5-Y[2]))/den,c=1-a-b;
        if(a<0||b<0||c<0)continue;
        if(texture?.alpha&&src.uv){
          const m=texture.mips[Math.min(2,texture.mips.length-1)],uv=src.uv;
          const u=a*uv[ids[0]*2]+b*uv[ids[1]*2]+c*uv[ids[2]*2],v=a*uv[ids[0]*2+1]+b*uv[ids[1]*2+1]+c*uv[ids[2]*2+1];
          if(m.bytes[4*((Math.min(m.height-1,Math.max(0,(1-v)*m.height|0)))*m.width+Math.min(m.width-1,Math.max(0,u*m.width|0)))+3]<90)continue;
        }
        mask[j*w+k]=255;
      }
    }
  }
  const soft=new Uint8Array(mask.length);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;soft[i]=(4*mask[i]+mask[i-1]+mask[i+1]+mask[i+w]+mask[i-w])/8;}
  return {w,h,s,minX,minZ,soft};
}
function clip(poly) {
  const out=[];
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length];
    if(a[2]>=near)out.push(a);
    if((a[2]<near)!==(b[2]<near)){const f=(near-a[2])/(b[2]-a[2]);out.push(a.map((v,k)=>v+(b[k]-v)*f));}
  }
  return out;
}

export class CanvasWalkRenderer {
  constructor(scene) {
    this.domElement=document.createElement('canvas');
    this.ctx=this.domElement.getContext('2d',{alpha:false});if(!this.ctx)throw new Error('Canvas 2D unavailable');
    this.mobile=!!scene.userData.handheld;this.models=new WeakMap();this.setScene(scene);this.pixelRatio=1;this.settled=false;this.buffers=new Map();
    this.coords=new Float64Array(1024);this.drawDistance=this.mobile?128:180;
  }
  setScene(scene){if(!this.models.has(scene))this.models.set(scene,compile(scene));this.model=this.models.get(scene);}
  setPixelRatio(r){this.pixelRatio=Math.min(1.5,r);}
  setSize(w,h){
    this.viewportWidth=w;this.viewportHeight=h;
    const limits=this.mobile?(this.quality==='low'?[420,580,420,580]:this.quality==='high'?[700,980,700,980]:[540,760,540,760]):
      this.quality==='low'?[600,800,440,580]:this.quality==='high'?[960,1600,660,1100]:[800,1280,580,900];
    const scale=Math.min(this.pixelRatio,limits[this.settled?1:0]/w,limits[this.settled?3:2]/h)*(this.settled?1:(this.motionScale??1));
    this.width=Math.max(1,Math.round(w*scale));this.height=Math.max(1,Math.round(h*scale));
    this.pendingSize=false;
    if(this.domElement.width!==this.width)this.domElement.width=this.width;
    if(this.domElement.height!==this.height)this.domElement.height=this.height;
    const k=this.width+'x'+this.height;
    if(!this.buffers.has(k)){
      if(this.buffers.size>3)this.buffers.clear();
      const image=this.ctx.createImageData(this.width,this.height);
      this.buffers.set(k,{image,frame:new Uint32Array(image.data.buffer),depth:new Float32Array(this.width*this.height)});
    }
    Object.assign(this,this.buffers.get(k));this.skyKey='';
  }
  trackFrame(ms) {
    if(this.settled)return;
    this.frameAverage=(this.frameAverage??ms)*.86+ms*.14;
    this.frameSamples=(this.frameSamples??0)+1;
    if(this.frameSamples<18)return;
    this.frameSamples=0;
    const old=this.motionScale??1;
    const next=this.frameAverage>68?Math.max(.70,old-.1):this.frameAverage<33?Math.min(1,old+.1):old;
    if(Math.abs(old-next)>.01){this.motionScale=next;this.pendingSize=true;}
  }
  setSettled(v){if(this.settled===v||!this.viewportWidth)return false;this.settled=v;this.setSize(this.viewportWidth,this.viewportHeight);return true;}
  backdrop(scene,cam,f,sinY,cosY,sinP,cosP,night){
    const {width:w,height:h}=this,source=scene.userData.skyImage,buf=this.frame;
    if(!source){
      for(let j=0;j<h;j++){const t=Math.max(0,Math.min(1,(j-h*.48+sinP*f)/(h*.67)+.63));
        buf.fill(pack((87+143*t)*(1-.65*night),(150+62*t)*(1-.66*night),(196+9*t)*(1-.52*night)),j*w,(j+1)*w);}
      return;
    }
    if(source!==this.skySource||this.skyRevision!==scene.userData.skyRevision){
      this.skyRevision=scene.userData.skyRevision;
      this.skySource=source;const c=source.getContext('2d');this.skyPixels=c.getImageData(0,0,source.width,source.height).data;
      this.skyKey='';
    }
    const key=[w,h,f,cam.rotation.x,cam.rotation.y,night.toFixed(2)].join('/');
    if(this.skyKey===key){buf.set(this.lastSky);return;}
    const pixels=this.skyPixels,sw=source.width,sh=source.height;
    for(let y=0;y<h;y+=2){
      const v=(h*.5-y)/f,up=v*cosP+sinP,forward=cosP-v*sinP;
      for(let x=0;x<w;x+=2){
        const u=(x-w*.5)/f,dx=u*cosY-forward*sinY,dz=-u*sinY-forward*cosY;
        const fx=(.5+Math.atan2(dz,dx)/(2*Math.PI))*sw-.5;
        const fy=Math.min(sh-1,Math.max(0,(.5-Math.atan2(up,Math.hypot(dx,dz))/Math.PI)*sh-.5));
        const ix=Math.floor(fx),iy=Math.floor(fy),tx=fx-ix,ty=fy-iy;
        const xx=(ix+sw)%sw,x1=(xx+1)%sw,y1=Math.min(sh-1,iy+1);
        const a=(iy*sw+xx)*4,b=(iy*sw+x1)*4,c=(y1*sw+xx)*4,d=(y1*sw+x1)*4;
        const mix=k=>(pixels[a+k]*(1-tx)+pixels[b+k]*tx)*(1-ty)+(pixels[c+k]*(1-tx)+pixels[d+k]*tx)*ty;
        const col=pack(mix(0),mix(1),mix(2));buf[y*w+x]=col;if(x+1<w)buf[y*w+x+1]=col;
      }
      if(y+1<h)buf.copyWithin((y+1)*w,y*w,(y+1)*w);
    }
    if(!this.lastSky||this.lastSky.length!==buf.length)this.lastSky=new Uint32Array(buf.length);
    this.lastSky.set(buf);this.skyKey=key;
  }

  render(scene,camera) {
    if(this.pendingSize)this.setSize(this.viewportWidth,this.viewportHeight);
    const {width,height,frame,depth}=this;if(!width||!height)return;
    const {x,y,z}=camera.position,sy=Math.sin(camera.rotation.y),cy=Math.cos(camera.rotation.y),sp=Math.sin(camera.rotation.x),cp=Math.cos(camera.rotation.x);
    const f=height/(2*Math.tan(camera.fov*Math.PI/360)),hx=width/2,hy=height/2;
    const fx=hx/f,fy=hy/f,far=Math.min(camera.far||300,this.drawDistance||180);
    const night=scene.userData.night||0;
    this.backdrop(scene,camera,f,sy,cy,sp,cp,night);
    depth.fill(0);
    const shadow=this.model.groundShadow,shadowGain=.31*(1-.82*night)*(scene.userData.cloudy?.42:1)/255;
    for(const root of this.model.actors)root.updateWorldMatrix(true,true);
    let coords=this.coords;
    const point=(px,py,pz)=>{
      const dx=px-x,dy=py-y,dz=pz-z,fw=-dx*sy-dz*cy;
      return [dx*cy-dz*sy,dy*cp-fw*sp,fw*cp+dy*sp];
    };
    const project=a=>{const q=1/a[2];return [hx+a[0]*f*q,hy-a[1]*f*q,q,a[3]*q,a[4]*q];};
    function triangle(a,b,c,r,g,bl,tex,ground,baseHeight,cut,sa,sb,sc){
      let x0=a[0],y0=a[1],x1=b[0],y1=b[1],x2=c[0],y2=c[1];
      const det=(x1-x0)*(y2-y0)-(y1-y0)*(x2-x0);
      if(Math.abs(det)<.06)return;
      const ymin=Math.max(0,Math.ceil(Math.min(y0,y1,y2)-.5)),ymax=Math.min(height-1,Math.floor(Math.max(y0,y1,y2)-.5));
      if(ymin>ymax||Math.max(x0,x1,x2)<0||Math.min(x0,x1,x2)>=width)return;
      const dxQ=((b[2]-a[2])*(y2-y0)-(c[2]-a[2])*(y1-y0))/det,dyQ=((x1-x0)*(c[2]-a[2])-(x2-x0)*(b[2]-a[2]))/det;
      const dxU=((b[3]-a[3])*(y2-y0)-(c[3]-a[3])*(y1-y0))/det,dyU=((x1-x0)*(c[3]-a[3])-(x2-x0)*(b[3]-a[3]))/det;
      const dxV=((b[4]-a[4])*(y2-y0)-(c[4]-a[4])*(y1-y0))/det,dyV=((x1-x0)*(c[4]-a[4])-(x2-x0)*(b[4]-a[4]))/det;
      const qmid=(a[2]+b[2]+c[2])/3,umid=(a[3]+b[3]+c[3])/(3*qmid),vmid=(a[4]+b[4]+c[4])/(3*qmid);
      const smooth=sa!==undefined;
      const dxL=smooth?((sb-sa)*(y2-y0)-(sc-sa)*(y1-y0))/det:0;
      const dyL=smooth?((x1-x0)*(sc-sa)-(x2-x0)*(sb-sa))/det:0;
      let mip;
      if(tex){
        const m=tex.mips[0], footprint=Math.max(Math.abs(dxU-umid*dxQ)*m.width,Math.abs(dyU-umid*dyQ)*m.width,Math.abs(dxV-vmid*dxQ)*m.height,Math.abs(dyV-vmid*dyQ)*m.height)/qmid;
        mip=tex.mips[Math.min(tex.mips.length-1,Math.max(0,Math.floor(Math.log2(Math.max(1,footprint))-.45)))];
      }
      const solid=pack(r,g,bl),block=mip?.bytes,w=mip?.width,h=mip?.height,repeat=tex?.repeats,shade=tex?.shade;
      // Walk exact horizontal spans rather than testing every sample of a bounding box.
      const byY=[a,b,c].sort((i,j)=>i[1]-j[1]),lo=byY[0],mid=byY[1],hi=byY[2];
      const slope=(i,j)=>(j[0]-i[0])/(j[1]-i[1]||1);
      const lng=slope(lo,hi),top=slope(lo,mid),bottom=slope(mid,hi);
      const mixR=r/255,mixG=g/255,mixB=bl/255;
      for(let row=ymin;row<=ymax;row++){
        const syy=row+.5,one=lo[0]+(syy-lo[1])*lng,two=syy<mid[1]?lo[0]+(syy-lo[1])*top:mid[0]+(syy-mid[1])*bottom;
        const minX=Math.max(0,Math.ceil(Math.min(one,two)-.5)),maxX=Math.min(width-1,Math.floor(Math.max(one,two)-.5));
        const dx=minX+.5-x0,dy=syy-y0;
        let q=a[2]+dxQ*dx+dyQ*dy,u=a[3]+dxU*dx+dyU*dy,v=a[4]+dxV*dx+dyV*dy;
        let sun=1,count=0;
        for(let col=minX,at=row*width+col;col<=maxX;col++,at++,q+=dxQ,u+=dxU,v+=dxV){
          if(q<=depth[at]+(shade?-.000001:.00000001))continue;
          if(ground&&--count<=0){
            const d=1/q,side=(col+.5-hx)*d/f,vertical=(hy-syy)*d/f,fw=cp*d-sp*vertical;
            const gx=x+side*cy-fw*sy, gz=z-side*sy-fw*cy;
            const tx=(gx+baseHeight*unitLight.x/unitLight.y-shadow.minX)*shadow.s-.5,tz=(gz+baseHeight*unitLight.z/unitLight.y-shadow.minZ)*shadow.s-.5;
            const ix=tx|0,iz=tz|0;
            sun=1;count=3;
            if(ix>=0&&ix<shadow.w-1&&iz>=0&&iz<shadow.h-1){
              const j=iz*shadow.w+ix,l=j+shadow.w,mask=shadow.soft,a=tx-ix,b=tz-iz;
              const coverage=(mask[j]*(1-a)+mask[j+1]*a)*(1-b)+(mask[l]*(1-a)+mask[l+1]*a)*b;
              sun-=coverage*shadowGain;
            }
          }
          if(smooth)sun=sa+(col+.5-x0)*dxL+dy*dyL;
          if(block){
            let U=u/q,V=v/q;
            if(repeat){U-=Math.floor(U);V-=Math.floor(V);}else{U=Math.max(0,Math.min(.999999,U));V=Math.max(.000001,Math.min(1,V));}
            const ti=((Math.min(h-1,((1-V)*h)|0)*w+Math.min(w-1,(U*w)|0))<<2);
            if(cut&&block[ti+3]<cut)continue;
            if(shade&&tex.glow){const v=block[ti+3]*night*.287,old=frame[at];frame[at]=pack((old&255)+v,((old>>>8)&255)+v*.53,((old>>>16)&255)+v*.17);continue;}
            if(shade){const k=1-block[ti+3]*(tex.contact?.00318:.0021),old=frame[at];frame[at]=pack((old&255)*k,((old>>>8)&255)*k,((old>>>16)&255)*k);continue;}
            frame[at]=pack(block[ti]*mixR*sun,block[ti+1]*mixG*sun,block[ti+2]*mixB*sun);
          }else frame[at]=ground?pack(r*sun,g*sun,bl*sun):solid;
          depth[at]=q;
        }
      }
    }
    function draw(item){
      const {mesh,actor}=item;
      if(item.distant){
        const dx=actor.position.x-x,dz=actor.position.z-z;
        // The entire person is less than about 60 pixels high.
        if(dx*dx+dz*dz>Math.max(100,(f*actor.scale.y/34)**2))item=item.distant;
      }
      const {src}=item;
      if(!enabled(mesh))return;
      if(actor){
        const mat=item.instance?tempM.multiplyMatrices(mesh.matrixWorld,item.instance):mesh.matrixWorld;
        localV.copy(src.sphere.center).applyMatrix4(mat);
        const d=point(localV.x,localV.y,localV.z),r=src.sphere.radius*mat.getMaxScaleOnAxis();
        if(d[2]<near-r||d[2]>far+r||Math.abs(d[0])>Math.max(0,d[2]+r)*fx+r||Math.abs(d[1])>Math.max(0,d[2]+r)*fy+r)return;
        sync(item,mat);
      }
      const {center,r,xyz,normals,texture,base}=item;
      const [cx,ch,forward]=point(center.x,center.y,center.z);
      if(forward<near-r||forward>far+r||Math.abs(cx)>(forward+r)*fx+r||Math.abs(ch)>(forward+r)*fy+r||r*f/Math.max(near,forward)<.65)return;
      if(mesh.userData.facadeDetail && forward-r>mesh.userData.facadeDetail)return;
      if(coords.length<xyz.length*2)coords=new Float64Array(xyz.length*2);
      // Five values per vertex: camera-space xyz, then projected xy.
      for(let k=0,j=0;k<xyz.length;k+=3,j+=5){
        const dx=xyz[k]-x,dy=xyz[k+1]-y,dz=xyz[k+2]-z,fw=-dx*sy-dz*cy;
        const vx=dx*cy-dz*sy,vy=dy*cp-fw*sp,q=fw*cp+dy*sp;
        coords[j]=vx;coords[j+1]=vy;coords[j+2]=q;coords[j+3]=hx+f*vx/q;coords[j+4]=hy-f*vy/q;
      }
      const {index,color,uv}=src,metric=item.metricUV,m=mesh.material;
      const cut=texture?.alpha?Math.round((m.alphaTest||.32)*255):Math.round((m.alphaTest||0)*255);
      const dim=m.userData.figure ? .72*night:m.userData.backlit?night*.14:(m.isMeshBasicMaterial&&!m.map)?0:night;
      const em=m.emissive,emissive=em?Math.max(em.r,em.g,em.b)*(m.emissiveIntensity??1):0;
      const back=m.side===THREE.DoubleSide;
      for(let t=0;t<index.length;t+=3){
        const i=index[t],j=index[t+1],k=index[t+2],p=i*5,q=j*5,s=k*5;
        if(coords[p+2]<near&&coords[q+2]<near&&coords[s+2]<near)continue;
        if(!back && normals[t]*(x-xyz[i*3])+normals[t+1]*(y-xyz[i*3+1])+normals[t+2]*(z-xyz[i*3+2])<=0)continue;
        const direct=normals[t]*unitLight.x+normals[t+1]*unitLight.y+normals[t+2]*unitLight.z;
        const allFront=coords[p+2]>=near&&coords[q+2]>=near&&coords[s+2]>=near;
        const lit=allFront?item.lights:null;
        const lum=lit?1:m.userData.figure ? .84+Math.max(0,direct)*.20+normals[t+1]*.061:m.isMeshBasicMaterial?1:m.userData.streetLamp?.62+.22*night:.73+Math.max(0,direct)*.33+Math.max(0,normals[t+1])*.075;
        const haze=scene.userData.cloudy?Math.min(.63,Math.max(0,forward-13)*.006):Math.min(.44,Math.max(0,forward-47)*.0036);
        const C=color&&m.vertexColors?color:null;
        const R=(base.r*(C?C[t]:255)*lum*(1-haze)+191*haze)*(1-.48*dim)+Math.min(183,emissive*176)*(em?.r??0);
        const G=(base.g*(C?C[t+1]:255)*lum*(1-haze)+199*haze)*(1-.42*dim)+Math.min(183,emissive*176)*(em?.g??0);
        const B=(base.b*(C?C[t+2]:255)*lum*(1-haze)+202*haze)*(1-.24*dim)+Math.min(183,emissive*176)*(em?.b??0);
        if(allFront&&(Math.max(coords[p+3],coords[q+3],coords[s+3])<0||Math.min(coords[p+3],coords[q+3],coords[s+3])>=width
         ||Math.max(coords[p+4],coords[q+4],coords[s+4])<0||Math.min(coords[p+4],coords[q+4],coords[s+4])>=height))continue;
        const UV=metric??uv,ground=shadow&&!actor&&normals[t+1]>.84&&Math.abs(xyz[3*i+1])<1.7&&!texture?.shade;
        const vertex=(idx,offset,corner)=>{
          const U=UV?.[metric?2*(t+corner):2*idx]??0,V=UV?.[metric?2*(t+corner)+1:2*idx+1]??0;
          if(!allFront)return [coords[offset],coords[offset+1],coords[offset+2],U,V];
          const d=1/coords[offset+2];
          return [coords[offset+3],coords[offset+4],d,U*d,V*d];
        };
        const a=vertex(i,p,0),b=vertex(j,q,1),c=vertex(k,s,2);
        if(allFront)triangle(a,b,c,R,G,B,texture,ground,xyz[3*i+1],cut,lit?.[i],lit?.[j],lit?.[k]);
        else{const points=clip([a,b,c]).map(project);for(let n=2;n<points.length;n++)triangle(points[0],points[n-1],points[n],R,G,B,texture,ground,xyz[3*i+1],cut);}
      }
    }
    for(const item of this.model.items)draw(item);
    for(const item of this.model.shadows)draw(item);
    this.coords=coords;
    if(this.quality!=='low') {
      if(!this.edgeBuffer||this.edgeBuffer.length!==frame.length)this.edgeBuffer=new Uint32Array(frame.length);
      const src=this.edgeBuffer;src.set(frame);
      for(let yy=1;yy<height-1;yy++)for(let xx=1;xx<width-1;xx++) {
        const at=yy*width+xx,d=depth[at];if(d<=0)continue;
        const threshold=d*.025;
        if(Math.abs(depth[at-1]-d)<threshold&&Math.abs(depth[at+1]-d)<threshold&&Math.abs(depth[at-width]-d)<threshold&&Math.abs(depth[at+width]-d)<threshold)continue;
        let rr=0,gg=0,bb=0,n=0;
        const base=src[at],br=base&255,bg=(base>>>8)&255,bl=(base>>>16)&255;
        for(let side=0;side<4;side++) {
          const to=at+(side===0?-1:side===1?1:side===2?-width:width);
          if(Math.abs(depth[to]-d)<d*.025)continue;
          const col=src[to],r=col&255,g=(col>>>8)&255,b=(col>>>16)&255;
          if(Math.abs(r-br)+Math.abs(g-bg)+Math.abs(b-bl)<75)continue;
          rr+=r;gg+=g;bb+=b;n++;
        }
        if(n===1||n===2)frame[at]=pack(br*.78+rr/n*.22,bg*.78+gg/n*.22,bl*.78+bb/n*.22);
      }
    }
    this.ctx.putImageData(this.image,0,0);
    for(const sprite of this.model.sprites){
      if(!enabled(sprite)||sprite.material.opacity<.003)continue;
      const [vx,vy,d]=point(sprite.position.x,sprite.position.y,sprite.position.z);
      if(d<1.3||d>64)continue;
      const w=f*sprite.scale.x/d,h=f*sprite.scale.y/d,X=hx+f*vx/d,Y=hy-f*vy/d;
      if(X<0||X>=width||Y<0||Y>=height||depth[(Y|0)*width+(X|0)]>1/(d-.28))continue;
      this.ctx.globalCompositeOperation=sprite.material.blending===THREE.AdditiveBlending?'lighter':'source-over';
      this.ctx.globalAlpha=sprite.material.opacity;this.ctx.drawImage(sprite.material.map.image,X-w/2,Y-h/2,w,h);
    }
    this.ctx.globalAlpha=1;this.ctx.globalCompositeOperation='source-over';
  }
}
