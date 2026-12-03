import { useState } from 'react';
import Field from './Field.jsx';
import Spinner from './Spinner.jsx';
import { validateSession } from '../utils/validation.js';

/** Create / edit form for an observing session, with inline validation. */
export default function SessionForm({ initial, isNew, today, onSubmit, onCancel, submitLabel }) {
  const [form, setForm] = useState(() => ({ name: '', date: today, startTime: '20:00', location: '', notes: '', ...initial }));
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverErrors, setServerErrors] = useState({});
  const errors = tried ? { ...validateSession(form, { isNew, today }), ...serverErrors } : {};
  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setServerErrors({}); };

  const submit = async (e) => {
    e.preventDefault();
    setTried(true);
    if (Object.keys(validateSession(form, { isNew, today })).length) return;
    setSaving(true);
    try {
      await onSubmit(form);
    } catch (err) {
      if (err.errors) setServerErrors(err.errors);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="session-form" onSubmit={submit} noValidate>
      <Field className="session-form__wide" label="Name" value={form.name} onChange={set('name')} error={errors.name} placeholder="Kok-Zhailau dark site" maxLength={80} />
      <Field label="Date" type="date" value={form.date} onChange={set('date')} error={errors.date} min={isNew ? today : undefined} />
      <Field label="Start time" type="time" value={form.startTime} onChange={set('startTime')} error={errors.startTime} />
      <Field className="session-form__wide" label="Location" value={form.location} onChange={set('location')} placeholder="Rooftop, Almaty" maxLength={80} hint="Optional" />
      <Field className="session-form__wide" as="textarea" label="Notes" value={form.notes} onChange={set('notes')} error={errors.notes} rows={3} counter={{ text: `${form.notes.length} / 300`, over: form.notes.length > 300 }} />
      <div className="session-form__actions">
        <button type="submit" className="btn btn--primary" disabled={saving} aria-busy={saving}>{saving && <Spinner />}{saving ? 'Saving' : submitLabel}</button>
        {onCancel && <button type="button" className="btn" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
