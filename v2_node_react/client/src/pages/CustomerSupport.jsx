import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';
import { Headphones, Send, ArrowLeft, ShieldCheck, CheckCircle2, MessageSquare, Clock, User, AlertCircle, Star, History } from 'lucide-react';

export default function CustomerSupport() {
  const navigate = useNavigate();
  const { user, admin, authFetch } = useAuth();

  const [ticket, setTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  // Rating & History State
  const [myTickets, setMyTickets] = useState([]);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showRatingPrompt, setShowRatingPrompt] = useState(false);
  const [selectedStars, setSelectedStars] = useState(5);
  const [feedbackText, setFeedbackText] = useState('');
  const [submittingRating, setSubmittingRating] = useState(false);

  const messagesEndRef = useRef(null);
  const isAdminSession = !user && !!admin;

  const ticketRef = useRef(ticket);
  useEffect(() => {
    ticketRef.current = ticket;
  }, [ticket]);

  const fetchSupportTicket = async () => {
    try {
      const res = await authFetch('/api/support/my-ticket', {}, isAdminSession);
      const data = await res.json();
      if (data.success) {
        setTicket(data.ticket);
        setMessages(data.messages || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMyTickets = async () => {
    try {
      const res = await authFetch('/api/support/my-tickets', {}, isAdminSession);
      const data = await res.json();
      if (data.success) {
        setMyTickets(data.tickets || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSelectTicket = async (identifier) => {
    try {
      const res = await authFetch(`/api/support/ticket/${identifier}`, {}, isAdminSession);
      const data = await res.json();
      if (data.success) {
        setTicket(data.ticket);
        setMessages(data.messages || []);
        setShowHistoryModal(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateNewTicket = async () => {
    try {
      const res = await authFetch('/api/support/create-ticket', {
        method: 'POST',
        body: JSON.stringify({ subject: 'Live Customer Support Inquiry' })
      }, isAdminSession);
      const data = await res.json();
      if (data.success) {
        setTicket(data.ticket);
        setMessages(data.messages || []);
        setShowHistoryModal(false);
        fetchMyTickets();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchInitialData = async () => {
    try {
      const resList = await authFetch('/api/support/my-tickets', {}, isAdminSession);
      const dataList = await resList.json();
      if (dataList.success && dataList.tickets) {
        setMyTickets(dataList.tickets);
        if (dataList.tickets.length > 0) {
          const latestUid = dataList.tickets[0].universal_id || dataList.tickets[0].id;
          await handleSelectTicket(latestUid);
          return;
        }
      }
      await fetchSupportTicket();
      await fetchMyTickets();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user && !admin) {
      navigate('/login');
      return;
    }
    fetchInitialData();

    const interval = setInterval(async () => {
      fetchMyTickets();
      if (ticketRef.current) {
        const identifier = ticketRef.current.universal_id || ticketRef.current.id;
        try {
          const res = await authFetch(`/api/support/ticket/${identifier}`, {}, isAdminSession);
          const data = await res.json();
          if (data.success && data.ticket) {
            setTicket(data.ticket);
            setMessages(data.messages || []);
          }
        } catch (e) {}
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [user, admin]);

  // Socket.IO WebSocket Real-Time Listener
  useEffect(() => {
    if (!ticket) return;

    const socket = io('http://localhost:5000', {
      transports: ['websocket', 'polling']
    });

    socket.on('connect', () => {
      socket.emit('join_cs_ticket', ticket.id);
    });

    socket.on('new_cs_message', (newMsg) => {
      setMessages(prev => {
        const exists = prev.some(m => m.id === newMsg.id || (m.id.toString().startsWith('temp-') && m.message === newMsg.message));
        if (exists) {
          return prev.map(m => (m.id.toString().startsWith('temp-') && m.message === newMsg.message) ? newMsg : m);
        }
        return [...prev, newMsg];
      });
    });

    socket.on('cs_rating_requested', ({ ticket: updatedTicket }) => {
      if (updatedTicket) setTicket(updatedTicket);
      setShowRatingPrompt(true);
    });

    socket.on('cs_ticket_rated', ({ ticket: updatedTicket }) => {
      if (updatedTicket) setTicket(updatedTicket);
      setShowRatingPrompt(false);
    });

    socket.on('cs_ticket_status_updated', ({ status }) => {
      setTicket(prev => prev ? { ...prev, status } : null);
    });

    return () => {
      socket.disconnect();
    };
  }, [ticket?.id]);

  useEffect(() => {
    if (ticket) {
      if (ticket.rating_requested === 1) {
        setShowRatingPrompt(true);
      } else if (ticket.status === 'RESOLVED' && !ticket.rating) {
        setShowRatingPrompt(true);
      } else {
        setShowRatingPrompt(false);
      }
    }
  }, [ticket?.rating_requested, ticket?.status, ticket?.rating]);

  const handleSubmitRating = async (e) => {
    if (e) e.preventDefault();
    setSubmittingRating(true);

    try {
      const res = await authFetch('/api/support/my-ticket/rate', {
        method: 'POST',
        body: JSON.stringify({
          ticket_id: ticket ? ticket.id : undefined,
          rating: selectedStars,
          feedback: feedbackText
        })
      }, isAdminSession);
      const data = await res.json();
      if (data.success) {
        setTicket(data.ticket);
        setShowRatingPrompt(false);
        fetchSupportTicket();
        fetchMyTickets();
      } else {
        setError(data.message || 'Failed to submit rating');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmittingRating(false);
    }
  };

  const chatContainerRef = useRef(null);

  const scrollToBottom = (smooth = true) => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: smooth ? 'smooth' : 'auto'
      });
    }
  };

  // Scroll ONLY the chatbox container to the most recent message
  useEffect(() => {
    if (messages.length > 0) {
      scrollToBottom(true);
    }
  }, [messages.length]);

  const handleSendMessage = async (e) => {
    if (e) e.preventDefault();
    if (!inputText.trim()) return;

    const textToSend = inputText.trim();
    setInputText('');
    setSending(true);

    // Optimistic UI Message update
    const activeUsername = user ? user.username : (admin ? admin.username : 'User');
    const tempMsg = {
      id: Date.now(),
      ticket_id: ticket ? ticket.id : 1,
      sender_type: 'USER',
      sender_name: activeUsername,
      message: textToSend,
      created_at: new Date().toISOString()
    };
    setMessages(prev => [...prev, tempMsg]);
    setTimeout(() => scrollToBottom(true), 50);

    try {
      const res = await authFetch('/api/support/my-ticket/messages', {
        method: 'POST',
        body: JSON.stringify({
          ticket_id: ticket ? ticket.id : undefined,
          message: textToSend
        })
      }, isAdminSession);
      
      const data = await res.json();
      if (data.success) {
        fetchSupportTicket();
      } else {
        setError(data.message || 'Failed to send message');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const handlePresetInquiry = (presetText) => {
    setInputText(presetText);
  };

  if (loading) {
    return <div className="container" style={{ padding: '60px', textAlign: 'center', color: 'var(--text-muted)' }}>Connecting to Live Customer Support...</div>;
  }

  return (
    <div 
      className="container animate-fade-in" 
      style={{ 
        padding: '12px 16px 16px', 
        maxWidth: '820px', 
        height: 'calc(100vh - 85px)', 
        display: 'flex', 
        flexDirection: 'column' 
      }}
    >
      
      {/* Top Header Navigation Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexShrink: 0, gap: '8px' }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          padding: '4px 12px',
          borderRadius: '999px',
          background: 'rgba(16, 185, 129, 0.12)',
          border: '1px solid rgba(16, 185, 129, 0.25)',
          color: '#10b981',
          fontSize: '0.75rem',
          fontWeight: 800
        }}>
          <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 6px #10b981' }} />
          Live CS Agents Online 24/7
        </div>

        <button 
          onClick={() => { fetchMyTickets(); setShowHistoryModal(true); }} 
          className="btn btn-secondary btn-sm"
          style={{ borderRadius: '999px', display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', padding: '6px 14px' }}
        >
          <History size={14} /> Chat History ({myTickets.length})
        </button>
      </div>

      {/* Main Support Chat Window Card */}
      <div className="glass-panel" style={{ padding: '0', borderRadius: '18px', overflow: 'hidden', flex: 1, display: 'flex', flexDirection: 'column' }}>
        
        {/* Gradient Header Bar */}
        <div style={{
          padding: '14px 20px',
          background: 'linear-gradient(135deg, #4338ca 0%, #0284c7 100%)',
          color: '#ffffff',
          flexShrink: 0
        }}>
          {/* Top Row: Ticket ID Pill */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{
              background: 'rgba(255, 255, 255, 0.22)',
              border: '1px solid rgba(255, 255, 255, 0.35)',
              padding: '3px 12px',
              borderRadius: '999px',
              color: '#ffffff',
              fontSize: '0.75rem',
              fontWeight: 800,
              letterSpacing: '0.04em'
            }}>
              {ticket ? (ticket.universal_id || `CS-${ticket.id}`) : 'CS-100001'}
            </span>

            <span style={{ fontSize: '0.75rem', opacity: 0.9, fontWeight: 600, color: '#e0e7ff' }}>
              Direct 1-on-1 Assistance
            </span>
          </div>

          {/* One-Liner Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: 'rgba(255, 255, 255, 0.22)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <Headphones size={18} color="#fff" />
            </div>

            <h1 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0, color: '#ffffff', lineHeight: 1.2 }}>
              Customer Support Desk
            </h1>
          </div>
        </div>

        {/* Quick Inquiry Presets Toolbar */}
        <div style={{ padding: '8px 16px', background: 'var(--bg-glass)', borderBottom: '1px solid var(--border-glass)', display: 'flex', gap: '8px', overflowX: 'auto', flexShrink: 0 }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap' }}>
            Topics:
          </span>
          <button 
            type="button" 
            onClick={() => handlePresetInquiry('I need assistance verifying my transaction or order status.')}
            className="btn btn-secondary btn-sm"
            style={{ borderRadius: '999px', fontSize: '0.75rem', padding: '3px 12px', whiteSpace: 'nowrap' }}
          >
            ⚡ Order Status
          </button>
          <button 
            type="button" 
            onClick={() => handlePresetInquiry('How do I complete direct currency exchange rates?')}
            className="btn btn-secondary btn-sm"
            style={{ borderRadius: '999px', fontSize: '0.75rem', padding: '3px 12px', whiteSpace: 'nowrap' }}
          >
            💳 Exchange Rates
          </button>
          <button 
            type="button" 
            onClick={() => handlePresetInquiry('I have an active dispute or issue with a counterparty.')}
            className="btn btn-secondary btn-sm"
            style={{ borderRadius: '999px', fontSize: '0.75rem', padding: '3px 12px', whiteSpace: 'nowrap' }}
          >
            🛡️ Escalations
          </button>
        </div>

        {/* Chatbox Container - Isolated Scroll Only */}
        <div 
          ref={chatContainerRef}
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            background: 'var(--bg-main)'
          }}
        >
          {messages.map((msg) => {
            const isAdminSender = msg.sender_type === 'ADMIN';
            return (
              <div 
                key={msg.id} 
                style={{
                  alignSelf: isAdminSender ? 'flex-start' : 'flex-end',
                  maxWidth: '82%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: isAdminSender ? 'flex-start' : 'flex-end'
                }}
              >
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '3px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {isAdminSender ? (
                    <>
                      <ShieldCheck size={13} color="#f59e0b" />
                      <span style={{ color: '#f59e0b' }}>{msg.sender_name}</span>
                    </>
                  ) : (
                    <>
                      <User size={13} color="var(--primary)" />
                      <span>{msg.sender_name} (You)</span>
                    </>
                  )}
                  <span style={{ opacity: 0.6, fontSize: '0.68rem' }}>
                    {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                <div 
                  className={isAdminSender ? 'chat-bubble-counterparty' : 'chat-bubble-self'}
                  style={{
                    padding: '10px 15px',
                    borderRadius: '14px',
                    fontSize: '0.9rem',
                    lineHeight: 1.45,
                    boxShadow: isAdminSender ? '0 2px 8px rgba(0,0,0,0.08)' : '0 4px 12px rgba(67, 56, 202, 0.25)',
                    background: isAdminSender ? (user ? 'var(--bg-glass)' : 'rgba(245, 158, 11, 0.15)') : undefined,
                    border: isAdminSender ? '1px solid var(--border-glass)' : undefined
                  }}
                >
                  {msg.message}
                </div>
              </div>
            );
          })}
        </div>

        {/* Rating & Close Conversation Prompt Banner */}
        {showRatingPrompt && (
          <div style={{
            padding: '14px 18px',
            background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.15) 0%, rgba(2, 132, 199, 0.15) 100%)',
            borderTop: '1px solid rgba(245, 158, 11, 0.3)',
            flexShrink: 0
          }}>
            <div style={{ fontSize: '0.88rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Star size={18} color="#f59e0b" fill="#f59e0b" /> How would you rate your Customer Support experience?
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
              {[1, 2, 3, 4, 5].map((starNum) => (
                <button
                  key={starNum}
                  type="button"
                  onClick={() => setSelectedStars(starNum)}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '2px',
                    transition: 'transform 0.15s ease',
                    transform: selectedStars >= starNum ? 'scale(1.15)' : 'scale(1)'
                  }}
                  title={`${starNum} Star${starNum > 1 ? 's' : ''}`}
                >
                  <Star 
                    size={24} 
                    color={selectedStars >= starNum ? '#f59e0b' : 'var(--text-dim)'} 
                    fill={selectedStars >= starNum ? '#f59e0b' : 'none'} 
                  />
                </button>
              ))}
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#f59e0b', marginLeft: '6px' }}>
                {selectedStars === 5 ? '5/5 Excellent! 🌟' : selectedStars === 4 ? '4/5 Great!' : selectedStars === 3 ? '3/5 Good' : selectedStars === 2 ? '2/5 Fair' : '1/5 Poor'}
              </span>
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <input
                type="text"
                className="form-input"
                placeholder="Optional feedback for support team..."
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                style={{ flex: 1, minWidth: '180px', fontSize: '0.84rem', borderRadius: '999px' }}
              />
              <button
                type="button"
                onClick={handleSubmitRating}
                className="btn btn-amber btn-sm"
                disabled={submittingRating}
                style={{ borderRadius: '999px', padding: '6px 20px', fontWeight: 800, fontSize: '0.82rem' }}
              >
                {submittingRating ? 'Submitting...' : 'Submit Rating & End Chat ✓'}
              </button>
            </div>
          </div>
        )}

        {/* Chat Input Bar - Pinned Bottom */}
        {ticket?.status === 'RESOLVED' ? (
          <div style={{
            padding: '14px 18px',
            background: 'var(--bg-card)',
            borderTop: '1px solid var(--border-glass)',
            display: 'flex',
            alignItems: 'center',
            justify: 'space-between',
            gap: '12px',
            flexShrink: 0
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              <CheckCircle2 size={18} color="#10b981" />
              <span>This support ticket is <strong>RESOLVED & CLOSED</strong>. Chat input is unavailable.</span>
            </div>

            <button
              type="button"
              onClick={handleCreateNewTicket}
              className="btn btn-primary btn-sm"
              style={{ borderRadius: '999px', fontSize: '0.78rem', fontWeight: 800, whiteSpace: 'nowrap' }}
            >
              + Open New Ticket
            </button>
          </div>
        ) : (
          <form 
            onSubmit={handleSendMessage} 
            style={{ 
              padding: '12px 18px', 
              background: 'var(--bg-card)', 
              borderTop: '1px solid var(--border-glass)', 
              display: 'flex', 
              gap: '10px',
              flexShrink: 0 
            }}
          >
            <input
              type="text"
              className="form-input"
              placeholder="Type your message to Customer Support..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={sending}
              style={{ borderRadius: '999px', paddingLeft: '18px', flex: 1 }}
            />
            <button 
              type="submit" 
              className="btn btn-primary"
              style={{ borderRadius: '999px', padding: '10px 22px', fontWeight: 700 }}
              disabled={sending || !inputText.trim()}
            >
              <Send size={16} /> Send
            </button>
          </form>
        )}

      </div>

      {/* User Chat History Modal */}
      {showHistoryModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.65)',
          backdropFilter: 'blur(4px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justify: 'center',
          padding: '16px'
        }}>
          <div className="glass-panel animate-fade-in" style={{ width: '100%', maxWidth: '520px', padding: '24px', borderRadius: '20px', maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <History size={20} color="#0284c7" /> Support Tickets History
              </h3>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <button onClick={handleCreateNewTicket} className="btn btn-primary btn-sm" style={{ borderRadius: '999px', fontSize: '0.78rem', fontWeight: 800 }}>
                  + New Ticket
                </button>
                <button onClick={() => setShowHistoryModal(false)} className="btn btn-secondary btn-sm" style={{ borderRadius: '999px' }}>
                  ✕ Close
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', overflowY: 'auto', flex: 1, paddingRight: '4px' }}>
              {myTickets.length === 0 ? (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '30px' }}>No previous tickets found</div>
              ) : (
                myTickets.map(t => {
                  const isSelected = ticket && ticket.id === t.id;
                  const displayUid = t.universal_id || `CS-${t.id}`;
                  return (
                    <div
                      key={t.id}
                      onClick={() => handleSelectTicket(t.universal_id || t.id)}
                      style={{
                        padding: '14px 16px',
                        borderRadius: '14px',
                        background: isSelected ? 'rgba(2, 132, 199, 0.15)' : 'var(--bg-glass)',
                        border: isSelected ? '1px solid #0284c7' : '1px solid var(--border-glass)',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <span style={{ fontWeight: 800, color: 'var(--text-main)', fontSize: '0.92rem' }}>
                          {displayUid}
                        </span>
                        <span className={`badge ${t.status === 'OPEN' ? 'badge-pending' : 'badge-settled'}`}>
                          {t.status}
                        </span>
                      </div>

                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '4px 0', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {t.last_message || 'No messages'}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px', fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                        <span>{new Date(t.updated_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</span>
                        {t.rating && (
                          <span style={{ color: '#f59e0b', fontWeight: 700 }}>
                            {'⭐'.repeat(t.rating)} ({t.rating}/5)
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
