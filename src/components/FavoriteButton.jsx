import { useUserData } from '../context/UserDataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function FavoriteButton({ object, className = '', variant = 'icon' }) {
  const { favoriteIds, toggleFavorite, isGuest } = useUserData();
  const { notify } = useToast();
  const on = favoriteIds.has(object.id);
  const label = `${on ? 'Remove' : 'Save'} ${object.name || object.id} ${on ? 'from' : 'to'} favorites`;
  const click = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const now = await toggleFavorite(object);
      notify(now ? `${object.name || object.id} saved to favorites${isGuest ? ' on this device' : ''}.` : `Removed ${object.name || object.id} from favorites.`);
    } catch {
      notify("Couldn't update favorites. Try again.", { kind: 'error' });
    }
  };
  if (variant === 'button') {
    return <button type="button" className={`btn ${className}`} aria-pressed={on} onClick={click}>{on ? 'Saved to favorites' : 'Save to favorites'}</button>;
  }
  return (
    <button type="button" className={`fav-btn ${className}`} aria-pressed={on} aria-label={label} onClick={click}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7C19.5 15.9 12 20.5 12 20.5z" />
      </svg>
    </button>
  );
}
