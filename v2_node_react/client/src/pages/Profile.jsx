import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { User, LogOut, ShoppingBag, PlusCircle, ArrowLeftRight, LogIn, UserPlus, CheckCircle, Sun, Moon, Tag } from 'lucide-react';

export default function Profile() {
  const { user, logoutUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logoutUser();
    navigate('/login');
  };

  return (
    <div className="container animate-fade-in" style={{ padding: '24px 16px 80px', maxWidth: '600px' }}>
      
      {/* Header - Single Row Inline Icon & Title */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '24px' }}>
        <div style={{
          width: '44px',
          height: '44px',
          borderRadius: '12px',
          background: 'linear-gradient(135deg, #6366f1 0%, #06b6d4 100%)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          boxShadow: '0 4px 14px rgba(99, 102, 241, 0.3)'
        }}>
          <User size={22} color="#fff" />
        </div>
        <div>
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800, margin: 0, lineHeight: 1.2, color: 'var(--text-main)' }}>Account & Profile</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginTop: '2px', lineHeight: 1.3 }}>
            Manage your account credentials, preferences, and trading activities
          </p>
        </div>
      </div>

      {user ? (
        <div>
          {/* User Profile Card */}
          <div className="glass-panel" style={{ padding: '28px', textAlign: 'center', marginBottom: '20px' }}>
            <div style={{
              width: '72px',
              height: '72px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #6366f1 0%, #06b6d4 100%)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '1.8rem',
              color: '#fff',
              marginBottom: '14px',
              boxShadow: '0 0 20px rgba(6, 182, 212, 0.4)'
            }}>
              {user.username ? user.username[0].toUpperCase() : 'U'}
            </div>

            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-main)' }}>{user.username}</h2>
            <div style={{ marginTop: '6px' }}>
              <span className="badge badge-settled">
                <CheckCircle size={12} /> Verified Trader (ID #{user.id})
              </span>
            </div>
          </div>

          {/* Theme Preference Switcher Box */}
          <div className="glass-panel" style={{ padding: '18px', marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-main)' }}>Appearance Theme</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Currently using {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
              </div>
            </div>

            <button onClick={toggleTheme} className="btn btn-secondary btn-sm" style={{ borderRadius: '999px' }}>
              {theme === 'dark' ? <Sun size={16} color="#f59e0b" /> : <Moon size={16} color="#4338ca" />}
              <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            </button>
          </div>

          {/* Quick Menu Options (Matching User Screenshot Layout) */}
          <div className="glass-panel" style={{ padding: '12px', marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            
            <Link to="/my-offers" className="btn btn-secondary" style={{ justifyContent: 'flex-start', padding: '14px 18px', borderRadius: '12px', fontWeight: 700, fontSize: '0.98rem' }}>
              <Tag size={20} color="#6366f1" /> My Posted Offers
            </Link>

            <Link to="/my-orders" className="btn btn-secondary" style={{ justifyContent: 'flex-start', padding: '14px 18px', borderRadius: '12px', fontWeight: 700, fontSize: '0.98rem' }}>
              <ShoppingBag size={20} color="#0284c7" /> My Trade Orders
            </Link>

            <Link to="/create-offer" className="btn btn-secondary" style={{ justifyContent: 'flex-start', padding: '14px 18px', borderRadius: '12px', fontWeight: 700, fontSize: '0.98rem' }}>
              <PlusCircle size={20} color="#10b981" /> Post New P2P Offer
            </Link>

            <Link to="/exchange" className="btn btn-secondary" style={{ justifyContent: 'flex-start', padding: '14px 18px', borderRadius: '12px', fontWeight: 700, fontSize: '0.98rem' }}>
              <ArrowLeftRight size={20} color="#4338ca" /> Instant Direct Exchange
            </Link>

          </div>

          {/* Logout Button */}
          <button onClick={handleLogout} className="btn btn-danger btn-lg" style={{ width: '100%', borderRadius: '12px' }}>
            <LogOut size={18} /> Sign Out of Account
          </button>
        </div>
      ) : (
        <div className="glass-panel" style={{ padding: '36px', textAlign: 'center' }}>
          <User size={56} color="var(--text-muted)" style={{ marginBottom: '16px' }} />
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-main)' }}>Not Logged In</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', marginBottom: '28px' }}>
            Sign in or register an account to trade P2P and perform instant currency exchanges.
          </p>

          <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'center' }}>
            <button onClick={toggleTheme} className="btn btn-secondary btn-sm" style={{ borderRadius: '999px' }}>
              {theme === 'dark' ? <Sun size={16} color="#f59e0b" /> : <Moon size={16} color="#4338ca" />}
              <span>Switch to {theme === 'dark' ? 'Light' : 'Dark'} Mode</span>
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <Link to="/login" className="btn btn-primary btn-lg" style={{ borderRadius: '10px' }}>
              <LogIn size={18} /> Sign In
            </Link>
            <Link to="/register" className="btn btn-secondary btn-lg" style={{ borderRadius: '10px' }}>
              <UserPlus size={18} /> Create Account
            </Link>
          </div>
        </div>
      )}

    </div>
  );
}
