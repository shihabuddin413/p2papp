import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Home, TrendingUp, ArrowLeftRight, ShoppingBag, User, ShieldCheck } from 'lucide-react';

export default function MobileBottomNav() {
  const { user, admin } = useAuth();
  const location = useLocation();

  const isActive = (path) => location.pathname === path;
  const isAdminRoute = location.pathname.startsWith('/admin');

  // If on admin portal route, render standalone Admin navigation bottom bar on mobile
  if (isAdminRoute) {
    return (
      <nav className="mobile-bottom-nav" style={{ borderColor: 'rgba(245, 158, 11, 0.4)' }}>
        <Link to="/admin/dashboard" className={`mobile-nav-item ${isActive('/admin/dashboard') ? 'active' : ''}`} style={{ color: '#f59e0b' }}>
          <ShieldCheck size={20} />
          <span>Admin Portal</span>
        </Link>
      </nav>
    );
  }

  return (
    <nav className="mobile-bottom-nav">
      <Link to="/" className={`mobile-nav-item ${isActive('/') ? 'active' : ''}`}>
        <Home size={20} />
        <span>Home</span>
      </Link>

      <Link to="/p2p" className={`mobile-nav-item ${isActive('/p2p') ? 'active' : ''}`}>
        <TrendingUp size={20} />
        <span>Market</span>
      </Link>

      <Link to="/exchange" className={`mobile-nav-item ${isActive('/exchange') ? 'active' : ''}`}>
        <ArrowLeftRight size={20} />
        <span>Exchange</span>
      </Link>

      <Link to="/my-orders" className={`mobile-nav-item ${isActive('/my-orders') ? 'active' : ''}`}>
        <ShoppingBag size={20} />
        <span>Orders</span>
      </Link>

      <Link to="/profile" className={`mobile-nav-item ${isActive('/profile') ? 'active' : ''}`}>
        <User size={20} />
        <span>Profile</span>
      </Link>
    </nav>
  );
}
