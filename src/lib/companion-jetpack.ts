// The return is sampled in stage coordinates. The last part of the trip is a short
// descent onto the rail, even for a horizontal flight or a launch from far below it.
export function launchJetpack(x: number, lift: number, homeX: number, floor: number, screenHeight: number, petHeight: number) {
  const dx = homeX - x;
  const dip = Math.min(Math.max(0, screenHeight - floor + lift), petHeight * (lift < 0 ? .55 : .16));
  const height = Math.max(0, Math.min(floor - petHeight, petHeight * .55));
  const sideways = Math.abs(dx) > Math.max(petHeight * .5, Math.abs(lift) * .38);
  const duration = Math.min(1550, 640 + Math.hypot(dx, lift));
  return { x, lift, homeX, dip, height, sideways, duration, elapsed: 0 };
}

export type JetpackFlight = ReturnType<typeof launchJetpack>;

function smooth(t: number) {
  const p = Math.min(1, Math.max(0, t));
  return p * p * (3 - 2 * p);
}

// Atlas cells: startled, front (off / short / long flame), right (off / short / long flame).
export function sampleJetpack(trip: JetpackFlight) {
  const { x, lift, homeX, dip, height, sideways, duration, elapsed } = trip;
  const dx = homeX - x;
  const panic = 190, ignition = 110;
  const t = (elapsed - panic - ignition) / duration;
  if (t >= 1) return null;
  const side = sideways && t < .78;
  const mirror = side && dx < 0;
  const base = side ? 4 : 1;
  if (t < 0) {
    const startled = elapsed < panic;
    const fall = Math.min(1, elapsed / (panic + ignition * .5));
    return { x, lift: lift - dip * fall ** 2, tilt: 0, mirror: !startled && mirror,
      phase: startled ? "panic" : "equip", cell: startled ? 0 : base };
  }

  const bank = Math.atan2(dx, Math.max(1, -lift)) * 24;
  const tilt = bank * smooth(t / .2) * (1 - smooth((t - .56) / .22));
  const rise = smooth(t / .82), descend = smooth((t - .82) / .18);
  const flame = t > .9 ? 0 : t > .78 ? 1 : 2 - Math.floor(t * duration / 75) % 2;
  return {
    x: x + dx * smooth(t / .94),
    lift: (lift - dip) * (1 - rise) + height * (rise - descend),
    tilt, mirror, phase: t < .78 ? "boost" : "brake", cell: base + flame,
  };
}
