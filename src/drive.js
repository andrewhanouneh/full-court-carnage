// Original vehicle dynamics module: 12 distinct vehicles, Y-up, fwd (sin(yaw),0,cos(yaw)).
// Order: 0 scooter, 1 truck, 2 rocket cart, 3 helicopter, 4 dinosaur, 5 chicken,
// 6 ice cream truck, 7 sphere, 8 school bus, 9 jet chair, 10 zombie mount, 11 flying couch.

const G = 9.81;
const MAX_ALT = 15;
const TAU = Math.PI * 2;
const MAX_SUBSTEP = 0.0125;

// [topSpeed, boostSpeed, accel, brake, revFrac, rollDrag, aero,
//  maxYaw, steerRate, yawAccel, hsSteer, pivotYaw,
//  grip, maxLatG, scrub,
//  suspK, suspC, maxComp, bounce,
//  bankGain, pitchGain, attK, attC,
//  fly, climb, descend, idleSink, vResp, airGrip, gaitFreq, gaitAmp]
const SPECS = [
  // 0 scooter: nimble two-wheeler, sharp turn-in, leans into corners
  [
    14.5, 18.0, 14.0, 22.0, 0.4, 0.55, 0.016, 3.7, 13.0, 16.0, 0.008, 0.0, 12.0, 5.0, 0.12, 72, 14.5, 0.2, 0.0,
    0.022, 0.018, 62, 13.5, 0, 0, 0, 0, 0, 0, 0.0, 0.0,
  ],
  // 1 truck: heavy torque, planted with controlled drift, outward body roll
  [
    14.0, 17.5, 9.5, 16.0, 0.45, 0.65, 0.02, 2.5, 8.0, 9.5, 0.012, 0.0, 9.5, 3.5, 0.22, 46, 11.5, 0.3, 0.0, -0.018,
    0.024, 38, 9.8, 0, 0, 0, 0, 0, 0, 0.0, 0.0,
  ],
  // 2 rocket cart: fastest ground racer, stiff suspension, high-g cornering & drift
  [
    18.5, 22.0, 18.5, 26.0, 0.42, 0.45, 0.014, 3.4, 14.0, 17.0, 0.01, 0.0, 11.0, 5.6, 0.16, 92, 16.8, 0.16, 0.0,
    -0.008, 0.016, 75, 15.0, 0, 0, 0, 0, 0, 0, 0.0, 0.0,
  ],
  // 3 helicopter: rotor flight, balanced climb/hover, banks into turns & pitches into thrust
  [
    15.5, 19.5, 11.5, 16.0, 0.5, 0.5, 0.018, 2.9, 9.0, 9.0, 0.008, 2.4, 8.0, 3.8, 0.08, 54, 13.0, 0.24, 0.0, 0.024,
    -0.022, 42, 10.5, 1, 6.8, 5.8, 1.5, 5.5, 4.4, 0.0, 0.0,
  ],
  // 4 dinosaur: heavy biped stride, tight pivot, rhythmic gait sway
  [
    13.0, 16.5, 13.0, 20.0, 0.4, 0.85, 0.015, 3.4, 11.0, 13.0, 0.008, 2.5, 11.5, 4.2, 0.14, 58, 12.5, 0.26, 0.04,
    0.01, 0.02, 48, 11.0, 0, 0, 0, 0, 0, 0, 1.3, 0.09,
  ],
  // 5 chicken: ultralight hyper-nimble biped, tightest turns, brisk flutter-strut
  [
    10.5, 13.5, 15.5, 24.0, 0.45, 0.9, 0.02, 4.3, 16.0, 19.0, 0.005, 3.6, 14.0, 4.8, 0.1, 68, 13.5, 0.22, 0.08,
    0.018, 0.016, 65, 13.0, 0, 0, 0, 0, 0, 0, 2.4, 0.11,
  ],
  // 6 ice cream truck: tall soft-sprung van, pronounced outward roll & brake dive
  [
    11.5, 14.5, 8.5, 15.0, 0.45, 0.7, 0.024, 2.5, 7.5, 8.5, 0.012, 0.0, 8.8, 2.8, 0.24, 38, 9.8, 0.34, 0.0, -0.028,
    0.03, 30, 8.2, 0, 0, 0, 0, 0, 0, 0.0, 0.0,
  ],
  // 7 sphere: rolling omni-ball, high momentum, elastic bounce, sweeping drift arcs
  [
    15.0, 18.5, 12.5, 15.0, 0.75, 0.28, 0.012, 3.3, 11.0, 11.0, 0.008, 2.6, 6.5, 3.4, 0.1, 62, 10.5, 0.24, 0.36,
    0.02, -0.018, 50, 10.2, 0, 0, 0, 0, 0, 0, 0.0, 0.0,
  ],
  // 8 school bus: long heavy chassis, weighted turn-in, strong roll, fits 24m court
  [
    12.0, 15.0, 7.8, 14.5, 0.42, 0.72, 0.022, 2.25, 6.8, 7.5, 0.012, 0.0, 9.2, 2.9, 0.25, 42, 11.2, 0.32, 0.0,
    -0.024, 0.026, 32, 9.0, 0, 0, 0, 0, 0, 0, 0.0, 0.0,
  ],
  // 9 jet chair: sporty thruster flight, rapid climb & crisp airborne banking
  [
    16.5, 21.0, 15.0, 21.0, 0.55, 0.42, 0.015, 3.5, 13.0, 14.0, 0.008, 3.1, 9.0, 4.4, 0.08, 66, 14.0, 0.22, 0.0,
    0.028, -0.026, 56, 12.2, 1, 8.6, 6.8, 1.9, 8.0, 5.4, 0.0, 0.0,
  ],
  // 10 zombie mount: slow relentless loping gait with asymmetric lurch
  [
    9.5, 12.5, 10.0, 18.0, 0.42, 0.95, 0.018, 3.2, 9.5, 11.0, 0.006, 2.2, 11.0, 3.6, 0.16, 44, 11.8, 0.28, 0.02,
    0.008, 0.024, 36, 9.4, 0, 0, 0, 0, 0, 0, 1.1, 0.14,
  ],
  // 11 flying couch: plush floaty lounge flyer, soft cushioned suspension & wide banks
  [
    13.5, 17.0, 9.5, 13.5, 0.5, 0.45, 0.02, 2.5, 7.2, 7.5, 0.008, 1.9, 7.2, 3.2, 0.1, 36, 9.5, 0.34, 0.08, 0.022,
    -0.02, 28, 8.4, 1, 5.4, 4.8, 1.1, 4.0, 3.4, 0.0, 0.0,
  ],
];

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);

function wrapYaw(a) {
  a = fin(a, Math.PI);
  while (a > Math.PI) a -= TAU;
  while (a < -Math.PI) a += TAU;
  return a;
}

function specIndex(index) {
  return Number.isFinite(index) ? clamp(Math.trunc(index), 0, SPECS.length - 1) : 0;
}

function sampleGround(ground, x, z, y) {
  if (typeof ground !== 'function') return 0;
  const h = ground(x, z, y);
  return Number.isFinite(h) ? h : 0;
}

// Create JSON-serializable initial vehicle state facing -z at (0, 0, 4).
export function motor(index) {
  const type = specIndex(index);
  return {
    type,
    x: 0,
    y: 0,
    z: 4,
    yaw: Math.PI,
    vx: 0,
    vy: 0,
    vz: 0,
    roll: 0,
    pitch: 0,
    yawRate: 0,
    vRoll: 0,
    vPitch: 0,
    steerAngle: 0,
    throttle: 0,
    boostFrac: 0,
    hoverPower: 0,
    susp: 0,
    compression: 0,
    slip: 0,
    speed: 0,
    wheelSpin: 0,
    gait: 0,
    airTime: 0,
    grounded: true,
  };
}

// Advance mutable vehicle state by dt seconds (0..0.1) over ground(x, z, y).
export function drive(state, index, input, dt, ground) {
  if (!state || typeof state !== 'object') return state;
  const id = specIndex(index ?? state.type);
  const s = SPECS[id];
  const [
    topSpeed,
    boostSpeed,
    accel,
    brakeDecel,
    revFrac,
    rollDrag,
    aero,
    maxYaw,
    steerRate,
    yawAccel,
    hsSteer,
    pivotYaw,
    grip,
    maxLatG,
    scrub,
    suspK,
    suspC,
    maxComp,
    bounce,
    bankGain,
    pitchGain,
    attK,
    attC,
    fly,
    climb,
    descend,
    idleSink,
    vResp,
    airGrip,
    gaitFreq,
    gaitAmp,
  ] = s;

  // Read and sanitize state fields so stripped or deserialized objects never yield NaN.
  let x = fin(state.x, 0);
  let y = fin(state.y, 0);
  let z = fin(state.z, 4);
  let yaw = wrapYaw(state.yaw);
  let vx = fin(state.vx, 0);
  let vy = fin(state.vy, 0);
  let vz = fin(state.vz, 0);
  let roll = clamp(fin(state.roll, 0), -0.65, 0.65);
  let pitch = clamp(fin(state.pitch, 0), -0.65, 0.65);
  let yawRate = fin(state.yawRate, 0);
  let vRoll = fin(state.vRoll, 0);
  let vPitch = fin(state.vPitch, 0);
  let steerAngle = clamp(fin(state.steerAngle, 0), -1, 1);
  let throttle = clamp(fin(state.throttle, 0), -1, 1);
  let boostFrac = clamp(fin(state.boostFrac, 0), 0, 1);
  let hoverPower = clamp(fin(state.hoverPower, 0), 0, 1);
  let susp = clamp(fin(state.susp, 0), -maxComp, G / suspK);
  let compression = clamp(fin(state.compression, 0), -0.5, 1);
  let slip = clamp(fin(state.slip, 0), 0, 1);
  let wheelSpin = fin(state.wheelSpin, 0);
  let gait = fin(state.gait, 0);
  let airTime = Math.max(0, fin(state.airTime, 0));
  let grounded = state.grounded !== false;

  const totalDt = clamp(fin(dt, 0), 0, 0.1);
  if (totalDt <= 0) {
    state.type = id;
    state.x = x;
    state.y = y;
    state.z = z;
    state.yaw = yaw;
    state.vx = vx;
    state.vy = vy;
    state.vz = vz;
    state.roll = roll;
    state.pitch = pitch;
    state.speed = Math.hypot(vx, vz);
    state.grounded = grounded;
    return state;
  }

  const inp = input && typeof input === 'object' ? input : {};
  const gas = clamp(fin(Number(inp.gas), 0), -1, 1);
  const steer = clamp(fin(Number(inp.steer), 0), -1, 1);
  const boost = Boolean(inp.boost);
  const up = Boolean(inp.up);
  const brake = Boolean(inp.brake);
  const effGas = Math.abs(gas) > 1e-4 ? gas : boost ? 1 : 0;
  const noInput = Math.abs(gas) < 1e-4 && Math.abs(steer) < 1e-4 && !boost && !up && !brake;

  // Estimate local terrain slope once per step while grounded, ignoring deck drop-offs.
  let slopePitch = 0;
  let slopeRoll = 0;
  if (grounded) {
    const fx0 = Math.sin(yaw);
    const fz0 = Math.cos(yaw);
    const rx0 = -fz0;
    const rz0 = fx0;
    const qy0 = y + Math.max(0.22, -susp + 0.12);
    const gy0 = sampleGround(ground, x, z, qy0);
    const eps = 0.65;
    let gF = sampleGround(ground, x + fx0 * eps, z + fz0 * eps, gy0 + 0.35);
    let gB = sampleGround(ground, x - fx0 * eps, z - fz0 * eps, gy0 + 0.35);
    let gR = sampleGround(ground, x + rx0 * eps, z + rz0 * eps, gy0 + 0.35);
    let gL = sampleGround(ground, x - rx0 * eps, z - rz0 * eps, gy0 + 0.35);
    if (Math.abs(gF - gy0) > 0.75) gF = gy0;
    if (Math.abs(gB - gy0) > 0.75) gB = gy0;
    if (Math.abs(gR - gy0) > 0.75) gR = gy0;
    if (Math.abs(gL - gy0) > 0.75) gL = gy0;
    slopePitch = clamp(Math.atan2(gF - gB, 2 * eps), -0.52, 0.52);
    slopeRoll = clamp(Math.atan2(gR - gL, 2 * eps), -0.52, 0.52);
  }

  const sag = G / suspK;
  const steps = Math.max(1, Math.ceil(totalDt / MAX_SUBSTEP));
  const h = totalDt / steps;

  for (let step = 0; step < steps; step++) {
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    const rx = -fz; // +right when yaw=PI is (+1, 0, 0)
    const rz = fx;

    let vf = vx * fx + vz * fz;
    let vr = vx * rx + vz * rz;
    const hSpeed = Math.hypot(vx, vz);

    // Smooth driver controls.
    const sRate = Math.abs(steer) < 1e-4 ? steerRate * 1.35 : steerRate;
    steerAngle += (steer - steerAngle) * clamp(sRate * h, 0, 1);
    throttle += (effGas - throttle) * clamp(12 * h, 0, 1);
    boostFrac += ((boost ? 1 : 0) - boostFrac) * clamp(8 * h, 0, 1);
    if (fly) {
      const hoverTarget = up || !grounded ? 1 : 0;
      hoverPower += (hoverTarget - hoverPower) * clamp(6 * h, 0, 1);
    }

    // Query deck-aware ground height using contact reference so compression won't drop through decks.
    const qy = y + (grounded ? Math.max(0.22, -susp + 0.12) : 0.08);
    const gy = sampleGround(ground, x, z, qy);
    const dh = gy - y;

    // Hold completely parked when idle on ground.
    const parked = noInput && grounded && hSpeed < 0.05 && Math.abs(vy) < 0.03 && Math.abs(dh) < 0.01;
    if (parked) {
      vx = 0;
      vz = 0;
      vy = 0;
      y = gy;
      yawRate = 0;
      susp = 0;
      compression = 0;
      slip = 0;
      airTime = 0;
      vRoll += (attK * (slopeRoll - roll) - attC * vRoll) * h;
      vPitch += (attK * (slopePitch - pitch) - attC * vPitch) * h;
      roll = clamp(roll + vRoll * h, -0.65, 0.65);
      pitch = clamp(pitch + vPitch * h, -0.65, 0.65);
      if (Math.abs(roll - slopeRoll) < 1e-4 && Math.abs(vRoll) < 1e-4) {
        roll = slopeRoll;
        vRoll = 0;
      }
      if (Math.abs(pitch - slopePitch) < 1e-4 && Math.abs(vPitch) < 1e-4) {
        pitch = slopePitch;
        vPitch = 0;
      }
      continue;
    }

    // Steering & yaw dynamics: +steer turns right (-yaw when moving forward).
    let targetYaw = 0;
    if (fly || pivotYaw > 0) {
      const dir = !fly && pivotYaw === 0 && vf < -0.05 ? -1 : 1;
      const baseYaw = hSpeed < 1.2 && pivotYaw > 0 ? pivotYaw : maxYaw;
      targetYaw = (-steerAngle * dir * baseYaw) / (1 + hsSteer * hSpeed);
    } else if (grounded) {
      const dir = vf >= -0.05 ? 1 : -1;
      const speedAuthority = clamp(Math.abs(vf) / 1.8, 0, 1);
      targetYaw = (-steerAngle * dir * maxYaw * speedAuthority) / (1 + hsSteer * Math.abs(vf));
    } else {
      targetYaw = -steerAngle * maxYaw * 0.12;
    }
    const yResp = grounded || fly ? yawAccel : 2.0;
    yawRate += (targetYaw - yawRate) * clamp(yResp * h, 0, 1);
    yaw = wrapYaw(yaw + yawRate * h);

    // Reproject velocity into updated heading so lateral tire slip emerges physically.
    const nfx = Math.sin(yaw);
    const nfz = Math.cos(yaw);
    const nrx = -nfz;
    const nrz = nfx;
    vf = vx * nfx + vz * nfz;
    vr = vx * nrx + vz * nrz;

    const maxV = topSpeed + (boostSpeed - topSpeed) * boostFrac;
    const prevVf = vf;
    let aLat = 0;

    if (grounded) {
      const slopeForceF = -G * Math.sin(slopePitch);
      const slopeForceR = -G * Math.sin(slopeRoll);
      let aFwd = slopeForceF;

      if (brake) {
        if (Math.abs(vf) <= brakeDecel * h) vf = 0;
        else aFwd -= Math.sign(vf) * brakeDecel;
      } else if (Math.abs(effGas) > 1e-4) {
        const targetV = effGas * (effGas > 0 ? maxV : maxV * revFrac);
        if (effGas * vf < -0.15) {
          aFwd += Math.sign(effGas) * brakeDecel;
        } else {
          const cap = Math.abs(targetV);
          const ratio = Math.abs(vf) / Math.max(0.25, cap);
          if (ratio < 1) {
            const boostMult = 1 + boostFrac * 0.42;
            aFwd += Math.sign(effGas) * accel * boostMult * (0.28 + 0.72 * (1 - ratio));
          } else {
            aFwd -= Math.sign(vf) * (aero * vf * vf + 3.2 * (Math.abs(vf) - cap));
          }
        }
      } else {
        const drag = rollDrag + aero * vf * vf;
        if (Math.abs(vf) <= drag * h && Math.abs(slopeForceF) < rollDrag * 1.4) {
          vf = 0;
          aFwd = 0;
        } else {
          aFwd -= Math.sign(vf) * drag;
        }
      }

      // Smoothly saturated lateral tire friction for grip + progressive drift slip.
      const latCap = maxLatG * G * (brake ? 0.72 : 1) * (boost ? 0.92 : 1);
      const wantLat = -vr * grip;
      const tireLat = latCap * Math.tanh(wantLat / Math.max(1, latCap));
      aLat = tireLat + slopeForceR;

      // Cornering scrub from lateral slip angle.
      if (Math.abs(vf) > 0.2) {
        aFwd -= Math.sign(vf) * Math.min(8, Math.abs(vr) * scrub * 2.2);
      }

      vf += aFwd * h;
      vr += aLat * h;
      if (Math.abs(vr) < 0.02 && Math.abs(steerAngle) < 0.02 && Math.abs(slopeRoll) < 0.02) vr = 0;
      slip = clamp(Math.abs(vr) / Math.max(1.8, Math.hypot(vf, vr) * 0.42 + 1.4), 0, 1);
    } else if (fly) {
      // Airborne flight thrust, aerodynamic braking, and banked lateral tracking.
      let aFwd = 0;
      if (brake) {
        const airBrake = brakeDecel * 0.95;
        if (Math.abs(vf) <= airBrake * h) vf = 0;
        else aFwd -= Math.sign(vf) * airBrake;
        if (Math.abs(vr) <= airBrake * h) vr = 0;
        else aLat = -Math.sign(vr) * airBrake;
      } else {
        if (Math.abs(effGas) > 1e-4) {
          const targetV = effGas * (effGas > 0 ? maxV : maxV * revFrac);
          const cap = Math.abs(targetV);
          const ratio = Math.abs(vf) / Math.max(0.25, cap);
          if (effGas * vf < -0.2) aFwd += Math.sign(effGas) * brakeDecel * 0.8;
          else if (ratio < 1)
            aFwd += Math.sign(effGas) * accel * (1 + boostFrac * 0.35) * (0.3 + 0.7 * (1 - ratio));
          else aFwd -= Math.sign(vf) * (aero * vf * vf + 2.5 * (Math.abs(vf) - cap));
        } else {
          aFwd -= vf * 0.9 + Math.sign(vf) * aero * vf * vf;
        }
        aLat = -vr * airGrip;
      }
      vf += aFwd * h;
      vr += aLat * h;
      slip = 0;
    } else {
      // Ballistic air drag for non-flying vehicles off jumps or decks.
      vf -= vf * 0.14 * h;
      vr -= vr * 0.18 * h;
      slip = 0;
    }

    // Enforce global speed ceiling cleanly.
    const spd = Math.hypot(vf, vr);
    const hardCap = boostSpeed + 0.5;
    if (spd > hardCap) {
      const k = hardCap / spd;
      vf *= k;
      vr *= k;
    }

    vx = vf * nfx + vr * nrx;
    vz = vf * nfz + vr * nrz;
    x += vx * h;
    z += vz * h;

    // Vertical dynamics: suspension contact, gravity, and flight altitude control.
    const prevY = y;
    const liftOff = fly && up && !brake;
    if (grounded) {
      if (liftOff) {
        const ceiling = gy > MAX_ALT ? gy : MAX_ALT;
        const head = clamp((ceiling - y) / 1.8, 0, 1);
        const climbA = climb * (1 + boostFrac * 0.25) * vResp * 0.5 * head;
        vy += (suspK * Math.max(0, dh) - suspC * vy + climbA) * h;
        y += vy * h;
        if (y > gy + 0.02 && vy > 0.05) {
          grounded = false;
          susp = 0;
          compression = 0;
        }
      } else {
        const aSusp = suspK * dh - suspC * vy;
        vy += aSusp * h;
        y += vy * h;
      }
    } else if (fly) {
      const ceiling = gy > MAX_ALT ? gy : MAX_ALT;
      const head = clamp((ceiling - y) / 1.8, 0, 1);
      let targetVy;
      if (up) targetVy = climb * (1 + boostFrac * 0.25) * head;
      else if (brake) targetVy = -descend;
      else if (Math.abs(effGas) > 0.05 || boost) targetVy = -0.12;
      else targetVy = -idleSink;
      vy += (targetVy - vy) * clamp(vResp * h, 0, 1);
      y += vy * h;
      if (y > ceiling) {
        y = ceiling;
        if (vy > 0) vy = 0;
      }
    } else {
      vy -= G * h;
      y += vy * h;
    }

    // Re-evaluate ground after horizontal & vertical move to catch deck landings cleanly.
    const qyPost = Math.max(prevY, y) + (grounded ? Math.max(0.22, -susp + 0.12) : 0.08);
    const gyPost = sampleGround(ground, x, z, qyPost);
    const dhPost = gyPost - y;

    if (dhPost >= 0 && (!liftOff || vy <= 0)) {
      grounded = true;
      airTime = 0;
      if (y < gyPost - maxComp) {
        y = gyPost - maxComp;
        if (vy < 0) vy = Math.abs(vy) > 1.6 ? -vy * bounce : 0;
      }
      susp = y - gyPost;
      compression = clamp(-susp / maxComp, 0, 1);
    } else if (grounded && dhPost > -sag && !liftOff) {
      susp = y - gyPost;
      compression = clamp(-susp / maxComp, -0.5, 1);
      if (Math.abs(dhPost) < 0.001 && Math.abs(vy) < 0.015) {
        y = gyPost;
        vy = 0;
        susp = 0;
        compression = 0;
      }
    } else {
      grounded = false;
      airTime += h;
      susp = 0;
      compression = 0;
    }

    // Inertial roll & pitch (centripetal banking/lean, longitudinal squat/dive, terrain & gait).
    const aFwdObs = clamp((vf - prevVf) / h, -30, 30);
    const aCent = clamp(vf * -yawRate, -45, 45);
    const moveFrac = clamp(Math.hypot(vx, vz) / Math.max(1, topSpeed), 0, 1);

    let gaitRoll = 0;
    let gaitPitch = 0;
    if (gaitFreq > 0 && grounded && moveFrac > 0.02) {
      gait = (gait + Math.hypot(vx, vz) * gaitFreq * h) % (TAU * 4);
      const lurch = id === 10 ? 0.45 * Math.sin(gait * 0.5) : 0;
      gaitRoll = (Math.sin(gait) + lurch) * gaitAmp * moveFrac;
      gaitPitch = Math.cos(gait * 2) * gaitAmp * 0.65 * moveFrac;
    }

    const baseRoll = grounded ? slopeRoll : 0;
    const basePitch = grounded ? slopePitch : fly ? 0 : clamp(-vy * 0.02, -0.32, 0.32);
    const flyBankExtra = fly && !grounded ? -steerAngle * 0.14 : 0;
    const flyPitchExtra = fly && !grounded ? clamp(throttle * -0.18 + (brake ? 0.14 : 0), -0.32, 0.25) : 0;

    const targetRoll = clamp(baseRoll + aCent * bankGain + flyBankExtra + gaitRoll, -0.58, 0.58);
    const targetPitch = clamp(basePitch + aFwdObs * pitchGain + flyPitchExtra + gaitPitch, -0.52, 0.52);

    vRoll += (attK * (targetRoll - roll) - attC * vRoll) * h;
    vPitch += (attK * (targetPitch - pitch) - attC * vPitch) * h;
    roll = clamp(roll + vRoll * h, -0.65, 0.65);
    pitch = clamp(pitch + vPitch * h, -0.65, 0.65);

    // Wheel/rotor animation phase.
    const spinRate = fly ? 6 + hoverPower * 18 : vf * 2.2;
    wheelSpin = (wheelSpin + spinRate * h) % (TAU * 64);
  }

  // Write sanitized finite fields back onto mutable state.
  state.type = id;
  state.x = fin(x, 0);
  state.y = fin(y, 0);
  state.z = fin(z, 4);
  state.yaw = wrapYaw(yaw);
  state.vx = fin(vx, 0);
  state.vy = fin(vy, 0);
  state.vz = fin(vz, 0);
  state.roll = fin(roll, 0);
  state.pitch = fin(pitch, 0);
  state.yawRate = fin(yawRate, 0);
  state.vRoll = fin(vRoll, 0);
  state.vPitch = fin(vPitch, 0);
  state.steerAngle = fin(steerAngle, 0);
  state.throttle = fin(throttle, 0);
  state.boostFrac = fin(boostFrac, 0);
  state.hoverPower = fin(hoverPower, 0);
  state.susp = fin(susp, 0);
  state.compression = fin(compression, 0);
  state.slip = fin(slip, 0);
  state.speed = fin(Math.hypot(vx, vz), 0);
  state.wheelSpin = fin(wheelSpin, 0);
  state.gait = fin(gait, 0);
  state.airTime = fin(airTime, 0);
  state.grounded = Boolean(grounded);
  return state;
}
