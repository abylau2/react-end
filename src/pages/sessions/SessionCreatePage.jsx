import { useNavigate, useOutletContext } from 'react-router-dom';
import SessionForm from '../../components/SessionForm.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { sessionsService } from '../../services/sessionsService.js';

export default function SessionCreatePage() {
  const { create } = useOutletContext();
  const navigate = useNavigate();
  const { notify } = useToast();
  const today = sessionsService.today();
  const submit = async (form) => {
    try {
      const s = await create(form);
      notify('Session created. Add objects from the catalog.');
      navigate(`/sessions/${s.id}`);
    } catch (err) {
      if (!err.errors) notify(`Couldn't create the session. ${err.message}`, { kind: 'error' });
      throw err;
    }
  };
  return (
    <div className="session-panel">
      <h2 className="session-panel__title">New session</h2>
      <SessionForm isNew today={today} onSubmit={submit} onCancel={() => navigate('/sessions')} submitLabel="Create session" />
    </div>
  );
}
