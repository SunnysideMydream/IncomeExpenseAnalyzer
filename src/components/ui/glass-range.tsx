import { useEffect, useState, type InputHTMLAttributes } from "react";
import { motion, useSpring, useTransform } from "motion/react";
import { useApp } from "../../context";
import { GlassSurface } from "./liquid-controls";

type RangeProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "value"
> & {
  value: number;
};

/** A refracting thumb over the native range, with the native input taking all input. */
export function GlassRange({
  value,
  min = 0,
  max = 100,
  style,
  ...props
}: RangeProps) {
  const { calm, state } = useApp();
  const [held, setHeld] = useState(false);
  const span = Number(max) - Number(min);
  const ratio =
    span > 0 ? Math.max(0, Math.min(1, (value - Number(min)) / span)) : 0;
  const position = useSpring(ratio, {
    stiffness: 385,
    damping: 32,
    mass: 0.55,
  });
  const percentage = useTransform(
    position,
    (at) => `${Math.max(0, Math.min(1, at)) * 100}%`,
  );
  useEffect(() => {
    if (calm) position.jump(ratio);
    else position.set(ratio);
  }, [calm, position, ratio]);

  useEffect(() => {
    if (!held) return;
    const release = () => setHeld(false);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      window.removeEventListener("blur", release);
    };
  }, [held]);

  const fill = calm ? `${ratio * 100}%` : percentage;
  return (
    <span
      className="liquid-range"
      style={style}
      data-held={held || undefined}
      data-disabled={props.disabled || undefined}
    >
      <span className="liquid-range-track" aria-hidden="true">
        <motion.span className="liquid-range-fill" style={{ width: fill }} />
        <motion.span
          className="liquid-range-thumb"
          data-glass-host=""
          data-liquid-thumb=""
          style={{ left: fill }}
        >
          <GlassSurface
            backdrop=".liquid-range"
            trigger=".liquid-range"
            except=".liquid-range-input"
            tint={held ? 0.36 : 0.72}
            blur={1.2}
            live={held}
            disabled={props.disabled}
            pull={false}
            optics={{
              tintColor: state.theme === "dark" ? "#8bc8bc" : "#f7fffc",
              refraction: 1.35,
              borderColor: "#fff",
              borderAlpha: 0.35,
              mirror: 0,
              light: 0.8,
              shadow: 0.6,
            }}
          />
        </motion.span>
      </span>
      <input
        {...props}
        className={`liquid-range-input${props.className ? ` ${props.className}` : ""}`}
        type="range"
        min={min}
        max={max}
        value={value}
        onPointerDown={(event) => {
          props.onPointerDown?.(event);
          if (event.button === 0 && !props.disabled) setHeld(true);
        }}
      />
    </span>
  );
}
