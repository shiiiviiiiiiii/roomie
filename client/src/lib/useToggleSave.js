import { useNavigate } from 'react-router-dom';
import { api } from './api';
import { useAuth } from '../context/AuthContext';
import { useFeedback } from '../context/FeedbackContext';

// Returns a handler that saves / unsaves a listing and reports the new state
// through onChange(listing, saved). Signed-out visitors go to the login page.
export function useToggleSave(onChange) {
  const { user } = useAuth();
  const { toast } = useFeedback();
  const navigate = useNavigate();

  return async (listing) => {
    if (!user) { navigate('/login'); return; }
    try {
      const { saved } = await api(`/api/listings/${listing.id}/save`, { method: 'POST' });
      onChange(listing, saved);
      toast(saved ? 'Saved to your dashboard' : 'Removed from saved homes');
    } catch (e) { toast(e.message, 'error'); }
  };
}
