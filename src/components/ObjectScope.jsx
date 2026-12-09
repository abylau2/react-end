import Eyepiece from './Eyepiece.jsx';

function Reticle() {
  const ticks = Array.from({ length: 72 }, (_, k) => {
    const a = (k / 72) * Math.PI * 2, r2 = k % 6 === 0 ? 278 : 284;
    return <line key={k} x1={300 + 290 * Math.cos(a)} y1={300 + 290 * Math.sin(a)} x2={300 + r2 * Math.cos(a)} y2={300 + r2 * Math.sin(a)} />;
  });
  return (
    <svg className="obj-hero__reticle" viewBox="0 0 600 600" aria-hidden="true">
      <g stroke="rgba(165,177,242,.5)" strokeWidth="1">{ticks}</g>
      <circle cx="300" cy="300" r="290" fill="none" stroke="rgba(152,162,195,.22)" />
    </svg>
  );
}

/** The big eyepiece on an object page; its picture is the target of the fly-in from the catalog. */
export default function ObjectScope({ object, credit, alt }) {
  return (
    <figure className="obj-hero__figure scope">
      <div className="obj-hero__view"><Eyepiece object={object} style={{ width: '100%', height: '100%' }} alt={alt} /></div>
      <Reticle />
      {credit && <figcaption className="obj-hero__credit">Image: {credit}</figcaption>}
    </figure>
  );
}
