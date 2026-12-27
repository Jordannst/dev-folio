// Pick one landing per trio. If the last one wobbled, the next trio must open normally.
export function createLandingSequence(random = Math.random) {
  let slot = 0, wobblySlot = Math.floor(random() * 3);
  return {
    get wobble() { return slot === wobblySlot; },
    landed() {
      if (++slot < 3) return;
      slot = 0;
      wobblySlot = wobblySlot === 2 ? 1 + Math.floor(random() * 2) : Math.floor(random() * 3);
    },
  };
}

// Sample the available space on both sides of the last spot without retrying on narrow rails.
export function pickLandingX(width: number, petWidth: number, previousX: number, roll = Math.random()) {
  const end = Math.max(0, width - petWidth);
  const previous = Math.max(0, Math.min(previousX, end));
  const gap = Math.min(petWidth, end / 4);
  const left = Math.max(0, previous - gap), right = Math.min(end, previous + gap);
  const offset = roll * (left + end - right);
  return offset < left ? offset : right + (offset - left);
}

// The return is sampled in stage coordinates. The last part of the trip is a short
// descent onto the rail, even for a horizontal flight or a launch from far below it.
export function launchJetpack(x: number, lift: number, homeX: number, floor: number, screenHeight: number, petHeight: number, wobble = false) {
  const dx = homeX - x;
  const dip = Math.min(Math.max(0, screenHeight - floor + lift), petHeight * (lift < 0 ? .55 : .16));
  const ceiling = Math.max(0, floor - petHeight);
  const height = Math.min(ceiling, petHeight * .55);
  const arc = Math.max(0, Math.min(ceiling - Math.max(height, lift), Math.abs(dx) * .09, petHeight * .65));
  const sideways = Math.abs(dx) > Math.max(petHeight * .5, Math.abs(lift) * .38);
  const duration = Math.min(1550, 640 + Math.hypot(dx, lift));
  return { x, lift, homeX, dip, height, arc, sideways, duration, wobble, elapsed: 0 };
}

export type JetpackFlight = ReturnType<typeof launchJetpack>;

function smooth(t: number) {
  const p = Math.min(1, Math.max(0, t));
  return p * p * (3 - 2 * p);
}

// Atlas cells: startled, front (off / short / long flame), right (off / short / long flame).
export function sampleJetpack(trip: JetpackFlight, elapsed = trip.elapsed) {
  const { x, lift, homeX, dip, height, arc, sideways, duration } = trip;
  const dx = homeX - x;
  const panic = 190, ignition = 110;
  const flying = elapsed - panic - ignition;
  // Stretch just the last hover, preserving the takeoff, cruise and final descent.
  const extra = 480;
  const recovery = trip.wobble ? Math.max(0, Math.min(1, (flying - duration * .8) / (duration * .11 + extra))) : 0;
  const t = (flying - extra * recovery) / duration;
  if (t >= 1) return null;
  const side = sideways && t < .68;
  const mirror = side && dx < 0;
  const base = side ? 4 : 1;
  if (t < 0) {
    const startled = elapsed < panic;
    const fall = Math.min(1, elapsed / (panic + ignition * .6));
    const tilt = startled ? Math.sin(elapsed / panic * Math.PI * 2) * 8 : 0;
    const flame = elapsed > panic + ignition / 2 ? 1 : 0;
    return { x, lift: lift - dip * fall ** 2, tilt, mirror: !startled && mirror,
      phase: startled ? "panic" : "equip", cell: startled ? 0 : base + flame, flame };
  }

  // Launch upward before banking into the turn. Counter-lean to brake, then cut thrust and drop.
  const bank = Math.atan2(dx, Math.max(1, -lift)) * 24;
  const lean = smooth(t / .18) * (1 - smooth((t - .49) / .19));
  const brake = smooth((t - .68) / .09) * (1 - smooth((t - .77) / .14));
  const rise = smooth(t / .78), descend = Math.max(0, (t - .82) / .18);
  const pulse = Math.floor(t * duration / 65) % 2;
  let flame = t > .9 ? 0 : t > .8 ? 1 : t < .12 || t > .68 ? 2 : 2 - pulse;
  let phase = t < .68 ? "boost" : "brake";
  let sway = 0, dipBack = 0;
  if (recovery > 0 && recovery < 1) {
    // A lurch, a smaller correction in the other direction and a last small rock.
    sway = (dx < 0 ? -1 : 1) * Math.sin(recovery * Math.PI * 3) * (1 - recovery) * smooth(recovery / .12);
    dipBack = Math.sin(recovery * Math.PI) ** 2 * height * .24;
    phase = "wobble";
    flame = Math.abs(sway) > .32 ? 2 : 1;
  }
  return {
    x: x + dx * smooth((t - .06) / .82) + sway * height * .4,
    lift: (lift - dip) * (1 - rise) + height * (rise - descend ** 2) + arc * Math.sin(rise * Math.PI) - dipBack,
    tilt: bank * (lean - .3 * brake) + sway * 21, mirror, phase, cell: base + flame, flame,
  };
}
