import * as THREE from "./vendor/three.mjs?v=20261201-realism";

// Tile extents are in metres. All patterns repeat across both edges, and albedo,
// roughness and height are sampled from the same seeded surface.
const profiles = {
  bitumen:  { metres: [3.4, 3.4], rgb: [94, 94, 94], rough: .91, relief: .0017 },
  pavers:   { metres: [3.6, 3.6], rgb: [179, 174, 166], rough: .83, relief: .0070 },
  stone:    { metres: [3.2, 3.2], rgb: [184, 185, 180], rough: .83, relief: .0050 },
  concrete: { metres: [2.3, 2.3], rgb: [190, 187, 177], rough: .89, relief: .0030 },
  plaster:  { metres: [2.8, 2.8], rgb: [238, 235, 227], rough: .94, relief: .0018 },
  brick:    { metres: [1.56, .60], rgb: [161, 104, 82], rough: .89, relief: .0061 },
  clinker:  { metres: [1.84, .80], rgb: [155, 119, 96], rough: .90, relief: .0050 },
  seam:     { metres: [3.4, 2.24], rgb: [215, 213, 207], rough: .63, relief: .0190 },
  wood:     { metres: [2.40, .80], rgb: [215, 183, 152], rough: .77, relief: .0020 },
  parquet:  { metres: [2.45, 2.45], rgb: [200, 158, 114], rough: .65, relief: .0018 },
  gravel:   { metres: [3.0, 3.0], rgb: [155, 143, 122], rough: .96, relief: .0052 },
  soil:     { metres: [1.8, 1.8], rgb: [125, 103, 77], rough: .96, relief: .0042 },
  lawn:     { metres: [2.5, 2.5], rgb: [103, 116, 74], rough: .95, relief: .0046 },
  paint:    { metres: [1.42, 1.42], rgb: [232, 230, 219], rough: .84, relief: .0015 },
  iron:     { metres: [1.35, 1.35], rgb: [219, 221, 217], rough: .70, relief: .0012 },
};
const aliases = { asphalt:"bitumen", roof:"seam", stonework:"stone", grass:"lawn", dirt:"soil", metal:"iron" };
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const fract = x => x - Math.floor(x);
const mod = (x, n) => ((x % n) + n) % n;
const smooth = x => x * x * (3 - 2 * x);
const blend = (a,b,t) => a + (b-a)*t;
const TAU = Math.PI * 2;

function randomFrom(seed) {
  return function random() {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };
}

function field(size, cells, random) {
  const grid = Float32Array.from({length: cells*cells}, () => 2*random()-1);
  const axes = Array.from({length:size}, (_,x) => {
    const u = (x+.5)*cells/size;
    return [Math.floor(u), (Math.floor(u)+1)%cells, smooth(fract(u))];
  });
  const out = new Float32Array(size*size);
  for(let y=0;y<size;y++) {
    const [y0,y1,fy] = axes[y];
    for(let x=0;x<size;x++) {
      const [x0,x1,fx] = axes[x];
      out[y*size+x] = blend(blend(grid[y0*cells+x0], grid[y0*cells+x1], fx),
                            blend(grid[y1*cells+x0], grid[y1*cells+x1], fx), fy);
    }
  }
  return out;
}

function rowLayout(rows, columns, random, stagger) {
  return Array.from({length:rows}, (_,r) => {
    const weights = Array.from({length:columns}, () => .72 + random()*.61);
    const length = weights.reduce((a,b)=>a+b,0);
    let right = 0;
    const blocks = weights.map(weight => {
      const left = right;
      right += weight / length;
      return {left, right, value:(random()-.5)*8.5, warm:(random()-.5)*8.0};
    });
    blocks.at(-1).right = 1;
    return {offset: ((r%2)*.5 + (random()-.5)*.52*stagger)/columns, blocks};
  });
}

function seedOf(x,y) {
  let v = Math.imul(x+221, 374761393) + Math.imul(y+935, 668265263);
  v = Math.imul(v ^ (v >>> 13), 1274126177);
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
}

function paintTile(kind, size, withRelief) {
  const profile = profiles[kind];
  const id = Object.keys(profiles).indexOf(kind);
  const random = randomFrom(9523817 + 716319 * (id+1));
  const broad = field(size,4,random), middle = field(size,13,random), fine = field(size,49,random);
  const total = size*size;
  const out = new Uint8ClampedArray(total*4);
  const heights = withRelief ? new Float32Array(total) : null;
  const rough = withRelief ? new Uint8ClampedArray(total) : null;
  const [mw,mh] = profile.metres;
  const paverRows = kind === "stone" ? 5 : 8;
  const rows = rowLayout(paverRows,kind === "stone" ? 4:6,random,.12);
  const lowerCoats = [170,153,134];
  const base = profile.rgb;
  const fraction = 1/size;
  for(let y=0;y<size;y++) {
    const v = (y+.5)*fraction;
    for (let x=0;x<size;x++) {
      const u = (x+.5)*fraction;
      const i = y*size+x, j=i*4;
      const cloud=broad[i], fleck=middle[i], grain=fine[i];
      const white=random(), dust=random()-.5;
      let tint=0, warm=0, h=0, r=base[0], g=base[1], b=base[2], q=profile.rough;
      if (kind === "pavers" || kind === "stone") {
        const row = rows[Math.floor(v*paverRows)];
        const cx = fract(u + row.offset);
        const block = row.blocks.find(item=>cx < item.right);
        const jointX = Math.min(cx - block.left, block.right - cx)*mw;
        const jointY = Math.min(fract(v*paverRows),1-fract(v*paverRows))*mh/paverRows;
        const distance = Math.min(jointX,jointY) + grain*.002;
        const grout = 1 - smooth(clamp(distance/(.002 + mw*fraction*.78),0,1));
        const bevel = 1 - smooth(clamp(distance/.026,0,1));
        const worn = Math.max(0, grain - .54)*5;
        tint = block.value + cloud*6 + fleck*3.3 + dust*6 + worn;
        warm = block.warm + fleck*3.2;
        if (white>.982) tint+=14;
        if (white<.032) tint-=11;
        tint -= 35*grout + 6*bevel;
        h = .53 + grain*.14 + dust*.12 - grout*.73 - bevel*.24;
        q -= fleck*.05 + grout*.035;
      } else if(kind === "brick" || kind === "clinker") {
        const clay = kind === "brick";
        const count = clay ? 6:8, rowsY = 8;
        const row = Math.floor(v*rowsY), by = fract(v*rowsY);
        const ux = u*count + (row%2)*.5;
        const column = Math.floor(ux)%count;
        const bx = fract(ux);
        const variation = seedOf(column,row);
        const waviness = grain*.0018 + fleck*.0013;
        const edge = Math.min(Math.min(bx,1-bx)*mw/count, Math.min(by,1-by)*mh/rowsY) + waviness;
        const halfJoint = clay ? .0046:.0036;
        const coverage = (mw/count+mh/rowsY)/size;
        const grout = 1-smooth(clamp((edge-halfJoint*.44)/(halfJoint*.92+coverage*.55),0,1));
        const lip = 1-smooth(clamp(edge/.016,0,1));
        const firing = (variation-.5)*34 + fleck*8 + cloud*4.5 + grain*6;
        r += firing + (variation-.5)*7;
        g += firing*.70;
        b += firing*.63;
        const mortar = clay ? lowerCoats : [101,96,85];
        r=blend(r,mortar[0],grout*.94);g=blend(g,mortar[1],grout*.94);b=blend(b,mortar[2],grout*.94);
        tint = dust*13 - lip*(1-grout)*8 + (white>.988 ? 10:0);
        h=.64 + grain*.11+dust*.12 - grout*.78 - lip*.21;
        q += grain*.045;
      } else if(kind === "bitumen" || kind === "gravel" || kind === "soil") {
        const road=kind==="bitumen", earth=kind==="soil";
        const lightChips = white>.959 ? 7+(white-.959)*340:0;
        const pores = white<.05 ? 3+(.05-white)*150:0;
        tint = cloud*(road?4.6:9.3) + fleck*(road?2.2:6.7) + grain*(road?3:5.5)
             + dust*(road?11:20) + lightChips - pores;
        warm = cloud*(road?.83:4.9) + grain*(earth?4.9:1.1);
        h = .45 + grain*.24 + dust*.48 + lightChips*.009 - pores*.011;
        q += grain*.025 + dust*.085 - lightChips*.0022;
      } else if(kind === "plaster" || kind === "concrete" || kind==="paint" || kind==="iron") {
        const coarse = kind==="concrete", enamel = kind==="iron", marking = kind==="paint";
        tint = cloud*(coarse?7:3.8) + fleck*(coarse?5:3.8) + grain*(enamel?1.8:3.1) + dust*(enamel?4:7);
        warm=cloud*(coarse?2.6:1.5);
        h=.5+grain*.24+dust*.35+fleck*.11;
        const pit = Math.max(0, -grain-.48) * (coarse?34:15);
        tint-=pit; h-=pit*.012;
        if(marking) {
          const exposed=Math.max(0,.16-white)*50 + Math.max(0,-fleck-.52)*29;
          tint-=exposed;
          h-=exposed*.016;
        }
        q += fleck*.04 + dust*(enamel?.15:.055);
      } else if(kind==="seam") {
        // Four folded zinc pans, with transverse locks staggered on adjacent strips.
        const row = v*4, along = fract(row);
        const edge = Math.min(along,1-along)*mh/4;
        const bead=Math.exp(-(edge*edge)/.000105);
        const curl=Math.exp(-Math.pow((edge-.022)/.012,2));
        const cross = Math.abs(fract(u*2 + .31*(Math.floor(row)%2))-.5)*mw/2;
        const strap=Math.exp(-Math.pow(cross/.012,2));
        tint=cloud*5+fleck*2.8+dust*5 + bead*9-curl*9-strap*5;
        warm=cloud*1.9;
        h=.1+bead*.94+curl*.19+strap*.17+grain*.019;
        q += cloud*.07+curl*.04;
      } else if(kind==="wood") {
        const row=Math.floor(v*5), by=fract(v*5);
        const band=seedOf(30,row);
        const line = Math.min(by,1-by)*mh/5;
        const joint = 1-smooth(clamp(line/(.0025+mh*fraction*.65),0,1));
        const knotX=seedOf(row,42), knotY=.26+seedOf(row,69)*.43;
        const dx=(fract(u-knotX+.5)-.5)*mw, dy=(by-knotY)*mh/5;
        const knot=Math.exp(-(dx*dx/.020+dy*dy/.00028));
        const grainWave = Math.sin(TAU*(by*9 + .25*Math.sin(TAU*(u+band)) + fleck*.18 + knot*.83));
        const autumnWood = Math.pow(Math.max(0,grainWave),8);
        tint = (band-.5)*17 + cloud*4.8 + fleck*3.2 + dust*7 - autumnWood*13 - knot*32 - joint*25;
        warm=band*4+grain*1.8;
        h=.48 - joint*.7 - autumnWood*.19 - knot*.16 + dust*.1;
        q+=grain*.045-knot*.08;
      } else if(kind==="parquet") {
        // Interlocking fours laid at 45°. Block IDs wrap with the square textile period.
        const k=4, grid=16;
        const X=(u+v)*grid, Y=(v-u)*grid;
        const ix=Math.floor(X), iy=Math.floor(Y), part=mod(ix-iy,2*k);
        const horizontal=part<k;
        const top=horizontal?part:2*k-1-part;
        const along=top+fract(horizontal?X:Y), across=fract(horizontal?Y:X);
        const joint=1-smooth(clamp(Math.min(along,k-along,across,1-across)/.061,0,1));
        // (ix+iy, ix-iy) doubles the period in a way that is invariant under
        // either tile translation, for both the horizontal and vertical sets.
        const sx=horizontal?ix-top:ix, sy=horizontal?iy:iy-top;
        const tone=seedOf(mod(sx+sy,2*grid),mod(sx-sy,2*grid));
        const ring=Math.sin(TAU*(across*5.0+.45*Math.sin(along*.75+tone*9)+grain*.14));
        tint=(tone-.5)*29 + cloud*4 + dust*6 + ring*3.5 - Math.pow(Math.max(ring,0),5)*7-joint*28;
        warm=(tone-.5)*12;
        h=.47-joint*.50+ring*.11+dust*.10;
        q+=(tone-.5)*.13 - ring*.023;
      } else if(kind==="lawn") {
        const dry = clamp(.2 + cloud*.75 + fleck*.26,0,1);
        tint = cloud*6 + fleck*8 + grain*8.5 + dust*15;
        r+=dry*16;g+=dry*3;b-=dry*3;
        h=.4+grain*.32+dust*.46;
      }
      out[j] = r+tint+warm;out[j+1]=g+tint;out[j+2]=b+tint-warm;
      out[j+3]=255;
      if(heights){heights[i]=h;rough[i]=255*clamp(q,.05,1);}
    }
  }
  if(kind==="lawn") {
    const blades = Math.round(size*size*.12);
    for(let n=0;n<blades;n++) {
      const x=random()*size, y=random()*size;
      const dx=(random()-.5)*size*.022, dy=(random()-.65)*size*.027;
      const count=Math.max(2,Math.ceil(Math.hypot(dx,dy)));
      const tone=(random()-.45)*26;
      for(let a=0;a<=count;a++) {
        const t=a/count, at=mod(Math.floor(y+t*dy),size)*size+mod(Math.floor(x+t*dx),size);
        const strength=Math.sin(t*Math.PI)*.57+.42;
        out[4*at]+=tone*strength;out[4*at+1]+=(tone+4)*strength;out[4*at+2]+=tone*.67*strength;
        if(heights) heights[at]+=.11*strength;
      }
    }
  }
  return {out,heights,rough};
}

function toCanvasTexture(data,size,isColor,aniso) {
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext("2d");
  const pixels=ctx.createImageData(size,size);
  pixels.data.set(data);
  ctx.putImageData(pixels,0,0);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=isColor?THREE.SRGBColorSpace:THREE.NoColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.magFilter=THREE.LinearFilter;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.anisotropy=aniso;
  return map;
}

function mapsFor(kind,size,withRelief,aniso) {
  const profile=profiles[kind];
  const {out,heights,rough}=paintTile(kind,size,withRelief);
  const map=toCanvasTexture(out,size,true,aniso);
  const mean=[0,0,0];
  for(let i=0;i<out.length;i+=4) {
    mean[0]+=out[i];mean[1]+=out[i+1];mean[2]+=out[i+2];
  }
  for(let c=0;c<3;c++)mean[c]/=size*size;
  map.name="Материал / "+kind;
  map.userData={tile:kind,metres:profile.metres,meanRGB:mean};
  if(!withRelief) return {map,roughness:profile.rough};
  const normalBytes=new Uint8ClampedArray(out.length), roughBytes=new Uint8ClampedArray(out.length);
  const hx=profile.relief*size/(2*profile.metres[0]);
  const hy=profile.relief*size/(2*profile.metres[1]);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const i=y*size+x, j=i*4;
    const dx=-(heights[y*size+mod(x+1,size)]-heights[y*size+mod(x-1,size)])*hx;
    const dy=(heights[mod(y+1,size)*size+x]-heights[mod(y-1,size)*size+x])*hy;
    const inv=1/Math.hypot(dx,dy,1);
    normalBytes[j]=127.5+127.5*dx*inv;normalBytes[j+1]=127.5+127.5*dy*inv;
    normalBytes[j+2]=127.5+127.5*inv;normalBytes[j+3]=255;
    roughBytes[j]=roughBytes[j+1]=roughBytes[j+2]=rough[i];roughBytes[j+3]=255;
  }
  return {map, normalMap:toCanvasTexture(normalBytes,size,false,aniso),
    roughnessMap:toCanvasTexture(roughBytes,size,false,aniso),roughness:1};
}

// Dominant-plane mapping is shared by the GLSL and software paths. world-space
// coordinates carry grain continuously across adjoining stonework and instances.
export function metricFaceUV(points,normal,map) {
  const metres=map?.userData?.metres;
  if(!metres) return null;
  const nx=Math.abs(normal.x),ny=Math.abs(normal.y),nz=Math.abs(normal.z);
  if(ny>=nx && ny>=nz) return points.map(p=>[p.x/metres[0], -p.z/metres[1]]);
  if(nx>=nz) return points.map(p=>[(normal.x>0?-p.z:p.z)/metres[0],p.y/metres[1]]);
  return points.map(p=>[(normal.z>=0?p.x:-p.x)/metres[0],p.y/metres[1]]);
}

function installMetricUV(material) {
  if(material.userData.metricSurface) return;
  material.userData.metricSurface=true;
  const previousCompile=material.onBeforeCompile;
  const previousKey=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>previousKey+":world-surface-v2";
  material.onBeforeCompile=function(shader,renderer) {
    previousCompile.call(this,shader,renderer);
    shader.uniforms.surfaceMetres={value:this.userData.surfaceMetres};
    shader.vertexShader="uniform vec2 surfaceMetres;\n"+shader.vertexShader.replace("#include <uv_vertex>",`
      #include <uv_vertex>
      mat4 surfaceMatrix=modelMatrix;
      #ifdef USE_INSTANCING
        surfaceMatrix *= instanceMatrix;
      #endif
      vec3 surfacePoint=(surfaceMatrix*vec4(position,1.)).xyz;
      mat3 surfaceBasis=mat3(surfaceMatrix);
      vec3 surfaceAxis=max(vec3(dot(surfaceBasis[0],surfaceBasis[0]),dot(surfaceBasis[1],surfaceBasis[1]),dot(surfaceBasis[2],surfaceBasis[2])),vec3(.00001));
      vec3 surfaceNormal=normalize(surfaceBasis*(normal/surfaceAxis));
      vec3 dominant=abs(surfaceNormal);
      vec2 worldUV;
      if (dominant.y>=dominant.x && dominant.y>=dominant.z) worldUV=vec2(surfacePoint.x,-surfacePoint.z);
      else if (dominant.x>=dominant.z) worldUV=vec2(surfaceNormal.x>0.?-surfacePoint.z:surfacePoint.z,surfacePoint.y);
      else worldUV=vec2(surfaceNormal.z>=0.?surfacePoint.x:-surfacePoint.x,surfacePoint.y);
      worldUV/=surfaceMetres;
      #ifdef USE_MAP
        vMapUv=worldUV;
      #endif
      #ifdef USE_NORMALMAP
        vNormalMapUv=worldUV;
      #endif
      #ifdef USE_ROUGHNESSMAP
        vRoughnessMapUv=worldUV;
      #endif`);
  };
}

const libraries=new Map();
export function createSurfaceLibrary({low=false,software=false}={}) {
  const key=low+"/"+software;
  if(libraries.has(key)) return libraries.get(key);
  const textures=new Map();
  const aniso=low?2:16;
  function tileSet(name) {
    const kind=aliases[name]??name;
    if(!profiles[kind]) throw new Error("Unknown surface "+name);
    if(!textures.has(kind)) {
      // Preserve fine grout lines in the software renderer. Its colour-only
      // textures also avoid allocating normal and roughness canvases.
      const patterned=["pavers","stone","wood","parquet","brick","clinker","seam"].includes(kind);
      const size=software?256:low?(patterned?256:192):1024;
      textures.set(kind,mapsFor(kind,size,!software&&!low,aniso));
    }
    return textures.get(kind);
  }
  function attach(material,kind,tint) {
    Object.assign(material,tileSet(kind));
    if(tint)material.color.set(tint);
    const metres=material.map.userData.metres;
    material.userData.surfaceMetres=new THREE.Vector2(...metres);
    if(!software)installMetricUV(material);
    material.needsUpdate=true;
    return material;
  }
  function applyWorld(mat) {
    for(const m of mat.wall??[])attach(m,"plaster");
    for(const m of mat.roof??[])attach(m,"seam");
    for(const [name,kind,tint] of [
      ["bitumen","bitumen","#ffffff"],["pavers","pavers","#ffffff"],["stone","stone","#f6f4ee"],
      ["pathStone","pavers","#f2f1f0"],["terracotta","clinker","#ffffff"],["brick","brick","#ffffff"],
      ["gravel","gravel","#fffaf2"],["lawn","lawn","#ffffff"],["dirt","soil","#fffaf1"],
      ["edge","concrete","#e0ded7"],["shell","plaster"],["wood","wood","#b09072"],
      ["slate","seam"],["iron","iron"],["paint","paint","#f8f7ef"],
    ]) if(mat[name])attach(mat[name],kind,tint);
  }
  function applyRoom(mat) {
    if(mat.wall)attach(mat.wall,"plaster");
    if(mat.ceiling)attach(mat.ceiling,"plaster");
    if(mat.wood)attach(mat.wood,"wood");
    if(mat.desk)attach(mat.desk,"wood");
    for(const f of mat.floor??[])attach(f,"parquet","#e4d3bd");
  }
  const library={tile:name=>tileSet(name).map,attach,applyWorld,applyRoom};
  libraries.set(key,library);
  return library;
}
