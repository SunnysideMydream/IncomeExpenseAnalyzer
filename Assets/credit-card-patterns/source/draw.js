/* Drawing coordinates are 500 × 316 for landscape and 316 × 500 for portrait. */
const patterns = new Map();
let ctx;
let width;
let height;

function pattern(id, paint, layout = {}) {
  if (patterns.has(id)) throw Error("Duplicate pattern " + id);
  patterns.set(id, { paint, layout });
}

function renderPattern(id) {
  const design = patterns.get(id);
  if (!design) throw Error("Missing artwork for " + id);
  const portrait = Boolean(design.layout.portrait);
  width = portrait ? 316 : 500;
  height = portrait ? 500 : 316;
  const canvas = document.createElement("canvas");
  canvas.width = width * 2;
  canvas.height = height * 2;
  ctx = canvas.getContext("2d", { alpha: false });
  ctx.scale(2, 2);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  design.paint();
  return {
    width: canvas.width,
    height: canvas.height,
    bitmap: canvas.toDataURL("image/webp", 0.94).split(",")[1],
    layout: {
      chip: portrait ? [36, 79] : [17, 44],
      owner: portrait ? [8, 67] : [6, 87],
      network: "visa",
      ink: "#F6F5F6",
      ...design.layout,
      portrait,
    },
  };
}

function ramp(gradient, stops) {
  stops.forEach(([at, color]) => gradient.addColorStop(at, color));
  return gradient;
}
function linear(x, y, toX, toY, stops) {
  return ramp(ctx.createLinearGradient(x, y, toX, toY), stops);
}
function radial(x, y, radius, stops) {
  return ramp(ctx.createRadialGradient(x, y, 0, x, y, radius), stops);
}
function rect(x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}
function field(fill) {
  rect(0, 0, width, height, fill);
}
function path(data, fill, stroke, lineWidth = 1) {
  const shape = new Path2D(data);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill(shape);
  }
  if (stroke) {
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = stroke;
    ctx.stroke(shape);
  }
  return shape;
}
function clipped(data, inside) {
  ctx.save();
  ctx.clip(new Path2D(data));
  inside();
  ctx.restore();
}
function oval(x, y, rx, ry, fill, stroke, lineWidth = 1, angle = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}
function textLabel(
  value,
  x,
  y,
  {
    size = 20,
    fill = "#fff",
    weight = 500,
    family = "Arial",
    align = "left",
    track = 0,
    italic = false,
  } = {},
) {
  ctx.font = `${italic ? "italic " : ""}${weight} ${size}px "${family}", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.letterSpacing = track + "px";
  ctx.fillStyle = fill;
  ctx.fillText(value, x, y);
}
function strokePoints(points, color, lineWidth = 1, close = false) {
  if (!points.length) return;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  points.slice(1).forEach((point) => ctx.lineTo(...point));
  if (close) ctx.closePath();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}
function at(x, y, scale, angle, draw) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  draw();
  ctx.restore();
}
function seeded(seed) {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(1664525, value) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}
function grain(seed, strength = 0.1, count = 6600) {
  const random = seeded(seed);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = random() * width;
    const y = random() * height;
    const length = 0.15 + random() * 1.25;
    ctx.globalAlpha = strength * random();
    rect(x, y, length, 0.4 + random() * 0.65, random() < 0.5 ? "#fff" : "#000");
  }
  ctx.restore();
}
function brushed(seed, amount = 0.08, count = 1300) {
  const random = seeded(seed);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = random() * (width + 100) - 80;
    const y = random() * height;
    ctx.globalAlpha = random() * amount;
    rect(
      x,
      y,
      12 + random() * 150,
      0.25 + random() * 0.5,
      random() < 0.55 ? "#fff" : "#000",
    );
  }
  ctx.restore();
}
function rim(color, lineWidth = 1, inset = 1) {
  const outline = new Path2D();
  outline.roundRect(inset, inset, width - inset * 2, height - inset * 2, 12);
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = color;
  ctx.stroke(outline);
}
function rosette(
  x,
  y,
  radius,
  lobes,
  layers,
  stroke,
  { teeth = 1, samples = 720, lineWidth = 0.85 } = {},
) {
  for (let j = 0; j < layers; j++) {
    const points = [];
    for (let i = 0; i <= samples; i++) {
      const t = (i / samples) * Math.PI * 2;
      const r =
        radius *
        (0.81 +
          0.13 * Math.cos(lobes * t + j * 0.23) +
          0.057 * Math.cos((lobes * 2 + teeth) * t - j * 0.49));
      const theta = t + (j * Math.PI) / (lobes * 3);
      points.push([x + r * Math.cos(theta), y + r * Math.sin(theta)]);
    }
    strokePoints(points, stroke, lineWidth, true);
  }
}
function flower(x, y, petals, radius, stroke, lineWidth = 0.8, phase = 0) {
  const points = [];
  for (let i = 0; i <= 160; i++) {
    const t = (i / 160) * Math.PI * 2;
    const r = radius * (0.65 + 0.35 * Math.cos(t * petals));
    points.push([x + r * Math.cos(t + phase), y + r * Math.sin(t + phase)]);
  }
  strokePoints(points, stroke, lineWidth, true);
  oval(x, y, radius * 0.17, radius * 0.17, null, stroke, lineWidth);
}
function spark(x, y, radius, fill) {
  path(
    `M${x} ${y - radius} q1 ${radius - 1} ${radius * 0.7} ${radius}
    q${-radius * 0.7 + 1} 1 ${-radius * 0.7} ${radius} q-1 ${1 - radius} ${-radius * 0.7} ${-radius}
    q${radius * 0.7 - 1} -1 ${radius * 0.7} ${-radius}Z`,
    fill,
  );
}
