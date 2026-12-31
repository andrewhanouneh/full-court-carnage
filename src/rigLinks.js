// Mechanical rig math is shared by the garage, host collisions and client rendering.
// Mount rows use centimetres and degrees. A child can only refer to an earlier row.
// Numeric masks fit in one JSON number. JS bitwise operators silently wrap at 32.
export const mountLimit=48
export const allMounts=2**mountLimit-1
export const energized=(mask,index)=>mask===-1||Math.floor(mask/2**index)%2===1
export const modules = [
  ['Hinge', 2, 'Fold an entire branch. Select this hinge as the parent of a wing or a jaw.'],
  ['Piston', 3, 'Extends children along its heading and punches on contact.'],
  ['Rotor', 4, 'Powered air lift. Link a weapon for a spinning attack.'],
  ['Ball joint', 2, 'Oscillates the linked limb across two axes.'],
  ['Suspension', 2, 'Dampens landings. Tires underneath improve road grip.'],
  [
    'Winch',
    3,
    'Tow the closest prop or enemy. Jump near a tower when powered to swing. Jump again to release.',
  ],
  ['Conveyor', 3, 'Feeds objects toward the front. Aim it at a blade.'],
  ['Salvage magnet', 4, 'Pulls metal and steals exposed parts from rival carts.'],
  ['Balloon', 1, 'Floats gently. More balloons lift heavier builds.'],
  ['Logic relay', 1, 'Its trigger powers every module attached below it.'],
  ['Launch cradle', 4, 'Detach the whole branch as an escort craft.'],
  ['Cockpit', 3, 'Crew station. Occupants can aim weapons and run the machinery.'],
  ['Ballast tank', 3, 'Powered tanks dive in flooded zones. Switch off to surface.'],
  ['Tunnel drill', 5, 'Excavate a tunnel, pierce terrain and chew through structures.'],
  ['Walking leg', 3, 'Steps over obstacles. Stomp harder in pairs.'],
  ['Brick cabin', 5, 'Adds a heavy armored room with breakable windows.'],
  ['Bus section', 4, 'An armored passenger compartment for road trips.'],
  ['Duck head', 3, 'Sonic quack knocks enemies away.'],
  ['Spring bumper', 2, 'Bounces objects like a pinball flipper.'],
  ['Flight deck', 4, 'A wide armored carrier deck. Build a launch cradle above it.'],
  ['Folding sail', 2, 'Deploy for a lift and a gust of forward motion.'],
  ['Office chair', 1, 'Swivels on turns. Absorbs the first hit to the driver.'],
  ['Dinosaur jaw', 4, 'Chomps nearby enemies. Mount on a hinge or ball joint.'],
  ['Roof', 2, 'Protects passengers from falling debris.'],
];
export const switches = [
  'Rig switch',
  'Always',
  'Enemy nearby',
  'Airborne',
  'Damaged',
  'Moving',
  'On beat',
  'Switch off',
];
export const loose = () => [-1, 0];
export const linkRows = (n) => Array.from({ length: n }, loose);
export const cleanDesign = (d) =>
  Array.isArray(d)
    ? d.slice()
    : {
        kit: d.kit.slice(),
        frame: d.frame.slice(),
        pose: d.pose.map((p) => p.slice()),
        ...(d.links ? { links: d.links.map((l) => l.slice()) } : {}),
      };
export function goodLinks(d) {
  if (d.links === undefined) return true;
  if (!Array.isArray(d.links) || d.links.length !== d.kit.length) return false;
  for (let i = 0; i < d.links.length; i++) {
    const row = d.links[i];
    if (
      !Array.isArray(row) ||
      row.length !== 2 ||
      !row.every(Number.isInteger) ||
      row[0] < -1 ||
      row[0] >= i ||
      row[1] < 0 ||
      row[1] >= switches.length
    )
      return false;
  }
  return true;
}
export function branch(d, i) {
  const set = new Set([i]);
  d.links?.forEach(([p], j) => {
    if (set.has(p)) set.add(j);
  });
  return [...set];
}
export function removeMount(d, i) {
  d.pose.splice(i, 1);
  d.kit.splice(i, 1);
  if (!d.links) return;
  d.links.splice(i, 1);
  for (const link of d.links)
    if (link[0] === i) link[0] = -1;
    else if (link[0] > i) link[0]--;
}
export function appendMount(d, k, p, link = loose()) {
  if (!d.links) d.links = linkRows(d.kit.length);
  d.kit.push(k);
  d.pose.push(p.slice());
  d.links.push(link.slice());
}
export function powerMask(r, t, air, speed, near) {
  let mask = 0;
  for (let i = 0; i < r.kit.length; i++) {
    const [parent, trigger] = r.links?.[i] || [-1, 0];
    if (r.kit[i] === 0) continue;
    let live = [
      !!r.active,
      true,
      near,
      air,
      r.health[i] < 60,
      speed > 3,
      Math.floor(t * 2) % 2 === 0,
      !r.active,
    ][trigger];
    if (parent >= 0 && r.kit[parent] === 23) live = energized(mask,parent);
    if (live) mask += 2**i;
  }
  return mask;
}
// Each transform carries its own joint rotation and travel into the rest of the linkage.
export function articulate(r, t) {
  if (!r.pose) return null;
  const output = [];
  for (let i = 0; i < r.kit.length; i++) {
    let [x, z, h, a] = r.pose[i],
      k = r.kit[i],
      parent = r.links?.[i]?.[0] ?? -1;
    let pitch = 0,
      yaw = 0;
    if (parent >= 0) {
      const [cx, cz, ch] = r.pose[parent],
        base = output[parent];
      const dx = x - cx,
        dz = z - cz,
        dy = h - ch;
      const cy = Math.cos(base.yaw),
        sy = Math.sin(base.yaw),
        cp = Math.cos(base.pitch),
        sp = Math.sin(base.pitch);
      const along = dz * cp - dy * sp;
      x = base.x + dx * cy + along * sy;
      z = base.z + along * cy - dx * sy;
      h = base.h + dy * cp + dz * sp;
      yaw = base.yaw;
      pitch = base.pitch;
    }
    const powered = energized(r.mask,i),
      u = powered ? 1 : 0,
      cycle = t * 5 + i * Math.PI;
    if (k === 14) yaw += u * (x < 0 ? -1 : 1) * 1.28;
    if (k === 15) {
      const stroke = powered ? 95 * (1 - Math.cos(t * 9)) : 0;
      x += stroke * Math.sin(yaw + (a * Math.PI) / 180);
      z += stroke * Math.cos(yaw + (a * Math.PI) / 180);
    }
    if (k === 16) yaw += u * t * 8;
    if (k === 17) {
      yaw += u * Math.sin(cycle) * 0.87;
      pitch += u * Math.cos(cycle) * 0.7;
    }
    if (k === 18) h += u * 9 * Math.sin(t * 13);
    if (k === 28) {
      pitch += u * 0.48 * Math.sin(cycle);
      h += u * 35 * Math.max(0, Math.cos(cycle));
      z += u * 45 * Math.sin(cycle);
    }
    if (k === 35) yaw += Math.sin(t * 2) * 0.45;
    output.push({ x, z, h: Math.max(20, h), yaw, pitch, a: a + (yaw * 180) / Math.PI });
  }
  return output;
}
export function branchPlan(r, i) {
  const rows = branch(r, i).filter((j) => r.kit[j]);
  if (!rows.length) return null;
  const m = new Map(rows.map((j, n) => [j, n]));
  return {
    frame: [80, 95, r.frame[2]],
    kit: rows.map((j) => r.kit[j]),
    pose: rows.map((j) => r.pose[j].slice()),
    links: rows.map((j) => [m.get(r.links?.[j]?.[0]) ?? -1, 1]),
  };
}
// Recipes are built using the same joints, bounds, triggers and support rules as hand edits.
const designs = [];
function rig(name, w, l, color, rows) {
  const d = { frame: [w, l, color], kit: [], pose: [], links: [] };
  for (const [k, x, z, h = 95, a = 0, parent = -1, trigger = 1] of rows)
    appendMount(d, k, [x, z, h, a], [parent, trigger]);
  designs.push([name, d]);
}
const pair = (k, x, z, h = 95, trigger = 1) => [[-1], [1]].map(([s]) => [k, s * x, z, h, 0, -1, trigger]);
const legs = [...pair(28, 140, 95, 75, 5), ...pair(28, 140, -95, 75, 5)];
const jets = pair(1, 85, -180);
rig('House with knees', 138, 135, 1, [
  ...legs,
  [29, 0, 0, 132],
  [37, 0, 0, 265],
  [25, 0, 115, 125],
  [31, 0, 200, 115, 0, -1, 2],
]);
rig('Air rent', 135, 165, 4, [
  [29, 0, 0, 105],
  [29, 0, 0, 232, 0, 0],
  [37, 0, 0, 350, 0, 1],
  ...pair(16, 180, 0, 259, 0),
  ...pair(22, 130, -120, 195),
  ...jets,
]);
rig('Quack attack', 150, 153, 2, [
  ...legs,
  [31, 0, 90, 170, 0, -1, 2],
  ...pair(14, 130, 0, 150, 0),
  [7, -242, 0, 150, 0, 5],
  [7, 242, 0, 150, 0, 6],
  [32, 0, 194, 84],
]);
rig('School submarine', 110, 245, 2, [
  [30, 0, 0, 130],
  ...pair(26, 122, 0, 88, 0),
  ...jets,
  [25, 0, 140, 164],
  [13, 0, 192, 105],
]);
rig('Tiny aircraft carrier', 185, 244, 3, [
  [33, 0, 0, 102],
  [25, 128, -115, 178],
  [24, 0, 74, 140, 0, 0],
  [16, 0, 74, 237, 0, 2],
  [6, 0, 156, 157, 0, 2],
  [24, -108, -104, 140, 0, 0],
  [13, -108, -20, 140, 0, 5],
  [1, -108, -190, 140, 0, 5],
  [25, 128, -20, 178],
  [19, 0, -176, 140, 180, -1, 0],
]);
rig('Zombie processing plant', 164, 210, 1, [
  [20, 0, 138, 90, 180],
  [20, 0, 238, 90, 180],
  ...pair(11, 75, 47),
  [21, 0, 320, 90],
  ...pair(15, 140, 110),
  [3, 0, -105],
]);
rig('Executive helicopter', 95, 116, 0, [
  [35, 0, 0, 115],
  [16, 0, 0, 245, 0, -1, 0],
  [19, 0, 110, 95, 0, -1, 0],
  ...jets,
]);
rig('Eight-seat dinosaur', 174, 230, 0, [
  ...legs,
  [17, 0, 192, 168],
  [36, 0, 290, 210, 0, 4, 2],
  ...[-155, -50, 55, 160].flatMap((z) => pair(25, 82, z, 155)),
  [14, 0, -200, 115],
  [32, 0, -305, 115, 0, 14],
]);
rig('Basement hunter', 126, 176, 3, [
  [27, 0, 185, 101, 0, -1, 0],
  ...pair(18, 113, 0, 85),
  [9, -160, 80, 70, 0, 1],
  [9, 160, 80, 70, 0, 2],
  ...jets,
  [3, 0, -100],
]);
rig('Land, sea and air', 130, 169, 4, [
  ...pair(14, 105, 0, 144, 0),
  [34, -213, 0, 141, 0, 0, 0],
  [34, 213, 0, 141, 0, 1, 0],
  [16, 0, 0, 236, 0, -1, 0],
  ...pair(26, 100, 110, 75, 7),
  ...jets,
  [23, 0, 95, 170, 0, -1, 2],
  [15, 0, 184, 126, 0, 9, 0],
]);
rig('Rolling castle', 186, 212, 5, [
  [29, 0, 0, 120],
  ...pair(29, 144, 144, 181),
  ...pair(29, 144, -144, 181),
  ...pair(6, 144, 144, 315),
  ...pair(3, 164, 0, 121),
  [19, 0, 206, 120, 0, -1, 0],
]);
rig('Full tilt pinball', 160, 190, 1, [
  [23, 0, 0, 105, 0, -1, 6],
  [14, -145, 105, 93, 0, 0],
  [14, 145, 105, 93, 0, 0],
  [32, -82, 195, 98, 0, 1],
  [32, 82, 195, 98, 0, 2],
  ...pair(32, 152, -126),
  [19, 0, -178, 110, 180, -1, 2],
]);

// Large working assemblies. Each wing can lose power or shear off independently.
const gantry = [
 [25,0,60,132],[30,0,-115,127],[37,0,10,260],
 [31,0,224,128,0,-1,2],[35,0,-104,246],[12,0,-260,145],
]
for(const side of [-1,1]){
 const p=gantry.length
 gantry.push([23,side*86,0,139,0,-1,2],
  [14,side*162,35,160,0,p],[7,side*259,60,164,0,p+1],
  [16,side*287,46,289,0,p+2],[20,side*181,158,128,0,p+1],
  [11,side*175,270,114,0,p+4],[24,side*133,-171,181,0,-1,1],
  [1,side*132,-262,160,0,p+6],[6,side*135,-180,285,0,p+6],
  [9,side*113,160,70],[9,side*115,-130,70])
}
rig('Mall security mothership',175,225,2,gantry)
const centipede=[[25,0,138,151],[30,0,0,142],[30,0,-152,135],[36,0,270,130,0,-1,2]]
for(const side of [-1,1]) {
 for(let i=0;i<6;i++){
   const p=centipede.length,z=-245+i*94
   centipede.push([17,side*125,z,122,side*90,-1,5],
     [28,side*217,z,75,side*90,p],[i%2?32:4,side*304,z,85,side*90,p+1])
 }
 centipede.push([19,side*83,207,228,0,-1,2],[10,side*87,-202,212],[1,side*92,-300,118],[22,side*78,-92,335])
}
rig('Forty-eight legs late',190,258,4,centipede)
const sundae=[[25,0,10,147],[29,0,-144,137],[31,0,159,142],[34,0,-177,279,0,-1,3]]
for(let i=0;i<8;i++){
 const a=i*Math.PI/4,p=sundae.length,ang=i*45>180?i*45-360:i*45
 const arm=(k,r,y,link=-1,trig=1)=>[k,Math.round(Math.sin(a)*r),Math.round(Math.cos(a)*r),y,ang,link,trig]
 sundae.push(arm(15,205,105,-1,6),arm(i%2?2:32,326,91,p),arm(22,243,273,p),arm(9,260,68))
}
rig('The bumper carousel',180,183,1,sundae)
export const machinePlans = designs;
