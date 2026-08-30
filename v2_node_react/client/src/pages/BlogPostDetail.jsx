import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, X, Heart, Flame, Rocket, Eye, User, Calendar, Edit3, Trash2, ShieldCheck, Share2 } from 'lucide-react';

export default function BlogPostDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, admin, authFetch } = useAuth();

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [likesCount, setLikesCount] = useState(0);
  const [fireCount, setFireCount] = useState(0);
  const [rocketCount, setRocketCount] = useState(0);
  const [userReactions, setUserReactions] = useState([]);
  const [deleting, setDeleting] = useState(false);

  const isAdminMode = !!admin || location.pathname.startsWith('/admin');

  const fetchPost = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/blog/posts/${id}`);
      const data = await res.json();
      if (data.success && data.post) {
        setPost(data.post);
        setLikesCount(data.post.likes_count || 0);
        setFireCount(data.post.fire_count || 0);
        setRocketCount(data.post.rocket_count || 0);
        setUserReactions(data.post.userReactions || []);
      } else {
        setError('Article not found');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPost();
  }, [id]);

  const handleReact = async (type) => {
    if (!user && !admin) return;

    const hasType = userReactions.includes(type);
    const updatedReactions = hasType
      ? userReactions.filter(r => r !== type)
      : [...userReactions, type];

    setUserReactions(updatedReactions);

    if (type === 'LIKE') setLikesCount(prev => (hasType ? prev - 1 : prev + 1));
    if (type === 'FIRE') setFireCount(prev => (hasType ? prev - 1 : prev + 1));
    if (type === 'ROCKET') setRocketCount(prev => (hasType ? prev - 1 : prev + 1));

    try {
      await authFetch(`/api/blog/posts/${id}/react`, {
        method: 'POST',
        body: JSON.stringify({ reaction_type: type })
      }, isAdminMode);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this article?')) return;
    setDeleting(true);
    try {
      const res = await authFetch(`/api/blog/posts/${id}`, { method: 'DELETE' }, isAdminMode);
      const data = await res.json();
      if (data.success) {
        if (isAdminMode) navigate('/admin/dashboard');
        else navigate('/');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setDeleting(false);
    }
  };

  const handleBack = () => {
    if (isAdminMode) navigate('/admin/dashboard');
    else navigate(-1);
  };

  if (loading) {
    return <div className="container" style={{ padding: '60px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading article...</div>;
  }

  if (error || !post) {
    return (
      <div className="container" style={{ padding: '60px 16px', textAlign: 'center' }}>
        <div className="glass-panel" style={{ padding: '40px', maxWidth: '480px', margin: '0 auto' }}>
          <h3>Article Not Found</h3>
          <p style={{ color: 'var(--text-muted)', marginTop: '8px' }}>The requested blog post could not be loaded.</p>
          <button onClick={handleBack} className="btn btn-secondary" style={{ marginTop: '20px' }}>
            <ArrowLeft size={16} /> Return Back
          </button>
        </div>
      </div>
    );
  }

  const isAuthor = (user && post.user_id === user.id) || isAdminMode;

  return (
    <div className="container animate-fade-in" style={{ padding: '24px 16px 80px', maxWidth: '780px' }}>
      
      {/* Top Bar Navigation */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <button 
          onClick={handleBack} 
          className="btn btn-secondary btn-sm"
          style={{ borderRadius: '999px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <ArrowLeft size={16} /> {isAdminMode ? 'Back to Admin Dashboard' : 'Back'}
        </button>

        <button 
          onClick={handleBack} 
          style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.9rem' }}
          title="Close Reader"
        >
          <X size={20} />
        </button>
      </div>

      {/* Main Article Container */}
      <div className="glass-panel" style={{
        padding: '0',
        borderRadius: '20px',
        overflow: 'hidden',
        borderColor: isAdminMode ? 'rgba(245, 158, 11, 0.4)' : 'var(--border-glass)'
      }}>
        
        {/* Cover Banner */}
        {post.cover_image && (
          <div style={{ width: '100%', height: '280px', overflow: 'hidden', position: 'relative' }}>
            <img 
              src={post.cover_image} 
              alt={post.title} 
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
        )}

        {/* Article Body */}
        <div style={{ padding: '32px' }}>
          
          {/* Admin Mode Badge */}
          {isAdminMode && (
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 12px',
              borderRadius: '999px',
              background: 'rgba(245, 158, 11, 0.15)',
              border: '1px solid rgba(245, 158, 11, 0.35)',
              color: '#f59e0b',
              fontSize: '0.78rem',
              fontWeight: 800,
              marginBottom: '16px'
            }}>
              <ShieldCheck size={14} /> ADMIN PREVIEW READER
            </div>
          )}

          {/* Author & Meta Row */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #6366f1 0%, #06b6d4 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                fontWeight: 800
              }}>
                <User size={20} />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--text-main)' }}>
                  {post.author_username || 'eTaka Team'}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                  <Calendar size={13} /> {new Date(post.created_at).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-dim)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Eye size={15} /> {post.views || 0} Views
              </span>

              {isAuthor && (
                <div style={{ display: 'flex', gap: '8px' }}>
                  <Link 
                    to={isAdminMode ? `/admin/blog/edit/${post.id}` : `/blog/edit/${post.id}`}
                    className="btn btn-secondary btn-sm"
                    style={{ borderRadius: '8px', padding: '6px 12px', fontSize: '0.8rem' }}
                  >
                    <Edit3 size={14} /> Edit
                  </Link>
                  <button 
                    onClick={handleDelete} 
                    className="btn btn-danger btn-sm"
                    style={{ borderRadius: '8px', padding: '6px 12px', fontSize: '0.8rem' }}
                    disabled={deleting}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Article Title */}
          <h1 style={{ fontSize: 'clamp(1.75rem, 5vw, 2.4rem)', fontWeight: 800, marginBottom: '16px', lineHeight: 1.2, color: 'var(--text-main)' }}>
            {post.title}
          </h1>

          {/* Summary Callout Box */}
          <div style={{
            background: 'var(--bg-glass)',
            borderLeft: '4px solid var(--primary)',
            padding: '16px 20px',
            borderRadius: '12px',
            fontSize: '0.98rem',
            color: 'var(--text-muted)',
            lineHeight: 1.55,
            marginBottom: '28px'
          }}>
            {post.summary}
          </div>

          {/* Article Content Text */}
          <div style={{
            fontSize: '1.05rem',
            lineHeight: 1.7,
            color: 'var(--text-main)',
            whiteSpace: 'pre-wrap',
            marginBottom: '36px'
          }}>
            {post.content}
          </div>

          {/* Reactions & Interaction Bar */}
          <div style={{
            borderTop: '1px solid var(--border-glass)',
            paddingTop: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px'
          }}>
            <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-muted)' }}>
              Reactions ({likesCount + fireCount + rocketCount})
            </span>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => handleReact('LIKE')}
                className={`btn btn-sm ${userReactions.includes('LIKE') ? 'btn-primary' : 'btn-secondary'}`}
                style={{ borderRadius: '999px', padding: '8px 18px', fontSize: '0.85rem' }}
              >
                <Heart size={15} color={userReactions.includes('LIKE') ? '#fff' : '#ef4444'} fill={userReactions.includes('LIKE') ? '#fff' : 'transparent'} />
                <span>Like</span>
                <span style={{ opacity: 0.85, marginLeft: '2px' }}>({likesCount})</span>
              </button>

              <button
                onClick={() => handleReact('FIRE')}
                className={`btn btn-sm ${userReactions.includes('FIRE') ? 'btn-amber' : 'btn-secondary'}`}
                style={{ borderRadius: '999px', padding: '8px 18px', fontSize: '0.85rem' }}
              >
                <Flame size={15} color={userReactions.includes('FIRE') ? '#fff' : '#f59e0b'} />
                <span>Fire</span>
                <span style={{ opacity: 0.85, marginLeft: '2px' }}>({fireCount})</span>
              </button>

              <button
                onClick={() => handleReact('ROCKET')}
                className={`btn btn-sm ${userReactions.includes('ROCKET') ? 'btn-success' : 'btn-secondary'}`}
                style={{ borderRadius: '999px', padding: '8px 18px', fontSize: '0.85rem' }}
              >
                <Rocket size={15} color={userReactions.includes('ROCKET') ? '#fff' : '#10b981'} />
                <span>Rocket</span>
                <span style={{ opacity: 0.85, marginLeft: '2px' }}>({rocketCount})</span>
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
