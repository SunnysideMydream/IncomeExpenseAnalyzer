import { useEffect, useRef, useSyncExternalStore } from "react";
import { motion, type MotionValue } from "motion/react";

const wide = "(min-width: 820px)";
const subscribe = (listener: () => void) => {
  const media = window.matchMedia(wide);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
};

export function BalanceArtwork({
  calm,
  pitch,
  yaw,
}: {
  calm: boolean;
  pitch: MotionValue<number>;
  yaw: MotionValue<number>;
}) {
  const large = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(wide).matches,
    () => false,
  );
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hasCanvas = large && !calm;
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!hasCanvas || !canvas) return;
    let context: WebGL2RenderingContext | null;
    try {
      context = canvas.getContext("webgl2", {
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });
    } catch {
      return;
    }
    if (!context) return;
    let active = true;
    let dispose: (() => void) | undefined;
    void import("../lib/balance-sculpture")
      .then(({ mountBalanceSculpture }) => {
        if (active && !context.isContextLost())
          dispose = mountBalanceSculpture(canvas, context, pitch, yaw);
      })
      .catch(() => {
        // The CSS artwork stays visible if WebGL or the optional chunk fails.
      });
    return () => {
      active = false;
      dispose?.();
    };
  }, [hasCanvas, pitch, yaw]);
  return (
    <div className="overview-artwork" aria-hidden="true">
      <motion.div
        className="overview-artwork-orbits"
        style={calm ? undefined : { rotateX: pitch, rotateY: yaw }}
      >
        <i />
        <i />
        <i />
      </motion.div>
      {hasCanvas && <canvas className="overview-sculpture" ref={canvasRef} />}
    </div>
  );
}
