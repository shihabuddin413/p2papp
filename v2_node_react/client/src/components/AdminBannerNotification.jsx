import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import { ExternalLink, X, ShieldAlert, Headphones, ShoppingBag, Clock, AlertTriangle } from 'lucide-react';

export default function AdminBannerNotification({ bannerNotif }) {
  const [currentAppeal, setCurrentAppeal] = useState(null);
  const [currentTicketNotif, setCurrentTicketNotif] = useState(null);
  const [currentOrderNotif, setCurrentOrderNotif] = useState(null);
  const seenKeysRef = useRef(new Set());
  const timerRef = useRef(null);
  const { admin, adminToken, authFetch } = useAuth();

  useEffect(() => {
    if (bannerNotif) {
      setCurrentOrderNotif(bannerNotif);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setCurrentOrderNotif(null);
      }, 7000);
    }
  }, [bannerNotif]);

  // Load seen appeal keys from sessionStorage so page refresh/re-navigation never re-triggers old alerts
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem('etaka_seen_appeals');
      if (saved) {
        seenKeysRef.current = new Set(JSON.parse(saved));
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  const markKeyAsSeen = (key) => {
    seenKeysRef.current.add(key);
    try {
      sessionStorage.setItem('etaka_seen_appeals', JSON.stringify(Array.from(seenKeysRef.current)));
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (!admin && !adminToken) return;

    const socket = io('http://localhost:5000', {
      transports: ['websocket', 'polling']
    });

    socket.on('connect', () => {
      socket.emit('join_admin_cs');
      socket.emit('join_admin_dashboard');
    });

    // Real-Time New Order Placed Listener
    socket.on('admin_new_order_placed', (newOrderData) => {
      setCurrentOrderNotif(newOrderData);

      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setCurrentOrderNotif(null);
      }, 8000);
    });

    // Real-Time Cancel Request Listener
    socket.on('admin_cancel_requested', (cancelData) => {
      setCurrentOrderNotif({
        ...cancelData,
        isCancelRequest: true,
        requestType: 'CANCEL_REQUESTED',
        message: `User ${cancelData.username || 'User'} requested cancellation for Order ${cancelData.universal_id || '#' + cancelData.id}`
      });

      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setCurrentOrderNotif(null);
      }, 8000);
    });

    // Real-Time General Admin Order Request Listener
    socket.on('admin_order_request_notification', (reqData) => {
      setCurrentOrderNotif(reqData);

      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setCurrentOrderNotif(null);
      }, 8000);
    });

    socket.on('admin_support_ticket_created', (ticketData) => {
      const eventKey = `ticket_${ticketData.ticketId}_${ticketData.created_at}`;
      if (seenKeysRef.current.has(eventKey)) return;
      markKeyAsSeen(eventKey);

      setCurrentTicketNotif(ticketData);

      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setCurrentTicketNotif(null);
      }, 6000);
    });

    const fetchAppeals = async () => {
      try {
        const res = await authFetch('/api/admin/dashboard', {}, true);
        const data = await res.json();
        if (data.success && data.appealedOrders && data.appealedOrders.length > 0) {
          const now = Date.now();

          // Find an appealed order that has not been shown in this session yet
          const freshAppeal = data.appealedOrders.find(order => {
            const eventKey = `${order.id}_${order.updated_at || order.created_at}`;
            if (seenKeysRef.current.has(eventKey)) return false;

            // Parse timestamp robustly across UTC formats
            let rawStr = order.updated_at || order.created_at;
            if (rawStr && typeof rawStr === 'string' && !rawStr.endsWith('Z') && !rawStr.includes('T')) {
              rawStr = rawStr.replace(' ', 'T') + 'Z';
            }
            const updateTime = new Date(rawStr).getTime();

            // Trigger top banner if appeal was updated within the last 60 seconds of real-time polling
            const isFreshRealTime = isNaN(updateTime) ? true : (Math.abs(now - updateTime) <= 60000);
            return isFreshRealTime;
          });

          if (freshAppeal) {
            const eventKey = `${freshAppeal.id}_${freshAppeal.updated_at || freshAppeal.created_at}`;
            markKeyAsSeen(eventKey);

            // Trigger notification
            setCurrentAppeal(freshAppeal);

            // Auto expire in 5 seconds
            if (timerRef.current) clearTimeout(timerRef.current);
            timerRef.current = setTimeout(() => {
              setCurrentAppeal(null);
            }, 5000);
          }
        }
      } catch (err) {
        console.error(err);
      }
    };

    fetchAppeals();
    // Fast 1.5s real-time polling tick
    const interval = setInterval(fetchAppeals, 1500);

    return () => {
      socket.disconnect();
      clearInterval(interval);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [admin, authFetch]);

  const handleDismiss = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setCurrentAppeal(null);
    setCurrentTicketNotif(null);
    setCurrentOrderNotif(null);
  };

  if (currentOrderNotif) {
    const displayUid = currentOrderNotif.universal_id || currentOrderNotif.universalId || `#${currentOrderNotif.id}`;
    const isP2P = currentOrderNotif.order_type === 'P2P';
    const totalVal = (currentOrderNotif.amount || 0) * (currentOrderNotif.price || 0);
    const isCancelReq = currentOrderNotif.isCancelRequest || currentOrderNotif.requestType === 'CANCEL_REQUESTED';
    const isAppeal = currentOrderNotif.requestType === 'APPEAL_FILED';

    let bgGradient = isP2P 
      ? 'linear-gradient(135deg, #6366f1 0%, #4338ca 100%)' 
      : 'linear-gradient(135deg, #06b6d4 0%, #0284c7 100%)';
    let btnColor = isP2P ? '#4338ca' : '#0284c7';
    let IconComp = ShoppingBag;
    let titleText = `🛒 NEW ${isP2P ? 'P2P TRADE' : 'INSTANT EXCHANGE'} ORDER ${displayUid} PLACED BY ${currentOrderNotif.username ? currentOrderNotif.username.toUpperCase() : 'USER'}`;

    if (isCancelReq) {
      bgGradient = 'linear-gradient(135deg, #d97706 0%, #b45309 100%)';
      btnColor = '#b45309';
      IconComp = Clock;
      titleText = `⏳ CANCELLATION REQUESTED FOR ORDER ${displayUid} BY ${currentOrderNotif.username ? currentOrderNotif.username.toUpperCase() : 'USER'}`;
    } else if (isAppeal) {
      bgGradient = 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)';
      btnColor = '#b91c1c';
      IconComp = AlertTriangle;
      titleText = `🚨 DISPUTE / APPEAL FILED FOR ORDER ${displayUid} BY ${currentOrderNotif.username ? currentOrderNotif.username.toUpperCase() : 'USER'}`;
    }

    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 9999,
        background: bgGradient,
        color: '#fff',
        boxShadow: '0 8px 30px rgba(0, 0, 0, 0.4)',
        animation: 'slideDown 0.3s ease',
        overflow: 'hidden'
      }}>
        <style>{`
          @keyframes slideDown {
            from { transform: translateY(-100%); }
            to { transform: translateY(0); }
          }
          @keyframes shrinkProgressBar7s {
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
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <IconComp size={20} color="#fff" />
            </div>

            <div>
              <div style={{ fontWeight: 800, fontSize: '0.92rem', letterSpacing: '0.02em', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>{titleText}</span>
              </div>
              <div style={{ fontSize: '0.82rem', opacity: 0.9, marginTop: '2px' }}>
                Amount: <strong>{currentOrderNotif.amount}</strong> @ <strong>${currentOrderNotif.price}</strong> | Total: <strong>${totalVal.toFixed(2)}</strong>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Link 
              to={`/admin/orders/${currentOrderNotif.universal_id || currentOrderNotif.id}`} 
              onClick={handleDismiss}
              className="btn btn-sm" 
              style={{ background: '#fff', color: btnColor, fontWeight: 800, borderRadius: '999px' }}
            >
              {isCancelReq ? 'Inspect Cancel Request' : isAppeal ? 'Inspect Dispute' : 'Inspect Order Room'} <ExternalLink size={14} />
            </Link>

            <button 
              onClick={handleDismiss} 
              style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', opacity: 0.8 }}
              title="Dismiss Alert"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div style={{
          height: '4px',
          background: '#ffffff',
          animation: 'shrinkProgressBar7s 7s linear forwards',
          width: '100%'
        }} />
      </div>
    );
  }

  if (currentTicketNotif) {
    const displayUid = currentTicketNotif.universalId || `CS-${currentTicketNotif.ticketId}`;
    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 9999,
        background: 'linear-gradient(135deg, #0284c7 0%, #4338ca 100%)',
        color: '#fff',
        boxShadow: '0 8px 30px rgba(2, 132, 199, 0.5)',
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
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Headphones size={22} color="#fff" />
            </div>

            <div>
              <div style={{ fontWeight: 800, fontSize: '0.95rem', letterSpacing: '0.02em', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>🎫 REAL-TIME CS ALERT: NEW SUPPORT TICKET {displayUid} OPENED BY {currentTicketNotif.username.toUpperCase()}</span>
              </div>
              <div style={{ fontSize: '0.82rem', opacity: 0.9, marginTop: '2px' }}>
                Subject: <strong>{currentTicketNotif.subject || 'Live Customer Support Inquiry'}</strong>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Link 
              to="/admin/dashboard" 
              onClick={handleDismiss}
              className="btn btn-sm" 
              style={{ background: '#fff', color: '#0284c7', fontWeight: 800, borderRadius: '999px' }}
            >
              Open Support Console <ExternalLink size={14} />
            </Link>

            <button 
              onClick={handleDismiss} 
              style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', opacity: 0.8 }}
              title="Dismiss Alert"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div style={{
          height: '4px',
          background: '#ffffff',
          animation: 'shrinkProgressBar 6s linear forwards',
          width: '100%'
        }} />
      </div>
    );
  }

  if (!currentAppeal) return null;

  const totalValue = currentAppeal.amount * currentAppeal.price;
  const displayUid = currentAppeal.universal_id || `#${currentAppeal.id}`;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      zIndex: 9999,
      background: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)',
      color: '#fff',
      boxShadow: '0 8px 30px rgba(220, 38, 38, 0.5)',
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
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            background: 'rgba(255, 255, 255, 0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <ShieldAlert size={22} color="#fff" />
          </div>

          <div>
            <div style={{ fontWeight: 800, fontSize: '0.95rem', letterSpacing: '0.02em', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>🚨 REAL-TIME ALERT: ORDER {displayUid} IN APPEAL / CALL ADMIN</span>
            </div>
            <div style={{ fontSize: '0.82rem', opacity: 0.9, marginTop: '2px' }}>
              Buyer: <strong>{currentAppeal.buyer_username || 'System'}</strong> | Seller: <strong>{currentAppeal.seller_username || 'System'}</strong> | Amount: <strong>${totalValue.toFixed(2)}</strong>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Link 
            to={`/admin/orders/${currentAppeal.universal_id || currentAppeal.id}`} 
            onClick={handleDismiss}
            className="btn btn-sm" 
            style={{ background: '#fff', color: '#dc2626', fontWeight: 800, borderRadius: '999px' }}
          >
            Enter Admin Room Now <ExternalLink size={14} />
          </Link>

          <button 
            onClick={handleDismiss} 
            style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', opacity: 0.8 }}
            title="Dismiss Alert"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* 5-Second Countdown Progress Bar */}
      <div style={{
        height: '4px',
        background: '#ffffff',
        animation: 'shrinkProgressBar 5s linear forwards',
        width: '100%'
      }} />
    </div>
  );
}
