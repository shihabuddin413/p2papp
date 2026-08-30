import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, X, Send, AlertCircle, Edit3, Image, Sparkles, ShieldCheck, Upload, Link as LinkIcon } from 'lucide-react';

export default function CreateEditBlogPost() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, admin, authFetch } = useAuth();
  
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(!!id);
  const [error, setError] = useState('');

  const isAdminMode = !!admin || location.pathname.startsWith('/admin');
  const isEditing = !!id;

  // If editing, load the existing post
  useEffect(() => {
    if (id) {
      const loadPost = async () => {
        try {
          const res = await fetch(`/api/blog/posts/${id}`);
          const data = await res.json();
          if (data.success && data.post) {
            setTitle(data.post.title || '');
            setSummary(data.post.summary || '');
            setContent(data.post.content || '');
            setCoverImage(data.post.cover_image || '');
            if (data.post.cover_image && data.post.cover_image.startsWith('http')) {
              setShowUrlInput(true);
            }
          } else {
            setError('Post not found');
          }
        } catch (err) {
          setError(err.message);
        } finally {
          setFetchLoading(false);
        }
      };
      loadPost();
    }
  }, [id]);

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setError('Image size should be less than 10MB');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setCoverImage(reader.result);
      setError('');
    };
    reader.readAsDataURL(file);
  };

  const handleCancel = () => {
    if (isAdminMode) {
      navigate('/admin/dashboard');
    } else {
      navigate(-1);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim() || !summary.trim() || !content.trim()) {
      setError('Title, summary, and article content are required');
      return;
    }

    setLoading(true);

    try {
      const url = isEditing ? `/api/blog/posts/${id}` : '/api/blog/posts';
      const method = isEditing ? 'PUT' : 'POST';

      const res = await authFetch(url, {
        method,
        body: JSON.stringify({
          title,
          summary,
          content,
          cover_image: coverImage
        })
      }, isAdminMode);

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to save post');
      }

      if (isAdminMode) {
        navigate('/admin/dashboard');
      } else {
        navigate('/');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (fetchLoading) {
    return <div className="container" style={{ padding: '60px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading article editor...</div>;
  }

  return (
    <div className="container animate-fade-in" style={{ padding: '24px 16px 80px', maxWidth: '760px' }}>
      
      {/* Top Bar Navigation */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
        <button 
          onClick={handleCancel} 
          className="btn btn-secondary btn-sm"
          style={{ borderRadius: '999px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <ArrowLeft size={16} /> {isAdminMode ? 'Back to Admin Dashboard' : 'Back'}
        </button>

        <button 
          onClick={handleCancel} 
          style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.9rem' }}
          title="Close Editor"
        >
          <X size={20} />
        </button>
      </div>

      {/* Editor Main Card */}
      <div className="glass-panel" style={{
        padding: '32px',
        borderRadius: '20px',
        borderColor: isAdminMode ? 'rgba(245, 158, 11, 0.4)' : 'var(--border-glass)'
      }}>
        
        {/* Admin Mode Badge Header */}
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
            <ShieldCheck size={14} /> SUPER ADMIN PORTAL EDITOR
          </div>
        )}

        {/* Header Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '24px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '16px' }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '12px',
            background: isAdminMode ? 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' : 'linear-gradient(135deg, #6366f1 0%, #06b6d4 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            flexShrink: 0,
            boxShadow: isAdminMode ? '0 4px 14px rgba(245, 158, 11, 0.3)' : '0 4px 14px rgba(99, 102, 241, 0.3)'
          }}>
            {isEditing ? <Edit3 size={22} /> : <Sparkles size={22} />}
          </div>
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)', margin: 0, lineHeight: 1.2 }}>
              {isEditing ? 'Edit Blog Article' : isAdminMode ? 'Publish Official Admin Post' : 'Publish Community Article'}
            </h1>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
              {isAdminMode ? 'Publish official platform news and guides for all eTaka traders' : 'Share trading insights, tutorials, or platform announcements'}
            </p>
          </div>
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
          {/* Article Title */}
          <div className="form-group">
            <label className="form-label" style={{ fontWeight: 700 }}>Article Title</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Official Update: Next-Gen Escrow Protection"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          {/* Summary */}
          <div className="form-group">
            <label className="form-label" style={{ fontWeight: 700 }}>Short Summary (Preview)</label>
            <textarea
              className="form-textarea"
              rows={2}
              placeholder="A brief 1-2 sentence preview summary..."
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              required
            />
          </div>

          {/* Cover Image Upload / Link Option */}
          <div className="form-group">
            <label className="form-label" style={{ fontWeight: 700 }}>Cover Image</label>
            
            <div style={{ display: 'flex', gap: '10px', marginBottom: '10px', flexWrap: 'wrap' }}>
              {/* Option 1: File Upload */}
              <label 
                className="btn btn-secondary btn-sm"
                style={{ cursor: 'pointer', borderRadius: '8px', display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 16px' }}
              >
                <Upload size={16} color="var(--primary)" /> Upload Image File
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  style={{ display: 'none' }}
                />
              </label>

              {/* Option 2: Image URL Input Toggle */}
              <button
                type="button"
                onClick={() => setShowUrlInput(!showUrlInput)}
                className="btn btn-secondary btn-sm"
                style={{ borderRadius: '8px', display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 16px' }}
              >
                <LinkIcon size={16} color="var(--secondary)" /> {showUrlInput ? 'Hide URL Input' : 'Paste Image Link'}
              </button>
            </div>

            {showUrlInput && (
              <div style={{ position: 'relative', marginBottom: '10px' }}>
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
            )}

            {/* Live Cover Image Preview & Remove Button */}
            {coverImage && (
              <div style={{ position: 'relative', borderRadius: '12px', overflow: 'hidden', height: '200px', border: '1px solid var(--border-glass)', marginTop: '8px' }}>
                <img src={coverImage} alt="Cover preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <button
                  type="button"
                  onClick={() => setCoverImage('')}
                  style={{
                    position: 'absolute',
                    top: '10px',
                    right: '10px',
                    background: 'rgba(0, 0, 0, 0.75)',
                    border: 'none',
                    color: '#fff',
                    borderRadius: '50%',
                    width: '32px',
                    height: '32px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer'
                  }}
                  title="Remove Image"
                >
                  <X size={16} />
                </button>
              </div>
            )}
          </div>

          {/* Full Article Content */}
          <div className="form-group" style={{ marginBottom: '28px' }}>
            <label className="form-label" style={{ fontWeight: 700 }}>Full Article Content</label>
            <textarea
              className="form-textarea"
              rows={10}
              placeholder="Write your article content here..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
            <button 
              type="button" 
              onClick={handleCancel} 
              className="btn btn-secondary"
              style={{ borderRadius: '10px' }}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className={isAdminMode ? 'btn btn-amber' : 'btn btn-primary'} 
              style={{ borderRadius: '10px', padding: '12px 28px', fontWeight: 700 }} 
              disabled={loading}
            >
              <Send size={18} /> {loading ? 'Saving Article...' : isEditing ? 'Update Article' : 'Publish Article'}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
