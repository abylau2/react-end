export default function Spinner({ label }) {
  return (
    <svg className="spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'}>
      <path d="M12 3a9 9 0 1 1-9 9" />
    </svg>
  );
}
