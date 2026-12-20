import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem('ns_token'));

  // Restore the session from the saved token
  useEffect(() => {
    if (!localStorage.getItem('ns_token')) return;
    api
      .get('/auth/me')
      .then((r) => setUser(r.data.user))
      .catch(() => localStorage.removeItem('ns_token'))
      .finally(() => setLoading(false));
  }, []);

  const finish = (data) => {
    localStorage.setItem('ns_token', data.token);
    setUser(data.user);
    return data;
  };

  const login = useCallback(async (email, password) => finish((await api.post('/auth/login', { email, password })).data), []);
  const register = useCallback(async (payload) => finish((await api.post('/auth/register', payload)).data), []);
  const logout = useCallback(() => {
    localStorage.removeItem('ns_token');
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, login, register, logout }), [user, loading, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
