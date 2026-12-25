import { useEffect } from "react";

// Drives parallax: each [data-depth-scene] gets --p (-1..1 as it crosses the
// screen), and the page gets --mx/--my (pointer) and --progress (scroll).
export function useDepth() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    const root = document.documentElement;
    const scenes = [...document.querySelectorAll("[data-depth-scene]")];
    let frame = 0;

    const update = () => {
      frame = 0;
      const height = window.innerHeight;
      const max = root.scrollHeight - height;
      root.style.setProperty("--progress", max > 0 ? window.scrollY / max : 0);
      scenes.forEach((scene) => {
        const box = scene.getBoundingClientRect();
        const p = (height / 2 - (box.top + box.height / 2)) / ((height + box.height) / 2);
        scene.style.setProperty("--p", Math.max(-1, Math.min(1, p)).toFixed(3));
      });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const pointer = (event) => {
      root.style.setProperty("--mx", (event.clientX / window.innerWidth - 0.5).toFixed(3));
      root.style.setProperty("--my", (event.clientY / window.innerHeight - 0.5).toFixed(3));
    };

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("pointermove", pointer, { passive: true });
    schedule();

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("pointermove", pointer);
    };
  }, []);
}
