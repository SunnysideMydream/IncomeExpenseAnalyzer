import type { MotionValue } from "motion/react";
import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  OrthographicCamera,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from "three";

// A tapered ribbon winds outward and twists along its centerline.
function ribbonGeometry() {
  const length = 176,
    across = 12;
  const points: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  for (let i = 0; i <= length; i++) {
    const time = i / length;
    const angle = -2.34 + 7.55 * time;
    const radius = 0.64 + 0.58 * time;
    const twist = 0.48 + 0.91 * Math.sin(2.05 * angle + 0.5);
    const width = 0.41 * Math.pow(Math.sin(Math.PI * time), 0.42) + 0.013;
    for (let j = 0; j <= across; j++) {
      const fraction = j / across;
      const edge = 2 * fraction - 1;
      const acrossRibbon = edge * width;
      const roundness = 0.09 * (1 - edge * edge) * Math.sin(Math.PI * time);
      const offset = radius + acrossRibbon * Math.cos(twist);
      points.push(
        Math.cos(angle) * offset * 1.41,
        Math.sin(angle) * offset * 0.89,
        Math.sin(angle * 1.52) * 0.34 +
          acrossRibbon * Math.sin(twist) +
          roundness,
      );
      uv.push(time, fraction);
      if (i < length && j < across) {
        const a = i * (across + 1) + j;
        const b = a + across + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function ribbonMaterial() {
  return new ShaderMaterial({
    side: DoubleSide,
    vertexShader: `
      varying vec2 ribbonUV;
      varying vec3 ribbonNormal;
      void main() {
        ribbonUV = uv;
        ribbonNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 ribbonUV;
      varying vec3 ribbonNormal;
      void main() {
        vec3 n = normalize(ribbonNormal) * (gl_FrontFacing ? 1.0 : -1.0);
        float turn = ribbonUV.x;
        float edge = abs(ribbonUV.y - 0.5) * 2.0;
        vec3 lilac = vec3(0.64, 0.44, 1.0);
        vec3 mint = vec3(0.45, 0.98, 0.86);
        vec3 color = mix(lilac, mint, smoothstep(0.30, 0.72, turn));
        color = mix(color, vec3(0.81, 0.69, 1.0), 0.67 * smoothstep(0.75, 1.0, turn));
        float fill = max(dot(n, normalize(vec3(-0.45, 0.65, 0.75))), 0.0);
        float gloss = pow(max(dot(n, normalize(vec3(0.19, 0.35, 1.0))), 0.0), 20.0);
        float grain = sin(ribbonUV.y * 204.0 + turn * 18.0) * 0.023;
        float rim = 0.32 * smoothstep(0.92, 1.0, edge);
        gl_FragColor = vec4(color * (0.33 + 0.47 * fill + rim + grain) + 0.48 * gloss, 1.0);
      }
    `,
  });
}

export function mountBalanceSculpture(
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
  pitch: MotionValue<number>,
  yaw: MotionValue<number>,
) {
  const renderer = new WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  });
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  const camera = new OrthographicCamera(-2.5, 2.5, 1.6, -1.6, 0.1, 20);
  camera.position.z = 6;
  const geometry = ribbonGeometry();
  const material = ribbonMaterial();
  const ribbon = new Mesh(geometry, material);
  scene.add(ribbon);
  let frame = 0,
    visible = true,
    lost = false;
  const render = () => {
    frame = 0;
    ribbon.rotation.set(
      -0.23 + (pitch.get() * Math.PI) / 180,
      0.22 + (yaw.get() * Math.PI) / 180,
      -0.37,
    );
    renderer.render(scene, camera);
    canvas.dataset.ready = "true";
  };
  const schedule = () => {
    if (!frame && visible && !lost) frame = requestAnimationFrame(render);
  };
  const resize = () => {
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height || lost) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
    const aspect = width / height;
    const halfHeight = Math.max(1.43, 1.82 / aspect);
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.updateProjectionMatrix();
    schedule();
  };
  const observer = new ResizeObserver(resize);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) schedule();
  });
  const onLost = () => {
    lost = true;
    cancelAnimationFrame(frame);
    frame = 0;
    delete canvas.dataset.ready;
  };
  const onRestored = () => {
    lost = false;
    resize();
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);
  observer.observe(canvas);
  visibility.observe(canvas);
  const stopPitch = pitch.on("change", schedule),
    stopYaw = yaw.on("change", schedule);
  resize();
  return () => {
    cancelAnimationFrame(frame);
    stopPitch();
    stopYaw();
    observer.disconnect();
    visibility.disconnect();
    canvas.removeEventListener("webglcontextlost", onLost);
    canvas.removeEventListener("webglcontextrestored", onRestored);
    delete canvas.dataset.ready;
    geometry.dispose();
    material.dispose();
    renderer.dispose();
  };
}
