import { geometry } from "./roads.js";
import { streets } from "./streets.js";

// A static, shaded basemap. Only the camera and the live route move at frame rate.
export function paintCity(canvas) {
  const ctx = canvas.getContext("2d", { alpha: false });
  const { paths, length } = geometry;
  let seed = 37;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function fill(path, color) {
    ctx.fillStyle = color;
    ctx.fill(path);
  }
  function stroke(path, color, w) {
    ctx.lineWidth = w;
    ctx.strokeStyle = color;
    ctx.stroke(path);
  }
  function haze(x, y, r, color) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "transparent");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  ctx.fillStyle = "#0b2135";
  ctx.fillRect(0, 0, 3600, 2400);
  // Woodland, terrain and pools of ambient light. Elevations and lighting are illustrative.
  for (let i = 0; i < 720; i++) {
    haze(random() * 3600, random() * 2400, 50 + random() * 240, random() < 0.54 ? "#123c46ae" : "#020c21aa");
  }
  ctx.fillStyle = "#0b202ca8";
  for (let i = 0; i < 60000; i++) {
    const x = random() * 3600,
      y = random() * 2400,
      r = random() * 6 + 1;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = random() > 0.52 ? "#3e796121" : "#000b221f";
    ctx.fill();
  }
  fill(new Path2D(streets.parks), "#134341");
  const river = new Path2D(streets.water);
  stroke(river, "#3f7895", 11);
  stroke(river, "#125077", 9);
  const roads = streets.roads.map((d) => new Path2D(d));
  ctx.lineJoin = ctx.lineCap = "round";
  roads.forEach((line, i) => {
    stroke(line, "#132742", [23, 38, 54, 80][i]);
    stroke(line, "#173048", [15, 30, 43, 56][i]);
  });
  const roofs = geometry.paths(streets.roofs).filter((p) => p.length > 2);
  roofs.sort((a, b) => a[0].y - b[0].y);
  for (const poly of roofs) {
    const { x, y } = poly[0];
    if (x < 0 || x > 3600 || y < 0 || y > 2400) continue;
    let h = 3 + Math.floor(random() * 8);
    if (length(poly[0], poly[1]) > 18) h += random() * 12;
    const top = new Path2D();
    top.moveTo(x, y);
    for (const p of poly) top.lineTo(p.x, p.y);
    top.closePath();
    ctx.save();
    ctx.translate(3, h * 0.55);
    fill(top, "#030916b0");
    ctx.restore();
    for (let j = 1; j < poly.length; j++) {
      const a = poly[j - 1],
        b = poly[j];
      const side = new Path2D();
      side.moveTo(a.x, a.y);
      side.lineTo(b.x, b.y);
      side.lineTo(b.x, b.y - h);
      side.lineTo(a.x, a.y - h);
      side.closePath();
      fill(side, b.x > a.x ? "#0c1b2e" : "#11283c");
      if (random() < 0.26 && h > 5) {
        ctx.fillStyle = random() < 0.65 ? "#ffc581a8" : "#8fd5fa92";
        for (let k = 0; k < 2; k++)
          ctx.fillRect(
            a.x + (b.x - a.x) * (0.23 + k * 0.28),
            a.y + (b.y - a.y) * (0.23 + k * 0.28) - h * 0.6,
            1.6,
            1.7,
          );
      }
    }
    ctx.save();
    ctx.translate(0, -h);
    fill(top, ["#24435d", "#223e56", "#19384f", "#294962", "#203c54", "#1a3046", "#28465a"][Math.floor(random() * 7)]);
    stroke(top, "#6088a351", 0.85);
    ctx.restore();
  }
  ctx.setLineDash([3, 5]);
  stroke(new Path2D(streets.foot), "#4e708490", 1);
  ctx.setLineDash([]);
  roads.forEach((line, i) => {
    const width = [4, 8, 11, 16][i];
    stroke(line, "#071625", width + 4);
    stroke(line, ["#31516b", "#40607d", "#698aa0", "#aa916c"][i], width + 1.4);
    stroke(line, ["#24455f", "#284966", "#395a75", "#514e55"][i], width - 1.3);
    if (i > 1) {
      ctx.setLineDash([9, 9]);
      stroke(line, i === 3 ? "#ffdc9c9c" : "#9accf28c", 1.1);
      ctx.setLineDash([]);
    }
  });
  // Street lamps are aligned to the exported road centerlines.
  const warm = lamp("255,169,62"),
    ice = lamp("116,209,255");
  function lamp(rgb) {
    const c = document.createElement("canvas");
    c.width = c.height = 72;
    const p = c.getContext("2d"),
      g = p.createRadialGradient(36, 36, 0, 36, 36, 36);
    for (const [r, a] of [
      [0, 1],
      [0.06, 0.69],
      [0.2, 0.23],
      [0.5, 0.081],
      [1, 0],
    ])
      g.addColorStop(r, "rgba(" + rgb + "," + a + ")");
    p.fillStyle = g;
    p.fillRect(0, 0, 72, 72);
    return c;
  }
  ctx.globalCompositeOperation = "lighter";
  streets.roads.forEach((d, i) => {
    for (const points of paths(d)) {
      let gap = random() * 22;
      const tint = i === 3 || random() < 0.46 ? warm : ice;
      for (let j = 1; j < points.length; j++) {
        const a = points[j - 1],
          b = points[j],
          l = length(a, b);
        if (l < 0.1) continue;
        const dx = (b.x - a.x) / l,
          dy = (b.y - a.y) / l;
        for (; gap < l; gap += i > 1 ? 30 : 23 + random() * 16) {
          const off = [3, 5, 6.5, 9][i] * (random() < 0.5 ? -1 : 1);
          const x = a.x + gap * dx + dy * off,
            y = a.y + gap * dy - dx * off;
          const r = i === 3 ? 32 : i === 2 ? 21 : random() * 14 + 10;
          ctx.globalAlpha = i > 1 ? 0.82 : 0.32 + random() * 0.4;
          ctx.drawImage(tint, x - r, y - r, r * 2, r * 2);
          ctx.fillStyle = tint === warm ? "#ffdfa4" : "#c4ecff";
          ctx.fillRect(x - 1, y - 1, 2, 2);
        }
        gap -= l;
      }
    }
  });
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  function streetName(t, x, y, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "600 13px Inter, sans-serif";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#0c2039";
    ctx.strokeText(t, 0, 0);
    ctx.fillStyle = "#c4dded";
    ctx.fillText(t, 0, 0);
    ctx.restore();
  }
  streetName("Jl. Raya Manado–Bitung", 1611, 1058, 0.79);
  streetName("Jl. Raya Manado–Bitung", 2235, 1690, 0.77);
  streetName("Jl. Susilo Bambang Yudhoyono", 1960, 693, 0.68);
  streetName("Jl. Susilo Bambang Yudhoyono", 2366, 991, 0.45);
}
