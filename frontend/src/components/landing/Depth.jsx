// Decorative layer: a giant word behind a section, and glossy spheres in the
// club colours (the heads of the four figures) floating at different depths.
const SPHERES = {
  hero: [["orange", 2, 9, 30, -120], ["cyan", 93, 30, 50, -220], ["red", 53, 82, 24, -160], ["green", 48, 10, 18, -60]],
  about: [["green", 4, 14, 44, -180], ["cyan", 95, 22, 26, -140]],
  workshop: [["red", 3, 70, 34, -200], ["cyan", 50, 10, 20, -110]],
  community: [["orange", 93, 16, 40, -190], ["green", 46, 84, 22, -100]],
};

export default function Depth({ scene, word }) {
  return (
    <div className="depth-layer" aria-hidden="true">
      <span className="depth-word">{word}</span>
      {SPHERES[scene].map(([tone, left, top, size, travel]) => (
        <span
          key={tone}
          className={`depth-ball ball-${tone}`}
          style={{ left: `${left}%`, top: `${top}%`, width: size, "--travel": `${travel}px` }}
        >
          <i />
        </span>
      ))}
    </div>
  );
}
