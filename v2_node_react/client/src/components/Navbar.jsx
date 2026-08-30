import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { ArrowLeftRight, TrendingUp, PlusCircle, ShoppingBag, ShieldCheck, LogOut, User, LogIn, Sun, Moon } from 'lucide-react';

export default function Navbar() {
  const { user, admin, logoutUser, logoutAdmin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logoutUser();
    navigate('/login');
  };

  const handleAdminLogout = () => {
    logoutAdmin();
    navigate('/admin/login');
  };

  const isActive = (path) => location.pathname === path;
  const isAdminRoute = location.pathname.startsWith('/admin');

  return (
    <header className="desktop-header" style={{
      position: 'sticky',
      top: 0,
      zIndex: 50,
      background: theme === 'dark' ? 'rgba(8, 12, 20, 0.85)' : 'rgba(255, 255, 255, 0.88)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      borderBottom: '1px solid var(--border-glass)'
    }}>
      <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px' }}>
        
        {/* Brand */}
        <Link to={isAdminRoute || admin ? "/admin/dashboard" : "/"} style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}>
          <div style={{
            width: '38px',
            height: '38px',
            borderRadius: '10px',
            background: admin || isAdminRoute ? 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' : 'linear-gradient(135deg, #6366f1 0%, #06b6d4 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: admin || isAdminRoute ? '0 0 16px rgba(245, 158, 11, 0.4)' : '0 0 16px rgba(99, 102, 241, 0.4)'
          }}>
            {admin || isAdminRoute ? <ShieldCheck size={20} color="#fff" /> : <ArrowLeftRight size={20} color="#fff" />}
          </div>
          <div>
            <span style={{ fontFamily: 'Plus Jakarta Sans', fontWeight: 800, fontSize: '1.4rem', color: 'var(--text-main)', letterSpacing: '-0.03em' }}>
              e<span style={{ color: admin || isAdminRoute ? '#f59e0b' : '#06b6d4' }}>Taka</span>
            </span>
            {(admin || isAdminRoute) && (
              <span style={{ fontSize: '0.68rem', color: '#f59e0b', marginLeft: '8px', fontWeight: 800, background: 'rgba(245, 158, 11, 0.15)', padding: '2px 7px', borderRadius: '6px', border: '1px solid rgba(245, 158, 11, 0.3)' }}>
                Super Admin
              </span>
            )}
          </div>
        </Link>

        {/* Navigation Links */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {admin || isAdminRoute ? (
            <Link 
              to="/admin/dashboard" 
              className={`btn btn-sm ${isActive('/admin/dashboard') ? 'btn-amber' : 'btn-secondary'}`}
              style={{ borderRadius: '999px', padding: '8px 18px' }}
            >
              <ShieldCheck size={16} color="#fff" /> Admin Console
            </Link>
          ) : user ? (
            <>
              <Link 
                to="/p2p" 
                className={`btn btn-sm ${isActive('/p2p') ? 'btn-primary' : 'btn-secondary'}`}
                style={{ borderRadius: '999px', padding: '8px 16px' }}
              >
                <TrendingUp size={16} /> P2P Market
              </Link>

              <Link 
                to="/exchange" 
                className={`btn btn-sm ${isActive('/exchange') ? 'btn-primary' : 'btn-secondary'}`}
                style={{ borderRadius: '999px', padding: '8px 16px' }}
              >
                <ArrowLeftRight size={16} /> Direct Exchange
              </Link>

              <Link 
                to="/create-offer" 
                className={`btn btn-sm ${isActive('/create-offer') ? 'btn-primary' : 'btn-secondary'}`}
                style={{ borderRadius: '999px', padding: '8px 16px' }}
              >
                <PlusCircle size={16} /> Create Offer
              </Link>

              <Link 
                to="/my-orders" 
                className={`btn btn-sm ${isActive('/my-orders') ? 'btn-primary' : 'btn-secondary'}`}
                style={{ borderRadius: '999px', padding: '8px 16px' }}
              >
                <ShoppingBag size={16} /> My Orders
              </Link>
            </>
          ) : null}
        </nav>

        {/* Auth & Theme Toggle controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* Theme Toggle Button */}
          <button 
            onClick={toggleTheme} 
            className="theme-toggle-btn" 
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
          >
            {theme === 'dark' ? <Sun size={18} color="#f59e0b" /> : <Moon size={18} color="#6366f1" />}
          </button>

          {admin || isAdminRoute ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span className="badge badge-pending">Admin: {admin ? admin.username : 'Session'}</span>
              <button onClick={handleAdminLogout} className="btn btn-secondary btn-sm" style={{ borderRadius: '999px' }}>
                <LogOut size={16} /> Exit
              </button>
            </div>
          ) : user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Link to="/profile" style={{ textDecoration: 'none' }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '6px 14px',
                  borderRadius: '999px',
                  background: 'var(--bg-glass)',
                  border: '1px solid var(--border-glass)',
                  fontSize: '0.85rem',
                  color: 'var(--text-main)',
                  fontWeight: 700
                }}>
                  <User size={14} color="#06b6d4" />
                  <span>{user.username}</span>
                </div>
              </Link>
              <button onClick={handleLogout} className="btn btn-secondary btn-sm" style={{ borderRadius: '999px' }} title="Logout">
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: '8px' }}>
              <Link to="/login" className="btn btn-secondary btn-sm" style={{ borderRadius: '999px' }}>
                <LogIn size={16} /> Login
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm" style={{ borderRadius: '999px' }}>
                Register
              </Link>
            </div>
          )}
        </div>

      </div>
    </header>
  );
}
