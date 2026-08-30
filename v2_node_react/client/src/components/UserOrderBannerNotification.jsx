import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import { ShoppingBag, ExternalLink, X, CheckCircle2, AlertTriangle, Clock, ShieldCheck, XCircle } from 'lucide-react';

export default function UserOrderBannerNotification() {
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
      socket.emit('join_user_room', user.id);
    });

    const handleStatusUpdate = (notifData) => {
      const displayUid = notifData.universalId || notifData.universal_id || `#${notifData.orderId}`;

      // Don't show top toast alert if user is currently looking at the specific Order Detail page!
      if (location.pathname === `/order/${displayUid}` || location.pathname === `/order/${notifData.orderId}`) {
        return;
      }

      const eventKey = `${notifData.orderId}_${notifData.status}_${notifData.created_at || Date.now()}`;
      if (seenKeysRef.current.has(eventKey)) return;
      seenKeysRef.current.add(eventKey);

      setActiveNotif(notifData);

      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setActiveNotif(null);
      }, 7000);
    };

    socket.on('user_order_status_updated', handleStatusUpdate);
    socket.on('exchange_cancel_response', (data) => {
      handleStatusUpdate({
        orderId: data.orderId,
        universalId: data.universalId,
        status: data.newStatus,
        message: data.feedback,
        action: data.action
      });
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

  const displayUid = activeNotif.universalId || activeNotif.universal_id || `#${activeNotif.orderId}`;
  const isAccepted = activeNotif.action === 'accept' || activeNotif.status === 'CANCELLED';
  const isRejected = activeNotif.action === 'reject';
  const isCompleted = ['PAYMENT_CONFIRMED', 'SETTLED', 'EXECUTED'].includes(activeNotif.status);

  let bgGradient = 'linear-gradient(135deg, #06b6d4 0%, #0284c7 100%)';
  let borderColor = '#38bdf8';
  let IconComponent = ShoppingBag;

  if (isCompleted || isAccepted) {
    bgGradient = 'linear-gradient(135deg, #059669 0%, #10b981 100%)';
    borderColor = '#34d399';
    IconComponent = CheckCircle2;
  } else if (isRejected || activeNotif.status === 'CANCELLED') {
    bgGradient = 'linear-gradient(135deg, #dc2626 0%, #ef4444 100%)';
    borderColor = '#f87171';
    IconComponent = XCircle;
  } else if (activeNotif.status === 'IN_APPEAL') {
    bgGradient = 'linear-gradient(135deg, #d97706 0%, #f59e0b 100%)';
    borderColor = '#fbbf24';
    IconComponent = AlertTriangle;
  }

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      zIndex: 99999,
      background: bgGradient,
      color: '#ffffff',
      borderBottom: `1px solid ${borderColor}`,
      boxShadow: '0 8px 30px rgba(0, 0, 0, 0.3)',
      animation: 'slideDown 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: '260px' }}>
          <div style={{
            width: '38px',
            height: '38px',
            borderRadius: '12px',
            background: 'rgba(255, 255, 255, 0.2)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <IconComponent size={20} color="#fff" />
          </div>

          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{
                fontWeight: 800,
                fontSize: '0.82rem',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                background: 'rgba(255, 255, 255, 0.25)',
                padding: '2px 8px',
                borderRadius: '6px'
              }}>
                ORDER UPDATE
              </span>
              <strong style={{ fontSize: '0.92rem', fontWeight: 800 }}>{displayUid}</strong>
              <span style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                background: 'rgba(0,0,0,0.2)',
                padding: '2px 8px',
                borderRadius: '999px'
              }}>
                {activeNotif.status}
              </span>
            </div>

            <div style={{ fontSize: '0.85rem', opacity: 0.95, marginTop: '2px', fontWeight: 500 }}>
              {activeNotif.message || `Status changed to ${activeNotif.status}`}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            onClick={() => {
              handleDismiss();
              navigate(`/order/${displayUid}`);
            }}
            style={{
              background: '#ffffff',
              color: '#0f172a',
              border: 'none',
              padding: '7px 14px',
              borderRadius: '8px',
              fontWeight: 800,
              fontSize: '0.82rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
            }}
          >
            <span>View Order</span>
            <ExternalLink size={14} />
          </button>

          <button
            onClick={handleDismiss}
            style={{
              background: 'rgba(255, 255, 255, 0.2)',
              border: 'none',
              color: '#ffffff',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
            title="Dismiss notification"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Auto-closing animated progress bar */}
      <div style={{
        height: '3px',
        background: 'rgba(255, 255, 255, 0.85)',
        animation: 'shrinkProgressBar 7s linear forwards'
      }} />
    </div>
  );
}
