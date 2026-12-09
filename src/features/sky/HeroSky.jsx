import { useEffect, useRef } from 'react';
import { SkyEngine } from './skyEngine.js';

/** Canvas sky behind the home page hero. `onSelect(0|1)` fires when Betelgeuse or Rigel is clicked; `offset` slides the sky to another time. */
export default function HeroSky({ onSelect, label, offset }) {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;

  useEffect(() => {
    const engine = new SkyEngine({ onSelect: (i) => selectRef.current?.(i) });
    engine.mount(canvasRef.current);
    engineRef.current = engine;
    return () => engine.destroy();
  }, []);
  useEffect(() => { if (offset) engineRef.current?.setOffset(offset.x, offset.y); }, [offset?.x, offset?.y]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <canvas
      ref={canvasRef}
      className="hero__sky"
      role="img"
      aria-label={label}
      onPointerDown={(e) => engineRef.current?.onDown(e)}
      onPointerMove={(e) => engineRef.current?.onMove(e)}
    />
  );
}
