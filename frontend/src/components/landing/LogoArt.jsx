const LOGO = "/images/club-logo.png";

// The real club logo, sliced into the table and its four figures so the
// figures can move apart and gather again. No redrawn artwork.
export default function LogoArt() {
  return (
    <div className="logo-art" role="img" aria-label="Global Minds Club — four people around a table">
      {["top-left", "top-right", "bottom-left", "bottom-right"].map((corner) => (
        <div key={corner} className={`logo-figure logo-${corner}`}>
          <img src={LOGO} alt="" />
        </div>
      ))}
      <div className="logo-table">
        <img src={LOGO} alt="" />
      </div>
    </div>
  );
}
