import './Wordmark.css';

/**
 * The Zenith wordmark. The logo is the name itself: the dot of the "i" is a star
 * standing straight overhead, the point the word means. Hovering the link lets it rise
 * along a hairline meridian, the way a star climbs to the zenith.
 */
export default function Wordmark({ className = '' }) {
  return (
    <span className={`wm ${className}`} aria-hidden="true">
      <span className="wm__txt">zen</span>
      <span className="wm__i">
        ı
        <span className="wm__meridian" />
        <svg className="wm__star" viewBox="0 0 20 20"><path d="M10 0 C10.7 6.6 13.4 9.3 20 10 C13.4 10.7 10.7 13.4 10 20 C9.3 13.4 6.6 10.7 0 10 C6.6 9.3 9.3 6.6 10 0Z" /></svg>
      </span>
      <span className="wm__txt">th</span>
    </span>
  );
}
