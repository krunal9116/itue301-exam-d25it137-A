import { createContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export const AuthContext = createContext(null);

const STORAGE_KEY = 'swiftparcel_auth';

const getInitialAuthState = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { customer: null, token: null, role: null };
    }
    const parsed = JSON.parse(raw);
    return {
      customer: parsed.customer || null,
      token: parsed.token || null,
      role: parsed.role || null,
    };
  } catch {
    return { customer: null, token: null, role: null };
  }
};

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [authState, setAuthState] = useState(getInitialAuthState);

  const login = (data) => {
    const nextState = {
      customer: data.customer,
      token: data.token,
      role: data.customer?.role || null,
    };
    setAuthState(nextState);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  };

  const logout = () => {
    setAuthState({ customer: null, token: null, role: null });
    localStorage.removeItem(STORAGE_KEY);
    navigate('/');
  };

  return (
    <AuthContext.Provider
      value={{
        customer: authState.customer,
        token: authState.token,
        role: authState.role,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
