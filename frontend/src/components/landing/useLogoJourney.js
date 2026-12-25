import { useEffect } from "react";

const JOURNEY_QUERY = "(min-width: 901px) and (prefers-reduced-motion: no-preference)";

// Layout position that ignores CSS transforms, so measuring is stable
// while the logo is moving or an entrance animation is running.
function pageCentre(element) {
  let x = element.offsetWidth / 2;
  let y = element.offsetHeight / 2;
  for (let node = element; node; node = node.offsetParent) {
    x += node.offsetLeft;
    y += node.offsetTop;
  }
  return { x, y };
}

const clamp = (value) => Math.min(1, Math.max(0, value));
const lerp = (a, b, t) => a + (b - a) * t;

// Glides the hero logo from one [data-logo-stop] to the next as the page
// scrolls. Disabled on small screens and for reduced motion.
export function useLogoJourney(travellerRef) {
  useEffect(() => {
    const traveller = travellerRef.current;
    if (!traveller) return undefined;

    const media = window.matchMedia(JOURNEY_QUERY);
    const root = document.documentElement;
    let frame = 0;
    let position = window.scrollY;
    let last = 0;

    const update = (now) => {
      frame = 0;
      const elapsed = last ? Math.min(now - last, 1000) : 16;
      last = 0;
      if (!media.matches) {
        root.classList.remove("logo-journey");
        traveller.style.transform = "";
        traveller.style.opacity = "";
        traveller.style.removeProperty("--spread");
        document.querySelector("[data-logo-dock]")?.parentElement.style.removeProperty("--dock");
        return;
      }
      root.classList.add("logo-journey");

      // Ease towards the real scroll position, so the flight has weight.
      // Time-based, so it feels the same at any frame rate.
      position += (window.scrollY - position) * (1 - Math.exp(-elapsed / 140));
      if (Math.abs(window.scrollY - position) < 0.5) position = window.scrollY;
      else {
        last = now;
        frame = requestAnimationFrame(update);
      }

      const home = pageCentre(traveller);
      const maxScroll = root.scrollHeight - window.innerHeight;
      const stops = [{ ...home, scale: 1, at: 0 }];
      document.querySelectorAll("[data-logo-stop]").forEach((element) => {
        const centre = pageCentre(element);
        stops.push({
          ...centre,
          scale: element.offsetWidth / traveller.offsetWidth,
          at: Math.min(maxScroll, centre.y - window.innerHeight / 2),
        });
      });
      if (stops.length < 2) return;

      let i = 0;
      while (i < stops.length - 2 && position > stops[i + 1].at) i += 1;
      const from = stops[i];
      const to = stops[i + 1];

      // Rest briefly at each stop, then fly.
      const raw = clamp((position - from.at) / Math.max(1, to.at - from.at));
      const t = clamp((raw - 0.1) / 0.8);
      const eased = t * t * (3 - 2 * t);
      const arc = Math.sin(Math.PI * t);

      // Longer flights swing sideways, shrink and fade so text stays readable.
      const long = i > 0 ? 1 : 0;
      const swing = long * arc * window.innerWidth * (i % 2 ? 0.24 : -0.2);
      const x = lerp(from.x, to.x, eased) + swing - home.x;
      const y = lerp(from.y, to.y, t) - home.y;
      const scale = lerp(from.scale, to.scale, eased) * (1 - long * 0.35 * arc);
      const turn = Math.sin(Math.PI * 2 * t) * 32;

      traveller.style.transform =
        `translate3d(${x}px, ${y}px, 0) scale(${scale}) ` +
        `perspective(900px) rotateY(${turn}deg) rotateZ(${arc * (i % 2 ? -9 : 9)}deg)`;
      // On the last leg the flying tile hands over to the badge's own logo,
      // which sits exactly centred in its circle.
      const dock = document.querySelector("[data-logo-dock]");
      const docked = dock && i === stops.length - 2 ? clamp((t - 0.6) / 0.35) : 0;
      dock?.parentElement.style.setProperty("--dock", docked.toFixed(3));
      traveller.style.opacity =
        ((1 - long * 0.85 * Math.min(1, arc * 1.5)) * (1 - docked)).toFixed(3);
      // Figures part mid-flight and are seated again on arrival.
      traveller.style.setProperty("--spread", arc.toFixed(3));
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    media.addEventListener("change", schedule);
    schedule();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      root.classList.remove("logo-journey");
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      media.removeEventListener("change", schedule);
    };
  }, [travellerRef]);
}
