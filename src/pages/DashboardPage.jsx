import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import SkyChart from '../features/sky/SkyChart.jsx';
import Eyepiece from '../components/Eyepiece.jsx';
import AtlasSymbol from '../components/AtlasSymbol.jsx';
import { ErrorState, EmptyState } from '../components/States.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useSessions } from '../hooks/useSessions.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { useUserData } from '../context/UserDataContext.jsx';
import { listObjects } from '../services/objectsApi.js';
import { SITE } from '../services/config.js';
import { tonightDate } from '../../shared/astro.js';
import { fmtTime, fmtMinutes, TYPE_LABELS } from '../utils/format.js';
import { FAM_CODE } from '../features/sky/skyChartEngine.js';
import './DashboardPage.css';

const NUM_WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
const word = (n) => (n < NUM_WORDS.length ? NUM_WORDS[n] : String(n));
const monthKey = (iso) => iso.slice(0, 7);
const monthLabel = (key) => new Date(key + '-15T12:00:00Z').toLocaleString('en-GB', { month: 'short' });
const FAMILY_GROUPS = [['galaxy', 'Galaxies'], ['globular', 'Globular clusters'], ['open', 'Open clusters'], ['nebula', 'Nebulae']];
const groupOf = (type) => (type === 'planetary' ? 'nebula' : type === 'other' ? 'open' : type);

export default function DashboardPage() {
  useDocumentTitle('Dashboard');
  const navigate = useNavigate();
  const chartRef = useRef(null);
  const { observations, observedIds, status } = useUserData();
  const { sessions, loading: sLoading } = useSessions();
  const catalog = useFetch((signal) => listObjects({ limit: 120 }, { signal }), ['all']);
  const tonight = useFetch((signal) => listObjects({ visible: true, night: tonightDate(new Date(), SITE.tzOffsetMin), lat: SITE.lat, lon: SITE.lon, tz: SITE.tzOffsetMin, sort: 'magnitude', limit: 40 }, { signal }), ['tonight']);
  const [month, setMonth] = useState('all');
  const [family, setFamily] = useState(null);
  const [shown, setShown] = useState(0);

  const objects = catalog.data?.data || [];
  const byId = useMemo(() => Object.fromEntries(objects.map((o) => [o.id, o])), [objects]);
  const logged = useMemo(() => observations.slice().sort((a, b) => a.observedAt.localeCompare(b.observedAt)), [observations]);
  const months = useMemo(() => {
    const m = {};
    logged.forEach((o) => { const k = monthKey(o.observedAt); m[k] = (m[k] || 0) + 1; });
    return Object.entries(m).sort(([a], [b]) => a.localeCompare(b)).slice(-8);
  }, [logged]);

  // Everything below responds to the month filter: stats are recalculated up to the end of that month.
  const upto = month === 'all' ? logged : logged.filter((o) => monthKey(o.observedAt) <= month);
  const order = useMemo(() => logged.map((o) => byId[o.objectId]?.number).filter(Boolean), [logged, byId]);
  const stats = useMemo(() => {
    const pastSessions = sessions.filter((s) => month === 'all' || s.date.slice(0, 7) <= month);
    const minutes = pastSessions.reduce((sum, s) => sum + (s.plannedMinutes || 0), 0);
    const nights = new Set(upto.map((o) => o.observedAt.slice(0, 10))).size;
    const fam = FAMILY_GROUPS.map(([k, label]) => ({ k, label, n: upto.filter((o) => groupOf(o.type) === k).length, of: objects.filter((x) => groupOf(x.type) === k).length }));
    const best = months.reduce((a, b) => (b[1] > (a?.[1] || 0) ? b : a), null);
    return { count: upto.length, pct: Math.round((upto.length / 110) * 100), sessions: pastSessions.length, minutes, nights, perNight: nights ? (upto.length / nights).toFixed(1) : '0', fam, best };
  }, [upto, sessions, objects, months, month]);
  const lead = stats.fam.slice().sort((a, b) => b.n - a.n)[0];
  const todo = (tonight.data?.data || []).filter((o) => !observedIds.has(o.id)).slice(0, 6);
  const famCode = family ? FAM_CODE[family] : null;
  const [focus, setFocus] = useState(null);
  const [chartHover, setChartHover] = useState(null);

  if (catalog.error && !catalog.data) return <div className="container page"><ErrorState error={catalog.error} onRetry={catalog.reload} /></div>;

  return (
    <div className="container page">
      <h1 className="page-title dash-title">
        {status === 'loading' ? 'Your sky so far' : logged.length === 0 ? 'Your sky is still empty' : `${word(logged.length)} down, ${110 - logged.length} to go`}
      </h1>
      <p className="lede">Every Messier object on one chart of the sky. Lit points are in your log, and the line follows the order you found them. Click any point to open it.</p>

      <div className="dash-chart">
        <div className="dash-chart__count" aria-hidden="true"><span className="num">{shown}</span><span>of 110 found</span></div>
        {objects.length ? (
          <SkyChart ref={chartRef} objects={objects} order={order} target={month === 'all' ? order.length : upto.length} family={famCode} focus={focus} onHover={setChartHover} onCount={setShown} onPick={(o) => navigate(`/catalog/${o.id}`)} />
        ) : <div className="skeleton" style={{ position: 'absolute', inset: 0 }} role="status" aria-label="Loading chart" />}
      </div>

      <section className="dash-todo">
        <h2 className="section-title">Still to find tonight</h2>
        <p className="muted" style={{ marginTop: 6 }}>Above 30° tonight and not in your log yet, with the time each is highest. Point at a row to find it on the chart.</p>
        {tonight.error ? <ErrorState error={tonight.error} onRetry={tonight.reload} />
          : !tonight.data ? <div className="skeleton" style={{ height: 120, marginTop: 20 }} />
          : todo.length === 0 ? <EmptyState title="You've seen everything that's up tonight">Try another night, or a session at a darker site.</EmptyState>
          : (
            <ul className="dash-todo__list">
              {todo.map((o) => (
                <li key={o.id} className={chartHover === o.number ? 'is-hot' : ''} onPointerEnter={() => setFocus(o.number)} onPointerLeave={() => setFocus(null)} onFocus={() => setFocus(o.number)} onBlur={() => setFocus(null)}>
                  <Link to={`/catalog/${o.id}`} className="dash-todo__obj">
                    <Eyepiece object={o} size={56} />
                    <span className="dash-todo__num mnum">{o.id}</span>
                    <span className="dash-todo__name">{o.name || o.constellation}</span>
                  </Link>
                  <span className="dash-todo__when num">{fmtTime(o.tonight.peakTime)}</span>
                  <span className="dash-todo__alt num">{o.tonight.peakAlt}°</span>
                </li>
              ))}
            </ul>
          )}
      </section>

      <div className="dash-controls">
        <div className="dash-months">
          <div className="dash-controls__head">
            <h2 className="dash-h2">Month by month</h2>
            <button type="button" className="btn btn--small" onClick={() => { setMonth('all'); chartRef.current?.replay(); }} disabled={!order.length}>Replay the trail</button>
          </div>
          {months.length >= 3 ? (
            <div className="dash-bars" role="group" aria-label="Filter by month">
              {months.map(([k, n]) => (
                <button key={k} type="button" className="dash-bar" aria-pressed={month === k} onClick={() => setMonth(month === k ? 'all' : k)} aria-label={`${monthLabel(k)}: ${n} new objects. Show the log up to this month`}>
                  <span className="num">{n}</span>
                  <span className="dash-bar__fill" style={{ height: `${(n / Math.max(...months.map((m) => m[1]))) * 100}px` }} />
                  <span>{monthLabel(k)}</span>
                </button>
              ))}
              <button type="button" className="dash-bar dash-bar--all" aria-pressed={month === 'all'} onClick={() => setMonth('all')}><span>All months</span></button>
            </div>
          ) : months.length ? <p className="dash-months__line">{months.length === 1 ? `All ${months[0][1]} found in ${monthLabel(months[0][0])}.` : `${months[0][1]} in ${monthLabel(months[0][0])} and ${months[1][1]} in ${monthLabel(months[1][0])}.`} The chart by month appears once your log spans three months.</p>
            : <p className="muted">Log an object and your months appear here.</p>}
        </div>
        <div className="dash-types">
          <h2 className="dash-h2">By kind</h2>
          <div className="dash-fams" role="group" aria-label="Highlight a type on the chart">
            {stats.fam.map((f) => (
              <button key={f.k} type="button" className="dash-fam" aria-pressed={family === f.k} onClick={() => setFamily(family === f.k ? null : f.k)} aria-label={`${f.label}: ${f.n} of ${f.of} found. Highlight them on the chart`}>
                <span className="dash-fam__top"><span>{f.label}</span><span className="num">{f.n} of {f.of}</span></span>
                {/* one atlas mark per object of this kind; the found ones are filled in */}
                <span className="dash-fam__tally" aria-hidden="true">
                  {Array.from({ length: f.of }, (_, i) => <AtlasSymbol key={i} type={f.k} size={11} filled={i < f.n} />)}
                </span>
              </button>
            ))}
          </div>
          {family && <Link className="link dash-types__link" to={`/catalog?type=${family === 'nebula' ? 'nebula,planetary' : family}`}>See all {TYPE_LABELS[family].toLowerCase()} in the catalog</Link>}
        </div>
      </div>

      <section className="dash-stats" aria-label="Statistics">
        <p className="dash-stats__lead">
          {stats.count === 0
            ? 'Nothing logged yet. Mark an object as observed from a session or its page and your statistics start here.'
            : `${stats.count} objects ${month === 'all' ? 'so far' : 'by the end of ' + monthLabel(month)}. ${lead.label} lead with ${lead.n}${stats.best ? `, and ${monthLabel(stats.best[0])} was your best month` : ''}.`}
        </p>
        <p className="dash-stats__more">
          That is <strong className="num">{stats.pct}%</strong> of the Messier list.{' '}
          {sLoading ? '' : <>You have <strong className="num">{stats.sessions} {stats.sessions === 1 ? 'session' : 'sessions'}</strong> planned with <strong className="num">{fmtMinutes(stats.minutes)}</strong> of viewing time, and find <strong className="num">{stats.perNight}</strong> new objects on an average night out.</>}
        </p>
      </section>

    </div>
  );
}
