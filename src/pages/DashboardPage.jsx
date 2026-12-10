import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import CountUp from '../components/CountUp.jsx';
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
import { useAuth } from '../context/AuthContext.jsx';
import './DashboardPage.css';

const monthKey = (iso) => iso.slice(0, 7);
const monthLabel = (key) => new Date(key + '-15T12:00:00Z').toLocaleString('en-GB', { month: 'short' });
const FAMILY_GROUPS = [['galaxy', 'Galaxies'], ['globular', 'Globular clusters'], ['open', 'Open clusters'], ['nebula', 'Nebulae']];
const groupOf = (type) => (type === 'planetary' ? 'nebula' : type === 'other' ? 'open' : type);

/** Every Messier object on a planisphere (pole at the centre). Seen ones glow and a dashed trail joins them in the order found. */
function LogDisc({ objects, order, seen, family, replayKey, onPick }) {
  const C = 320, R = 290;
  const pos = (ra, dec) => { const a = (ra * 15 - 90) * (Math.PI / 180), r = ((90 - dec) / 128) * R; return [C + r * Math.cos(a), C + r * Math.sin(a)]; };
  const byNum = Object.fromEntries(objects.map((o) => [o.number, o]));
  const trail = order.map((n) => byNum[n]).filter(Boolean).map((o) => pos(o.ra, o.dec));
  const trailD = trail.length > 1 ? 'M' + trail.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L') : '';
  const count = seen.size;
  return (
    <svg className="ldisc" viewBox="-24 -24 688 688" role="img" aria-label={`Planisphere of all 110 Messier objects; ${count} you have seen are lit and joined in the order you found them`}>
      <circle cx={C} cy={C} r={R} className="ldisc__face" />
      {[60, 30, 0, -30].map((d) => <circle key={d} cx={C} cy={C} r={((90 - d) / 128) * R} className="ldisc__grid" />)}
      {Array.from({ length: 12 }, (_, h) => { const a = (h * 30 - 90) * (Math.PI / 180); return <path key={h} d={`M${C} ${C}L${C + R * Math.cos(a)} ${C + R * Math.sin(a)}`} className="ldisc__grid" />; })}
      {Array.from({ length: 8 }, (_, k) => { const h = k * 3, a = (h * 15 - 90) * (Math.PI / 180); return <text key={h} x={C + (R + 24) * Math.cos(a)} y={C + (R + 24) * Math.sin(a) + 5} className="ldisc__hour">{h}h</text>; })}
      {Array.from({ length: 110 }, (_, i) => {
        const a = (i / 110) * Math.PI * 2 - Math.PI / 2, on = i < count;
        return <path key={i} d={`M${C + (R + 4) * Math.cos(a)} ${C + (R + 4) * Math.sin(a)}L${C + (R + (on ? 14 : 9)) * Math.cos(a)} ${C + (R + (on ? 14 : 9)) * Math.sin(a)}`} className={on ? 'ldisc__tick is-on' : 'ldisc__tick'} style={on ? { animationDelay: `${0.3 + i * 0.05}s` } : undefined} />;
      })}
      {trailD && <path key={replayKey} d={trailD} className="ldisc__trail" />}
      {objects.map((o) => {
        const [x, y] = pos(o.ra, o.dec), lit = seen.has(o.id), dim = family && groupOf(o.type) !== family;
        return (
          <g key={o.id} className={`ldisc__pt ${lit ? 'is-lit' : ''} ${dim ? 'is-dim' : ''}`} onClick={() => onPick(o)} tabIndex={-1}>
            <title>{`${o.id}${o.name && o.name !== o.id ? `, ${o.name}` : ''}${lit ? ', seen' : ''}`}</title>
            {lit && <circle cx={x} cy={y} r="10" className="ldisc__glow" />}
            <circle cx={x} cy={y} r={lit ? 3.8 : 2.3} />
            {lit && <text x={x + 11} y={y + 5} className="ldisc__label">{o.id.replace(/^M(\d)/, 'M $1')}</text>}
          </g>
        );
      })}
      <circle cx={C} cy={C} r="3" className="ldisc__pole" />
    </svg>
  );
}

export default function DashboardPage() {
  useDocumentTitle('Logbook');
  const navigate = useNavigate();
  const { user } = useAuth();
  const [replayKey, setReplayKey] = useState(0);
  const { observations, observedIds, status } = useUserData();
  const { sessions, loading: sLoading } = useSessions();
  const catalog = useFetch((signal) => listObjects({ limit: 120 }, { signal }), ['all']);
  const tonight = useFetch((signal) => listObjects({ visible: true, night: tonightDate(new Date(), SITE.tzOffsetMin), lat: SITE.lat, lon: SITE.lon, tz: SITE.tzOffsetMin, sort: 'magnitude', limit: 40 }, { signal }), ['tonight']);
  const [month, setMonth] = useState('all');
  const [family, setFamily] = useState(null);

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
  const seenUpto = useMemo(() => new Set(upto.map((o) => o.objectId)), [upto]);
  const recent = logged.slice().reverse().slice(0, 6);

  if (catalog.error && !catalog.data) return <div className="container page"><ErrorState error={catalog.error} onRetry={catalog.reload} /></div>;

  return (
    <div className="container page logbook">
      <section className="lb-top">
        <div className="lb-disc">
          {objects.length
            ? <LogDisc objects={objects} order={month === 'all' ? order : order.slice(0, upto.length)} seen={seenUpto} family={family} replayKey={replayKey} onPick={(o) => navigate(`/catalog/${o.id}`)} />
            : <div className="skeleton" style={{ aspectRatio: '1', borderRadius: '50%' }} role="status" aria-label="Loading chart" />}
        </div>
        <div className="lb-top__text">
          <p className="eyebrow">Logbook{user?.displayName ? ` of ${user.displayName.split(' ')[0]}` : ''}</p>
          <h1 className="lb-count"><span className="mnum lb-count__n"><CountUp value={stats.count} /></span><span className="lb-count__of">of 110 plates seen</span></h1>
          <p className="lb-lead">
            {status === 'loading' ? 'Loading your log.' : stats.count === 0
              ? 'Nothing logged yet. Mark an object as seen from a session or its page and it lights up on the disc.'
              : `${lead.label} lead with ${lead.n}${stats.best ? `, and ${monthLabel(stats.best[0])} has been your best month` : ''}. The dashed line joins the plates in the order you found them${month === 'all' ? '' : `, up to the end of ${monthLabel(month)}`}.`}
          </p>
          <div className="lb-ctas">
            <Link className="btn btn--primary" to="/catalog?visible=1&sort=magnitude">Find the next one tonight</Link>
            <button type="button" className="link" onClick={() => { setMonth('all'); setReplayKey((k) => k + 1); }} disabled={!order.length}>Replay the trail</button>
          </div>
        </div>
      </section>

      <dl className="lb-stats num">
        <div><dt>Plates seen</dt><dd>{stats.count}<span>, {stats.pct}% of the list</span></dd></div>
        <div><dt>Nights out</dt><dd>{stats.nights}<span>, {stats.perNight} new on an average night</span></dd></div>
        <div><dt>Sessions planned</dt><dd>{sLoading ? '…' : stats.sessions}</dd></div>
        <div><dt>Planned viewing</dt><dd>{sLoading ? '…' : fmtMinutes(stats.minutes)}</dd></div>
      </dl>

      <div className="lb-cols">
        <section className="lb-kinds" aria-label="Seen by kind">
          <h2 className="section-title">By kind</h2>
          <p className="muted lb-hint">Choose a kind to light only those on the disc.</p>
          {stats.fam.map((f, fi) => (
            <button key={f.k} type="button" className="lb-fam" aria-pressed={family === f.k} onClick={() => setFamily(family === f.k ? null : f.k)} aria-label={`${f.label}: ${f.n} of ${f.of} seen. Highlight them on the disc`}>
              <span className="lb-fam__top"><span>{f.label}</span><span className="num">{f.n} of {f.of}</span></span>
              <span className="lb-fam__tally" aria-hidden="true">
                {Array.from({ length: f.of }, (_, i) => <span key={i} className={i < f.n ? 'is-found' : ''} style={i < f.n ? { animationDelay: `${0.4 + fi * 0.15 + i * 0.05}s` } : undefined}><AtlasSymbol type={f.k} size={12} filled={i < f.n} /></span>)}
              </span>
            </button>
          ))}
          {family && <Link className="link lb-kinds__link" to={`/catalog?type=${family === 'nebula' ? 'nebula,planetary' : family}`}>See all {TYPE_LABELS[family].toLowerCase()} in the catalogue</Link>}
          {months.length >= 2 && (
            <>
              <h2 className="section-title lb-months-title">By month</h2>
              <div className="lb-bars" role="group" aria-label="Show the log up to a month">
                {months.map(([k, n]) => (
                  <button key={k} type="button" className="lb-bar" aria-pressed={month === k} onClick={() => setMonth(month === k ? 'all' : k)} aria-label={`${monthLabel(k)}: ${n} new objects. Show the log up to this month`}>
                    <span className="num">{n}</span>
                    <span className="lb-bar__fill" style={{ height: `${(n / Math.max(...months.map((m) => m[1]))) * 90}px` }} />
                    <span>{monthLabel(k)}</span>
                  </button>
                ))}
                <button type="button" className="lb-bar lb-bar--all" aria-pressed={month === 'all'} onClick={() => setMonth('all')}><span>All</span></button>
              </div>
            </>
          )}
        </section>

        <section className="lb-entries" aria-label="Entries">
          <h2 className="section-title">Entries</h2>
          {recent.length === 0 ? <p className="muted lb-hint">Your first entry appears here the night you tick something off.</p> : (
            <ol className="lb-list">
              {recent.map((o) => (
                <li key={o.objectId}>
                  <span className="lb-list__when num">{new Date(o.observedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}<br />{fmtTime(o.observedAt)}</span>
                  <Link to={`/catalog/${o.objectId}`} className="lb-list__what"><span className="mnum">{o.objectId.replace(/^M(\d)/, 'M $1')}</span> <span>{o.name !== o.objectId ? o.name : ''}</span>{o.notes && <em>{o.notes}</em>}</Link>
                </li>
              ))}
            </ol>
          )}
          <h2 className="section-title lb-todo-title">Still to find tonight</h2>
          {tonight.error ? <ErrorState error={tonight.error} onRetry={tonight.reload} />
            : !tonight.data ? <div className="skeleton" style={{ height: 120, marginTop: 16 }} />
            : todo.length === 0 ? <EmptyState title="You've seen everything that's up tonight">Try another night, or a session at a darker site.</EmptyState>
            : (
              <ul className="lb-todo">
                {todo.map((o) => (
                  <li key={o.id}>
                    <Link to={`/catalog/${o.id}`}>
                      <span className="lb-todo__thumb">{o.image && <img src={o.image} alt="" loading="lazy" />}</span>
                      <span className="mnum">{o.id.replace(/^M(\d)/, 'M $1')}</span><span className="lb-todo__name">{o.name || o.constellation}</span>
                    </Link>
                    <span className="num lb-todo__when">{fmtTime(o.tonight.peakTime)}, {o.tonight.peakAlt}°</span>
                  </li>
                ))}
              </ul>
            )}
        </section>
      </div>
    </div>
  );
}
