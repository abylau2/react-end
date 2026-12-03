import { useCallback, useEffect, useRef, useState } from 'react';
import { FxEngine } from './fxEngine.js';
import './FxStage.css';

const CAPTIONS = {
  idle: 'Betelgeuse, 550 light-years away, is a red supergiant running out of fuel.',
  collapse: 'The iron core collapses in under a second.',
  blast: 'The shock wave breaks out and the star is gone.',
  after: 'For weeks it would rival the Moon. What remains is a spinning neutron star in a cloud of its own debris.',
  sun: 'Our Sun, 150 million km away. Click the surface to launch a flare.'
};

/** Two simulations: Betelgeuse going supernova, and the Sun with spots and flares. */
export default function FxStage() {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const [mode, setMode] = useState('nova');
  const [phase, setPhase] = useState('idle');
  const [exploded, setExploded] = useState(false);

  useEffect(() => {
    const engine = new FxEngine({ onPhase: setPhase });
    engine.mount(canvasRef.current);
    engineRef.current = engine;
    return () => engine.destroy();
  }, []);

  const pick = useCallback((m) => {
    setMode(m);
    engineRef.current.setMode(m);
    setPhase(m === 'sun' ? 'sun' : exploded ? 'after' : 'idle');
  }, [exploded]);

  const act = () => {
    const e = engineRef.current;
    if (mode === 'sun') return e.flare();
    if (exploded) { e.reset(); setExploded(false); setPhase('idle'); } else { e.boom(); setExploded(true); }
  };

  const caption = CAPTIONS[mode === 'sun' ? 'sun' : phase === 'sun' ? 'idle' : phase] || CAPTIONS.idle;

  return (
    <section className="fx" aria-labelledby="fx-title">
      <div className="container fx__head">
        <div>
          <h2 id="fx-title" className="section-title">Watch a star end, or look at ours</h2>
          <p className="lede">Two simulations. They are not data, but the sequence is how it goes.</p>
        </div>
        <div className="tabs" role="tablist" aria-label="Simulation">
          {[['nova', 'Betelgeuse supernova'], ['sun', 'Our Sun']].map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={mode === k} onClick={() => pick(k)}>{l}</button>
          ))}
        </div>
      </div>
      <div className="fx__stage">
        <canvas
          ref={canvasRef}
          className="fx__canvas"
          role="img"
          aria-label={mode === 'sun' ? 'Animated Sun with sunspots and solar flares.' : 'Animation of a red supergiant collapsing and exploding as a supernova.'}
          onPointerDown={(e) => engineRef.current?.onFxDown(e)}
        />
        <div className="container fx__caption">
          <div>
            <p className="fx__text" aria-live="polite">{caption}</p>
            <p className="fx__note">{mode === 'sun' ? 'Never look at the Sun through a telescope or binoculars without a certified solar filter.' : 'Betelgeuse will explode some time in the next 100,000 years. This is a simulation.'}</p>
          </div>
          <button type="button" className="btn btn--primary" onClick={act}>{mode === 'sun' ? 'Launch a flare' : exploded ? 'Reset the star' : 'Detonate Betelgeuse'}</button>
        </div>
      </div>
    </section>
  );
}
