import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { SkyChartEngine } from './skyChartEngine.js';

/**
 * All-sky chart of the Messier list. Props: objects (catalog summaries), order (Messier numbers as logged),
 * target (how many of `order` to show), family (g|c|o|n to highlight), onPick(object) when a point is clicked.
 */
const SkyChart = forwardRef(function SkyChart({ objects, order, target, family, focus, onHover, onCount, onPick }, ref) {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const [tip, setTip] = useState(null);
  const countRef = useRef(onCount);
  countRef.current = onCount;

  useEffect(() => {
    const engine = new SkyChartEngine({ onCount: (n) => countRef.current?.(n) });
    engine.mount(canvasRef.current);
    engineRef.current = engine;
    return () => engine.destroy();
  }, []);
  useEffect(() => { engineRef.current?.setData(objects, order); }, [objects, order]);
  useEffect(() => { if (target !== undefined) engineRef.current?.setTarget(target); }, [target]);
  useEffect(() => { engineRef.current?.setFamily(family || null); }, [family]);
  useEffect(() => { engineRef.current?.setFocus(focus || null); }, [focus]);
  useImperativeHandle(ref, () => ({ replay: () => engineRef.current?.replay() }), []);

  const objAt = (e) => {
    const h = engineRef.current?.hit(e);
    if (!h || h.best < 0) return null;
    const num = engineRef.current.MD[h.best][0];
    return { object: objects.find((o) => o.number === num), x: h.mx, y: h.my };
  };

  return (
    <div className="skychart">
      <canvas
        ref={canvasRef}
        className="skychart__canvas"
        role="img"
        aria-label={`Chart of the sky with all ${objects.length} Messier objects. ${order.length} are in your log and joined by a line in the order you found them.`}
        onPointerMove={(e) => { const t = objAt(e); setTip(t); onHover?.(t?.object?.number ?? null); canvasRef.current.style.cursor = t ? 'pointer' : 'default'; }}
        onPointerLeave={() => { setTip(null); onHover?.(null); }}
        onClick={(e) => { const t = objAt(e); if (t?.object) onPick?.(t.object); }}
      />
      {tip?.object && (
        <div className="skychart__tip" style={{ left: Math.min(Math.max(tip.x, 100), (canvasRef.current?.clientWidth || 1000) - 100), top: tip.y }}>
          <div className="skychart__tip-title">{tip.object.id}{tip.object.name ? `, ${tip.object.name}` : ''}</div>
          <div className="skychart__tip-sub">{tip.object.typeLabel}, {order.includes(tip.object.number) ? 'in your log' : 'not logged yet'}. Click to open.</div>
        </div>
      )}
    </div>
  );
});

export default SkyChart;
