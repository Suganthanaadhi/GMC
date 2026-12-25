import { useEffect } from "react";

const CARDS = ".activity-card, .workshop-card, .membership-card";

// Cards lean toward the pointer and catch a moving light. Mouse only.
export function useTilt() {
  useEffect(() => {
    const allowed = window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)");
    if (!allowed.matches) return undefined;

    const cleanups = [...document.querySelectorAll(CARDS)].map((card) => {
      // Big cards lean less than small ones.
      const max = card.classList.contains("membership-card") ? 4 : 11;
      const move = (event) => {
        const box = card.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width;
        const y = (event.clientY - box.top) / box.height;
        const dx = x - 0.5;
        const dy = y - 0.5;
        const angle = Math.min(1, Math.hypot(dx, dy) * 2) * max;
        card.style.rotate = `${-dy} ${dx} 0 ${angle}deg`;
        card.style.setProperty("--gx", `${x * 100}%`);
        card.style.setProperty("--gy", `${y * 100}%`);
        card.classList.add("is-tilting");
      };
      const leave = () => {
        card.style.rotate = "";
        card.classList.remove("is-tilting");
      };
      card.addEventListener("pointermove", move);
      card.addEventListener("pointerleave", leave);
      return () => {
        card.removeEventListener("pointermove", move);
        card.removeEventListener("pointerleave", leave);
        leave();
      };
    });

    return () => cleanups.forEach((cleanup) => cleanup());
  }, []);
}
