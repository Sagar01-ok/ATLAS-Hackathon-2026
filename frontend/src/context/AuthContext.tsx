import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  googleOAuthConfigured: boolean;
  geminiConfigured: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<{ requiresVerification: boolean; email: string }>;
  verifyEmail: (email: string, code: string) => Promise<User>;
  resendCode: (email: string) => Promise<void>;
  forgotPassword: (email: string) => Promise<string>;
  resetPassword: (email: string, code: string, newPassword: string) => Promise<string>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [googleOAuthConfigured, setGoogleOAuthConfigured] = useState(false);
  const [geminiConfigured, setGeminiConfigured] = useState(false);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiRequest<{ success: boolean; user: User }>('/auth/me');
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
    apiRequest<{ googleOAuthConfigured: boolean; geminiConfigured: boolean }>('/auth/status')
      .then((s) => {
        setGoogleOAuthConfigured(s.googleOAuthConfigured);
        setGeminiConfigured(s.geminiConfigured);
      })
      .catch(() => {});
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const data = await apiRequest<{ success: boolean; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setUser(data.user);
    return data.user;
  };

  const register = async (email: string, password: string, displayName: string) => {
    const data = await apiRequest<{
      success: boolean;
      requiresVerification: boolean;
      email: string;
    }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, displayName }),
    });
    return { requiresVerification: data.requiresVerification, email: data.email };
  };

  const verifyEmail = async (email: string, code: string) => {
    const data = await apiRequest<{ success: boolean; user: User }>('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ email, code }),
    });
    setUser(data.user);
    return data.user;
  };

  const resendCode = async (email: string) => {
    await apiRequest('/auth/resend-code', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  };

  const forgotPassword = async (email: string) => {
    const data = await apiRequest<{ success: boolean; message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
    return data.message;
  };

  const resetPassword = async (email: string, code: string, newPassword: string) => {
    const data = await apiRequest<{ success: boolean; message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, code, newPassword }),
    });
    return data.message;
  };

  const logout = async () => {
    await apiRequest('/auth/logout', { method: 'POST' });
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        googleOAuthConfigured,
        geminiConfigured,
        login,
        register,
        verifyEmail,
        resendCode,
        forgotPassword,
        resetPassword,
        logout,
        refreshUser,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
