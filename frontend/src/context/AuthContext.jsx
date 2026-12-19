import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authAPI, userAPI } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('sp_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('sp_token')));
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const loadUser = useCallback(async () => {
    const savedToken = localStorage.getItem('sp_token');
    if (!savedToken) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const { data } = await authAPI.getMe();
      setUser(data.user);
    } catch (_err) {
      localStorage.removeItem('sp_token');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (credentials) => {
    const { data } = await authAPI.login(credentials);
    localStorage.setItem('sp_token', data.token);
    setToken(data.token);
    setUser(data.user);
    setAuthModalOpen(false);
    return data;
  };

  const signup = async (payload) => {
    const { data } = await authAPI.signup(payload);
    localStorage.setItem('sp_token', data.token);
    setToken(data.token);
    setUser(data.user);
    setAuthModalOpen(false);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('sp_token');
    setToken(null);
    setUser(null);
  };

  const updateUser = (updatedUser) => {
    if (updatedUser) {
      setUser((prev) => ({ ...(prev || {}), ...updatedUser }));
    }
  };

  const toggleFollow = async (targetUserId) => {
    const { data } = await userAPI.toggleFollow(targetUserId);
    setUser((prev) =>
      prev
        ? {
            ...prev,
            following: data.following,
            followingCount: data.following.length,
          }
        : prev
    );
    return data;
  };

  const isFollowing = (targetUserId) => {
    if (!user || !Array.isArray(user.following) || !targetUserId) return false;
    return user.following.includes(targetUserId.toString());
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        authModalOpen,
        setAuthModalOpen,
        login,
        signup,
        logout,
        updateUser,
        refreshUser: loadUser,
        toggleFollow,
        isFollowing,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
