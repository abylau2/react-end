import { useState } from 'react';
import AtlasSymbol from '../components/AtlasSymbol.jsx';
import { Link } from 'react-router-dom';
import ObjectCard from '../components/ObjectCard.jsx';
import Pagination from '../components/Pagination.jsx';
import { ErrorState, EmptyState } from '../components/States.jsx';
import { useCatalogQuery, PAGE_SIZES, SORTS } from '../hooks/useCatalogQuery.js';
import { useUserData } from '../context/UserDataContext.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { TYPE_LABELS, SEASON_LABELS } from '../utils/format.js';
import { clearCatalogCache } from '../services/objectsApi.js';
import './CatalogPage.css';

const MAGS = [['', 'Any brightness'], ['5', 'Brighter than 5'], ['7', 'Brighter than 7'], ['8', 'Brighter than 8'], ['9', 'Brighter than 9']];
const SIZES = [['', 'Any size'], ['5', 'At least 5′'], ['10', 'At least 10′'], ['20', 'At least 20′'], ['60', 'At least 1°']];

export default function CatalogPage() {
  useDocumentTitle('Catalog');
  const { query, update, reset, searchInput, setSearchInput, activeCount, data, loading, error, reload } = useCatalogQuery();
  const { isGuest, observedIds } = useUserData();
  const [guestNote, setGuestNote] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const facets = data?.facets;
  const toggleType = (t) => update({ type: query.types.includes(t) ? query.types.filter((x) => x !== t) : [...query.types, t] });

  return (
    <div className="container page">
      <header className="catalog-head">
        <div>
          <h1 className="page-title">Messier catalog</h1>
          <p className="lede">110 deep-sky objects. Search runs on the server, and the address bar keeps your filters so you can share or bookmark them.</p>
        </div>
      </header>

      <div className="catalog">
        <aside className={`filters ${filtersOpen ? 'is-open' : ''}`} aria-label="Filters">
          <div className="field">
            <label className="field__label" htmlFor="catalog-q">Search by name, number or constellation</label>
            <input id="catalog-q" type="search" className="field__input" value={searchInput} placeholder="Orion, M31, spiral" onChange={(e) => setSearchInput(e.target.value)} autoComplete="off" />
          </div>
          <button type="button" className="btn btn--small filters__more" aria-expanded={filtersOpen} aria-controls="catalog-filters" onClick={() => setFiltersOpen((o) => !o)}>
            {filtersOpen ? 'Hide filters' : `More filters${activeCount ? ` (${activeCount})` : ''}`}
          </button>
          <div id="catalog-filters" className="filters__body">
          <fieldset className="filters__group">
            <legend className="field__label">Type</legend>
            <div className="atlas-key">
              {(facets?.types || Object.keys(TYPE_LABELS)).map((t) => (
                <button key={t} type="button" className="atlas-key__item" aria-pressed={query.types.includes(t)} onClick={() => toggleType(t)}>
                  <AtlasSymbol type={t} size={18} filled={query.types.includes(t)} />{TYPE_LABELS[t]}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="filters__group">
            <legend className="field__label">Best season</legend>
            <div className="chips">
              {['winter', 'spring', 'summer', 'autumn'].map((s) => (
                <button key={s} type="button" className="chip" aria-pressed={query.season === s} onClick={() => update({ season: query.season === s ? '' : s })}>{SEASON_LABELS[s]}</button>
              ))}
            </div>
          </fieldset>
          <div className="field">
            <label className="field__label" htmlFor="f-con">Constellation</label>
            <select id="f-con" className="field__input" value={query.constellation || ''} onChange={(e) => update({ constellation: e.target.value })}>
              <option value="">All constellations</option>
              {facets?.constellations.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="filters__pair">
            <div className="field">
              <label className="field__label" htmlFor="f-mag">Brightness</label>
              <select id="f-mag" className="field__input" value={query.magMax ?? ''} onChange={(e) => update({ magMax: e.target.value })}>
                {MAGS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="field__label" htmlFor="f-size">Apparent size</label>
              <select id="f-size" className="field__input" value={query.sizeMin ?? ''} onChange={(e) => update({ sizeMin: e.target.value })}>
                {SIZES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
          </div>
          <label className="filters__check">
            <input type="checkbox" checked={query.visible} onChange={(e) => update({ visible: e.target.checked ? '1' : '' })} />
            <span>Above 30° tonight over Almaty</span>
          </label>
          <button type="button" className="btn btn--small" onClick={reset} disabled={!activeCount}>Clear filters{activeCount ? ` (${activeCount})` : ''}</button>
          </div>
        </aside>

        <section className="results" aria-label="Results" aria-busy={loading}>
          {isGuest && guestNote && (
            <div className="notice catalog__guest" role="note">
              <span style={{ flex: 1 }}>You're browsing as a guest. Favorites stay on this device until you log in, then they move to your account.</span>
              <Link className="link" to="/login" state={{ from: '/catalog' }}>Log in</Link>
              <button type="button" className="icon-btn" aria-label="Dismiss guest notice" onClick={() => setGuestNote(false)}>×</button>
            </div>
          )}
          <div className="results__bar">
            <p className="num" aria-live="polite">{data ? `${data.meta.total} of 110 objects` : 'Loading'}{loading && data ? ', updating' : ''}</p>
            <div className="results__sort">
              <label htmlFor="f-sort" className="muted">Sort by</label>
              <select id="f-sort" className="field__input" value={query.sort} onChange={(e) => update({ sort: e.target.value })}>
                {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
              <button type="button" className="btn btn--small" onClick={() => update({ order: query.order === 'asc' ? 'desc' : 'asc' })} aria-label={`Order: ${query.order === 'asc' ? 'ascending' : 'descending'}. Switch`}>
                {query.order === 'asc' ? 'Ascending' : 'Descending'}
              </button>
            </div>
          </div>

          {error && !data ? <ErrorState error={error} onRetry={() => { clearCatalogCache(); reload(); }} title="The catalog didn't load" />
            : !data ? (
              <div className="grid" role="status" aria-label="Loading objects">
                {Array.from({ length: 8 }, (_, i) => <div key={i}><div className="skeleton" style={{ aspectRatio: '1', borderRadius: '50%', margin: 8 }} /><div className="skeleton" style={{ height: 20, width: '70%', marginTop: 14 }} /><div className="skeleton" style={{ height: 12, width: '45%', marginTop: 8 }} /></div>)}
              </div>
            ) : data.data.length === 0 ? (
              <EmptyState title="No objects match these filters" action={<button type="button" className="btn btn--primary" onClick={reset}>Clear filters</button>}>
                Try a fainter brightness limit, another season, or turn off the tonight filter.
              </EmptyState>
            ) : (
              <>
                {error && <p className="notice notice--error" role="alert">Showing the last results: {error.message}</p>}
                <div className={`grid ${loading ? 'is-loading' : ''}`}>
                  {data.data.map((o) => <ObjectCard key={o.id} object={o} observed={observedIds.has(o.id)} />)}
                </div>
                <div className="results__foot">
                  <Pagination page={data.meta.page} totalPages={data.meta.totalPages} onPage={(p) => { update({ page: String(p) }, { resetPage: false }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
                  <label className="results__size">
                    <span className="muted">Show</span>
                    <select className="field__input" value={query.limit} onChange={(e) => update({ limit: e.target.value })}>
                      {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                    <span className="muted">per page</span>
                  </label>
                </div>
              </>
            )}
        </section>
      </div>
    </div>
  );
}
