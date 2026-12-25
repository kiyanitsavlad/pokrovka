import * as T from './vendor/three.mjs?v=20261201-realism';

// Handle the world in metres. Only discard a box when *all* sight lines
// to it pass through the same solid wall, never through an arch or over a roof.
export function screened(eye,box,walls){
 const {min,max}=box;
 if(eye.y<0||min.y<0||Math.min(Math.abs(eye.x-min.x),Math.abs(eye.x-max.x))<.1)return false;
 const west=eye.x>max.x;
 if(!west&&eye.x>=min.x)return false;
 for(const w of walls){
   if(west ? w.x<=max.x||w.x>=eye.x : w.x>=min.x||w.x<=eye.x)continue;
   const a=(w.x-eye.x)/((west?min.x:max.x)-eye.x);
   const b=(w.x-eye.x)/((west?max.x:min.x)-eye.x);
   if(eye.y+(max.y-eye.y)*(max.y>eye.y?b:a)>=w.h)continue;
   if(eye.z+(min.z-eye.z)*(min.z<eye.z?b:a)<=w.z0)continue;
   if(eye.z+(max.z-eye.z)*(max.z>eye.z?b:a)>=w.z1)continue;
   return true;
 }
 return false;
}

// Avoid sending every tree, lamp and piece of street furniture down the entire
// street to the GPU. Keep one draw per material and a reversible source buffer.
function cellsOf(mesh){
 const matrix=new T.Matrix4(),bounds=new T.Box3(),center=new T.Vector3(),cells=new Map();
 const data=mesh.instanceMatrix.array.slice();
 const g=mesh.geometry;if(!g.boundingBox)g.computeBoundingBox();
 for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,matrix);bounds.copy(g.boundingBox).applyMatrix4(matrix);
   bounds.getCenter(center);
   const key=Math.floor(center.x/12)*1000+Math.floor(center.z/12);
   if(!cells.has(key))cells.set(key,{bounds:new T.Box3(),indices:[],show:false});
   const cell=cells.get(key);cell.bounds.union(bounds);cell.indices.push(i*16);
 }
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const batches=[...cells.values()];
 for(const cell of batches)cell.bounds.expandByScalar(.7);
 let dirty=true;
 return {
   update(test){
     for(const cell of batches){
       const show=test(cell.bounds);
       if(cell.show!==show){cell.show=show;dirty=true}
     }
     if(!dirty)return;
     let out=0;const dst=mesh.instanceMatrix.array;
     for(const cell of batches)if(cell.show)for(const offset of cell.indices)
        for(let i=0;i<16;i++)dst[out++]=data[offset+i];
     mesh.count=out/16;mesh.visible=out>0;mesh.instanceMatrix.needsUpdate=true;dirty=false;
   },
   reset(){mesh.instanceMatrix.array.set(data);mesh.instanceMatrix.needsUpdate=true;mesh.count=data.length/16;mesh.visible=true;dirty=true}
 };
}

// Opaque paving, markings and small architecture fragments share materials.
// Preserve metric UVs by baking their transforms once. Keep the source
// meshes for the software renderer, which sorts individual ground layers.
function joinSurfaces(scene,excluded){
 const buckets=new Map(),joined=[];
 for(const o of scene.children){
   if(!o.isMesh||o.isInstancedMesh||!o.visible||!o.frustumCulled||o.children.length||excluded.has(o))continue;
   const {geometry:g,material:m,userData}=o;
   if(userData.facadeDetail||userData.streetActor||userData.vehicle||userData.character||
      Array.isArray(m)||m.transparent||m.map?.userData?.lettering||!g.index||
      g.drawRange.start!==0||g.drawRange.count<g.index.count||o.matrixWorld.determinant()<=0||
      g.attributes.position.count>512)continue;
   const keys=Object.keys(g.attributes).sort();
   if(keys.some(k=>!['position','normal','uv','color'].includes(k)||
       !(g.attributes[k].array instanceof Float32Array)||g.attributes[k].normalized))continue;
   if(!g.boundingBox)g.computeBoundingBox();
   const c=g.boundingBox.getCenter(new T.Vector3()).applyMatrix4(o.matrixWorld);
   const area=userData.groundLayer!=null?'ground':[Math.floor(c.x/16),Math.floor(c.z/22)].join(',');
   const key=[area,m.id,o.renderOrder,o.receiveShadow,o.castShadow,...keys.map(k=>k+g.attributes[k].itemSize)].join('/');
   if(!buckets.has(key))buckets.set(key,[]);
   buckets.get(key).push(o);
 }
 for(const pieces of buckets.values()){
   if(pieces.length<2)continue;
   const first=pieces[0],g=new T.BufferGeometry(),indices=[];
   const count=pieces.reduce((v,o)=>v+o.geometry.attributes.position.count,0);
   for(const [name,a] of Object.entries(first.geometry.attributes)){
     g.setAttribute(name,new T.BufferAttribute(new Float32Array(count*a.itemSize),a.itemSize));
   }
   let offset=0;
   for(const piece of pieces){
     const src=piece.geometry.clone().applyMatrix4(piece.matrixWorld);
     for(const [name,a] of Object.entries(src.attributes))g.attributes[name].array.set(a.array,offset*a.itemSize);
     for(const index of src.index.array)indices.push(index+offset);
     offset+=src.attributes.position.count;
     piece.visible=false;
   }
   g.setIndex(indices);g.computeBoundingSphere();
   const merged=new T.Mesh(g,first.material);
   merged.castShadow=first.castShadow;merged.receiveShadow=first.receiveShadow;merged.renderOrder=first.renderOrder;
   scene.add(merged);joined.push({merged,pieces});
 }
 return ()=>{
   for(const {merged,pieces} of joined){
     scene.remove(merged);merged.geometry.dispose();
     for(const o of pieces)o.visible=true;
   }
 };
}


export function compactDistrict({scene,tags,atmosphere}){
 const actors=[],staticParts=[],batches=[],walls=scene.userData.screens||[];
 const tagsOnly=new Set(tags.flatMap(t=>[t.sprite,t.stand]));
 const frustum=new T.Frustum(),pv=new T.Matrix4(),eye=new T.Vector3();
 atmosphere.sun.shadow.mapSize.set(768,768);
 scene.updateMatrixWorld(true);
 const undoSurfaces=joinSurfaces(scene,tagsOnly);
 for(const o of scene.children){
   if(tagsOnly.has(o)||!o.visible||!o.frustumCulled)continue;
   if(o.userData.character||o.userData.vehicle){
     const lod=[];o.traverse(m=>{if(m.farGeometry)lod.push([m,m.geometry])});
     actors.push({o,lod,person:!!o.userData.character});continue;
   }
   if(o.userData.streetActor)continue;
   if(o.isInstancedMesh){batches.push(cellsOf(o));continue}
   if(!o.isMesh&&!o.isSprite)continue;
   const box=new T.Box3().setFromObject(o);
   if(o.isSprite)box.expandByScalar(1.5);
   const fade=o.isSprite?43:o.userData.facadeDetail?Math.min(o.userData.facadeDetail,40)
       :o.material?.map?.userData?.glazing?156:o.material?.transparent?48:o.material?.map?.userData?.lettering?65:156;
   if(!o.isSprite){o.updateMatrix();o.matrixAutoUpdate=false}
   staticParts.push({o,box,fade});
 }
 const actorBox=new T.Box3();
 let range=1;
 function visible(box){
   return frustum.intersectsBox(box)&&box.distanceToPoint(eye)<range*122&&!screened(eye,box,walls)
 }
 function update(p,cam,quality='balanced'){
   range=quality==='low'?.78:quality==='high'?1.16:1;
   scene.fog.density=Math.max(scene.fog.density,.0108/range);
   cam.updateMatrixWorld();eye.copy(cam.position);
   frustum.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
   // Pad the frustum so offscreen branches and shadows still reach the frame.
   for(const plane of frustum.planes)plane.constant+=quality==='high'?16:3;
   for(const batch of batches)batch.update(visible);
   for(const {o,box,fade} of staticParts){
     o.visible=frustum.intersectsBox(box)&&box.distanceToPoint(eye)<fade*range&&!screened(eye,box,walls);
   }
   for(const {o,lod,person} of actors){
     const {x,y,z}=o.position,r=person?1:7,d2=(x-p.x)**2+(z-p.z)**2;
     actorBox.min.set(x-r,Math.max(0,y),z-r);actorBox.max.set(x+r,y+(person?2.45:4.7),z+r);
     o.visible=frustum.intersectsBox(actorBox)&&d2<((person?62:106)*range)**2&&
       !(y>=0&&screened(eye,actorBox,walls));
     if(o.visible)for(const [m,g] of lod)m.geometry=d2>(18*range)**2?m.farGeometry:g;
   }
 }
 update.reset=()=>{
   for(const b of batches)b.reset();
   undoSurfaces();
   for(const {o} of staticParts)o.visible=true;
   for(const {o,lod} of actors){o.visible=true;for(const [m,g] of lod)m.geometry=g}
 };
 return update;
}

