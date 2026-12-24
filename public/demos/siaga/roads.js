// OSM export at zoom 16, in local world pixels. All pins snap to connected streets.
export const geometry = {
  length: (a, b) => Math.hypot(b.x - a.x, b.y - a.y),
  mix: (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }),
  paths: (d) =>
    d
      .split("M")
      .slice(1)
      .map((s) =>
        s
          .replace(/Z/g, "")
          .split("L")
          .map((p) => {
            const [x, y] = p.split(" ").map(Number);
            return { x, y };
          }),
      ),
  coords: (p) => {
    const u = 360 / 2 ** 24;
    const lat = 1.4291178 - (p.y - 1048.5) * u * Math.cos((1.4291178 * Math.PI) / 180);
    const lng = 124.98275 + (p.x - 2029.4) * u;
    return lat.toFixed(5) + "° N, " + lng.toFixed(5) + "° E";
  },
};
export function streetNetwork(lines) {
  const { length, mix, paths } = geometry;
  const nodes = new Map(),
    edges = [];
  function node({ x, y }) {
    const key = x + "," + y;
    if (!nodes.has(key)) nodes.set(key, { x, y, to: [], cost: Infinity });
    return nodes.get(key);
  }
  for (const line of lines.flatMap(paths)) {
    const points = line.map(node);
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i],
        d = length(a, b);
      if (!d) continue;
      a.to.push(b);
      b.to.push(a);
      edges.push([a, b, d]);
    }
  }
  const home = node({ x: 2029.4, y: 1048.5 });
  // Compute a shortest-path tree once for the simulated service post.
  function trace(origin) {
    for (const p of nodes.values()) {
      p.cost = Infinity;
      p.parent = null;
    }
    origin.cost = 0;
    const queue = [origin];
    while (queue.length) {
      queue.sort((a, b) => b.cost - a.cost);
      const p = queue.pop();
      for (const q of p.to) {
        const cost = p.cost + length(p, q);
        if (cost >= q.cost) continue;
        q.cost = cost;
        q.parent = p;
        queue.push(q);
      }
    }
  }
  trace(home);
  const connected = edges.filter(([a]) => Number.isFinite(a.cost));
  const post = [...nodes.values()]
    .filter((n) => isFinite(n.cost))
    .sort((a, b) => length(a, { x: 1490, y: 1310 }) - length(b, { x: 1490, y: 1310 }))[0];
  trace(post);
  function snap(point) {
    let best,
      dist = Infinity;
    for (const [a, b, d] of connected) {
      const t = Math.max(0, Math.min(1, ((point.x - a.x) * (b.x - a.x) + (point.y - a.y) * (b.y - a.y)) / (d * d)));
      const p = mix(a, b, t),
        error = length(p, point);
      if (error >= dist) continue;
      const parent = a.cost + t * d < b.cost + (1 - t) * d ? a : b;
      const cost = parent.cost + length(parent, p);
      if (cost < 135 || cost > 1550) continue;
      best = { ...p, parent, cost };
      dist = error;
    }
    return best;
  }
  function route(target) {
    const steps = [];
    for (let p = target; p; p = p.parent) {
      if (!steps.length || length(steps.at(-1), p) > 0.01) steps.push(p);
    }
    steps.reverse();
    function at(t) {
      const d = Math.max(0, Math.min(1, t)) * target.cost;
      const i = steps.findIndex((p) => p.cost >= d);
      if (i < 1) return i === 0 ? post : target;
      const a = steps[i - 1],
        b = steps[i];
      return mix(a, b, (d - a.cost) / (b.cost - a.cost));
    }
    return { steps, at, meters: Math.round(target.cost * 2.388) };
  }
  return { home, post, snap, route };
}
