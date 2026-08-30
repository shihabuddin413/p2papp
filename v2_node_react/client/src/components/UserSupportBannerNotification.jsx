import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import { Headphones, ExternalLink, X } from 'lucide-react';

export default function UserSupportBannerNotification() {
  const [activeNotif, setActiveNotif] = useState(null);
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const seenKeysRef = useRef(new Set());
  const timerRef = useRef(null);

  useEffect(() => {
    if (!user) return;

    const socket = io('http://localhost:5000', {
      transports: ['websocket', 'polling']
    });

    socket.on('connect', () => {
      socket.emit('join_user_notifications', user.id);
    });

    socket.on('user_cs_notification', (notifData) => {
      // Don't show top toast alert if user is currently looking at the Customer Support page!
      if (location.pathname === '/support') return;

      const eventKey = `${notifData.ticketId}_${notifData.created_at || Date.now()}`;
      if (seenKeysRef.current.has(eventKey)) return;
      seenKeysRef.current.add(eventKey);

      setActiveNotif(notifData);

      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setActiveNotif(null);
      }, 6000);
    });

    return () => {
      socket.disconnect();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [user, location.pathname]);

  const handleDismiss = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setActiveNotif(null);
  };

  if (!activeNotif) return null;

  const displayUid = activeNotif.universalId || `CS-${activeNotif.ticketId}`;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      zIndex: 9999,
      background: 'linear-gradient(135deg, #dbe6fe 0%, #e0e7ff 100%)',
      color: '#1e3a8a',
      borderBottom: '1px solid #bfdbfe',
      boxShadow: '0 8px 30px rgba(59, 130, 246, 0.25)',
      animation: 'slideDown 0.3s ease',
      overflow: 'hidden'
    }}>
      <style>{`
        @keyframes slideDown {
          from { transform: translateY(-100%); }
          to { transform: translateY(0); }
        }
        @keyframes shrinkProgressBar {
          from { width: 100%; }
          to { width: 0%; }
        }
      `}</style>

      <div style={{
        padding: '12px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '38px',
            height: '38px',
            borderRadius: '50%',
            background: '#2563eb',
            boxShadow: '0 0 10px rgba(37, 99, 235, 0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <Headphones size={20} color="#fff" />
          </div>

          <div>
            <div style={{ fontWeight: 800, fontSize: '0.92rem', color: '#1e3a8a', letterSpacing: '0.02em', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>NEW MESSAGE FROM CUSTOMER SUPPORT ({displayUid})</span>
            </div>
            <div style={{ fontSize: '0.82rem', color: '#334155', marginTop: '2px' }}>
              From: <strong style={{ color: '#1e3a8a' }}>{activeNotif.senderName || 'eTaka Support Agent'}</strong> — "{activeNotif.message}"
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button 
            onClick={() => { handleDismiss(); navigate('/support'); }}
            className="btn btn-sm" 
            style={{ background: '#2563eb', color: '#fff', fontWeight: 800, borderRadius: '999px', padding: '6px 16px', boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)' }}
          >
            Open Support Desk <ExternalLink size={14} />
          </button>

          <button 
            onClick={handleDismiss} 
            style={{ background: 'none', border: 'none', color: '#1e3a8a', cursor: 'pointer', opacity: 0.8 }}
            title="Dismiss Alert"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* 6-Second Countdown Progress Bar */}
      <div style={{
        height: '4px',
        background: '#2563eb',
        animation: 'shrinkProgressBar 6s linear forwards',
        width: '100%'
      }} />
    </div>
  );
}
