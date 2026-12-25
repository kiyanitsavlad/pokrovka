// Local metres in the compressed 3D model. Negative z follows the main street east.
export const bounds = { xMin: -37, xMax: 49, zMin: -185, zMax: 19 };
export const spawn = { x: -0.6, z: 4.5, yaw: -0.04, pitch: 0.025 };
export const radius = 0.33;
export const interactRadius = 4.8;
export const bowl = { x: 24, z: -155 };
export const rings = [
  { inner: 0, outer: 4.45, height: -1.52 },
  { inner: 4.45, outer: 5.45, height: -1.17 },
  { inner: 5.45, outer: 6.45, height: -0.81 },
  { inner: 6.45, outer: 7.43, height: -0.45 },
  { inner: 7.43, outer: 8.50, height: -0.11 },
  { inner: 8.50, outer: 9.00, height: 0.0 },
];

export const stops = [
  { id: "L02", x: 5.95, z: -9.4, label: "Маросейка, 6–8", sub: "Первые этажи" },
  { id: "L03", x: -5.95, z: -61.4, label: "Стык улиц", sub: "Армянский переулок" },
  { id: "L04", x: -6.15, z: -83, label: "Покровка, 5", sub: "Успенская церковь" },
  { id: "L07", x: 6.16, z: -122.75, label: "Покровские Ворота", sub: "Пересечение с бульварами" },
  { id: "L08", x: 23.8, z: -156.1, label: "Хохловская площадь", sub: "Амфитеатр «Яма»" },
  { id: "L09", x: 32, z: -74, label: "Морозовский сад", sub: "Ивановская горка" },
];

export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export const amphitheaterSegments = 72;
export const amphitheaterEdge = -3.85;
export const rampAngle = Math.PI / 9;

export function clipAmphitheater(points) {
  const clipped = [];
  for (let i = 0; i < points.length; i += 1) {
    const current = points[i];
    const next = points[(i + 1) % points.length];
    const inside = current[1] >= amphitheaterEdge;
    if (inside) clipped.push(current);
    if (inside !== (next[1] >= amphitheaterEdge)) {
      const weight = (amphitheaterEdge - current[1]) / (next[1] - current[1]);
      clipped.push(current.map((value, index) => value + (next[index] - value) * weight));
    }
  }
  return clipped;
}

export function amphitheaterContour() {
  const radius = rings.at(-1).outer;
  return clipAmphitheater(Array.from({ length: amphitheaterSegments }, (_, index) => {
    const a = index * 2 * Math.PI / amphitheaterSegments;
    return [Math.cos(a) * radius, Math.sin(a) * radius];
  }));
}
export const distanceTo = (position, target) => Math.hypot(position.x - target.x, position.z - target.z);

export function walkProgress(records) {
  const pending = stops.filter(({ id }) => !records[id]?.mission);
  return { completed: stops.length - pending.length, next: pending[0] };
}

export function nearestStop(position) {
  let nearest = null;
  let distance = Infinity;
  for (const stop of stops) {
    const candidate = distanceTo(position, stop);
    if (candidate < distance) {
      nearest = stop;
      distance = candidate;
    }
  }
  return distance < interactRadius ? nearest : null;
}

export function gardenHeight(x, z) {
  if (z < -89 || z > -66 || x < 23 || x > 46) return 0;
  if (x >= 27) return 0.66;
  if (z < -76 || z > -71) return 0;
  return x<23.82?0:Math.min(5,1+Math.floor((x-23.82)/.60))*.11;
  return 0;
}

export function groundHeight(x, z) {
  const dx = x - bowl.x, dz = z - bowl.z;
  const r = Math.hypot(dx, dz);
  const outer = rings.at(-1).outer;
  if (r < outer && dz >= amphitheaterEdge) {
    const angle = Math.abs(Math.atan2(dz, dx));
    if (angle <= rampAngle && r > rings[0].outer) {
      return rings[0].height * (outer - r) / (outer - rings[0].outer);
    }
    return rings.find((ring) => r < ring.outer).height;
  }
  const garden = gardenHeight(x, z);
  if (garden) return garden;
  if(x>=4.16&&x<=33.65&&z<=-119&&z>=-136)return .15;
  if(x>=8&&x<19&&z>1.84&&z<4.48)return .026+.125*(19-x)/11;
  if(z>=-183.85&&z<=17.1&&Math.abs(x)>=8.05)return .026;
  const closesAlley = (z < -56 && z > -70) || (z < -119 && z > -136);
  if(closesAlley&&Math.abs(x)>=4.16)return .026;
  return Math.abs(x) > 4.15 && Math.abs(x) < 8.05 && !closesAlley ? 0.15 : 0;
}

export function canWalk(x, z, obstacles) {
  if (x < bounds.xMin + radius || x > bounds.xMax - radius || z < bounds.zMin + radius || z > bounds.zMax - radius) return false;
  return !obstacles.some((item) => {
    if(item.circle){const {cx,cz,r}=item.circle;return (x-cx)**2+(z-cz)**2<(radius+r)**2}
    if(item.obb){
      const b=item.obb,dx=x-b.x,dz=z-b.z;
      const u=dx*b.cos-dz*b.sin,v=dx*b.sin+dz*b.cos;
      return (u-clamp(u,-b.hw,b.hw))**2+(v-clamp(v,-b.hl,b.hl))**2<radius**2;
    }
    const nearX = clamp(x, item.minX, item.maxX);
    const nearZ = clamp(z, item.minZ, item.maxZ);
    return (x - nearX) ** 2 + (z - nearZ) ** 2 < radius ** 2;
  });
}

export function movePlayer(player, dx, dz, obstacles, heightAt=null) {
  const free=(x,z)=>canWalk(x,z,obstacles)&&(!heightAt||heightAt(x,z)-heightAt(player.x,player.z)<=.40);
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.16));
  const stepX = dx / steps;
  const stepZ = dz / steps;
  for (let i = 0; i < steps; i += 1) {
    if (free(player.x + stepX, player.z)) player.x += stepX;
    if (free(player.x, player.z + stepZ)) player.z += stepZ;
  }
  return player;
}

export function restorePosition(raw, obstacles) {
  if (raw && ["x", "z", "yaw", "pitch"].every((key) => Number.isFinite(raw[key]))
    && canWalk(raw.x, raw.z, obstacles)) {
    return { x: raw.x, z: raw.z, yaw: raw.yaw % (2 * Math.PI), pitch: clamp(raw.pitch, -1.23, 1.23) };
  }
  return { ...spawn };
}

export function districtAt({ x, z }) {
  if (x > 16 && z < -143) return "Хохловская площадь";
  if (x > 20 && z < -63 && z > -96) return "Ивановская горка";
  if (z < -118 && z > -140) return "Покровские Ворота";
  if (z < -62) return "Покровка";
  return "Маросейка";
}

export function walkingStep(velocity,target,dt,response=12) {
  const decay=Math.exp(-response*dt), start=velocity;
  return {velocity:target+(start-target)*decay,distance:target*dt+(start-target)*(1-decay)/response};
}
