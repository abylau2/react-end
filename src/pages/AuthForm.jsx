import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Field from '../components/Field.jsx';
import Spinner from '../components/Spinner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useAuthSky } from '../features/sky/AuthSky.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { passwordRules, validateLogin, validateSignup } from '../utils/validation.js';


/** Shared form for /login and /signup. */
export default function AuthForm({ mode }) {
  const signup = mode === 'signup';
  useDocumentTitle(signup ? 'Sign up' : 'Log in');
  const { user, isReady, signIn, signUp } = useAuth();
  const { jump } = useAuthSky();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';
  const [form, setForm] = useState({ displayName: '', email: '', password: '', confirm: '' });
  const [show, setShow] = useState(false);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [done, setDone] = useState(false);
  const errors = tried ? (signup ? validateSignup(form) : validateLogin(form)) : {};
  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setAuthError(''); };
  const rules = passwordRules(form.password);

  if (isReady && user && !busy && !done) return <Navigate to={from} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setTried(true);
    const errs = signup ? validateSignup(form) : validateLogin(form);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      if (signup) await signUp(form); else await signIn(form);
      setDone(true);
      jump();
      setTimeout(() => navigate(from, { replace: true }), 1800);
    } catch (err) {
      setAuthError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className={`auth-card ${done ? 'is-signed' : ''}`}>
      <nav className="auth-tabs" aria-label="Account">
        <Link to="/login" state={location.state} aria-current={!signup ? 'page' : undefined}>Log in</Link>
        <Link to="/signup" state={location.state} aria-current={signup ? 'page' : undefined}>Create account</Link>
      </nav>
      {location.state?.reason === 'protected' && !signup && (
        <p className="notice" role="status">That page belongs to your account. Log in and you'll go straight back to it.</p>
      )}
      <h1 className="auth-card__title">{signup ? 'Start a free logbook' : 'Welcome back'}</h1>
      <form onSubmit={submit} noValidate className="auth-form">
        {signup && <Field label="Name" value={form.displayName} onChange={set('displayName')} error={errors.displayName} autoComplete="name" />}
        <Field label="Email" type="email" value={form.email} onChange={set('email')} error={errors.email} autoComplete="email" />
        <Field label="Password" error={errors.password}>
          {(a) => (
            <div className="pw">
              <input {...a} className="field__input" type={show ? 'text' : 'password'} value={form.password} onChange={set('password')} autoComplete={signup ? 'new-password' : 'current-password'} />
              <button type="button" className="pw__toggle" aria-pressed={show} onClick={() => setShow((s) => !s)}>{show ? 'Hide' : 'Show'}</button>
            </div>
          )}
        </Field>
        {signup && (
          <>
            <ul className="rules" aria-label="Password rules">
              {rules.map((r) => <li key={r.id} className={r.ok ? 'is-ok' : tried ? 'is-bad' : ''}>{r.ok ? '✓' : '–'} {r.text}<span className="sr-only">{r.ok ? ', met' : ', not met'}</span></li>)}
            </ul>
            <Field label="Confirm password" type={show ? 'text' : 'password'} value={form.confirm} onChange={set('confirm')} error={errors.confirm} autoComplete="new-password" />
          </>
        )}
        <button type="submit" className="btn btn--primary auth-form__submit" disabled={busy} aria-busy={busy}>
          {busy && <Spinner />}{busy ? (done ? 'Clear skies' : signup ? 'Opening your logbook' : 'Checking your details') : signup ? 'Create my logbook' : 'Log in'}
        </button>
        {authError && <p className="notice notice--error" role="alert">{authError}</p>}
      </form>
      <p className="auth-card__foot">{signup ? 'Free. Your log stays on your account.' : 'New here? Create an account in a minute.'}</p>
      {done && <span className="auth-card__stamp" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4"><path className="auth-card__tick" d="M5 12.5l4.5 4.5L19 7.5" /></svg>Signed in</span>}
    </div>
  );
}
