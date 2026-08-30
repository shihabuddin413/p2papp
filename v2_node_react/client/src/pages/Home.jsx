import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeftRight, ShieldCheck, Zap, TrendingUp, Users, BookOpen, Eye, Heart, Flame, Rocket, User, Sparkles, Headphones, ChevronLeft, ChevronRight, Megaphone } from 'lucide-react';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isCarouselHovered, setIsCarouselHovered] = useState(false);
  const [banners, setBanners] = useState([]);
  const [loadingBanners, setLoadingBanners] = useState(true);

  const getBannerIcon = (iconName) => {
    switch (iconName) {
      case 'ArrowLeftRight': return ArrowLeftRight;
      case 'ShieldCheck': return ShieldCheck;
      case 'Zap': return Zap;
      case 'TrendingUp': return TrendingUp;
      case 'Sparkles': return Sparkles;
      case 'Headphones': return Headphones;
      case 'Flame': return Flame;
      case 'Rocket': return Rocket;
      case 'Megaphone': return Megaphone;
      case 'Users': default: return Users;
    }
  };

  const fetchPublicBanners = async () => {
    setLoadingBanners(true);
    try {
      const res = await fetch('/api/admin/public/banners');
      const data = await res.json();
      if (data.success && data.banners) {
        setBanners(data.banners);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingBanners(false);
    }
  };

  useEffect(() => {
    fetchPublicBanners();

    const socket = io('http://localhost:5000', {
      transports: ['websocket', 'polling']
    });

    socket.on('home_banners_updated', () => {
      fetchPublicBanners();
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    if (isCarouselHovered || banners.length === 0) return;
    const interval = setInterval(() => {
      setActiveSlide(prev => (prev + 1) % banners.length);
    }, 3800);
    return () => clearInterval(interval);
  }, [isCarouselHovered, banners.length]);

  const handleNextSlide = () => {
    if (banners.length === 0) return;
    setActiveSlide(prev => (prev + 1) % banners.length);
  };

  const handlePrevSlide = () => {
    if (banners.length === 0) return;
    setActiveSlide(prev => (prev - 1 + banners.length) % banners.length);
  };

  const fetchBlogPosts = async () => {
    setLoadingPosts(true);
    try {
      const res = await fetch('/api/blog/posts');
      const data = await res.json();
      if (data.success) {
        setPosts(data.posts);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingPosts(false);
    }
  };

  useEffect(() => {
    fetchBlogPosts();
  }, []);

  return (
    <div className="container animate-fade-in" style={{ padding: '32px 16px 80px' }}>
      
      {/* Hero Section */}
      <div style={{ textAlign: 'center', maxWidth: '800px', margin: '0 auto 40px' }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          padding: '6px 16px',
          borderRadius: '999px',
          background: 'var(--bg-glass)',
          border: '1px solid var(--border-glass)',
          color: 'var(--primary)',
          fontSize: '0.85rem',
          fontWeight: 700,
          marginBottom: '20px'
        }}>
          <Zap size={14} color="#06b6d4" /> Next-Gen P2P Trading & Community Portal
        </div>

        {/* Responsive Hero Title */}
        <h1 style={{ 
          fontSize: 'clamp(1.85rem, 5vw, 3rem)', 
          fontWeight: 800, 
          lineHeight: 1.2, 
          marginBottom: '16px', 
          color: 'var(--text-main)',
          letterSpacing: '-0.02em'
        }}>
          Peer-to-Peer Trading & <br />
          <span style={{
            background: 'linear-gradient(135deg, #0284c7 0%, #4338ca 50%, #059669 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            Instant Currency Exchange
          </span>
        </h1>

        <p style={{ fontSize: '1rem', color: 'var(--text-muted)', lineHeight: 1.55, marginBottom: '28px', maxWidth: '640px', margin: '0 auto 28px' }}>
          Trade assets directly with verified peers or use our instant direct exchange algorithm. High speed, low fees, zero middleman delay.
        </p>

        <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' }}>
          {user ? (
            <>
              <Link to="/p2p" className="btn btn-primary btn-lg" style={{ borderRadius: '999px', padding: '12px 28px' }}>
                <TrendingUp size={18} /> Open P2P Marketplace
              </Link>

              <Link to="/support" className="btn btn-secondary btn-lg" style={{ borderRadius: '999px', padding: '12px 26px', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <Headphones size={18} color="#06b6d4" /> Customer Support
              </Link>
            </>
          ) : (
            <>
              <Link to="/register" className="btn btn-primary btn-lg" style={{ borderRadius: '999px', padding: '12px 28px' }}>
                Get Started Now
              </Link>
              <Link to="/support" className="btn btn-secondary btn-lg" style={{ borderRadius: '999px', padding: '12px 26px', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <Headphones size={18} color="#06b6d4" /> Customer Support
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Interval-Based Slide-In Feature Cards Carousel with Center Aligned Slide Bar Controls */}
      {loadingBanners ? (
        <div style={{ maxWidth: '840px', margin: '0 auto 48px', padding: '28px', textAlign: 'center' }} className="glass-panel">
          <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontWeight: 600 }}>Loading Home Banners...</div>
        </div>
      ) : banners.length > 0 ? (
        <div 
          onMouseEnter={() => setIsCarouselHovered(true)}
          onMouseLeave={() => setIsCarouselHovered(false)}
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: '840px',
            margin: '0 auto 48px',
            padding: '0'
          }}
        >
          {/* Slide Viewport */}
          <div style={{ overflow: 'hidden', width: '100%', borderRadius: '18px' }}>
            <div style={{
              display: 'flex',
              transition: 'transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
              transform: `translateX(-${activeSlide * 100}%)`,
              width: '100%'
            }}>
              {banners.map((card) => {
                const IconComp = getBannerIcon(card.icon_name);
                return (
                  <div 
                    key={card.id}
                    style={{
                      width: '100%',
                      flexShrink: 0,
                      padding: '4px'
                    }}
                  >
                    <div 
                      onClick={handleNextSlide}
                      className="glass-panel glass-panel-interactive" 
                      style={{ padding: '24px 28px', borderRadius: '16px', cursor: 'pointer' }}
                      title="Click to view next slide"
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '12px' }}>
                        <div style={{
                          width: '42px',
                          height: '42px',
                          borderRadius: '12px',
                          background: card.gradient || 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          boxShadow: card.shadow || '0 4px 12px rgba(99, 102, 241, 0.3)'
                        }}>
                          <IconComp size={22} color="#fff" />
                        </div>
                        <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)', margin: 0, lineHeight: 1.2 }}>
                          {card.title}
                        </h3>
                      </div>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.94rem', lineHeight: 1.6, margin: 0 }}>
                        {card.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Center-Aligned Interactive Tap-to-Next Slide Bar Controls */}
          <div 
            onClick={handleNextSlide}
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '10px',
              marginTop: '16px',
              padding: '10px 0',
              width: '100%',
              cursor: 'pointer'
            }}
            title="Tap to view next slide"
          >
            {banners.map((card, idx) => {
              const isActive = activeSlide === idx;
              return (
                <button
                  key={card.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (activeSlide === idx) {
                      handleNextSlide();
                    } else {
                      setActiveSlide(idx);
                    }
                  }}
                  aria-label={`Go to slide ${idx + 1}`}
                  style={{
                    height: '10px',
                    width: isActive ? '42px' : '12px',
                    borderRadius: '999px',
                    background: isActive 
                      ? 'linear-gradient(135deg, #0284c7 0%, #4338ca 100%)' 
                      : 'var(--border-glass)',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
                    padding: 0,
                    boxShadow: isActive ? '0 0 14px rgba(2, 132, 199, 0.5)' : 'none'
                  }}
                />
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Community Blog & Platform Guides Section Header Banner */}
      <div className="glass-panel" style={{
        padding: '24px 28px',
        borderRadius: '20px',
        marginBottom: '28px',
        background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.08) 0%, rgba(6, 182, 212, 0.05) 100%)',
        border: '1px solid var(--border-glass)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Ambient Top Right Glow */}
        <div style={{
          position: 'absolute',
          top: '-40px',
          right: '-40px',
          width: '200px',
          height: '200px',
          background: 'radial-gradient(circle, rgba(99, 102, 241, 0.18) 0%, transparent 70%)',
          pointerEvents: 'none'
        }} />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', position: 'relative', zIndex: 1 }}>
          <div>
            {/* Community Portal Pill Badge */}
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 12px',
              borderRadius: '999px',
              background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.18) 0%, rgba(6, 182, 212, 0.18) 100%)',
              border: '1px solid rgba(99, 102, 241, 0.3)',
              color: 'var(--primary)',
              fontSize: '0.76rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              marginBottom: '10px'
            }}>
              <Sparkles size={13} color="var(--primary)" /> Community Portal
            </div>

            {/* Gradient Title */}
            <h2 style={{
              fontSize: 'clamp(1.4rem, 4.5vw, 1.85rem)',
              fontWeight: 800,
              color: 'var(--text-main)',
              margin: 0,
              lineHeight: 1.25,
              letterSpacing: '-0.02em'
            }}>
              Latest Community{' '}
              <span style={{
                background: 'linear-gradient(135deg, #6366f1 0%, #06b6d4 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent'
              }}>
                News & Guides
              </span>
            </h2>

            {/* Description Subtitle */}
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', margin: '6px 0 0 0', lineHeight: 1.45 }}>
              Explore platform updates, trading insights, and articles written by the community
            </p>
          </div>

          {/* Action Button */}
          {user && (
            <Link 
              to="/blog/create"
              className="btn btn-primary"
              style={{
                borderRadius: '999px',
                padding: '10px 22px',
                fontWeight: 700,
                boxShadow: '0 4px 14px rgba(99, 102, 241, 0.35)',
                whiteSpace: 'nowrap'
              }}
            >
              <Sparkles size={16} /> Write Article
            </Link>
          )}
        </div>
      </div>

      {/* Blog Cards Grid (Direct Page Navigation to /blog/post/:id) */}
      {loadingPosts ? (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>Loading articles...</div>
      ) : posts.length === 0 ? (
        <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
          <h3>No articles published yet</h3>
          <p style={{ fontSize: '0.9rem', marginTop: '4px' }}>Be the first to share an article or trading guide!</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '20px' }}>
          {posts.map((post) => (
            <Link 
              key={post.id} 
              to={`/blog/post/${post.id}`}
              className="glass-panel glass-panel-interactive"
              style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', textDecoration: 'none', borderRadius: '16px' }}
            >
              {/* Cover Image */}
              {post.cover_image && (
                <div style={{ width: '100%', height: '160px', overflow: 'hidden' }}>
                  <img 
                    src={post.cover_image} 
                    alt={post.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                  />
                </div>
              )}

              <div style={{ padding: '20px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  {/* Author & Meta */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      <User size={13} color="var(--primary)" />
                      <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>{post.author_username || 'eTaka Team'}</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                      <Eye size={12} /> {post.views || 0}
                    </div>
                  </div>

                  <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '8px', lineHeight: 1.3 }}>
                    {post.title}
                  </h3>

                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.45, marginBottom: '16px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {post.summary}
                  </p>
                </div>

                {/* Reaction Summary Pills */}
                <div style={{ borderTop: '1px solid var(--border-glass)', paddingTop: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', gap: '10px', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Heart size={13} color="#ef4444" /> {post.likes_count || 0}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Flame size={13} color="#f59e0b" /> {post.fire_count || 0}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Rocket size={13} color="#10b981" /> {post.rocket_count || 0}
                    </span>
                  </div>

                  <span style={{ fontSize: '0.75rem', color: 'var(--primary)', fontWeight: 700 }}>
                    Read Article →
                  </span>
                </div>

              </div>
            </Link>
          ))}
        </div>
      )}

    </div>
  );
}
