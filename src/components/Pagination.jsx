/** Page buttons with a compact window around the current page. */
export default function Pagination({ page, totalPages, onPage }) {
  if (totalPages <= 1) return null;
  const pages = [];
  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || Math.abs(p - page) <= 1) pages.push(p);
    else if (pages[pages.length - 1] !== '…') pages.push('…');
  }
  return (
    <nav className="pager" aria-label="Pages">
      <button type="button" className="btn btn--small" onClick={() => onPage(page - 1)} disabled={page <= 1}>Previous</button>
      <ol className="pager__list">
        {pages.map((p, i) => (
          <li key={i}>
            {p === '…'
              ? <span className="pager__gap" aria-hidden="true">…</span>
              : <button type="button" className="pager__num num" aria-current={p === page ? 'page' : undefined} aria-label={`Page ${p}`} onClick={() => onPage(p)}>{p}</button>}
          </li>
        ))}
      </ol>
      <button type="button" className="btn btn--small" onClick={() => onPage(page + 1)} disabled={page >= totalPages}>Next</button>
    </nav>
  );
}
