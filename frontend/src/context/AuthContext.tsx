import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile, UserRole, CampusBrief } from '../types';
import { api } from '../services/api';

interface AuthResponse {
  access_token: string;
  refresh_token: string;
  user: UserProfile;
}

interface AuthContextType {
  user: UserProfile | null;
  activeCampusId: string | null;
  activeCampus: CampusBrief | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string, remember_me?: boolean) => Promise<AuthResponse>;
  adminLogin: (email: string, password: string, remember_me?: boolean) => Promise<AuthResponse>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  quickLogin: (role: UserRole) => Promise<AuthResponse>;
  switchCampus: (campusId: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const DEMO_CREDENTIALS: Record<UserRole, { email: string; pass: string; title: string }> = {
  SUPER_ADMIN: { email: 'superadmin@campusconnect.edu', pass: 'Admin123!', title: 'Super Administrator' },
  ADMIN: { email: 'admin@campusconnect.edu', pass: 'Admin123!', title: 'School Administrator' },
  SCHOOL_ADMIN: { email: 'admin@campusconnect.edu', pass: 'Admin123!', title: 'School Administrator' },
  TEACHER: { email: 'teacher@campusconnect.edu', pass: 'Teacher123!', title: 'Faculty Teacher' },
  STUDENT: { email: 'student@campusconnect.edu', pass: 'Student123!', title: 'Enrolled Student' },
  ACCOUNTANT: { email: 'accountant@campusconnect.edu', pass: 'Finance123!', title: 'Accountant / Finance' },
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeCampusId, setActiveCampusId] = useState<string | null>(
    localStorage.getItem('campusconnect_active_campus_id') || localStorage.getItem('nuvox_active_campus_id')
  );

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('campusconnect_access_token') || localStorage.getItem('nuvox_access_token');
      if (token) {
        try {
          const profile = await api.getMe();
          setUser(profile);
          const campusId = profile.active_campus_id || profile.campuses[0]?.id;
          if (campusId) {
            setActiveCampusId(campusId);
            localStorage.setItem('campusconnect_active_campus_id', campusId);
            localStorage.setItem('nuvox_active_campus_id', campusId);
          }
        } catch (err) {
          console.error('Failed to restore session:', err);
          localStorage.removeItem('campusconnect_access_token');
          localStorage.removeItem('campusconnect_refresh_token');
          localStorage.removeItem('nuvox_access_token');
          localStorage.removeItem('nuvox_refresh_token');
        }
      }
      setIsLoading(false);
    };

    initAuth();
  }, []);

  const login = async (email: string, password: string, remember_me = false): Promise<AuthResponse> => {
    setIsLoading(true);
    try {
      const authData = await api.login(email, password, remember_me);
      localStorage.setItem('campusconnect_access_token', authData.access_token);
      localStorage.setItem('campusconnect_refresh_token', authData.refresh_token);
      localStorage.setItem('nuvox_access_token', authData.access_token);
      localStorage.setItem('nuvox_refresh_token', authData.refresh_token);
      setUser(authData.user);

      const campusId = authData.user.active_campus_id || authData.user.campuses[0]?.id;
      if (campusId) {
        setActiveCampusId(campusId);
        localStorage.setItem('campusconnect_active_campus_id', campusId);
        localStorage.setItem('nuvox_active_campus_id', campusId);
      }
      return authData;
    } finally {
      setIsLoading(false);
    }
  };

  const adminLogin = async (email: string, password: string, remember_me = false): Promise<AuthResponse> => {
    setIsLoading(true);
    try {
      const authData = await api.adminLogin(email, password, remember_me);
      localStorage.setItem('campusconnect_access_token', authData.access_token);
      localStorage.setItem('campusconnect_refresh_token', authData.refresh_token);
      localStorage.setItem('nuvox_access_token', authData.access_token);
      localStorage.setItem('nuvox_refresh_token', authData.refresh_token);
      setUser(authData.user);

      const campusId = authData.user.active_campus_id || authData.user.campuses[0]?.id;
      if (campusId) {
        setActiveCampusId(campusId);
        localStorage.setItem('campusconnect_active_campus_id', campusId);
        localStorage.setItem('nuvox_active_campus_id', campusId);
      }
      return authData;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (fullName: string, email: string, password: string) => {
    setIsLoading(true);
    try {
      const authData = await api.register(fullName, email, password);
      localStorage.setItem('campusconnect_access_token', authData.access_token);
      localStorage.setItem('campusconnect_refresh_token', authData.refresh_token);
      localStorage.setItem('nuvox_access_token', authData.access_token);
      localStorage.setItem('nuvox_refresh_token', authData.refresh_token);
      setUser(authData.user);

      const campusId = authData.user.active_campus_id || authData.user.campuses[0]?.id;
      if (campusId) {
        setActiveCampusId(campusId);
        localStorage.setItem('campusconnect_active_campus_id', campusId);
        localStorage.setItem('nuvox_active_campus_id', campusId);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const quickLogin = async (role: UserRole): Promise<AuthResponse> => {
    const creds = DEMO_CREDENTIALS[role];
    if (creds) {
      return await login(creds.email, creds.pass);
    }
    throw new Error(`No demo credentials for role: ${role}`);
  };

  const switchCampus = async (campusId: string) => {
    if (!user) return;
    try {
      const updatedProfile = await api.switchCampus(campusId);
      setUser(updatedProfile);
      setActiveCampusId(campusId);
      localStorage.setItem('campusconnect_active_campus_id', campusId);
      localStorage.setItem('nuvox_active_campus_id', campusId);
    } catch (err) {
      console.error('Failed to switch campus:', err);
      throw err;
    }
  };

  const logout = async () => {
    try {
      await api.logout();
    } finally {
      setUser(null);
      setActiveCampusId(null);
      localStorage.removeItem('campusconnect_access_token');
      localStorage.removeItem('campusconnect_refresh_token');
      localStorage.removeItem('campusconnect_active_campus_id');
      localStorage.removeItem('nuvox_access_token');
      localStorage.removeItem('nuvox_refresh_token');
      localStorage.removeItem('nuvox_active_campus_id');
    }
  };

  const activeCampus = user?.campuses.find((c) => c.id === activeCampusId) || user?.campuses[0] || null;

  return (
    <AuthContext.Provider
      value={{
        user,
        activeCampusId,
        activeCampus,
        isAuthenticated: !!user,
        isLoading,
        login,
        adminLogin,
        register,
        quickLogin,
        switchCampus,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
