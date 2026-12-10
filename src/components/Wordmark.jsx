import './Wordmark.css';

/** The Zenith wordmark: an eight-point engraved star and the name in Fell small capitals. */
export default function Wordmark({ className = '' }) {
  return (
    <span className={`wm ${className}`} aria-hidden="true">
      <svg className="wm__star" viewBox="-11 -11 22 22"><path d="M0-11L1.6-1.6 11 0 1.6 1.6 0 11-1.6 1.6-11 0-1.6-1.6Z" /><path className="wm__rays" d="M-6-6L-.8-.8M6-6L.8-.8M-6 6L-.8.8M6 6L.8.8" /></svg>
      <span className="wm__txt">Zenith</span>
    </span>
  );
}
