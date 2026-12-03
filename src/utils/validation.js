export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Password rules required by the brief: 8+ characters, a number and a special character. */
export function passwordRules(pw = '') {
  return [
    { id: 'length', ok: pw.length >= 8, text: 'At least 8 characters' },
    { id: 'number', ok: /\d/.test(pw), text: 'One number' },
    { id: 'special', ok: /[^A-Za-z0-9]/.test(pw), text: 'One special character, like ! or #' }
  ];
}

export function validateSignup({ displayName = '', email = '', password = '', confirm = '' }) {
  const errors = {};
  if (displayName.trim().length < 2) errors.displayName = 'Enter your name, at least 2 characters.';
  if (!EMAIL_RE.test(email.trim())) errors.email = 'Enter an email address like name@example.com.';
  if (!passwordRules(password).every((r) => r.ok)) errors.password = 'The password needs all three rules below.';
  if (!confirm) errors.confirm = 'Type the password again.';
  else if (confirm !== password) errors.confirm = "The two passwords don't match.";
  return errors;
}

export function validateLogin({ email = '', password = '' }) {
  const errors = {};
  if (!EMAIL_RE.test(email.trim())) errors.email = 'Enter an email address like name@example.com.';
  if (!password) errors.password = 'Enter your password.';
  return errors;
}

export function validateSession({ name = '', date = '', startTime = '', notes = '' }, { isNew = false, today } = {}) {
  const errors = {};
  const n = name.trim();
  if (!n) errors.name = 'Give the session a name.';
  else if (n.length < 3) errors.name = 'Use at least 3 characters.';
  else if (n.length > 80) errors.name = 'Keep it under 80 characters.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) errors.date = 'Pick a date.';
  else if (isNew && today && date < today) errors.date = 'Choose today or a later date.';
  if (!/^\d{2}:\d{2}$/.test(startTime)) errors.startTime = 'Pick a start time.';
  if (notes.length > 300) errors.notes = 'Notes can be up to 300 characters.';
  return errors;
}
