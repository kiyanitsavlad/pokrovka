import {createSurfaceLibrary} from "./walk-materials.mjs?v=20261201-realism";
import * as THREE from "./vendor/three.mjs?v=20261201-realism";

const PI = Math.PI;
const HALF_PI = PI / 2;

export function addStreetLandmarks({ scene, box, instance, solid, floor, roofBlock, wallSign, mat, fewerDetails, software=false,extended=false }) {
  const paint = (color, options) => new THREE.MeshStandardMaterial({ color, roughness: .86, ...options });
  const stone = paint("#e8dec2", { side: THREE.DoubleSide });
  const chalk = paint("#f1e8d4");
  const lime = paint("#b9c2aa");
  const granite = paint("#969181");
  const vestry = paint("#dbca9c");
  const turquoise = paint("#84bfc0", { side: THREE.DoubleSide });
  const paleBlue = paint("#91bdbe");
  const slate = paint("#394b4b", { side: THREE.DoubleSide });
  const dark = paint("#344448", { side: THREE.DoubleSide });
  const oak = paint("#514235", { side: THREE.DoubleSide });
  const gold = paint("#d8ac58", { metalness: .25, roughness: .41 });
  const fabric = paint("#445b52");
  const brass = paint("#8e693d", { metalness: .27 });
  const smooth = new THREE.SphereGeometry(1, fewerDetails ? 9 : 16, fewerDetails ? 6 : 10);
  const round = new THREE.CylinderGeometry(.5, .5, 1, fewerDetails ? 22 : 40);
  const tapered = new THREE.CylinderGeometry(.442, .5, 1, fewerDetails ? 10 : 18);

  // Build trim, reveal walls, glazing and curved masonry as separate surfaces.
  // Static detail is batched per building section so a side street can cull the rest.
  const vertexBatches = new Map();
  const sharedShapes = new Map();
  const up = new THREE.Vector3(0, 1, 0);
  const rod = new THREE.CylinderGeometry(.5, .5, 1, 6);
  const forged = paint("#35413e", { metalness: .36, roughness: .59 });
  const limestone = paint("#c9baa2", { side: THREE.DoubleSide });
  const ivory = paint("#e8e0c9", { side: THREE.DoubleSide });
  const roofMetal = paint("#526367", { roughness: .55, metalness: .32, side: THREE.DoubleSide });
  const seamMetal = paint("#718082", { roughness: .62, metalness: .27 });
  const timber = paint("#4a3931");
  const churchWall = paint("#ccd1bc", { side: THREE.DoubleSide });
  const chapelWall = paint("#bfc8b4", { side: THREE.DoubleSide });
  const blueRender = paint("#77b6b6", { side: THREE.DoubleSide });
  const blueShade = paint("#5e9e9f", { side: THREE.DoubleSide });
  const blueUpper = paint("#9acccc", { side: THREE.DoubleSide });
  const shadowGreen = paint("#899584", { side: THREE.DoubleSide });
  const gilt = paint("#c3984f", { roughness: .4, metalness: .48, side: THREE.DoubleSide });
  const giltLight = paint("#ebc47c", { roughness: .45, metalness: .37 });
  const surround = paint("#a9977e", { side: THREE.DoubleSide });
  const wallMap = mat.wall?.[0]?.map;
  for (const material of [churchWall, chapelWall, ivory, blueRender, blueShade, blueUpper, paleBlue, turquoise, chalk, stone]) {
    if (wallMap) createSurfaceLibrary({low:fewerDetails,software}).attach(material,"plaster");
  }

  function mesh(geometry, material, x, y, z, angle = 0) {
    const c = Math.cos(angle), s = Math.sin(angle);
    geometry.computeBoundingSphere();
    const center = geometry.boundingSphere.center;
    const chunk = [material.uuid, Math.floor((x + c*center.x + s*center.z)/10), Math.floor((z - s*center.x + c*center.z)/10)].join("|");
    let batch = vertexBatches.get(chunk);
    if (!batch) {
      batch = { material, positions: [], normals: [], uv: [], indices: [] };
      vertexBatches.set(chunk, batch);
    }
    if (!geometry.attributes.normal) geometry.computeVertexNormals();
    const pos = geometry.attributes.position, normal = geometry.attributes.normal, uv = geometry.attributes.uv;
    const offset = batch.positions.length / 3;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i), pz = pos.getZ(i), nx = normal.getX(i), nz = normal.getZ(i);
      batch.positions.push(x+c*px+s*pz, y+pos.getY(i), z-s*px+c*pz);
      batch.normals.push(c*nx+s*nz, normal.getY(i), -s*nx+c*nz);
      batch.uv.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
    }
    const index = geometry.index;
    for (let i=0;i<(index?.count ?? pos.count);i++) batch.indices.push(offset+(index ? index.getX(i) : i));
    geometry.dispose();
  }

  function finishArchitecture() {
    for (const batch of vertexBatches.values()) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(batch.positions, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(batch.normals, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(batch.uv, 2));
      g.setIndex(batch.indices);
      g.computeBoundingSphere();
      const object = new THREE.Mesh(g, batch.material);
      object.castShadow = true;
      object.receiveShadow = true;
      scene.add(object);
    }
    vertexBatches.clear();
  }

  // Quads go directly into their spatial batch, including the real-world UV scale.
  function quad(material, points, uv = null) {
    const chunk = [material.uuid, Math.floor(points[0][0]/10),Math.floor(points[0][2]/10)].join("|");
    let batch = vertexBatches.get(chunk);
    if (!batch) {
      batch = { material, positions: [], normals: [], uv: [], indices: [] };
      vertexBatches.set(chunk, batch);
    }
    const edge = (a,b) => b.map((n,i) => n-a[i]);
    const e = edge(points[0], points[1]), f = edge(points[0], points[3]);
    const n = [e[1]*f[2]-e[2]*f[1], e[2]*f[0]-e[0]*f[2], e[0]*f[1]-e[1]*f[0]];
    const l = Math.hypot(...n) || 1;
    const base = batch.positions.length/3;
    for (const [i, p] of points.entries()) {
      batch.positions.push(...p);
      batch.normals.push(n[0]/l,n[1]/l,n[2]/l);
      batch.uv.push(...(uv?.[i] ?? [(Math.abs(n[2])>Math.abs(n[0]) ? p[0]:p[2])*.35,p[1]*.35]));
    }
    batch.indices.push(base,base+1,base+2,base,base+2,base+3);
  }

  function frameAt(x,z,yaw) {
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const f = (u,y,d=0) => [x+u*c+d*s,y,z-u*s+d*c];
    f.yaw=yaw;
    return f;
  }
  function localBox(f,u,h,d,width,height,depth,material,rz=0) {
    const [x,y,z] = f(u,h,d);
    box(x,y,z,width,height,depth,material,0,f.yaw,rz);
  }
  function spar(a,b,diameter,m) {
    const line = new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const length=line.length();
    if (length<.001) return;
    const rotation = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(up,line.multiplyScalar(1/length)));
    instance(rod,m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,diameter,length,diameter,rotation.x,rotation.y,rotation.z);
  }
  function put(f,geometry,u,y,d,sx,sy,sz,m,rz=0) {
    const p=f(u,y,d);
    instance(geometry,m,...p,sx,sy,sz,0,f.yaw,rz);
  }
  function discCollider(x,z,r) {
    const strips=7;
    for (let i=0;i<strips;i++) {
      const dz = -r + (i+.5)*2*r/strips;
      const half = Math.sqrt(Math.max(0, r*r-dz*dz));
      solid(x,z+dz,2*half,2*r/strips);
    }
  }

  function glassMaterial(mode) {
    const canvas = document.createElement("canvas");
    canvas.width=128; canvas.height=192;
    const ctx = canvas.getContext("2d");
    const colors = [
      ["#91a9b3","#6d8c96","#324a57","#243239","#908a74"],
      ["#97b3b5","#789198","#445f61","#283d40","#adb09a"],
      ["#8f999d","#7b847f","#4f5855","#443d37","#a99164"],
      ["#8ca8b1","#597781","#405462","#2d3f43","#adc0bd"],
    ][mode];
    const g=ctx.createLinearGradient(0,0,50,192);
    g.addColorStop(0,colors[0]); g.addColorStop(.5,colors[1]); g.addColorStop(1,colors[2]);
    ctx.fillStyle=g;ctx.fillRect(0,0,128,192);
    ctx.fillStyle=colors[2];ctx.beginPath();ctx.moveTo(0,103+mode*3);
    for(const [u,v] of [[18,95],[30,103],[50,83],[60,86],[60,73],[65,73],[65,84],[89,96],[99,95],[128,112],[128,192],[0,192]]) ctx.lineTo(u,v+mode*3);
    ctx.fill();ctx.fillStyle=colors[3];ctx.globalAlpha=.45;
    for(let i=0;i<5;i++) for(let j=0;j<3;j++)ctx.fillRect(5+i*30+j*2,122+j*25,8,12);
    ctx.globalAlpha=1;
    if(mode===1||mode===2){
      ctx.fillStyle=colors[4];ctx.globalAlpha=.34;
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(32,0);ctx.bezierCurveTo(35,42,17,61,7,102);ctx.lineTo(1,169);ctx.fill();
      ctx.globalAlpha=1;
    }
    const shade = ctx.createLinearGradient(0,0,128,0);
    shade.addColorStop(0,"rgba(24,29,28,.39)"); shade.addColorStop(.17,"rgba(24,29,28,.03)");
    shade.addColorStop(.85,"rgba(224,232,229,.015)");shade.addColorStop(1,"rgba(24,29,28,.22)");
    ctx.fillStyle=shade;ctx.fillRect(0,0,128,192);
    const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
    map.userData.lettering=true;
    return paint("#dfebec",{map, roughness:.34, metalness:.10, side:THREE.DoubleSide});
  }
  const panes = [0,1,2,3].map(glassMaterial);
  const closedBack=paint('#302f30',{side:THREE.DoubleSide});

  // A bay is built around its aperture, with jambs, a soffit, sill, and the pane behind them.
  function openBay(f, area, aperture, finish, options = {}) {
    const [left,right,low,high]=area;
    const [mid,bottom,width,h,rise]=aperture;
    const l=mid-width/2,r=mid+width/2,top=bottom+h, shoulder=top-rise;
    const depth=options.depth ?? .20, glass=options.pane;
    const at=(u,y,d)=>f(u,y,d);
    const panel=(a,b,c,d,m) => quad(m,[a,b,c,d]);
    function patch(x0,x1,y0,y1) {
      if (x1-x0<.0001||y1-y0<.0001) return;
      panel(at(x0,y0,0),at(x1,y0,0),at(x1,y1,0),at(x0,y1,0),finish);
    }
    patch(left,l,low,high);patch(r,right,low,high);patch(l,r,low,bottom);
    panel(at(l,bottom,0),at(l,bottom,-depth),at(l,shoulder,-depth),at(l,shoulder,0),surround);
    panel(at(r,bottom,-depth),at(r,bottom,0),at(r,shoulder,0),at(r,shoulder,-depth),surround);
    panel(at(l,bottom,-depth),at(l,bottom,0),at(r,bottom,0),at(r,bottom,-depth),limestone);
    if(glass){
      // A solid backing follows the curved facade, including its arched window heads.
      panel(at(l-.025,bottom-.023,-depth-.022),at(r+.025,bottom-.023,-depth-.022),
            at(r+.025,top+.025,-depth-.022),at(l-.025,top+.025,-depth-.022),closedBack);
    }
    const wing=options.rim ?? .12;
    const slices=rise===0 ? 1 : (fewerDetails?6:12);
    for(let i=0;i<slices;i++){
      const a=PI*(1-i/slices), b=PI*(1-(i+1)/slices);
      const x0=mid+Math.cos(a)*width/2,x1=mid+Math.cos(b)*width/2;
      const h0=shoulder+Math.sin(a)*rise,h1=shoulder+Math.sin(b)*rise;
      panel(at(x0,h0,0),at(x1,h1,0),at(x1,high,0),at(x0,high,0),finish);
      panel(at(x0,h0,-depth),at(x1,h1,-depth),at(x1,h1,0),at(x0,h0,0),surround);
      if (glass) {
        quad(glass,[at(x0,bottom,-depth),at(x1,bottom,-depth),at(x1,h1,-depth),at(x0,h0,-depth)],
          [[(x0-l)/width,0],[(x1-l)/width,0],[(x1-l)/width,(h1-bottom)/h],[(x0-l)/width,(h0-bottom)/h]]);
      }
      if(wing&&rise>0) {
        const ox0=mid+Math.cos(a)*(width/2+wing), ox1=mid+Math.cos(b)*(width/2+wing);
        const oy0=shoulder+Math.sin(a)*(rise+wing),oy1=shoulder+Math.sin(b)*(rise+wing);
        panel(at(x0,h0,.045),at(x1,h1,.045),at(ox1,oy1,.074),at(ox0,oy0,.074),options.rimMaterial??ivory);
        panel(at(ox0,oy0,.074),at(ox1,oy1,.074),at(ox1,oy1,-.008),at(ox0,oy0,-.008),limestone);
      }
    }
    if(wing){
      for(const side of [-1,1]) {
        localBox(f,mid+side*(width/2+wing/2), (shoulder+bottom)/2,.016,wing,shoulder-bottom,.14,options.rimMaterial??ivory);
      }
      if(!rise)localBox(f,mid,top+wing*.5,.035,width+2*wing,wing,.16,options.rimMaterial??ivory);
      localBox(f,mid,bottom-.055,.028,width+2.9*wing,.12,.32,limestone);
    }
    if(glass&&options.bars!==false) {
      const mullion=options.barsMaterial??timber;
      const t=width>.90?.043:.034;
      localBox(f,mid,(top+bottom)/2,-depth+.027,t,h-.018,.05,mullion);
      localBox(f,mid,bottom+h*.67,-depth+.028,width,t,.048,mullion);
      if(h>1.65)localBox(f,mid,bottom+h*.27,-depth+.028,width,t*.78,.039,mullion);
    }
  }

  function shell(f, material, profile, thickness, emboss) {
    // Curved eaves and mouldings following each bend of the facade.
    for(let j=0;j<profile.length-1;j++) {
      const a=profile[j],b=profile[j+1];
      quad(material,[f(a[0],a[1],emboss),f(b[0],b[1],emboss),f(b[0],b[1]+thickness,emboss),f(a[0],a[1]+thickness,emboss)]);
      quad(ivory,[f(a[0],a[1]+thickness,emboss),f(b[0],b[1]+thickness,emboss),f(b[0],b[1]+thickness,-.018),f(a[0],a[1]+thickness,-.018)]);
      quad(surround,[f(a[0],a[1],-.018),f(b[0],b[1],-.018),f(b[0],b[1],emboss),f(a[0],a[1],emboss)]);
    }
  }
  function mouldShape(name) {
    if(sharedShapes.has(name)) return sharedShapes.get(name);
    const p=new THREE.Shape();
    if(name==="scroll"){
      p.moveTo(0,.06); p.bezierCurveTo(.31,.39,.63,.58,.72,.42);
      p.bezierCurveTo(.82,.22,.62,.16,.58,.26);
      p.bezierCurveTo(.46,.19,.57,.01,.75,.057);
      p.bezierCurveTo(1.02,.12,1.04,.51,.78,.63);
      p.bezierCurveTo(.49,.82,.23,.50,0,.30);p.closePath();
    } else if(name==="leaf"){
      p.moveTo(0,0);p.quadraticCurveTo(-.32,.33,-.23,.73);p.quadraticCurveTo(-.08,.58,.02,.95);
      p.quadraticCurveTo(.19,.63,.25,.69);p.quadraticCurveTo(.40,.33,0,0);p.closePath();
    } else {
      p.moveTo(-.51,0);p.lineTo(-.44,.22);p.quadraticCurveTo(-.13,.27,0,.57);
      p.quadraticCurveTo(.10,.57,.15,.45);p.quadraticCurveTo(.37,.21,.48,.22);
      p.lineTo(.52,0);p.closePath();
    }
    const g=new THREE.ExtrudeGeometry(p,{depth:.11,bevelEnabled:false,curveSegments:fewerDetails?3:5});
    sharedShapes.set(name,g);return g;
  }

  function roundAt(x, y, z, diameter, height, material) {
    instance(round, material, x, y, z, diameter, height, diameter);
  }

  function ball(x, y, z, sx, sy, sz, material) {
    instance(smooth, material, x, y, z, sx, sy, sz);
  }

  function cap(x, y, z, profile, material) {
    const points = profile.map(([radius, height]) => new THREE.Vector2(radius, height));
    return mesh(new THREE.LatheGeometry(points, fewerDetails ? 28 : 56), material, x, y, z);
  }

  function column(x, ground, z, height, width, material = chalk) {
    box(x, ground + .08, z, width * 1.36, .16, width * 1.36, material);
    roundAt(x, ground + .21, z, width * 1.13, .13, material);
    instance(tapered, material, x, ground + height / 2, z, width, height - .43, width);
    roundAt(x, ground + height - .18, z, width * 1.19, .13, material);
    box(x, ground + height - .07, z, width * 1.39, .14, width * 1.39, material);
  }

  function outlineArch(u, height, depth, x, y, z, angle, rim, fill) {
    const r = u / 2;
    const shoulder = height - r;
    if (fill) {
      const shape = new THREE.Shape();
      shape.moveTo(-r, 0).lineTo(r, 0).lineTo(r, shoulder);
      shape.absarc(0, shoulder, r, 0, PI, false);
      shape.lineTo(-r, 0).closePath();
      mesh(new THREE.ShapeGeometry(shape, 10), fill, x, y, z, angle);
    }
    const arch = new THREE.Shape();
    const outer = r + depth;
    arch.absarc(0, shoulder, outer, 0, PI, false);
    arch.lineTo(-r, shoulder);
    arch.absarc(0, shoulder, r, PI, 0, true);
    arch.closePath();
    const moulding = new THREE.ExtrudeGeometry(arch, { depth: .12, bevelEnabled: false, curveSegments: 10 });
    mesh(moulding, rim, x, y, z, angle);
    for (const side of [-1, 1]) {
      const offset = side * (r + depth / 2);
      box(x + Math.cos(angle) * offset, y + shoulder / 2, z - Math.sin(angle) * offset,
        depth, shoulder, .14, rim, 0, angle);
    }
  }

  function cupola(x, y, z, width) {
    roundAt(x, y + .135, z, width * 1.13, .27, stone);
    const drumHeight=.98*width;
    roundAt(x,y+.27+drumHeight*.5,z,width*.79,drumHeight,ivory);
    for (let i = 0; i < 8; i += 1) {
      const a = i * PI / 4;
      const radius=width*.398;
      const f=frameAt(x+Math.sin(a)*radius,z+Math.cos(a)*radius,a);
      localBox(f,0,y+.25+drumHeight*.51,.012,width*.14,drumHeight*.64,.043,dark);
      localBox(f,-width*.113,y+.25+drumHeight*.53,.028,width*.043,drumHeight*.89,.073,ivory);
    }
    const start=y+.27+drumHeight;
    roundAt(x,start,z,width*.93,.09,limestone);
    cap(x,start+.024,z,[[width*.44,0],[width*.39,width*.11],[width*.42,width*.27],
      [width*.39,width*.40],[width*.27,width*.54],[width*.13,width*.67],[width*.052,width*.85],[0,width*.92]],gilt);
    const finial=start+width*.91;
    ball(x,finial,z,width*.082,width*.091,width*.082,giltLight);
    box(x,finial+.38,z,.045,.75,.045,gold);
    box(x,finial+.46,z,.39,.049,.044,gold);
    box(x,finial+.61,z,.22,.036,.041,gold);
    box(x,finial+.19,z,.24,.036,.041,gold,0,0,.26);
  }

  function rotunda(x, z, r, wallHeight, roofHeight, kind) {
    roundAt(x, .24, z, r * 2 + .36, .44, granite);
    const tiers = kind === "main" ? 12 : 10;
    const faces = tiers * 2;
    const step = 2*PI/faces;
    const width = 2*r*Math.sin(step/2), edge = r*Math.cos(step/2);
    const base = kind === "main" ? 4.55 : 1.06;
    const tall = kind === "main" ? 1.91 : 2.19;
    for (let i=0; i<faces; i++) {
      const a=(i+.5)*step;
      const f=frameAt(x+Math.sin(a)*edge,z+Math.cos(a)*edge,a);
      const finish=kind==="main"?churchWall:chapelWall;
      if(i%3===1) {
        openBay(f,[-width/2,width/2,.12,wallHeight+.22],[0,base,width*.75,tall,.31],finish,
          {depth:.145,rim:.075,pane:panes[(i+1)%4]});
      } else {
        quad(finish,[f(-width/2,.12),f(width/2,.12),f(width/2,wallHeight+.22),f(-width/2,wallHeight+.22)]);
      }
    }
    for(const [rise,over,thick] of [[-.57,.06,.08],[-.38,.13,.15],[-.21,.16,.09],[0,.30,.18]]){
      roundAt(x,wallHeight+.21+rise,z,r*2+over,thick,ivory);
    }
    const top = kind === "main" ? r * .17 : r * .21;
    const shape = [[r*1.02,0],[r*.99,.12],[r*.91,roofHeight*.35],[r*.77,roofHeight*.65],[r*.56,roofHeight*.85],[r*.33,roofHeight*.96],[top,roofHeight]];
    cap(x, wallHeight + .30, z, shape, roofMetal);
    for(let i=0;i<(fewerDetails?10:18);i++){
      const angle=i*2*PI/(fewerDetails?10:18);
      let prev=null;
      for(const [rad,h] of shape){
        const pt=[x+Math.sin(angle)*(rad+.012),wallHeight+.307+h,z+Math.cos(angle)*(rad+.012)];
        if(prev)spar(prev,pt,kind==="main"?.025:.019,seamMetal);
        prev=pt;
      }
    }
    if (kind !== "altar") cupola(x, wallHeight + roofHeight + .29, z, kind === "main" ? 1.25 : .87);
    else ball(x, wallHeight + roofHeight + .35, z, .14, .16, .14, gold);
  }

  function church() {
    // Kazakov's four rotundas, rectangular refectory and two-stage bell tower.
    const x = 14.83, z = -49.15;
    floor(15.71, -48.47, 15.2, 20.1, .021, mat.pavers, 4.2);
    rotunda(x, z, 3.65, 7.45, 3.00, "main");
    rotunda(x - 3.47, z - .13, 2.24, 4.53, 1.66, "chapel");
    rotunda(x + 3.53, z - .13, 2.24, 4.53, 1.66, "chapel");
    rotunda(x, z - 3.63, 2.16, 4.37, 1.51, "altar");
    discCollider(x,z,3.67);
    discCollider(x-3.47,z-.13,2.25);
    discCollider(x+3.53,z-.13,2.25);
    discCollider(x,z-3.63,2.17);

    const towerZ = z + 7.54;
    box(x, 2.13, z + 4.68, 5.72, 4.15, 4.10, lime);
    box(x, 4.22, z + 4.68, 5.91, .24, 4.31, stone);
    solid(x, z + 4.70, 5.74, 4.14);
    roofBlock(x, z + 4.62, 3.02, 2.1, 4.29, 1.17, slate);
    box(x, 2.82, towerZ, 4.35, 5.58, 4.39, lime);
    solid(x, towerZ, 4.44, 4.50);
    outlineArch(1.47, 2.52, .19, x - 2.21, .50, towerZ, -HALF_PI, chalk, oak);
    box(x - 2.31, .22, towerZ, 1.18, .43, 2.24, granite);
    box(x - 2.69, .115, towerZ, .67, .21, 2.46, stone);
    for (const [y, w] of [[4.90,4.54],[5.20,4.77],[5.60,4.99],[5.79,4.78]]) box(x, y, towerZ, w, .25, w, stone);
    roundAt(x, 6.04, towerZ, 3.67, .42, lime);
    roundAt(x, 6.30, towerZ, 3.83, .17, stone);
    for (let i = 0; i < 8; i += 1) {
      const a = (i + .5) * PI / 4;
      column(x + Math.sin(a) * 1.55, 6.33, towerZ + Math.cos(a) * 1.55, 2.66, .43);
    }
    // Arched openings in the belfry remain open to the sky.
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      outlineArch(.80,1.95,.10,x+1.47*Math.sin(a),6.95,towerZ+1.47*Math.cos(a),a,ivory,null);
    }
    for(const dx of [-.67,.67]){
      cap(x+dx,7.15,towerZ+.11,[[.31,0],[.29,.07],[.22,.17],[.15,.43],[.07,.48],[0,.50]],brass);
      spar([x+dx,7.60,towerZ+.11],[x+dx,8.55,towerZ+.11],.048,forged);
    }
    cap(x, 6.91, towerZ, [[.68,0],[.62,.22],[.46,.41],[.36,.90],[.12,1.12],[0,1.15]], brass);
    ball(x, 6.84, towerZ, .11, .16, .11, brass);
    roundAt(x, 9.0, towerZ, 3.94, .25, stone);
    roundAt(x, 9.22, towerZ, 3.65, .23, lime);
    cap(x, 9.35, towerZ, [[1.79,0],[1.74,.23],[1.59,.58],[1.31,.88],[.99,1.12],[.62,1.29],[.48,1.33]], roofMetal);
    cupola(x, 10.71, towerZ, .94);

    // Low iron enclosure breaks at the forecourt entrance.
    for (const [from, to] of [[-58, -45.7], [-43.28, -38.66]]) {
      const length = to - from;
      const mid = (from + to) / 2;
      box(8.20, .19, mid, .32, .31, length, granite);
      for (const y of [.49, 1.15]) box(8.20, y, mid, .052, .055, length, mat.iron);
      for (let at = from + .17; at < to; at += .32) {
        box(8.2, .84, at, .033, .93, .038, mat.iron);
        box(8.20, 1.317, at, .046, .099, .045, mat.iron, 0, 0, PI / 4);
      }
      solid(8.2, mid, .26, length);
    }
    for (const at of [-58, -45.72, -43.26, -38.61]) {
      box(8.2, .82, at, .43, 1.59, .43, lime);
      box(8.2, 1.63, at, .53, .14, .53, stone);
      ball(8.2, 1.77, at, .13, .15, .13, stone);
    }
    wallSign("ХРАМ КОСМЫ И ДАМИАНА", 8.01, 1.05, -45.24, 1.22, .31, -HALF_PI, "dark");
  }

  function framedWindow(f, bottom, width, tall, rounded = false) {
    const [x, y, z] = f(0, bottom, .092);
    if (rounded) {
      outlineArch(width - .16, tall, .103, x, y, z, f.yaw, chalk, dark);
    } else {
      localBox(f, 0, bottom + tall / 2, .092, width + .21, tall + .12, .19, chalk);
      localBox(f, 0, bottom + tall / 2, .205, width - .05, tall - .06, .045, dark);
    }
    localBox(f, 0, bottom + tall * .45, .225, width * .74, .059, .041, stone);
    localBox(f, 0, bottom + tall * .48, .227, .047, tall * .89, .044, stone);
    localBox(f, 0, bottom - .047, .199, width + .25, .109, .31, granite);
  }

  function streetWindow(face, z, bottom, width, tall, side, ornament = "classic") {
    framedWindow(frameAt(face, z, -side * HALF_PI), bottom, width, tall, ornament === "ground");
  }

  function band(face, y, z, length, side, thickness, material = stone) {
    box(face - side * .086, y, z, .31, thickness, length, material);
  }

  function triangularPediment(face, z, y, width, rise, side, material = stone) {
    const meshData = new THREE.Shape();
    meshData.moveTo(-width/2,0).lineTo(width/2,0).lineTo(0,rise).closePath();
    mesh(new THREE.ExtrudeGeometry(meshData,{depth:.18,bevelEnabled:false}),material,face-side*.20,y,z,-side*HALF_PI);
    band(face, y - .09, z, width + .23, side, .15, chalk);
  }

  function rumyantsev() {
    const face = -8.13, z = -71.65, width = 17.76, height = 11.83, depth = 10.60;
    const start = z - width / 2, end = z + width / 2, corner = 1.56;
    function shell(y, rise, overhang, finish) {
      const shape = new THREE.Shape();
      shape.moveTo(face-depth-overhang,-start+overhang);
      shape.lineTo(face+overhang,-start+overhang);
      shape.lineTo(face+overhang,-end+corner-overhang*.40);
      shape.lineTo(face-corner+overhang*.40,-end-overhang);
      shape.lineTo(face-depth-overhang,-end-overhang);
      shape.closePath();
      const volume = new THREE.ExtrudeGeometry(shape,{depth:rise,bevelEnabled:false}).rotateX(-HALF_PI);
      mesh(volume,finish,0,y,0);
    }
    shell(0,height,0,paleBlue);
    solid(face - depth / 2, z - corner / 2, depth, width - corner);
    solid(face - (depth + corner)/2, end-corner/2, depth-corner, corner);
    roofBlock(face - depth/2-.12,z-.39,depth/2-.30,width/2-.59,height-.19,1.28,slate);
    shell(.06,.45,.09,granite);
    for (const y of [3.05,3.40,7.45,7.74,11.33,11.61,11.87]) shell(y,.145,.14,y === 3.05 ? granite : chalk);
    const delta = 1.98;
    for (let i=-3;i<=3;i+=1) {
      const at=z+i*delta-.48;
      streetWindow(face,at,.78,.98,1.64,-1);
      streetWindow(face,at,4.11,1.02,2.23,-1);
      streetWindow(face,at,8.33,.95,1.54,-1);
      for (let j=0;j<5;j+=1) {
        const a=j*PI/4;
        ball(face+.14,3.24-Math.sin(a)*.13,at+(j-2)*.168,.043,.042,.106,stone);
      }
      if (i % 2 !== 0) {
        ball(face+.18,10.12,at,.062,.141,.23,chalk);
        ball(face+.19,6.74,at,.065,.109,.37,chalk);
      }
    }
    for (const at of [-8.44,-7.42,-5.44,-3.47,-1.48,.50,2.47,4.45,6.43]) {
      box(face+.112,1.75,z+at,.19,2.49,.31,stone);
      box(face+.129,5.53,z+at,.20,3.63,.28,chalk);
      box(face+.16,7.26,z+at,.32,.23,.53,chalk);
      box(face+.149,3.72,z+at,.29,.22,.47,stone);
      box(face+.134,9.44,z+at,.18,2.78,.24,chalk);
      box(face+.18,10.74,z+at,.27,.18,.47,chalk);
    }
    shell(11.94,.16,.055,chalk);
    for(let i=0;i<18;i+=1) box(face+.029,12.16,start+.27+i*.86,.15,.42,.12,chalk);
    box(face+.029,12.38,z-.61,.16,.11,width-corner,stone);
    box(face-.02,12.36,z-2.67,.25,.48,4.53,stone);
    ball(face+.138,12.40,z-2.67,.079,.208,.27,chalk);

    const midX = face-corner/2, midZ = end-corner/2, yaw = PI/4;
    for (const y of [.84,4.11,8.28]) {
      const height = y===4.11 ? 2.35 : 1.57;
      box(midX+.105,y+height/2,midZ+.105,1.44,height+.16,.16,chalk,0,yaw);
      box(midX+.176,y+height/2,midZ+.176,1.18,height,.057,dark,0,yaw);
      box(midX+.210,y+height/2,midZ+.210,.058,height,.043,oak,0,yaw);
    }
    box(midX+.23,4.02,midZ+.23,1.90,.20,.64,stone,0,yaw);
    box(midX+.41,4.52,midZ+.41,1.87,.062,.07,mat.iron,0,yaw);
    for(let i=-4;i<=4;i+=1) box(midX+.414+i*.136,4.29,midZ+.414-i*.136,.036,.45,.036,mat.iron);
    for (const side of [-1,1]) {
      const x=midX+.16+side*.67,z=midZ+.16-side*.67;
      column(x,4.19,z,2.98,.21);
      column(x,8.07,z,2.67,.16);
    }
    for(let i=1;i<=4;i+=1) {
      for (const y of [1.90,5.21,9.19]) {
        const x=face-i*1.91;
        box(x,y,end+.09,1.22,y===5.21?2.25:1.61,.18,chalk);
        box(x,y,end+.197,.91,y===5.21?1.99:1.29,.052,dark);
        box(x+.76,y,end+.129,.20,y===5.21?3.25:1.94,.24,stone);
      }
    }
    // Sculptural reliefs sit in shallow niches above the piano nobile.
    for (const dz of [-5.44,-1.48,2.47]){
      const at=z+dz,f=frameAt(face+.18,at,HALF_PI);
      outlineArch(.56,1.08,.065,face+.21,8.45,at,HALF_PI,limestone,shadowGreen);
      localBox(f,0,8.43,.09,.64,.10,.29,limestone);
      put(f,tapered,0,8.73,.08,.28,.52,.21,ivory);
      ball(face+.30,8.98,at,.091,.143,.099,ivory);
      ball(face+.29,9.15,at,.074,.095,.075,ivory);
      spar(f(-.10,8.98,.09),f(-.16,8.78,.14),.062,ivory);
      spar(f(.10,9.00,.09),f(.13,8.86,.16),.062,ivory);
    }
    for(let j=-3;j<=3;j++){
      const at=z+j*delta-.48,f=frameAt(face+.31,at,HALF_PI);
      for(const q of [-1,1])put(f,mouldShape("scroll"),q*.05,6.49,.01,q*.50,.38,.68,ivory);
      put(f,mouldShape("leaf"),0,6.52,.05,.26,.31,.7,ivory);
      const gl=panes[(j+4)%4];
      for(const [y,w,h] of [[.80,.84,1.51],[4.14,.91,2.11],[8.37,.82,1.42]]){
        quad(gl,[f(-w/2,y,-.077),f(w/2,y,-.077),f(w/2,y+h,-.077),f(-w/2,y+h,-.077)],[[0,0],[1,0],[1,1],[0,1]]);
        localBox(f,0,y+h/2,-.052,.035,h,.039,timber);
        localBox(f,0,y+h*.64,-.05,w,.041,.035,timber);
      }
    }
    wallSign("МАРОСЕЙКА 17",face+.255,2.82,z+5.17,1.37,.29,HALF_PI,"dark");
  }

  function officeBackdrop() {
    const x = extended?40.4:32.13, z = extended?-36.3:-48.68, w = 10.6, l = 15, h = extended?12.1:20.8;
    // Maroseyka 12c2: graphite spandrels, a fine silver grid and an overhanging roof.
    const backing = paint("#303c42",{roughness:.72});
    const fins = paint("#a6aaa6",{roughness:.46,metalness:.4});
    const glazing = ["#566e78","#829496","#344d5b","#687b80","#a6a99d"].map((color,i)=>paint(color,{map:panes[i%4].map,roughness:.24,metalness:.32}));
    box(x,h/2,z,w,h,l,backing); solid(x,z,w,l);
    box(x,h+.16,z,w+.45,.20,l+.48,fins);
    box(x,h-.16,z,w+.05,.14,l+.05,dark);
    const elevations = [[frameAt(x-w/2,z,-HALF_PI),l], [frameAt(x+w/2,z,HALF_PI),l],
      [frameAt(x,z-l/2,PI),w], [frameAt(x,z+l/2,0),w]];
    for (const [f,width] of elevations) {
      const bays=Math.round(width/1.12), span=width/bays, storey=(h-.65)/11;
      for (let row=0; row<11; row++) {
        const y=.45+row*storey;
        for (let i=0; i<bays; i++) {
          const u=-width/2+(i+.5)*span;
          localBox(f,u,y+storey*.48,.039,span-.115,storey*.68,.075,glazing[(i*13+row*7)%5]);
          localBox(f,u-span/2,y+storey/2,.095,.044,storey,.065,fins);
          localBox(f,u,y+storey*.82,.086,span-.1,.027,.035,fins);
        }
        localBox(f,width/2,y+storey/2,.095,.044,storey,.065,fins);
        localBox(f,0,y,.07,width+.03,.043,.09,fins);
      }
    }
    // Rooftop plant is set back and reads in the skyline without a blank tall sidewall.
    box(x+1.5,h+.65,z+2,3.8,1.1,4.2,backing);
    spar([x+2,h+.9,z+2],[x+2,h+4.1,z+2],.06,fins);
  }

  function clergyHouse() {
    const face = -8.14, z = -85.93, depth = 7.70;
    box(face-depth/2,2.58,z+.40,depth,5.16,6.59,vestry);
    box(face-depth/2,2.07,z-4.20,depth,4.12,2.49,vestry);
    roofBlock(face-depth/2,z+.40,depth/2+.14,3.43,5.09,1.48,slate);
    roofBlock(face-depth/2,z-4.20,depth/2+.12,1.37,4.06,.56,slate);
    triangularPediment(face,z+.40,5.06,6.59,1.46,-1,vestry);
    for(const dz of [-1.55,.35,2.18]) {
      streetWindow(face,z+dz,2.78,.63,1.08,-1);
      streetWindow(face,z+dz,.45,.85,1.58,-1,"ground");
    }
    instance(round,dark,face+.218,5.39,z+.40,.52,.072,.52,0,0,HALF_PI);
    band(face,4.10,z-4.21,2.57,-1,.13,stone);
    band(face,2.49,z-4.20,2.57,-1,.15,stone);
    streetWindow(face,z-4.18,.51,1.17,1.64,-1,"ground");
    for(const dz of [-5.17,-3.29]) box(face+.049,3.27,z+dz,.22,1.62,.15,vestry);
    box(face+.043,3.29,z-4.20,.08,1.22,1.52,dark);
    wallSign("ПОКРОВКА 5",face+.221,2.26,z-4.10,1.31,.29,HALF_PI,"dark");
    solid(face-depth/2,z+.40,depth,6.65);
    solid(face-depth/2,z-4.20,depth,2.53);
  }

  function apraksin() {
    // Continuous compound-curved frontage, with projecting bays and set-back links.
    const center = -105.01, half = 10.7, back = 20.0, h = 10.55;
    const face = (u) => 8.1 + .61 * (1 - Math.cos(u * .70)) + .11 * Math.cos(u * 1.85);
    const profile = (halfLength, y0, y1, shift, material) => {
      const verts = [], index = [];
      const n = fewerDetails ? 32 : 64;
      for(let i=0;i<=n;i+=1){
        const u=-halfLength+i*halfLength*2/n, x=face(u)+shift;
        verts.push(x,y0,center+u,x,y1,center+u);
        if(i<n) index.push(i*2,i*2+2,i*2+1,i*2+1,i*2+2,i*2+3);
      }
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute("position",new THREE.Float32BufferAttribute(verts,3));
      geometry.setIndex(index);
      geometry.computeVertexNormals();
      scene.add(new THREE.Mesh(geometry,material));
    };
    // Each aperture is cut into the undulating wall. Matched rings follow the
    // curve continuously, including the returns on either side of the windows.
    const bays=9;
    for(let bay=0;bay<bays;bay++){
      const left=-half+2*half*bay/bays, right=-half+2*half*(bay+1)/bays;
      const mid=(left+right)/2,w=right-left;
      const f=(u,y,d=0)=>[face(mid+u)-d,y,center+mid+u];
      f.yaw=-HALF_PI;
      const design=[
        [.18,3.36,.46,.86,2.09,.44,blueShade],
        [3.36,7.57,4.01,1.12,2.74,.40,blueRender],
        [7.57,h,8.07,.94,1.65,.29,blueUpper],
      ];
      for(const [lo,hi,bottom,width,tall,rise,finish] of design){
        openBay(f,[-w/2,w/2,lo,hi],[0,bottom,width,tall,rise],finish,{pane:panes[(bay+Math.floor(lo))%4],depth:.20,rim:.10});
        const crown=bottom+tall+.15;
        if(lo>2){
          for(const side of [-1,1]){
            put(f,mouldShape("scroll"),side*.055,crown,.10,side*.53,.38,.72,ivory);
            if(!fewerDetails)put(f,mouldShape("leaf"),side*.38,crown-.12,.09,.28,.28,.75,ivory,side*.55);
          }
          put(f,mouldShape("leaf"),0,crown+.03,.13,.34,.43,.85,ivory);
        }
      }
      if(bay%2===0){
        for(const u of [-.89,.89]){
          column(face(mid+u)-.17,3.50,center+mid+u,3.80,.22);
          column(face(mid+u)-.13,7.64,center+mid+u,2.50,.16);
        }
      }
    }
    box(14.88,5.35,center,10.24,10.70,half*2,turquoise);
    for (const at of [center-half,center+half]) box((face(half)+back)/2,5.29,at,back-face(half),10.58,.20,turquoise);
    solid(14.45,center,12.86,half*2);
    roofBlock(14.0,center,5.93,half+.14,10.40,1.43,slate);
    for (const [lower,upper,offset] of [[.26,.54,-.079],[2.91,3.10,-.10],[3.35,3.51,-.12],[7.42,7.61,-.11],[10.10,10.28,-.14],[10.46,10.67,-.21]]) {
      profile(half+.09,lower,upper,offset,stone);
    }
    for (let u=-10.2;u<10.6;u+=.55) {
      const x=face(u)-.11;
      box(x,10.34,center+u,.27,.25,.15,stone);
    }
    for (const u of [-8.67,-4.46,0,4.46,8.67]) {
      const x=face(u)-.12;
      box(x,10.92,center+u,.30,.65,.35,chalk);
      ball(x,11.31,center+u,.16,.18,.16,chalk);
    }
    // A curvilinear attic with scroll shoulders distinguishes the central bay.
    const cf=frameAt(face(0)-.20,center,-HALF_PI);
    const outline=[];
    for(let j=0;j<=24;j++){
      const u=-2.32+j*4.64/24;
      const crown=10.69+1.21*Math.exp(-u*u/1.18)+.20*Math.exp(-((Math.abs(u)-1.53)**2)/.07);
      if(j)quad(blueUpper,[cf(outline[j-1][0],10.62),cf(u,10.62),cf(u,crown),cf(...outline[j-1])]);
      outline.push([u,crown]);
    }
    shell(cf,ivory,outline,.12,.13);
    put(cf,mouldShape("leaf"),0,10.88,.14,.75,.68,1.2,ivory);
    for(const sign of [-1,1])put(cf,mouldShape("scroll"),sign*.09,10.93,.09,sign*.77,.61,.9,ivory);
    for (const side of [-1, 1]) {
      const at=center+side*(half+1.81);
      const gateWidth=2.42, gateHeight=2.92, gateBottom=.13, gateRadius=gateWidth/2;
      box(13.25,.56,at,7.5,1.18,3.48,paleBlue);
      box(13.25,3.52,at,7.50,2.22,3.48,paleBlue);
      outlineArch(gateWidth,gateHeight,.145,9.456,gateBottom,at,-HALF_PI,stone,oak);
      const gate=frameAt(9.456,at,-HALF_PI);
      for (let i=-4; i<=4; i+=1) {
        const u=i*.235, top=gateBottom+gateHeight-gateRadius+Math.sqrt(gateRadius**2-u**2);
        localBox(gate,u,(top+gateBottom+.01)/2,.019,i===0?.033:.016,top-gateBottom-.04,.020,dark);
      }
      for (const u of [-.58,.58]) {
        for (const y of [.57,1.48]) localBox(gate,u,y,.044,1.12,.106,.066,oak);
        localBox(gate,u<0?-.18:.18,1.19,.079,.050,.34,.094,gilt);
      }
      band(9.45,4.54,at,3.52,1,.18,stone);
      solid(13.26,at,7.52,3.46);
      const end=frameAt(14.55,center+side*(half+.10),side<0?PI:0);
      for (const y of [4.67,7.50,10.38]) localBox(end,0,y,.07,10.84,.17,.22,stone);
      for (const u of [-3.6,-1.2,1.2,3.6]) {
        const [bayX,,bayZ]=end(u,0);
        const bay=frameAt(bayX,bayZ,end.yaw);
        framedWindow(bay,5.08,1.08,1.87,true);
        framedWindow(bay,8.07,.91,1.63);
      }
    }
    wallSign("ДОМ АПРАКСИНЫХ — ТРУБЕЦКИХ",7.925,3.24,center+.40,3.82,.34,-HALF_PI,"dark");
  }

  function hotel() {
    const face=-8.14, z=-115.03, w=18.40, depth=11.25;
    box(face-depth/2,3.98,z,depth,7.96,w,vestry);
    solid(face-depth/2,z,depth,w);
    roofBlock(face-depth/2,z,depth/2+.23,w/2+.20,7.91,1.37,slate);
    const courses=[.33,3.43,3.65,7.42,7.86];
    for(const y of courses) band(face,y,z,w+.21,-1,.19,stone);
    for(let i=-3;i<=3;i+=1) {
      const at=z+i*2.29;
      streetWindow(face,at,.56,1.38,2.35,-1,"ground");
      streetWindow(face,at,4.69,1.03,1.87,-1);
      if(i>-3) box(face+.11,5.68,at-1.15,.19,3.46,.32,chalk);
    }
    for (const end of [-1,1]) {
      const f=frameAt(face-depth/2,z+end*w/2,end<0?PI:0);
      for (const y of courses) localBox(f,0,y,.086,depth+.20,.19,.31,stone);
      for (const u of [-3.6,-1.2,1.2,3.6]) {
        const [bayX,,bayZ]=f(u,0);
        const bay=frameAt(bayX,bayZ,f.yaw);
        framedWindow(bay,.56,1.38,2.35,true);
        framedWindow(bay,4.69,1.03,1.87);
        localBox(f,u+1.1,5.68,.11,.32,3.46,.19,chalk);
      }
    }
    wallSign("ПОКРОВКА 17",face+.203,3.12,z+4.38,1.47,.28,HALF_PI,"dark");
  }

  function gardenInstitute() {
    // MNIIRTI, as seen beyond Morozovsky garden: ochre infill and pale structural piers.
    const x=52.1,z=-78,w=7.6,l=13.0,h=16.5;
    const ochre=paint('#b6944f'),concrete=paint('#b9b8a8'),shade=paint('#534d3e');
    const windows=[paint('#384d56',{roughness:.27,metalness:.22}),paint('#6e7874',{roughness:.29,metalness:.20})];
    createSurfaceLibrary({low:fewerDetails,software}).attach(ochre,'plaster');
    box(x,h/2,z,w,h,l,ochre);solid(x,z,w,l);
    box(x,h+.12,z,w+.30,.23,l+.30,concrete);
    for(const [f,width] of [[frameAt(x-w/2,z,-HALF_PI),l],[frameAt(x,z+l/2,0),w],[frameAt(x,z-l/2,PI),w]]) {
      const count=Math.round(width/1.5),span=width/count;
      for(let row=0;row<6;row++) {
        const y=.80+row*2.50;
        localBox(f,0,y+.95,.04,width,.14,.12,concrete);
        for(let i=0;i<count;i++) {
          const u=-width/2+(i+.5)*span;
          localBox(f,u,y+.08,.055,span*.66,1.66,.08,shade);
          localBox(f,u,y+.10,.103,span*.51,1.47,.038,windows[(i+row)%2]);
          localBox(f,u,y+.10,.132,.034,1.48,.036,concrete);
          localBox(f,u-span/2,y+.15,.14,.14,2.50,.24,concrete);
        }
      }
    }
    box(x+.4,h+.67,z+1,3.8,1.1,4,concrete);
  }

  church();
  officeBackdrop();
  gardenInstitute();
  rumyantsev();
  clergyHouse();
  apraksin();
  hotel();
  finishArchitecture();
}
