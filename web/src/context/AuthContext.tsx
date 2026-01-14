import React, { createContext, useContext, useState, useEffect } from 'react';
import { jwtDecode } from 'jwt-decode';

interface User {
  id: string;
  email: string;
  name?: string;
  is_global_admin?: boolean;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (token: string, userData: User) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('organic_token');
    if (token) {
      try {
        const decoded: any = jwtDecode(token);
        // Basic expiry check
        if (decoded.exp * 1000 < Date.now()) {
          logout();
        } else {
          // Restore user from token claims or local storage if we stored user obj there too.
          // Ideally we fetch /api/me, but for now let's trust the token payload or stored user
          const storedUser = localStorage.getItem('organic_user');
          if (storedUser) {
            setUser(JSON.parse(storedUser));
          } else {
             // Fallback if we only have token
             setUser({ id: decoded.sub, email: decoded.email, name: decoded.name });
          }
        }
      } catch (e) {
        logout();
      }
    }
    setIsLoading(false);
  }, []);

  const login = (token: string, userData: User) => {
    localStorage.setItem('organic_token', token);
    localStorage.setItem('organic_user', JSON.stringify(userData));
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('organic_token');
    localStorage.removeItem('organic_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
