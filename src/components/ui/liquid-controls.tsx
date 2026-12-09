import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useApp } from "../../context";
import type { GlassLayerProps } from "../liquid-glass/glass-layer";

const LiquidLayer = lazy(() => import("../liquid-glass/glass-layer"));
const LiquidLens = lazy(() => import("../liquid-glass/glass-lens"));

const chrome = [
  ".space-header",
  ".workbench-nav",
  ".mobile-nav-drawer",
  ".react-modal",
  ".calendar-inspector",
  ".toolbar",
  ".react-select-content",
  ".react-menu",
  "[data-page]",
  ".moneywise-workbench",
].join(", ");

const excluded = [
  "[inert]",
  "[data-glass-skip]",
  ".react-segmented",
  "[role='switch']",
  ".planner-day",
  ".planner-chip",
  ".card-color-preset",
  ".wallet-card-face",
  ".wallet-keyboard-toggle",
  ".horizon-day",
  ".chart-marker",
  ".spending-mosaic",
].join(", ");

function useStaticGlass() {
  const { calm } = useApp();
  return calm || window.matchMedia("(forced-colors: active)").matches;
}

export function GlassSurface({ disabled, ...props }: GlassLayerProps) {
  const staticGlass = useStaticGlass();
  if (disabled || staticGlass) return null;
  return (
    <Suspense fallback={null}>
      <LiquidLayer {...props} />
    </Suspense>
  );
}

export function GlassSelection({ value }: { value: string }) {
  const staticGlass = useStaticGlass();
  if (staticGlass) return null;
  return (
    <Suspense fallback={null}>
      <LiquidLens value={value} />
    </Suspense>
  );
}

export function GlassSwitchThumb({
  className,
  trigger,
  checked,
  children,
}: {
  className?: string;
  trigger: string;
  checked: boolean;
  children?: ReactNode;
}) {
  const { state } = useApp();
  return (
    <span
      className={className}
      data-glass-host=""
      data-liquid-thumb=""
      aria-hidden="true"
    >
      <GlassSurface
        backdrop={trigger}
        trigger={trigger}
        tint={0.8}
        blur={1}
        optics={{
          tintColor: state.theme === "dark" ? "#d5f3e9" : "#fbfffe",
          refraction: 0.9,
          mirror: 0,
          borderColor: "#ffffff",
          borderAlpha: 0.35,
        }}
        pulse={checked}
        pulseHold={0.1}
        pull={false}
      />
      {children}
    </span>
  );
}

type Action = {
  element: HTMLElement;
  mount: HTMLSpanElement;
  tint: string;
  strong: boolean;
};

function actionAt(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  const element = target.closest<HTMLElement>("button, a.primary, a.secondary");
  if (
    !element ||
    !element.closest(chrome) ||
    element.closest(excluded) ||
    element.matches(":disabled, [aria-disabled='true']")
  )
    return null;
  return element;
}

/** One on-demand lens for the many native buttons in routes and dialogs. */
export function LiquidActions() {
  const { state, view, dialog } = useApp();
  const staticGlass = useStaticGlass();
  const [action, setAction] = useState<Action | null>(null);

  useLayoutEffect(() => {
    if (!action || staticGlass) return;
    const { element, mount } = action;
    element.setAttribute("data-glass-host", "");
    element.setAttribute("data-liquid-action", "");
    element.prepend(mount);
    // React can replace a text-only button's entire contents when its label changes.
    const keepMount = new MutationObserver(() => {
      if (element.isConnected && mount.parentNode !== element) {
        element.prepend(mount);
      }
    });
    keepMount.observe(element, { childList: true });
    return () => {
      keepMount.disconnect();
      mount.remove();
      element.removeAttribute("data-glass-host");
      element.removeAttribute("data-liquid-action");
    };
  }, [action, staticGlass]);

  useEffect(() => {
    setAction(null);
    if (staticGlass) return;
    let active: HTMLElement | null = null;
    let timer = 0;
    const deferred = (fn: () => void, delay: number) => {
      clearTimeout(timer);
      timer = window.setTimeout(fn, delay);
    };
    const show = (element: HTMLElement) => {
      clearTimeout(timer);
      if (element === active || !element.isConnected) return;
      const rect = element.getBoundingClientRect();
      if (rect.height < 18 || rect.height > 64 || rect.width > 420) return;
      const color = getComputedStyle(element).backgroundColor;
      const transparent = color === "transparent" || /,\s*0\)$/.test(color);
      const strong = element.matches(".primary, .danger-button");
      const mount = document.createElement("span");
      mount.dataset.liquidMount = "";
      mount.setAttribute("aria-hidden", "true");
      active = element;
      setAction({
        element,
        mount,
        strong,
        tint: transparent
          ? getComputedStyle(document.body).getPropertyValue("--surface").trim()
          : color,
      });
    };
    const hide = () => {
      clearTimeout(timer);
      active = null;
      setAction(null);
    };
    const hover = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const next = actionAt(event.target);
      if (next) deferred(() => show(next), 42);
    };
    const leave = (event: PointerEvent) => {
      const from = actionAt(event.target);
      if (from && from === actionAt(event.relatedTarget)) return;
      if (from && (!active || from === active)) deferred(hide, 180);
    };
    const press = (event: PointerEvent) => {
      const next = actionAt(event.target);
      if (event.button === 0 && next) show(next);
    };
    const release = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" && active) deferred(hide, 260);
    };
    const focus = (event: FocusEvent) => {
      const next = actionAt(event.target);
      if (next?.matches(":focus-visible")) show(next);
    };
    const blur = (event: FocusEvent) => {
      if (event.target === active && !active?.matches(":hover")) hide();
    };
    document.addEventListener("pointerover", hover, { passive: true });
    document.addEventListener("pointerout", leave, { passive: true });
    document.addEventListener("pointerdown", press, { passive: true });
    document.addEventListener("pointerup", release, { passive: true });
    document.addEventListener("pointercancel", release, { passive: true });
    document.addEventListener("focusin", focus);
    document.addEventListener("focusout", blur);
    window.addEventListener("blur", hide);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("pointerover", hover);
      document.removeEventListener("pointerout", leave);
      document.removeEventListener("pointerdown", press);
      document.removeEventListener("pointerup", release);
      document.removeEventListener("pointercancel", release);
      document.removeEventListener("focusin", focus);
      document.removeEventListener("focusout", blur);
      window.removeEventListener("blur", hide);
    };
  }, [staticGlass, state.theme, view, dialog]);

  if (!action || staticGlass || !action.element.isConnected) return null;
  return createPortal(
    <GlassSurface
      backdrop={chrome}
      tint={action.strong ? 0.92 : 0.72}
      blur={1.5}
      pull={false}
      optics={{
        tintColor: action.tint,
        refraction: action.strong ? 0.65 : 0.95,
        borderColor: action.strong ? "#eafff8" : "currentColor",
        borderAlpha: action.strong ? 0.3 : 0.16,
        mirror: 0.25,
        light: 0.72,
        shadow: 0.45,
      }}
    />,
    action.mount,
  );
}
