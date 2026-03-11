import { useState, useEffect, useCallback } from 'react';
import { getDashboard } from '../lib/api';
import socket from '../lib/socket';

export default function useDashboard() {
  const [data, setData] = useState({ cards: [], totals: {}, alerts: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      const result = await getDashboard();
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();

    // Real-time updates
    const events = ['card:created', 'card:updated', 'card:deleted', 'payment:logged', 'cards:imported'];
    events.forEach(ev => socket.on(ev, refresh));

    return () => events.forEach(ev => socket.off(ev, refresh));
  }, [refresh]);

  return { ...data, loading, error, refresh };
}
