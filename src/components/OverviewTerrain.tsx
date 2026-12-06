import { useLayoutEffect, useRef } from "react";
import { contours } from "d3-contour";
import { motion } from "motion/react";
import { gsap } from "gsap";
import { useApp } from "../context";

const columns = 100;
const rows = 60;
const elevation = Array.from({ length: columns * rows }, (_, at) => {
  const y = Math.floor(at / columns) / (rows - 1);
  const x = (at % columns) / (columns - 1) + 0.06 * Math.sin(y * 8.7);
  const ridge = (cx: number, cy: number, width: number, height: number) =>
    Math.exp(-(((x - cx) / width) ** 2 + ((y - cy) / height) ** 2));
  return (
    ridge(0.73, 0.22, 0.23, 0.35) * 1.3 +
    ridge(0.42, 1, 0.35, 0.47) * 0.82 -
    ridge(1.03, 0.65, 0.23, 0.4) * 0.66 +
    Math.sin(x * 10 + y * 5) * 0.14 +
    Math.sin(x * 26 - y * 13) * 0.039
  );
});
const bands = contours().size([columns, rows]).thresholds(20)(elevation);

export function OverviewTerrain() {
  const { calm, state } = useApp();
  const canvas = useRef<HTMLCanvasElement>(null);
  const field = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const node = canvas.current;
    const trigger = field.current;
    if (calm || !node || !trigger) return;
    const effects = gsap.context(() => {
      gsap.fromTo(
        node,
        { y: 0 },
        {
          y: 72,
          ease: "none",
          scrollTrigger: {
            trigger,
            start: "top 18%",
            end: "bottom top",
            scrub: 0.45,
          },
        },
      );
    }, trigger);
    return () => {
      effects.revert();
    };
  }, [calm]);

  useLayoutEffect(() => {
    const node = canvas.current;
    const ctx = node?.getContext("2d");
    if (!node || !ctx) return;
    const [thin, major, accent] =
      state.theme === "dark"
        ? ["#80b3a537", "#9cc5a66d", "#f3aa7897"]
        : ["#5a79503b", "#4f715c77", "#b45135a6"];
    const draw = () => {
      const { clientWidth: width, clientHeight: height } = node;
      if (!width || !height) return;
      const density = Math.min(window.devicePixelRatio || 1, 1.75);
      node.width = Math.round(width * density);
      node.height = Math.round(height * density);
      ctx.setTransform(density, 0, 0, density, 0, 0);
      bands.forEach(({ coordinates }, index) => {
        const trail = index === bands.length - 7;
        ctx.beginPath();
        coordinates.forEach((polygon) =>
          polygon.forEach((ring) => {
            ring.forEach(([x, y], point) => {
              const px = (x / columns) * width;
              const py = (y / rows) * height;
              if (point === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            });
            ctx.closePath();
          }),
        );
        ctx.setLineDash(trail ? [7, 7] : []);
        ctx.lineWidth = trail || index % 5 === 0 ? 1.7 : 0.9;
        ctx.strokeStyle = trail ? accent : index % 5 === 0 ? major : thin;
        ctx.stroke();
      });
      node.dataset.drawn = "true";
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(node);
    return () => observer.disconnect();
  }, [state.theme]);

  return (
    <div className="overview-terrain" ref={field} aria-hidden="true">
      <motion.canvas
        className="overview-terrain-canvas"
        ref={canvas}
        initial={calm ? false : { opacity: 0.38, clipPath: "inset(0 0 0 36%)" }}
        animate={{ opacity: 1, clipPath: "inset(0 0 0 0%)" }}
        transition={{ duration: calm ? 0 : 0.7, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}
