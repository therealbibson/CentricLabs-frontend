/**
 * The Centric Labs wordmark — the logo the owner chose (option 2):
 * three concentric ink rings with a copper centre dot, next to
 * "Centric Labs" in Manrope ("Centric" 800, "Labs" 400).
 *
 * Inline SVG (not an <img>) so the wordmark renders in the site's own
 * Manrope face. public/logo.svg is the same lockup as a standalone file.
 */
export default function Logo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 238 48"
      className={className}
      role="img"
      aria-label="Centric Labs"
    >
      {/* Concentric-circles mark — proportions from the brand master. */}
      <g fill="none" stroke="#1C2733" strokeWidth="2.5">
        <circle cx="24" cy="24" r="21.5" />
        <circle cx="24" cy="24" r="14.5" />
        <circle cx="24" cy="24" r="9" />
      </g>
      <circle cx="24" cy="24" r="4.5" fill="#9C6B23" />
      <text
        x="56"
        y="33"
        fontFamily="Manrope, Arial, Helvetica, sans-serif"
        fontSize="26"
        fill="#1C2733"
      >
        <tspan fontWeight="800">Centric</tspan>
        <tspan fontWeight="400">{" Labs"}</tspan>
      </text>
    </svg>
  );
}
