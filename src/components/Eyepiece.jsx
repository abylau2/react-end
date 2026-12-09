import { memo, useState } from 'react';

const SPINNING = new Set(['galaxy']);

/** A procedural stand-in when an object has no photograph. */
function Fallback({ type }) {
  const color = { galaxy: '#d9d2ff', globular: '#fff2d6', open: '#cfe0ff', nebula: '#f2a6c8', planetary: '#9fe3e0', other: '#e6ebff' }[type] || '#e6ebff';
  const dots = Array.from({ length: type === 'globular' ? 90 : 34 }, (_, i) => {
    const a = i * 2.39996, r = type === 'globular' ? Math.sqrt(i / 90) * 34 : 8 + ((i * 37) % 40);
    return <circle key={i} cx={50 + Math.cos(a) * r} cy={50 + Math.sin(a) * r * (type === 'galaxy' ? 0.45 : 1)} r={i % 7 === 0 ? 1.4 : 0.7} fill={color} opacity={0.5 + (i % 5) / 10} />;
  });
  return (
    <svg className="ep__fallback" viewBox="0 0 100 100" aria-hidden="true">
      <rect width="100" height="100" fill="#070b1a" />
      <radialGradient id={`g-${type}`}><stop offset="0" stopColor={color} stopOpacity=".55" /><stop offset="1" stopColor={color} stopOpacity="0" /></radialGradient>
      <ellipse cx="50" cy="50" rx={type === 'galaxy' ? 34 : 26} ry={type === 'galaxy' ? 14 : 26} fill={`url(#g-${type})`} />
      {dots}
    </svg>
  );
}

/**
 * Circular "field of view" frame used for every object picture.
 * Pictures stay still by default so they stay sharp; `animate` lets galaxies turn and the rest breathe. Size is in px.
 */
function Eyepiece({ object, size, className = '', small = false, animate = false, alt = '', style }) {
  const [broken, setBroken] = useState(false);
  const type = object?.type || 'other';
  const motion = animate ? (SPINNING.has(type) ? 'ep__spin' : 'ep__breathe') : '';
  const delay = object?.number ? `${-(object.number * 7) % 60}s` : undefined;
  return (
    <span className={`ep ${small ? 'ep--small' : ''} ${className}`} style={{ width: size, height: size, ...style }}>
      <span className={motion} style={motion ? { position: 'absolute', animationDelay: delay, ...(motion === 'ep__breathe' ? { inset: 0 } : {}) } : { position: 'absolute', inset: 0 }}>
        {object?.image && !broken
          ? <img src={object.image} alt={alt} loading="lazy" decoding="async" onError={() => setBroken(true)} />
          : <Fallback type={type} />}
      </span>
    </span>
  );
}

export default memo(Eyepiece);
