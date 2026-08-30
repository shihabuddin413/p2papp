import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('p2p_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [userToken, setUserToken] = useState(() => localStorage.getItem('p2p_user_token') || null);

  const [admin, setAdmin] = useState(() => {
    const saved = localStorage.getItem('p2p_admin');
    return saved ? JSON.parse(saved) : null;
  });

  const [adminToken, setAdminToken] = useState(() => localStorage.getItem('p2p_admin_token') || null);

  const loginUser = (token, userData) => {
    setUserToken(token);
    setUser(userData);
    localStorage.setItem('p2p_user_token', token);
    localStorage.setItem('p2p_user', JSON.stringify(userData));
  };

  const logoutUser = () => {
    setUserToken(null);
    setUser(null);
    localStorage.removeItem('p2p_user_token');
    localStorage.removeItem('p2p_user');
  };

  const loginAdmin = (token, adminData) => {
    setAdminToken(token);
    setAdmin(adminData);
    localStorage.setItem('p2p_admin_token', token);
    localStorage.setItem('p2p_admin', JSON.stringify(adminData));
  };

  const logoutAdmin = () => {
    setAdminToken(null);
    setAdmin(null);
    localStorage.removeItem('p2p_admin_token');
    localStorage.removeItem('p2p_admin');
  };

  // Helper for making authenticated fetch calls
  const authFetch = async (url, options = {}, isAdminReq = false) => {
    const token = isAdminReq ? adminToken : userToken;
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    };

    const response = await fetch(url, { ...options, headers });
    return response;
  };

  return (
    <AuthContext.Provider value={{
      user,
      userToken,
      admin,
      adminToken,
      loginUser,
      logoutUser,
      loginAdmin,
      logoutAdmin,
      authFetch
    }}>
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
