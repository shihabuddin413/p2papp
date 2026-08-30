import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { Send, MessageSquare, ShieldCheck } from 'lucide-react';

export default function ChatBox({ orderId }) {
  const [messages, setMessages] = useState([]);
  const [inputMsg, setInputMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const chatMessagesRef = useRef(null);
  const isInitialLoadRef = useRef(true);

  const { user, admin, adminToken, authFetch } = useAuth();
  const isAdmin = !!adminToken || !!admin;
  const currentUserId = isAdmin ? (admin ? admin.id : 'admin') : (user ? user.id : null);

  const scrollToBottom = () => {
    if (chatMessagesRef.current) {
      chatMessagesRef.current.scrollTop = chatMessagesRef.current.scrollHeight;
    }
  };

  const fetchMessages = async () => {
    try {
      const res = await authFetch(`/api/p2p/order/${orderId}/messages`, {}, isAdmin);
      const data = await res.json();
      if (data.success) {
        setMessages(prev => {
          if (JSON.stringify(prev) !== JSON.stringify(data.messages)) {
            return data.messages;
          }
          return prev;
        });
      }
    } catch (err) {
      console.error('Chat error:', err);
    }
  };

  useEffect(() => {
    isInitialLoadRef.current = true;
    fetchMessages();
    const interval = setInterval(fetchMessages, 3000);
    return () => clearInterval(interval);
  }, [orderId, isAdmin]);

  useEffect(() => {
    if (messages.length === 0) return;

    if (isInitialLoadRef.current) {
      scrollToBottom();
      isInitialLoadRef.current = false;
    } else {
      if (chatMessagesRef.current) {
        const { scrollTop, scrollHeight, clientHeight } = chatMessagesRef.current;
        const isNearBottom = scrollHeight - scrollTop - clientHeight < 80;
        if (isNearBottom) {
          scrollToBottom();
        }
      }
    }
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputMsg.trim()) return;

    const msgText = inputMsg;
    setInputMsg('');
    setLoading(true);

    try {
      const res = await authFetch(`/api/p2p/order/${orderId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ message: msgText })
      }, isAdmin);

      const data = await res.json();
      if (data.success) {
        await fetchMessages();
        scrollToBottom();
      } else {
        console.error('Send message failed:', data.message);
      }
    } catch (err) {
      console.error('Send message error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-panel" style={{ padding: '0', overflow: 'hidden', display: 'flex', flexDirection: 'column', height: '440px', maxHeight: '75vh' }}>
      
      {/* Header */}
      <div style={{
        padding: '12px 16px',
        background: 'var(--bg-glass)',
        borderBottom: '1px solid var(--border-glass)',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        flexShrink: 0
      }}>
        <MessageSquare size={18} color="#06b6d4" />
        <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)' }}>Live Trade Room Chat</h4>
        {isAdmin && <span className="badge badge-pending" style={{ marginLeft: 'auto', fontSize: '0.7rem' }}>Super Admin Mode</span>}
      </div>

      {/* Messages Box */}
      <div className="chat-messages" ref={chatMessagesRef} style={{ flex: 1, padding: '16px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px', minHeight: 0 }}>
        {messages.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: 'auto', marginBottom: 'auto' }}>
            No messages yet. Send a message to communicate in this trade room.
          </div>
        ) : (
          messages.map((msg) => {
            const isSystemAlert = msg.sender_role === 'SYSTEM' || (msg.message && msg.message.includes('APPEAL FILED'));

            // Render System Info Appeal Alert Card
            if (isSystemAlert) {
              return (
                <div 
                  key={msg.id} 
                  style={{
                    alignSelf: 'center',
                    width: '100%',
                    maxWidth: '92%',
                    background: 'rgba(239, 68, 68, 0.15)',
                    border: '1px solid rgba(239, 68, 68, 0.35)',
                    borderRadius: '12px',
                    padding: '10px 14px',
                    margin: '4px 0',
                    color: '#ef4444',
                    textAlign: 'center',
                    fontSize: '0.85rem'
                  }}
                >
                  <div style={{ fontSize: '0.72rem', opacity: 0.85, marginBottom: '4px', display: 'flex', justifyContent: 'center', gap: '6px', fontWeight: 600 }}>
                    <span>{new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <div style={{ fontWeight: 700, lineHeight: 1.4 }}>
                    {msg.message}
                  </div>
                </div>
              );
            }

            const isAdminMsg = msg.sender_role === 'ADMIN';
            const isSelf = isAdmin ? isAdminMsg : (msg.sender_id === currentUserId && !isAdminMsg);

            let bubbleClass = 'chat-bubble-counterparty';
            if (isAdminMsg) {
              bubbleClass = 'chat-bubble-admin';
            } else if (isSelf) {
              bubbleClass = 'chat-bubble-self';
            }

            return (
              <div 
                key={msg.id} 
                className={`chat-bubble ${bubbleClass}`} 
                style={isAdminMsg ? { 
                  alignSelf: 'center',
                  border: 'none', 
                  background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', 
                  color: '#ffffff', 
                  boxShadow: '0 4px 14px rgba(245, 158, 11, 0.35)' 
                } : {}}
              >
                <div style={{ fontSize: '0.72rem', opacity: 0.95, marginBottom: '4px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <strong style={{ fontWeight: 800 }}>{msg.sender_username}</strong>
                    {isAdminMsg ? (
                      <span style={{
                        background: '#ffffff',
                        color: '#d97706',
                        padding: '2px 8px',
                        borderRadius: '999px',
                        fontSize: '0.65rem',
                        fontWeight: 800,
                        letterSpacing: '0.05em',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.15)'
                      }}>
                        <ShieldCheck size={11} color="#d97706" /> ADMIN
                      </span>
                    ) : (
                      <span style={{ opacity: 0.85 }}>({msg.sender_role})</span>
                    )}
                  </div>
                  <span>{new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <div style={{ fontWeight: isAdminMsg ? 600 : 400 }}>{msg.message}</div>
              </div>
            );
          })
        )}
      </div>

      {/* Input bar */}
      <form onSubmit={handleSendMessage} style={{
        display: 'flex',
        gap: '8px',
        padding: '12px 14px',
        background: 'var(--bg-card)',
        borderTop: '1px solid var(--border-glass)',
        flexShrink: 0
      }}>
        <input
          type="text"
          className="form-input"
          placeholder={isAdmin ? "Type official admin response..." : "Type your message..."}
          value={inputMsg}
          onChange={(e) => setInputMsg(e.target.value)}
          style={{ borderRadius: '999px', paddingLeft: '16px', minHeight: '42px', flex: 1 }}
        />
        <button type="submit" className="btn btn-primary btn-sm" style={{ borderRadius: '999px', minWidth: '46px', minHeight: '42px' }} disabled={loading}>
          <Send size={16} />
        </button>
      </form>

    </div>
  );
}
