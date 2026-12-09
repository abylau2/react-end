/**
 * The symbols printed on star atlases for each kind of deep-sky object
 * (Sky Atlas 2000 and most charts since): an ellipse for a galaxy, a circle with a cross
 * for a globular cluster, a dotted circle for an open cluster, a square for a bright nebula,
 * a ringed disc with rays for a planetary nebula.
 */
const PATHS = {
  galaxy: <ellipse cx="8" cy="8" rx="6.6" ry="3" transform="rotate(-28 8 8)" />,
  globular: <><circle cx="8" cy="8" r="6" /><path d="M8 2v12M2 8h12" /></>,
  open: <circle cx="8" cy="8" r="6" strokeDasharray="1.6 1.9" />,
  nebula: <rect x="2.2" y="2.2" width="11.6" height="11.6" />,
  planetary: <><circle cx="8" cy="8" r="3.4" /><path d="M8 1.5v3M8 11.5v3M1.5 8h3M11.5 8h3" /></>,
  other: <path d="M8 2l6 6-6 6-6-6z" />
};

export default function AtlasSymbol({ type, size = 16, filled = false, className = '', title }) {
  const shape = PATHS[type] || PATHS.other;
  return (
    <svg
      className={`atlas-sym ${filled ? 'is-filled' : ''} ${className}`}
      width={size} height={size} viewBox="0 0 16 16"
      role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}
    >
      <g fill={filled ? 'currentColor' : 'none'} fillOpacity={filled ? 0.28 : 0} stroke="currentColor" strokeWidth="1.3">{shape}</g>
    </svg>
  );
}
