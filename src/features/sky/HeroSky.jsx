import { useEffect, useRef } from 'react';
import { SkyEngine } from './skyEngine.js';

/** Canvas sky behind the home page hero. `onSelect(0|1)` fires when Betelgeuse or Rigel is clicked; `offset` slides the sky to another time. */
export default function HeroSky({ onSelect, onDrag, onOpen, label, offset }) {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;
  const dragRef = useRef(onDrag); dragRef.current = onDrag;
  const openRef = useRef(onOpen); openRef.current = onOpen;

  useEffect(() => {
    const engine = new SkyEngine({ onSelect: (i) => selectRef.current?.(i), onDrag: (ph, d) => dragRef.current?.(ph, d), onOpen: (id) => openRef.current?.(id) });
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
      style={{ touchAction: 'pan-y' }}
      onPointerMove={(e) => engineRef.current?.onMove(e)}
      onPointerUp={(e) => engineRef.current?.onUp(e)}
      onPointerCancel={(e) => engineRef.current?.onUp(e)}
      onPointerLeave={() => engineRef.current?.onLeave()}
    />
  );
}
