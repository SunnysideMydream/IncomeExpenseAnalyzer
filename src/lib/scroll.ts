import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLayoutEffect, useRef, type RefObject } from "react";

gsap.registerPlugin(ScrollTrigger);

let scroller: Lenis | undefined;

function stopInertia() {
  if (!scroller?.isScrolling) return;
  scroller.stop();
  scroller.start();
}

export function useWorkspaceScroll(
  calm: boolean,
  blocked: boolean,
  view: string,
) {
  const blockedRef = useRef(blocked);

  useLayoutEffect(() => {
    if (calm) return;
    const lenis = new Lenis({
      lerp: 0.135,
      syncTouch: false,
      virtualScroll: ({ deltaX, deltaY }) =>
        !blockedRef.current &&
        !document.body.hasAttribute("data-scroll-locked") &&
        Math.abs(deltaY) >= Math.abs(deltaX),
    });
    scroller = lenis;
    const unsubscribe = lenis.on("scroll", () => ScrollTrigger.update());
    const tick = (seconds: number) => lenis.raf(seconds * 1000);
    const releaseKeyboard = (event: KeyboardEvent) => {
      if (event.defaultPrevented || !(event.target instanceof HTMLElement))
        return;
      if (
        event.target.closest(
          "input, textarea, select, [contenteditable], [data-lenis-prevent]",
        )
      )
        return;
      if (
        [
          "ArrowUp",
          "ArrowDown",
          "PageUp",
          "PageDown",
          "Home",
          "End",
          " ",
        ].includes(event.key)
      )
        stopInertia();
    };

    gsap.ticker.add(tick);
    window.addEventListener("keydown", releaseKeyboard);
    return () => {
      window.removeEventListener("keydown", releaseKeyboard);
      gsap.ticker.remove(tick);
      unsubscribe();
      lenis.destroy();
      if (scroller === lenis) scroller = undefined;
    };
  }, [calm]);

  useLayoutEffect(() => {
    blockedRef.current = blocked;
    stopInertia();
  }, [blocked, view]);
}

/** Move the native document, honoring the target element's scroll margin. */
export function scrollWorkspaceTo(
  target: HTMLElement | number,
  smooth = false,
) {
  if (scroller) {
    stopInertia();
    scroller.resize();
    scroller.scrollTo(target, { immediate: !smooth, force: true });
    return;
  }
  const behavior = smooth ? "smooth" : "instant";
  if (typeof target === "number") window.scrollTo({ top: target, behavior });
  else target.scrollIntoView({ block: "start", behavior });
}

export function useScrollReveals(
  pane: RefObject<HTMLElement | null>,
  calm: boolean,
) {
  useLayoutEffect(() => {
    const page = pane.current;
    if (calm || !page) return;
    const scope = gsap.context(() => {}, page);
    const seen = new WeakSet<Element>();
    const pending = new Map<Element, ScrollTrigger>();
    let frame = 0;

    const reveal = (targets: Element[]) => {
      if (scope.isReverted) return;
      const visible = targets.filter((target) => {
        pending.delete(target);
        if (!page.contains(target) || target.contains(document.activeElement))
          return false;
        const bounds = target.getBoundingClientRect();
        return bounds.bottom > 0 && bounds.top < innerHeight;
      });
      if (!visible.length) return;
      scope.add(() =>
        gsap.fromTo(
          visible,
          {
            "--scroll-rise": "26px",
            "--scroll-edge": "19%",
          },
          {
            "--scroll-rise": "0px",
            "--scroll-edge": "-18%",
            duration: 0.54,
            ease: "power3.out",
            stagger: 0.055,
            clearProps: "--scroll-rise,--scroll-edge",
          },
        ),
      );
    };

    const sync = () => {
      frame = 0;
      for (const [target, trigger] of pending) {
        if (page.contains(target)) continue;
        trigger.kill();
        pending.delete(target);
      }
      const entering = Array.from(
        page.querySelectorAll("[data-scroll-reveal]"),
      ).filter((target) => {
        if (seen.has(target)) return false;
        seen.add(target);
        return target.getBoundingClientRect().top > innerHeight * 0.92;
      });
      if (entering.length)
        scope.add(() => {
          const triggers = ScrollTrigger.batch(entering, {
            start: "clamp(top 92%)",
            onEnter: reveal,
            once: true,
            interval: 0.065,
            batchMax: 5,
          });
          for (const trigger of triggers)
            if (trigger.trigger) pending.set(trigger.trigger, trigger);
        });
      ScrollTrigger.refresh(true);
    };

    const queue = () => {
      if (!frame) frame = requestAnimationFrame(sync);
    };
    const elements = new MutationObserver(queue);
    const size = new ResizeObserver(queue);
    elements.observe(page, { subtree: true, childList: true });
    size.observe(page);
    queue();
    return () => {
      cancelAnimationFrame(frame);
      elements.disconnect();
      size.disconnect();
      scope.revert();
    };
  }, [pane, calm]);
}
