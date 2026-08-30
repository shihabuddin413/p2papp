import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { useAuth } from '../context/AuthContext';
import { X, Send, AlertCircle, Edit3, Image, FileText, Sparkles } from 'lucide-react';

export default function UserPostModal({ initialPost, onClose, onRefresh }) {
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { admin, authFetch } = useAuth();
  const isEditing = !!initialPost;

  useEffect(() => {
    if (initialPost) {
      setTitle(initialPost.title || '');
      setSummary(initialPost.summary || '');
      setContent(initialPost.content || '');
      setCoverImage(initialPost.cover_image || '');
    }
  }, [initialPost]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim() || !summary.trim() || !content.trim()) {
      setError('Title, summary, and article content are required');
      return;
    }

    setLoading(true);

    try {
      const url = isEditing ? `/api/blog/posts/${initialPost.id}` : '/api/blog/posts';
      const method = isEditing ? 'PUT' : 'POST';

      const res = await authFetch(url, {
        method,
        body: JSON.stringify({
          title,
          summary,
          content,
          cover_image: coverImage
        })
      }, !!admin);

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to save post');
      }

      if (onRefresh) onRefresh();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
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
        maxWidth: '620px',
        maxHeight: '90vh',
        overflowY: 'auto',
        position: 'relative',
        padding: '28px',
        borderRadius: '20px',
        border: '1px solid var(--border-glass)'
      }}>
        
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #6366f1 0%, #06b6d4 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff'
            }}>
              {isEditing ? <Edit3 size={20} /> : <Sparkles size={20} />}
            </div>
            <div>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                {isEditing ? 'Edit Blog Article' : 'Write a Community Article'}
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>
                Share trading insights, platform guides, or community news
              </p>
            </div>
          </div>

          <button onClick={onClose} className="btn btn-secondary btn-sm" style={{ borderRadius: '50%', width: '36px', height: '36px', padding: 0 }}>
            <X size={20} />
          </button>
        </div>

        {error && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.15)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '10px',
            padding: '12px 16px',
            color: '#ef4444',
            fontSize: '0.88rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '20px'
          }}>
            <AlertCircle size={16} /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Title */}
          <div className="form-group">
            <label className="form-label">Article Title</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. 5 Tips for Safe P2P Currency Trading"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          {/* Summary */}
          <div className="form-group">
            <label className="form-label">Short Summary (Preview)</label>
            <textarea
              className="form-textarea"
              rows={2}
              placeholder="A brief 1-2 sentence overview of your article..."
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              required
            />
          </div>

          {/* Cover Image URL */}
          <div className="form-group">
            <label className="form-label">Cover Image URL (Optional)</label>
            <div style={{ position: 'relative' }}>
              <input
                type="url"
                className="form-input"
                placeholder="https://images.unsplash.com/photo-..."
                value={coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
                style={{ paddingLeft: '40px' }}
              />
              <Image size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '14px' }} />
            </div>
          </div>

          {/* Full Content */}
          <div className="form-group" style={{ marginBottom: '24px' }}>
            <label className="form-label">Full Article Content</label>
            <textarea
              className="form-textarea"
              rows={6}
              placeholder="Write your article text here..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', borderRadius: '10px' }} disabled={loading}>
            <Send size={18} /> {loading ? 'Saving Post...' : isEditing ? 'Update Article' : 'Publish Article'}
          </button>
        </form>

      </div>
    </div>
  );

  return ReactDOM.createPortal(modalContent, document.body);
}
