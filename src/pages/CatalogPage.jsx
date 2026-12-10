import { useEffect, useState } from 'react';
import AtlasSymbol from '../components/AtlasSymbol.jsx';
import { Link } from 'react-router-dom';
import ObjectCard from '../components/ObjectCard.jsx';
import Pagination from '../components/Pagination.jsx';
import { ErrorState, EmptyState } from '../components/States.jsx';
import { useCatalogQuery, PAGE_SIZES } from '../hooks/useCatalogQuery.js';
import { useUserData } from '../context/UserDataContext.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { TYPE_LABELS, fmtMag, fmtSize, fmtTime } from '../utils/format.js';
import { storage } from '../services/storage.js';
import FlyLink from '../features/fly/FlyLink.jsx';
import { clearCatalogCache } from '../services/objectsApi.js';
import './CatalogPage.css';

// months on the season ruler; each belongs to the season the catalog files it under
const MONTHS = [['Jan', 'winter'], ['Feb', 'winter'], ['Mar', 'spring'], ['Apr', 'spring'], ['May', 'spring'], ['Jun', 'summer'], ['Jul', 'summer'], ['Aug', 'summer'], ['Sep', 'autumn'], ['Oct', 'autumn'], ['Nov', 'autumn'], ['Dec', 'winter']];
const SEASON_TEXT = { winter: 'December to February', spring: 'March to May', summer: 'June to August', autumn: 'September to November' };
// sort tabs: each picks a field and the direction that makes sense for it
const TABS = [['number', 'asc', 'Number'], ['size', 'desc', 'Size on the sky'], ['magnitude', 'asc', 'Brightest'], ['distance', 'asc', 'Nearest']];
const MAG_ANY = 10;
const SIZES = [['', 'Any size'], ['5', 'At least 5′'], ['10', 'At least 10′'], ['20', 'At least 20′'], ['60', 'At least 1°']];

export default function CatalogPage() {
  useDocumentTitle('Catalogue');
  const { query, update, reset, searchInput, setSearchInput, activeCount, data, loading, error, reload } = useCatalogQuery();
  const { isGuest, observedIds } = useUserData();
  const [guestNote, setGuestNote] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [view, setView] = useState(() => storage.get('catalogView', 'pictures'));
  useEffect(() => { storage.set('catalogView', view); }, [view]);
  const [mag, setMag] = useState(query.magMax ?? MAG_ANY);
  useEffect(() => { setMag(query.magMax ?? MAG_ANY); }, [query.magMax]);
  const commitMag = () => update({ magMax: Number(mag) >= MAG_ANY ? '' : String(mag) });
  const facets = data?.facets;
  const toggleType = (t) => update({ type: query.types.includes(t) ? query.types.filter((x) => x !== t) : [...query.types, t] });

  return (
    <div className="container page">
      <header className="catalog-head">
        <div className="catalog-head__main">
          <p className="eyebrow">After Charles Messier, Paris, 1781</p>
          <h1 className="catalog-head__title">Catalogue des Nébuleuses</h1>
          <p className="lede">One hundred and ten nebulae and star clusters. Each plate is printed in the colours of the night. Hold the pointer over one and it comes into focus, the way it does at the eyepiece.</p>
        </div>
        {data?.meta && query.visible && <p className="catalog-head__note">{data.meta.total} plates are above the ridge tonight.</p>}
      </header>

      <div className="catalog">
        <aside className={`filters ${filtersOpen ? 'is-open' : ''}`} aria-label="Filters">
          <div className="field">
            <label className="field__label" htmlFor="catalog-q">Find a plate</label>
            <input id="catalog-q" type="search" className="field__input" value={searchInput} placeholder="Orion, M 31, spiral" onChange={(e) => setSearchInput(e.target.value)} autoComplete="off" />
          </div>
          <button type="button" className="btn btn--small filters__more" aria-expanded={filtersOpen} aria-controls="catalog-filters" onClick={() => setFiltersOpen((o) => !o)}>
            {filtersOpen ? 'Hide filters' : `More filters${activeCount ? ` (${activeCount})` : ''}`}
          </button>
          <div id="catalog-filters" className="filters__body">
          <fieldset className="filters__group">
            <legend className="field__label">Index of kinds</legend>
            <div className="atlas-key">
              {(facets?.types || Object.keys(TYPE_LABELS)).map((t) => (
                <button key={t} type="button" className="atlas-key__item" aria-pressed={query.types.includes(t)} onClick={() => toggleType(t)}>
                  <AtlasSymbol type={t} size={18} filled={query.types.includes(t)} /><span>{TYPE_LABELS[t]}</span><span className="atlas-key__dots" aria-hidden="true" />
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="filters__group">
            <legend className="field__label">Best in the month of</legend>
            <div className="season-ruler">
              {MONTHS.map(([m, s], i) => (
                <button key={i} type="button" className={`season-ruler__m ${query.season === s ? 'is-on' : ''}`} aria-pressed={query.season === s} aria-label={`${SEASON_TEXT[s]}${query.season === s ? ', selected' : ''}`} onClick={() => update({ season: query.season === s ? '' : s })}>
                  {m}
                </button>
              ))}
            </div>
            <p className="filters__hint">{query.season ? `Best ${SEASON_TEXT[query.season]}. Click again to clear.` : 'Click a month to see what is best then.'}</p>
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
              <label className="field__label" htmlFor="f-mag">{Number(mag) >= MAG_ANY ? 'Any brightness' : `Brighter than magnitude ${mag}`}</label>
              <input id="f-mag" type="range" className="mag-scale" min="4" max={MAG_ANY} step="1" value={mag}
                onChange={(e) => setMag(Number(e.target.value))} onPointerUp={commitMag} onKeyUp={commitMag} onBlur={commitMag}
                aria-valuetext={Number(mag) >= MAG_ANY ? 'Any brightness' : `Brighter than magnitude ${mag}`} />
              <span className="mag-scale__ends" aria-hidden="true"><span>Bright</span><span>Faint</span></span>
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
            <span>Only what is above the ridge tonight</span>
          </label>
          <button type="button" className="btn btn--small" onClick={reset} disabled={!activeCount}>Clear filters{activeCount ? ` (${activeCount})` : ''}</button>
          </div>
        </aside>

        <section className="results" aria-label="Results" aria-busy={loading}>
          {isGuest && guestNote && (
            <p className="catalog__guest" role="note">
              Favorites you save as a guest stay on this device. <Link className="link" to="/login" state={{ from: '/catalog' }}>Log in</Link> to keep them in your account.
              <button type="button" className="icon-btn" aria-label="Dismiss guest note" onClick={() => setGuestNote(false)}>×</button>
            </p>
          )}
          <div className="results__bar">
            <p className="num" aria-live="polite">{data ? `${data.meta.total} plates of 110` : 'Loading'}{loading && data ? ', updating' : ''}</p>
            <div className="results__sort" role="group" aria-label="Order">
              {TABS.map(([sort, order, label]) => (
                <button key={sort} type="button" className="text-tab" aria-pressed={query.sort === sort} onClick={() => update({ sort, order })}>{label}</button>
              ))}
              <span className="results__sep" aria-hidden="true" />
              <button type="button" className="text-tab" aria-pressed={view === 'table'} onClick={() => setView(view === 'table' ? 'pictures' : 'table')}>As a table</button>
            </div>
          </div>

          {error && !data ? <ErrorState error={error} onRetry={() => { clearCatalogCache(); reload(); }} title="The catalog didn't load" />
            : !data ? (
              <div className="grid" role="status" aria-label="Loading objects">
                {Array.from({ length: 8 }, (_, i) => <div key={i}><div className="skeleton" style={{ aspectRatio: '1' }} /><div className="skeleton" style={{ height: 20, width: '70%', marginTop: 14 }} /><div className="skeleton" style={{ height: 12, width: '45%', marginTop: 8 }} /></div>)}
              </div>
            ) : data.data.length === 0 ? (
              <EmptyState title="No objects match these filters" action={<button type="button" className="btn btn--primary" onClick={reset}>Clear filters</button>}>
                Try a fainter brightness limit, another season, or turn off the tonight filter.
              </EmptyState>
            ) : (
              <>
                {error && <p className="notice notice--error" role="alert">Showing the last results: {error.message}</p>}
                {view === 'table' ? (
                  <div className={`cat-table-wrap ${loading ? 'is-loading' : ''}`}>
                    <table className="cat-table">
                      <thead><tr><th scope="col">Number</th><th scope="col">Name</th><th scope="col">Kind</th><th scope="col">Constellation</th><th scope="col" className="r">Magnitude</th><th scope="col" className="r">Size</th>{data.data.some((o) => o.tonight) && <th scope="col" className="r">Highest tonight</th>}</tr></thead>
                      <tbody>
                        {data.data.map((o) => (
                          <tr key={o.id} className={observedIds.has(o.id) ? 'is-seen' : ''}>
                            <th scope="row"><FlyLink object={o} className="mnum cat-table__num">{o.id}</FlyLink></th>
                            <td>{o.name || '—'}</td>
                            <td><span className="cat-table__kind"><AtlasSymbol type={o.type} size={14} filled={observedIds.has(o.id)} />{o.typeLabel}</span></td>
                            <td>{o.constellation}</td>
                            <td className="r num">{fmtMag(o.magnitude)}</td>
                            <td className="r num">{fmtSize(o.size)}</td>
                            {data.data.some((x) => x.tonight) && <td className="r num">{o.tonight ? `${fmtTime(o.tonight.peakTime)}, ${o.tonight.peakAlt}°` : '—'}</td>}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className={`grid ${loading ? 'is-loading' : ''}`}>
                    {data.data.map((o) => <ObjectCard key={o.id} object={o} observed={observedIds.has(o.id)} />)}
                  </div>
                )}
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
