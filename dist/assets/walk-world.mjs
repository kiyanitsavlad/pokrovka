import {buildCourts} from './courts.mjs';
import {promenade} from './boulevard.mjs';
import {asphalt,walkZ,campusLawn,parking,parkingBays,median} from './roads.mjs';
import {addStreetSurfaces} from "./street-surfaces.mjs?v=20261201-realism";
import {createFacades} from "./street-facades.mjs?v=20261201-realism";
import {createGardenArt} from "./walk-gardens.mjs?v=20261201-realism";
import {createStreetLife} from "./street-life.mjs?v=20261201-realism";
import {createSurfaceLibrary} from "./walk-materials.mjs?v=20261201-realism";
import {installAtmosphere} from "./walk-atmosphere.mjs?v=20261201-realism";
import * as THREE from "./vendor/three.mjs?v=20261201-realism";
import { amphitheaterContour, amphitheaterEdge, amphitheaterSegments, bowl, clipAmphitheater, groundHeight, rampAngle, rings, stops } from "./walk-state.mjs?v=20261201-realism";
import { addStreetLandmarks } from "./walk-landmarks.mjs?v=20261201-realism";

const HALF_PI = Math.PI / 2;
const palette = ["#d8b78e", "#c88871", "#ded0ae", "#bbc4ac", "#b6beb4", "#e4c38e", "#bca6a0", "#c7ba9f"];
const facadeTrim = ["#e8d3af", "#eed3ae", "#ede2ca", "#dde1c7", "#dfe4d6", "#f1d8a9", "#e4d1c9", "#e9dbbd"];
const roofs = ["#53615d", "#77544a", "#63726c", "#504e43", "#6e685d"];
const textureSize = 256;

function randomSource(seed) {
  let state = seed;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function paintedTexture(width, height, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d"), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function grainedTile(kind) {
  const random = randomSource(kind.length * 3269);
  const texture = paintedTexture(textureSize, textureSize, (ctx, width, height) => {
    const bases = {
      plaster: [234, 232, 223], bitumen: [110, 109, 105], pavers: [166, 158, 145],
      gravel: [164, 145, 119], lawn: [106, 126, 76], stone: [185, 175, 155],
    };
    const [r, g, b] = bases[kind];
    const data = ctx.createImageData(width, height);
    for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4;
      const vein = Math.sin(x * 0.071 + Math.sin(y * 0.025)) * (kind === "plaster" ? 3 : 5);
      const scale = kind === "plaster" ? 11 : 31;
      const speckle = (random() - 0.5) * scale + vein;
      data.data.set([r + speckle, g + speckle, b + speckle, 255], offset);
    }
    ctx.putImageData(data, 0, 0);
    if (kind === "pavers" || kind === "stone") {
      const stone = kind === "stone";
      const row = stone ? 43 : 32;
      const brick = stone ? 64 : 32;
      for (let y = 0; y < height; y += row) {
        for (let x = -brick; x < width; x += brick) {
          const dx = x + ((y / row) % 2) * brick / 2;
          ctx.fillStyle = "rgba(252,235,199," + (0.025 + random() * 0.10) + ")";
          ctx.fillRect(dx + 1, y + 1, brick - 2, row - 2);
          ctx.strokeStyle = stone ? "#8c837144" : "#59524868";
          ctx.lineWidth = 1.4;
          ctx.strokeRect(dx, y, brick, row);
        }
      }
    }
    if (kind === "lawn") {
      for (let i = 0; i < 190; i += 1) {
        ctx.fillStyle = random() < 0.5 ? "#89995870" : "#35433758";
        ctx.fillRect(random() * width, random() * height, 1 + random() * 6, 2 + random() * 4);
      }
    }
  });
  texture.userData.tile = kind;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function addSky(scene) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(280, 28, 18), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      zenith: { value: new THREE.Color("#6399b9") },
      horizon: { value: new THREE.Color("#f0ceaa") },
      upper: { value: new THREE.Color("#d3d8ca") },
      sun: { value: new THREE.Vector3(-0.53, 0.40, -0.73).normalize() },
    },
    vertexShader: [
      "varying vec3 vPosition;",
      "void main() {",
      "vPosition = (modelMatrix * vec4(position, 1.0)).xyz;",
      "gl_Position = projectionMatrix * viewMatrix * vec4(vPosition, 1.0);",
      "}",
    ].join("\n"),
    fragmentShader: [
      "varying vec3 vPosition;",
      "uniform vec3 horizon; uniform vec3 upper; uniform vec3 zenith; uniform vec3 sun;",
      "void main() {",
      "vec3 direction = normalize(vPosition - cameraPosition);",
      "float y = max(direction.y, 0.0);",
      "vec3 base = mix(horizon, upper, smoothstep(0.0, 0.25, y));",
      "base = mix(base, zenith, smoothstep(0.12, 0.8, y));",
      "float clouds = sin(direction.x * 17.0 + direction.z * 5.0 + sin(y * 13.0) * 2.0) * .27 + sin(direction.z * 23.0 + y * 17.0) * .18 + sin(direction.x * 8.0 - y * 54.0) * .29;",
      "float wisps = smoothstep(.31, .64, clouds) * smoothstep(.11, .23, y) * (1.0 - smoothstep(.43, .70, y));",
      "base = mix(base, vec3(0.84, 0.83, 0.72), wisps * .36);",
      "float glow = max(dot(direction, sun), 0.0);",
      "base += vec3(0.93, 0.56, 0.29) * (pow(glow, 20.0) * 0.22 + pow(glow, 900.0) * 0.68);",
      "gl_FragColor = vec4(base, 1.0);",
      "#include <tonemapping_fragment>",
      "#include <colorspace_fragment>",
      "}",
    ].join("\n"),
  }));
  sky.renderOrder = -10;
  scene.add(sky);
}

export function buildWorld(fewerDetails = false, software = false, locations = stops, extension = null, handheld = false) {
  const random = randomSource(912545);
  const scene = new THREE.Scene();
  scene.userData.handheld=handheld;
  scene.background = new THREE.Color("#c5cbbf");
  scene.fog = new THREE.FogExp2("#dec6ac", 0.0080);

  const hemi = new THREE.HemisphereLight("#d7e5f2", "#b08f68", 1.64); scene.add(hemi);
  const sun = new THREE.DirectionalLight("#ffcd94", 2.53);
  sun.position.set(-42, 45, -22);
  scene.add(sun);

  const obstacles = [];
  const batches = new Map();
  const tags = [];
  const transform = new THREE.Object3D();
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const cylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
  const cone = new THREE.ConeGeometry(0.5, 1, 10);
  const tyre = new THREE.CylinderGeometry(.5,.5,1,18);
  const rock = new THREE.IcosahedronGeometry(1, 1);
  const leaves = new THREE.IcosahedronGeometry(1, fewerDetails ? 0 : 1);
  const tones = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.91, ...extra });
  const plaster = handheld ? null : grainedTile("plaster");
  const mat = {
    wall: palette.map((color) => tones(color, { map: plaster })),
    trim: facadeTrim.map((color) => tones(color)),
    roof: roofs.map((color) => tones(color, { side: THREE.DoubleSide })),
    slate: tones("#495955"), iron: tones("#293a38"), wood: tones("#684c3c"), bark: tones("#695743"),
    copper: tones("#607f6b"), bronze: tones("#8e6941"), gold: tones("#daa85f", { metalness: 0.28, roughness: 0.53 }),
    bitumen: tones("#b6bbc0", { map: handheld ? null : grainedTile("bitumen") }), pavers: tones("#dad2c4", { map: handheld ? null : grainedTile("pavers") }),
    stone: tones("#e1d4bb", { map: handheld ? null : grainedTile("stone"), side: THREE.DoubleSide }),
    pathStone: tones("#c6bbaa", { map: handheld ? null : grainedTile("pavers"), side: THREE.DoubleSide }),
    terracotta: tones("#c69573", { map: handheld ? null : grainedTile("pavers") }),
    brick: tones("#a88774", { map: plaster }),
    gravel: tones("#efdec2", { map: handheld ? null : grainedTile("gravel") }),
    lawn: tones("#e2dfcc", { map: handheld ? null : grainedTile("lawn") }), edge: tones("#bcb5a5"),
    paint: tones("#ece6d7"), shell: tones("#d0c3b6"), dirt: tones("#aaa089"),
    amber: tones("#f1cc8c", { emissive: "#ffad56", emissiveIntensity: 0.32, roughness: 0.66 }),
    glass: ["#526568", "#41545a", "#6e8490", "#9e8c66", "#687777"].map((color) => tones(color, { roughness: 0.52, metalness: 0.11 })),
    canopy: [tones("#944d3d"), tones("#e4d6b0"), tones("#4c6655")],
    leaves: ["#718452", "#85935b", "#566e46", "#a29b60", "#496549", "#6d8152"].map((color) => tones(color, { flatShading: true })),
    cars: ["#676055", "#38565d", "#b8b2a5", "#935849"].map((color) => tones(color, { roughness: 0.45, metalness: 0.23 })),
  };
  const shadeTexture = paintedTexture(96, 96, (ctx, w, h) => {
    const gradient = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gradient.addColorStop(0, "rgba(32,34,27,.33)");
    gradient.addColorStop(0.4, "rgba(33,40,34,.24)");
    gradient.addColorStop(1, "rgba(35,42,34,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
  });
  shadeTexture.userData.shade = true;
  const shade = new THREE.MeshBasicMaterial({ map: shadeTexture, transparent: true, depthWrite: false });

  function instance(geometry, material, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    const key = geometry.uuid + material.uuid;
    if (!batches.has(key)) batches.set(key, { geometry, material, matrices: [] });
    transform.position.set(x, y, z);
    transform.rotation.set(rx, ry, rz);
    transform.scale.set(sx, sy, sz);
    transform.updateMatrix();
    batches.get(key).matrices.push(transform.matrix.clone());
  }

  function box(x, y, z, sx, sy, sz, material, rx = 0, ry = 0, rz = 0) {
    instance(cube, material, x, y, z, sx, sy, sz, rx, ry, rz);
  }

  function solid(x, z, width, length) {
    obstacles.push({ minX: x - width / 2, maxX: x + width / 2, minZ: z - length / 2, maxZ: z + length / 2 });
  }

  function floor(x, z, width, length, y, material, tile = 5) {
    const geometry = new THREE.PlaneGeometry(width, length).rotateX(-HALF_PI);
    const uv = geometry.attributes.uv;
    if (material.map && material !== shade) {
      for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * width / tile, uv.getY(i) * length / tile);
    }
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    if (material !== shade) mesh.userData.groundLayer = y;
    scene.add(mesh);
    return mesh;
  }

  function paperSign(text, width, height, theme = "light") {
    const map = paintedTexture(512, 128, (ctx, w, h) => {
        ctx.fillStyle = theme === "light" ? "#e1d1ae" : "#29403a";
        ctx.fillRect(0, 0, w, h);
        ctx.lineWidth = 5;
        ctx.strokeStyle = theme === "light" ? "#89734c" : "#e6c07d";
        ctx.strokeRect(10, 10, w - 20, h - 20);
        ctx.fillStyle = theme === "light" ? "#3b3528" : "#f5e4bd";
        ctx.font = "bold 52px Georgia, serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, w / 2, h / 2 + 2, w - 54);
    });
    map.userData.lettering = true;
    return new THREE.MeshBasicMaterial({ map });
  }

  function wallSign(text, x, y, z, width, height, angle, theme) {
    const material = paperSign(text, width, height, theme);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    mesh.position.set(x, y, z);
    mesh.rotation.y = angle;
    scene.add(mesh);
  }

  function tree(x,z,scale,y,accent) { return art.tree(x,z,scale,y,accent); }

  const lanterns=scene.userData.lanterns=[];
  function lamp(x, z, height = 3.85) {
    lanterns.push({x,z,y:groundHeight(x,z)+height+.09});
    const y = groundHeight(x, z);
    instance(cylinder, mat.iron, x, y + 0.31, z, 0.28, 0.62, 0.28);
    instance(cylinder, mat.iron, x, y + height / 2, z, 0.104, height, 0.104);
    box(x, y + height + 0.09, z, 0.34, 0.36, 0.34, mat.amber);
    box(x, y + height - 0.12, z, 0.40, 0.075, 0.40, mat.iron);
    for(const i of [-1,1])for(const k of [-1,1])box(x+i*.17,y+height+.09,z+k*.17,.026,.38,.026,mat.iron);
    instance(cone, mat.iron, x, y + height + 0.37, z, 0.54, 0.27, 0.54, 0, Math.PI / 4);
    solid(x, z, 0.27, 0.27);
  }

  function bench(x,y,z,alongZ) {
    const seat=art.bench(x,y,z,alongZ);
    obstacles.at(-1).seatFacing=alongZ?[alongZ===-1?-1:1,0]:[0,1];
    return seat;
  }

  function roofBlock(x, z, halfX, halfZ, y, height, material) {
    const ridge = halfZ * 0.77;
    const positions = [
      x - halfX, y, z - halfZ, x + halfX, y, z - halfZ,
      x + halfX, y, z + halfZ, x - halfX, y, z + halfZ,
      x, y + height, z - ridge, x, y + height, z + ridge,
    ];
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex([0,4,1,1,4,5,1,5,2,2,5,3,3,5,4,3,4,0]);
    const faceted = geometry.toNonIndexed();
    faceted.computeVertexNormals();
    geometry.dispose();
    scene.add(new THREE.Mesh(faceted, material));
  }

  function cafeAwning(face, inset, z, color) {
    for (let i = 0; i < 9; i += 1) {
      box(face + inset * 0.67, 2.72, z + (i - 4) * 0.28, 1.45, 0.07, 0.277,
        mat.canopy[i % 2 === 0 ? color : 1], 0, 0, inset * -0.19);
    }
    box(face + inset * 1.37, 2.52, z, 0.075, 0.23, 2.52, mat.canopy[color]);
  }

  function car(x, z, side) {
    const material = mat.cars[(side + mat.cars.length) % mat.cars.length];
    function body(sections, finish) {
      const points = [], index = [];
      for (const [length, width, lower, upper] of sections) {
        const corners = [[-width*.84,lower],[-width,lower+.10],[-width,upper-.09],[-width*.87,upper],
          [width*.87,upper],[width,upper-.09],[width,lower+.10],[width*.84,lower]];
        for (const [u,v] of corners) points.push(x+u,v,z+length);
      }
      for (let row=0;row<sections.length-1;row+=1) {
        for (let i=0;i<8;i+=1) {
          const a=row*8+i, b=row*8+(i+1)%8;
          index.push(a,a+8,b,b,a+8,b+8);
        }
      }
      const rear=(sections.length-1)*8;
      for(let i=2;i<8;i+=1) index.push(0,i-1,i,rear,rear+i,rear+i-1);
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute("position",new THREE.Float32BufferAttribute(points,3));
      geometry.setIndex(index);
      geometry.computeVertexNormals();
      scene.add(new THREE.Mesh(geometry,finish));
    }
    body([[-1.82,.69,.38,.65],[-1.54,.855,.34,.78],[-.86,.88,.34,.84],[.76,.87,.34,.80],[1.51,.83,.37,.79],[1.82,.68,.39,.66]],material);
    body([[-.92,.68,.74,.91],[-.35,.69,.76,1.31],[.56,.67,.76,1.32],[1.17,.66,.74,.91]],mat.glass[0]);
    body([[-.35,.68,1.22,1.33],[.55,.655,1.23,1.34]],material);
    box(x,.522,z-1.82,1.17,.12,.105,mat.iron);
    box(x,.491,z+1.82,1.22,.11,.109,mat.iron);
    box(x,.575,z+1.879,.42,.093,.024,mat.shell);
    for (const s of [-1, 1]) {
      for (const w of [-1, 1]) {
        instance(tyre, mat.iron, x + s * .784, .305, z + w * 1.16, .61,.225,.61,0,0,HALF_PI);
        instance(tyre, mat.edge, x + s * .901, .305, z + w * 1.16, .35,.047,.35,0,0,HALF_PI);
      }
      box(x+s*.508,.659,z-1.822,.28,.109,.036,mat.paint);
      box(x+s*.530,.654,z+1.819,.263,.095,.042,mat.canopy[0]);
      box(x+s*.743,1.068,z-.075,.053,.375,.062,mat.iron,0,0,s*-.09);
      box(x+s*.80,.823,z-.45,.205,.115,.177,material);
    }
    floor(x,z,2.88,4.52,.021,shade);
    solid(x,z,1.78,3.64);
  }

  function streetGround() {
    const terrain = new THREE.Shape();
    terrain.moveTo(-75, -84).lineTo(80, -84).lineTo(80, 252).lineTo(-75, 252).closePath();
    const cut = new THREE.Path();
    for (const [i, [x, z]] of amphitheaterContour().entries()) {
      if (i === 0) cut.moveTo(bowl.x + x, -bowl.z - z);
      else cut.lineTo(bowl.x + x, -bowl.z - z);
    }
    cut.closePath();
    terrain.holes.push(cut);
    const geometry = new THREE.ShapeGeometry(terrain, 24);
    const tex = geometry.attributes.uv;
    for (let i = 0; i < tex.count; i += 1) tex.setXY(i, tex.getX(i) / 5, tex.getY(i) / 5);
    geometry.rotateX(-HALF_PI);
    const ground = new THREE.Mesh(geometry, mat.gravel);
    ground.userData.groundLayer = -2;
    scene.add(ground);
    for(const [x0,x1,z0,z1,y] of asphalt){
      const road=floor((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,y,mat.bitumen);
      road.name='Проезжая часть';road.userData.asphalt=true;
    }
    const frontages = [[19, -56], [-70, -119], [-136, -186]];
    for (const [north, south] of frontages) {
      for (const side of [-1, 1]) {
        box(side * 6.09, .074, (south + north) / 2, 3.86, .148, north - south, mat.edge);
        floor(side * 6.09, (south + north) / 2, 3.86, north - south, .151, mat.pavers, 3.0);
        box(side * 4.18, 0.077, (south + north) / 2, 0.15, 0.15, north - south, mat.edge);
      }
    }
    // A tree-lined pavement closes each sightline beyond the last cross street.
    for(const [z,d] of [[49,1],[-217,-1]]){
      box(0,.067,z+d*2.15,78,.134,4.3,mat.edge);
      floor(0,z+d*2.15,78,4.28,.136,mat.pavers,3);
      floor(0,z+d*10.4,78,12.2,.02,mat.lawn,3);
    }
    // Both side alleys are exclusively for pedestrians. No cut-off road markings.
    for(const side of [-1,1]){
      const x=side===1?35:-36;
      floor((side*4.16+x)/2,-63.5,Math.abs(x)-4.16,9.7,.016,mat.pavers,3);
    }
    floor(-20.03,-127.5,31.74,17,.011,mat.pavers,3);
    for(const z of [-131.84,-126.08])floor(-18,z,27.68,.17,.018,mat.pathStone,4);
    floor(39.2,-127.5,11.10,17,.012,mat.pavers,3);
    for(const z of [72,-237]){
      for(let i=-3;i<=3;i++){
        const x=median+i*9.5,h=9+Math.abs(i)*.97;
        box(x,h/2,z,9.5,h,7,mat.wall[(i+7)%6]);
        roofBlock(x,z,4.74,3.7,h,1.6,mat.roof[(i+6)%mat.roof.length]);
        for(let l=0;l<3;l++)for(let j=-1;j<=1;j++)
          box(x+j*2.85,1.97+l*2.83,z-Math.sign(z)*3.54,1.28,1.58,.12,mat.glass[(i+4+l)%4]);
      }
    }
    // Paved approaches connect the raised sidewalks to the transverse carriageways.
    for (const [near, far] of [[-56,-58.65],[-68.35,-70]]) {
      for(const side of [-1,1]){
        const end=20;
        floor(side*(4.16+end)/2,(near+far)/2,end-4.16,near-far,.016,mat.pavers,3);
      }
    }
    floor(11.75, -158.5, 4.9, 45.9, 0.009, mat.pavers, 3.8);
    floor(21.5, -138.7, 17.2, 6.5, 0.01, mat.pavers, 4);
    floor(22.4, -68.5, 25.3, 6.1, 0.018, mat.pavers, 3.6);
    for (const z of walkZ) {
      for (let x = -3.62; x < 3.95; x += 0.75) floor(x, z, 0.35, 2.15, 0.022, mat.paint);
    }
    for (const z of [-24.5, -47.5, -101.2, -147]) {
      for (const side of [-1, 1]) {
        instance(cylinder, mat.iron, 4.64 * side, 0.46, z, 0.13, 0.66, 0.13);
        instance(cylinder, mat.gold, 4.64 * side, 0.78, z, 0.14, 0.08, 0.14);
        solid(4.64 * side, z, 0.16, 0.16);
      }
    }
  }

  function memorial() { return art.memorial(); }

  function fenceX(x, z, length, y = 0) {
    const periods = Math.ceil(length / 0.52);
    box(x, y + 0.86, z, 0.13, 0.075, length, mat.iron);
    box(x, y + 0.25, z, 0.10, 0.075, length, mat.iron);
    for (let i = 0; i <= periods; i += 1) {
      const at = z + length * (i / periods - 0.5);
      box(x, y + 0.50, at, 0.083, 1.0, 0.07, mat.iron);
    }
    solid(x, z, 0.17, length);
  }


  function amphitheater() {
    const segments = amphitheaterSegments;
    const tread = [], riser = [], ramp = [];
    const outer = rings.at(-1).outer;
    const core = rings[0];
    const yRamp = (radius) => core.height * (outer - radius) / (outer - core.outer);
    const pt = (angle, radius, y) => [Math.cos(angle) * radius, Math.sin(angle) * radius, y];
    function add(target, polygon, flip = false) {
      const clipped = clipAmphitheater(polygon);
      const first = clipped[0];
      for (let i = 2; i < clipped.length; i += 1) {
        const others = flip ? [clipped[i], clipped[i - 1]] : [clipped[i - 1], clipped[i]];
        for (const [x, z, y] of [first, ...others]) target.push(bowl.x + x, y, bowl.z + z);
      }
    }
    function geometry(vertices, material) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
      const uv = [];
      for (let i = 0; i < vertices.length; i += 3) uv.push(vertices[i] / 2.5, vertices[i + 2] / 2.5 - vertices[i + 1] / 2);
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      scene.add(new THREE.Mesh(geo, material));
    }
    for (let i = 0; i < segments; i += 1) {
      const a = i * 2 * Math.PI / segments, b = (i + 1) * 2 * Math.PI / segments;
      const midpoint = (a + b) / 2;
      const isRamp = midpoint < rampAngle || midpoint > 2 * Math.PI - rampAngle;
      for (const [level, ring] of rings.entries()) {
        if (level === 0) {
          add(tread, [[0,0,core.height], pt(b, core.outer, core.height), pt(a, core.outer, core.height)]);
          continue;
        }
        if (isRamp) {
          add(ramp, [pt(a, ring.inner, yRamp(ring.inner)), pt(b, ring.inner, yRamp(ring.inner)),
            pt(b, ring.outer, yRamp(ring.outer)), pt(a, ring.outer, yRamp(ring.outer))]);
        } else {
          add(tread, [pt(a, ring.inner, ring.height), pt(b, ring.inner, ring.height),
            pt(b, ring.outer, ring.height), pt(a, ring.outer, ring.height)]);
          const last = rings[level - 1].height;
          add(riser, [pt(a, ring.inner, last), pt(b, ring.inner, last), pt(b, ring.inner, ring.height), pt(a, ring.inner, ring.height)]);
        }
      }
    }
    for (const angle of [rampAngle, 2 * Math.PI - rampAngle]) {
      for (const ring of rings.slice(1)) {
        add(riser, [pt(angle, ring.inner, yRamp(ring.inner)), pt(angle, ring.outer, yRamp(ring.outer)),
          pt(angle, ring.outer, ring.height), pt(angle, ring.inner, ring.height)]);
      }
    }
    const backSpan = 2 * Math.sqrt(outer**2 - amphitheaterEdge**2);
    box(bowl.x, -.79, bowl.z + amphitheaterEdge - .15, backSpan, 1.59, .26, mat.edge);
    solid(bowl.x, bowl.z + amphitheaterEdge - .18, backSpan - .2, .32);
    geometry(tread, mat.stone);
    geometry(riser, mat.stone);
    geometry(ramp, mat.pathStone);
    art.amphitheaterDetails(bowl,rings);
    floor(20.5, -143.21, 11.4, 3.49, .014, mat.pavers, 3.5);
    bench(19.4, 0, -145.17);
    bench(30.2, 0, -145.7);
    tree(16.0, -148.2, 1.1);
    tree(31.75, -146.05, 1.26, 0, 3);
    tree(32.8, -162.3, 1.09, 0, 4);
    lamp(17.33, -143.5, 3.42);
    lamp(32.7, -149.0, 3.74);
  }

  function planter(x,z,hue) { return art.planter(x,z,hue); }

  function streetEdges() {
    function masonry(x,z,sx,sz,high) {
      box(x,high*.48,z,sx,high*.96,sz,mat.brick);
      box(x,high*.995,z,sx+.14,.13,sz+.14,mat.shell);
      solid(x,z,sx,sz);
    }
    function fenceAcross(z, start, end) {
      const length = end - start;
      const center = (start + end) / 2;
      box(center,.19,z,length,.34,.28,mat.shell);
      for (const h of [.43,1.16]) box(center,h,z,length,.061,.049,mat.iron);
      for (let x=start+.14;x<end;x+=.31) {
        box(x,.84,z,.036,.87,.034,mat.iron);
        if (Math.round(x*3.2)%7===0) box(x,1.20,z,.10,.37,.115,mat.iron);
      }
      for (const x of [start,end]) {
        box(x,.78,z,.35,1.53,.41,mat.edge);
        box(x,1.58,z,.46,.12,.48,mat.shell);
      }
      solid(center,z,length,.25);
    }
    // A second row of real facade geometry closes views down the cross streets.
    const sideLots = [
      [-1, 35.9, -33, 18, 12.35, 0], [-1, 35.9,-73,-42,10.24,4],
      [-1, 35.9,-106,-78,11.08,2], [-1,35.9,-143,-111,13.14,3], [-1,35.9,-181,-149,11.59,6],
      [1,47.7,-32,19,10.38,7], [1,47.7,-65,-39,12.26,6], [1,47.7,-114,-93,10.83,4],
      [1,47.7,-150,-117,13.15,2], [1,47.7,-180,-155,11.58,0],
    ];
    for(const [side,setback,lo,hi,h,style] of sideLots) {
      building(side,lo,hi,h,style,{setback,depth:7.0});
    }
    for (const [x,z,w,l] of [
      [-36,-37.5,.36,9.0],[-36,-75.5,.36,5.0],[-36,-108.5,.36,5.0],[-36,-146,.36,6.0],[-36,-182.4,.36,3.0],
      [47.7,-35.5,.36,7.0], [47.7,-79,.36,28.0], [47.7,-115.5,.36,3.0], [47.7,-152.5,.36,5.0],[47.7,-181.96,.36,4.0],
    ]) masonry(x,z,w,l,2.07);
    for (const [x,z,w,l] of [[-26,-10,8.4,13.5],[-26,-51,8.8,13.6],[-25,-80,8.4,14.1],[-27,-121,8.9,12.2],[-29,-170,8.7,13.0],[31,-20,9.3,15],[31,-98,9.6,14],[38,-126,8.7,10.0],[40,-166,8.4,13.0]]) {
      const h=7.26 + random()*2.75, side=x<0?-1:1;
      const style=Math.floor(random()*8);
      building(side,z-l/2,z+l/2,h,style,{setback:Math.abs(x)-w/2,depth:w,courtyard:true,ornate:style%2===0});
    }

    for (const [z, from, to] of [[17.15,-35.93,-8.0],[17.15,8.0,47.7],[-183.9,-35.93,-8.0],[-183.9,8.0,47.7]]) {
      if(z > 0) masonry((from+to)/2,z,to-from,.36,2.12);
      else masonry((from+to)/2,z,to-from,.36,2.57);
    }
    for(const z of [17.15,-183.9]){
      fenceAcross(z,-8,-4.75);fenceAcross(z,4.75,8);
    }
    for (let i=-2;i<8;i+=1) {
      if(i===2)continue;
      const x=(i-2)*10.6;
      const h=8+(i+3)%3*2.09;
      for (const z of [24.8,-192.5]) {
        box(x,h/2,z,10.63,h,8.1,mat.wall[(i+mat.wall.length+2)%mat.wall.length]);
        roofBlock(x,z,5.3,4.23,h-.09,1.39,mat.roof[(i+mat.roof.length+2)%mat.roof.length]);
        const front=z>0?z-4.11:z+4.11,sign=z>0?-1:1;
        for(const y of [.42,3.12,h-.18])box(x,y,front,10.66,.15,.22,mat.shell);
        for(let level=0;level<3;level++)for(let bay=0;bay<5;bay++) {
          const xx=x+(bay-2)*1.95, yy=1.5+level*(h-1.6)/3;
          box(xx,yy,front,1.04,1.57,.14,mat.shell);
          box(xx,yy,front+sign*.095,.83,1.37,.05,mat.glass[(i+bay+level+9)%5]);
          box(xx,yy,front+sign*.13,.045,1.39,.04,mat.iron);
          box(xx,yy-.82,front+sign*.10,1.22,.13,.28,mat.shell);
        }

      }
    }
    for(const [i,[x,z]] of [[-31,14],[-29,6],[-27,-66],[-31,-70],[-30,-119],[-30,-143],[-33,-138],[43,-67],[42,-62],[43,-111],[45,-126],[45,-155],[44,-175],[15,-181],[10,-179],[10,15],[-6.56,15.91]].entries()) tree(x,z,.77+(i%4)*.10);
  }

  function beacon(stop, order) {
    const y = groundHeight(stop.x, stop.z);
    const stand=new THREE.Group();stand.userData.streetActor=true;
    stand.name='Метка '+stop.id;stand.position.set(stop.x,y,stop.z);
    const foot=new THREE.Mesh(cylinder,mat.iron),stem=new THREE.Mesh(cube,mat.iron);
    foot.scale.set(.36,.14,.36);foot.position.y=.072;
    stem.scale.set(.081,1.09,.081);stem.position.y=.645;
    const top = new THREE.Mesh(new THREE.OctahedronGeometry(.166,0),mat.amber);
    top.position.set(0,1.302,0);
    stand.add(foot,stem,top);scene.add(stand);
    const texture = paintedTexture(512, 146, (ctx, w, h) => {
      ctx.fillStyle = "#102137";
      ctx.strokeStyle = "#ffbf57";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(8, 6, w - 16, 108, 18);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffbf57";
      ctx.beginPath();
      ctx.arc(57, 61, 28, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = "#20352c";
      ctx.font = "bold 28px Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(String(order + 1), 57, 71);
      ctx.textAlign = "left";
      ctx.fillStyle = "#fff6e4";
      ctx.font = "bold 36px Georgia, serif";
      ctx.fillText(stop.label, 104, 57, 382);
      ctx.fillStyle = "#e3c394";
      ctx.font = "22px Arial, sans-serif";
      ctx.fillText(stop.sub, 104, 87, 376);
      ctx.fillStyle = "#ffbf57";
      ctx.beginPath();
      ctx.moveTo(242, 114);
      ctx.lineTo(270, 114);
      ctx.lineTo(256, 137);
      ctx.closePath();
      ctx.fill();
    });
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, fog: false }));
    tag.position.set(stop.x, y + 2.52, stop.z);
    tag.scale.set(4.30, 1.23, 1);
    scene.add(tag);
    tags.push({ stop, stand, sprite: tag, top, base: y, phase: order * 1.7 });
  }

  createSurfaceLibrary({low:fewerDetails,software}).applyWorld(mat);
  const building=createFacades({scene,solid,mat,fewerDetails,software,courts:!!extension});
  const art=createGardenArt({scene,box,instance,solid,floor,mat,shade,groundHeight,roofBlock,wallSign,lamp,fewerDetails});
  const actors=createStreetLife({scene,solid,groundHeight,obstacles,low:fewerDetails,software,courts:!!extension});
  streetGround();
  addStreetSurfaces({scene,box,floor,instance,mat,software});
  const frontage = [
    [-1, -6.40, 23, 10.9, 3, { shop: "КНИГИ", awning: 2, street: "МАРОСЕЙКА" }],
    [-1, -26.37, -6.40, 11.78, 1, { ornate: true }],
    [-1, -45.49, -26.37, 13.8, 2, { ornate: true, shop: "КОФЕ", awning: 2 }],
    [-1, -55.2, -45.49, 10.8, 6, {}],
    [1, -19.28, 21, 12.3, 0, { ornate: true, shop: "КОФЕ", street: "МАРОСЕЙКА" }],
    [1, -38.65, -19.28, 12.7, 5, { ornate: true }],
    [-1, -105.83, -91.33, 9.4, 5, { ornate: true, street: "ПОКРОВКА", depth: 10 }],
    [1, -90.77, -72.3, 12.9, 1, { street: "ПОКРОВКА" }],
    [-1, -156.77, -138.3, 13.5, 2, { ornate: true }],
    [-1, -183.2, -156.77, 13.05, 7, { shop: "КНИГИ", awning: 0 }],
    [1, -181.6, -164.7, 11.60, 3, {}],
  ];
  for (const args of frontage) building(...args);
  streetEdges();

  addStreetLandmarks({ scene, box, instance, solid, floor, roofBlock, wallSign, mat, fewerDetails, software,extended:!!extension });
  memorial();
  const occupiedSeat=art.garden();
  amphitheater();

  const [west,east,north,south]=campusLawn;
  floor((east+west)*.5,(north+south)*.5,east-west,south-north,.019,mat.lawn,3.1).name='Газон у кампуса';
  floor(-24.5, -133.4, 17.3, 5.9, 0.014, mat.lawn, 3.8);
  floor(11.65, -113.2, 5.5, 10.9, 0.013, mat.pavers, 4);
  for (const [i, [x, z, scale]] of [[6.8, 7.8, .86], [-6.65, -13.8, .91], [6.87, -25.2, .76], [-6.83, -36.7, .89], [6.75, -45.9, .93],
    [-6.4, -52.0, .78], [17.8, -65.2, .94], [22.5, -69.1, 1.05], [-19.7, -62.6, 1.16], [-6.02, -114.2, .78],
    [-23.1, -135.1, 1.16], [-28.4, -134.7, 1.23], [11.2, -138.7, 1.12], [34, -133.2, 1.15], [39.8, -134.51, 1.21],
    [44.0, -134.72, 0.96], [17.6, -163.8, 1.18], [34.8, -153.8, 1.23], [12.5, -172, .88], [6.55, -177, .89]].entries()) {
    tree(x, z, scale, groundHeight(x, z), i % 5);
  }
  for (const [x, z] of [[-4.9,7.7],[4.88,-5.2],[-4.7,-16.6],[4.92,-23.8],[-4.73,-34],[4.88,-47.7],[-4.78,-52.1],[-5.0,-68],
    [6.2,-72.5],[-4.86,-78.2],[4.88,-92.7],[-4.76,-109.2],[4.75,-112.3],[-6.32,-130.2],
    [13.08,-137.2],[-4.74,-146.2],[4.78,-158.1],[13.9,-171.2]]) lamp(x, z);
  bench(7.13, 0.15, -28.965, -1);
  bench(-7.23, 0.15, -32.12, true);
  bench(7.09, 0.15, -110.1, -1);
  for (const [z,variant] of parkingBays) actors.parkedCar(parking,z,variant);
  actors.populate(occupiedSeat);
  promenade({scene,mat,box,instance,solid,floor,tree,lamp,cylinder,rock,shade,shrub:art.shrub,software});
  art.boulevard();
  [[6.55,-6.75],[-6.87,-16.1],[6.84,-39.2],[-7.11,-92.1],[12.7,-117.4],[21.56,-144.44],[28.9,-145.6],[36.8,-133.8]].forEach(([x,z],index) => planter(x,z,index));
  const courts=extension?buildCourts({scene,mat,box,solid,obstacles,tree,lamp,shrub:art.shrub,software,low:fewerDetails}):null;
  extension?.({scene,mat,box,instance,solid,floor,tree,lamp,bench,wallSign,cylinder,rock,cone,groundHeight,software});
  for(const z of [56,-224])for(let n=-2;n<=2;n++)tree(n*7.7+1,z,.9+.08*(n%2),.016,n+2);
  locations.forEach(beacon);

  for (const { geometry, material, matrices } of batches.values()) {
    const group = new THREE.InstancedMesh(geometry, material, matrices.length);
    for (const [index, matrix] of matrices.entries()) group.setMatrixAt(index, matrix);
    group.instanceMatrix.needsUpdate = true;
    group.computeBoundingSphere();
    scene.add(group);
  }
  const atmosphere=installAtmosphere(scene,sun,hemi,software);
  atmosphere.prepare();
  return {scene,obstacles,tags,courts,atmosphere,traffic:actors.vehicles,update(dt,time,player,night=0,reach=120){
    scene.userData.illuminate?.(player,night);
    courts?.update(night);actors.update(dt,time,player,night);art.update(time);building.update(player,night,reach);
  }};
}
