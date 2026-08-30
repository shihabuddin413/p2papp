import React, { useState } from 'react';
import ReactDOM from 'react-dom';
import { useAuth } from '../context/AuthContext';
import { X, Heart, Flame, Rocket, Eye, User, Calendar, Edit3, Trash2 } from 'lucide-react';

export default function BlogPostModal({ post, onClose, onRefresh, onEdit }) {
  const { user, admin, authFetch } = useAuth();
  const [likesCount, setLikesCount] = useState(post.likes_count || 0);
  const [fireCount, setFireCount] = useState(post.fire_count || 0);
  const [rocketCount, setRocketCount] = useState(post.rocket_count || 0);
  const [userReactions, setUserReactions] = useState(post.userReactions || []);
  const [deleting, setDeleting] = useState(false);

  if (!post) return null;

  const isAuthor = (user && post.user_id === user.id) || !!admin;

  const handleReact = async (type) => {
    if (!user && !admin) return;

    // Optimistic UI Update
    const hasType = userReactions.includes(type);
    const updatedReactions = hasType
      ? userReactions.filter(r => r !== type)
      : [...userReactions, type];

    setUserReactions(updatedReactions);

    if (type === 'LIKE') setLikesCount(prev => (hasType ? prev - 1 : prev + 1));
    if (type === 'FIRE') setFireCount(prev => (hasType ? prev - 1 : prev + 1));
    if (type === 'ROCKET') setRocketCount(prev => (hasType ? prev - 1 : prev + 1));

    try {
      await authFetch(`/api/blog/posts/${post.id}/react`, {
        method: 'POST',
        body: JSON.stringify({ reaction_type: type })
      }, !!admin);
      if (onRefresh) onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this blog post?')) return;
    setDeleting(true);
    try {
      const res = await authFetch(`/api/blog/posts/${post.id}`, { method: 'DELETE' }, !!admin);
      const data = await res.json();
      if (data.success) {
        if (onRefresh) onRefresh();
        onClose();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setDeleting(false);
    }
  };

  const modalContent = (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      zIndex: 99999,
      background: 'rgba(8, 12, 20, 0.82)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px'
    }}>
      <div className="glass-panel animate-fade-in" style={{
        width: '100%',
        maxWidth: '680px',
        maxHeight: '90vh',
        overflowY: 'auto',
        position: 'relative',
        padding: '0',
        borderRadius: '20px',
        border: '1px solid var(--border-glass)'
      }}>
        
        {/* Cover Image Banner */}
        {post.cover_image ? (
          <div style={{ position: 'relative', width: '100%', height: '220px', overflow: 'hidden' }}>
            <img 
              src={post.cover_image} 
              alt={post.title} 
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            <button 
              onClick={onClose}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                background: 'rgba(0, 0, 0, 0.6)',
                border: 'none',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <X size={20} />
            </button>
          </div>
        ) : (
          <div style={{ padding: '20px 24px 0', display: 'flex', justifyContent: 'flex-end' }}>
            <button onClick={onClose} className="btn btn-secondary btn-sm" style={{ borderRadius: '50%', width: '36px', height: '36px', padding: 0 }}>
              <X size={20} />
            </button>
          </div>
        )}

        {/* Modal Body */}
        <div style={{ padding: '24px' }}>

          {/* Author & Meta Bar */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #6366f1 0%, #06b6d4 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                fontWeight: 800,
                fontSize: '0.85rem'
              }}>
                <User size={16} />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--text-main)' }}>
                  {post.author_username || 'eTaka Team'}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Calendar size={12} /> {new Date(post.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-dim)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Eye size={14} /> {post.views || 0} Views
              </span>

              {isAuthor && (
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button 
                    onClick={() => { onClose(); if (onEdit) onEdit(post); }} 
                    className="btn btn-secondary btn-sm"
                    style={{ padding: '4px 10px', fontSize: '0.75rem', borderRadius: '8px' }}
                  >
                    <Edit3 size={13} /> Edit
                  </button>
                  <button 
                    onClick={handleDelete} 
                    className="btn btn-danger btn-sm"
                    style={{ padding: '4px 10px', fontSize: '0.75rem', borderRadius: '8px' }}
                    disabled={deleting}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Title */}
          <h2 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '12px', lineHeight: 1.25, color: 'var(--text-main)' }}>
            {post.title}
          </h2>

          {/* Summary Box */}
          <div style={{
            background: 'var(--bg-glass)',
            borderLeft: '4px solid var(--primary)',
            padding: '14px 18px',
            borderRadius: '10px',
            fontSize: '0.92rem',
            color: 'var(--text-muted)',
            lineHeight: 1.5,
            marginBottom: '20px'
          }}>
            {post.summary}
          </div>

          {/* Main Article Content */}
          <div style={{
            fontSize: '0.96rem',
            lineHeight: 1.65,
            color: 'var(--text-main)',
            whiteSpace: 'pre-wrap',
            marginBottom: '28px'
          }}>
            {post.content}
          </div>

          {/* Interactive Reactions Bar */}
          <div style={{
            borderTop: '1px solid var(--border-glass)',
            paddingTop: '18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px'
          }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-muted)' }}>
              Reactions ({likesCount + fireCount + rocketCount})
            </span>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => handleReact('LIKE')}
                className={`btn btn-sm ${userReactions.includes('LIKE') ? 'btn-primary' : 'btn-secondary'}`}
                style={{ borderRadius: '999px', padding: '6px 14px', fontSize: '0.82rem' }}
              >
                <Heart size={14} color={userReactions.includes('LIKE') ? '#fff' : '#ef4444'} fill={userReactions.includes('LIKE') ? '#fff' : 'transparent'} />
                <span>Like</span>
                <span style={{ opacity: 0.85, marginLeft: '2px' }}>({likesCount})</span>
              </button>

              <button
                onClick={() => handleReact('FIRE')}
                className={`btn btn-sm ${userReactions.includes('FIRE') ? 'btn-amber' : 'btn-secondary'}`}
                style={{ borderRadius: '999px', padding: '6px 14px', fontSize: '0.82rem' }}
              >
                <Flame size={14} color={userReactions.includes('FIRE') ? '#fff' : '#f59e0b'} />
                <span>Fire</span>
                <span style={{ opacity: 0.85, marginLeft: '2px' }}>({fireCount})</span>
              </button>

              <button
                onClick={() => handleReact('ROCKET')}
                className={`btn btn-sm ${userReactions.includes('ROCKET') ? 'btn-success' : 'btn-secondary'}`}
                style={{ borderRadius: '999px', padding: '6px 14px', fontSize: '0.82rem' }}
              >
                <Rocket size={14} color={userReactions.includes('ROCKET') ? '#fff' : '#10b981'} />
                <span>Rocket</span>
                <span style={{ opacity: 0.85, marginLeft: '2px' }}>({rocketCount})</span>
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );

  return ReactDOM.createPortal(modalContent, document.body);
}
