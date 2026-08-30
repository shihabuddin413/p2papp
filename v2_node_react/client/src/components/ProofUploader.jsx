import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { useAuth } from '../context/AuthContext';
import { Upload, Eye, X, CheckCircle, FileText, AlertCircle } from 'lucide-react';

export default function ProofUploader({ orderId, isBuyer, isSeller }) {
  const [proofs, setProofs] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [previewProof, setPreviewProof] = useState(null);
  
  const [proofInput, setProofInput] = useState('');
  const [fileType, setFileType] = useState('image');
  const [caption, setCaption] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const { admin, adminToken, authFetch } = useAuth();
  const isAdmin = !!adminToken || !!admin;

  const fetchProofs = async () => {
    try {
      const res = await authFetch(`/api/p2p/order/${orderId}/proofs`, {}, isAdmin);
      const data = await res.json();
      if (data.success) {
        setProofs(data.proofs);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchProofs();
  }, [orderId, isAdmin]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setErrorMsg('');
    const isVideo = file.type.startsWith('video/');
    setFileType(isVideo ? 'video' : 'image');

    if (isVideo) {
      const reader = new FileReader();
      reader.onloadend = () => setProofInput(reader.result);
      reader.readAsDataURL(file);
    } else {
      // Compress image for optimal performance
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const maxDim = 1280;

          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
          setProofInput(compressedDataUrl);
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!proofInput) {
      setErrorMsg('Please select a valid image or video file');
      return;
    }

    setLoading(true);
    setMsg('');
    setErrorMsg('');

    try {
      const res = await authFetch(`/api/p2p/order/${orderId}/proofs`, {
        method: 'POST',
        body: JSON.stringify({
          proof_url: proofInput,
          file_type: fileType,
          caption: caption || 'Payment receipt proof'
        })
      }, isAdmin);

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to upload proof document');
      }

      setMsg('Payment proof uploaded successfully!');
      setProofInput('');
      setCaption('');
      setShowModal(false);
      fetchProofs();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-panel" style={{ padding: '20px', marginBottom: '24px' }}>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div>
          <h4 style={{ fontSize: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-main)' }}>
            <FileText size={18} color="#10b981" /> Payment Proofs & Media Gallery
          </h4>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
            Verification documents uploaded by Buyer or Seller
          </p>
        </div>

        <button onClick={() => { setErrorMsg(''); setMsg(''); setShowModal(true); }} className="btn btn-primary btn-sm">
          <Upload size={14} /> Submit Proof
        </button>
      </div>

      {msg && (
        <div style={{ color: '#10b981', fontSize: '0.85rem', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
          <CheckCircle size={14} /> {msg}
        </div>
      )}

      {/* Proof Gallery */}
      {proofs.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '20px', background: 'var(--bg-glass)', borderRadius: '12px', border: '1px dashed var(--border-glass)', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          No payment proof files uploaded yet.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '12px' }}>
          {proofs.map((p) => (
            <div 
              key={p.id} 
              onClick={() => setPreviewProof(p)}
              style={{
                position: 'relative',
                height: '110px',
                borderRadius: '10px',
                overflow: 'hidden',
                background: 'var(--bg-glass)',
                border: '1px solid var(--border-glass)',
                cursor: 'pointer'
              }}
            >
              {p.file_type === 'video' ? (
                <video src={p.proof_url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <img src={p.proof_url} alt="Proof" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              )}

              <div style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                background: 'rgba(15, 23, 42, 0.85)',
                padding: '4px 6px',
                fontSize: '0.68rem',
                display: 'flex',
                justifyContent: 'space-between',
                color: '#ffffff'
              }}>
                <span>{p.uploader_role}</span>
                <Eye size={12} />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload Modal Portaled directly to document.body for root stacking context & full window backdrop blur */}
      {showModal && ReactDOM.createPortal(
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(2, 6, 23, 0.75)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px',
          animation: 'fadeIn 0.25s ease'
        }}>
          <div className="glass-panel" style={{
            width: '100%',
            maxWidth: '440px',
            maxHeight: '88vh',
            overflowY: 'auto',
            padding: '24px',
            position: 'relative',
            boxShadow: '0 25px 60px rgba(0,0,0,0.5)',
            border: '1px solid var(--border-glass)'
          }}>
            <button 
              onClick={() => setShowModal(false)} 
              style={{ position: 'absolute', right: '16px', top: '16px', background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>

            <h3 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '4px', color: 'var(--text-main)' }}>
              Submit Payment Proof
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '18px' }}>
              Upload your bank transfer receipt, screenshot, or transaction video.
            </p>

            {errorMsg && (
              <div style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '10px 14px', borderRadius: '8px', color: '#ef4444', fontSize: '0.85rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
                <AlertCircle size={16} /> {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Select Image or Video File</label>
                <input 
                  type="file" 
                  accept="image/*,video/*" 
                  className="form-input" 
                  onChange={handleFileChange}
                />
              </div>

              {proofInput && (
                <div style={{ margin: '12px 0', height: '120px', borderRadius: '10px', overflow: 'hidden', background: 'var(--bg-glass)', border: '1px solid var(--border-glass)' }}>
                  {fileType === 'video' ? (
                    <video src={proofInput} controls style={{ width: '100%', height: '100%' }} />
                  ) : (
                    <img src={proofInput} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                  )}
                </div>
              )}

              <div className="form-group" style={{ marginBottom: '20px' }}>
                <label className="form-label">Caption / Transaction Reference</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="e.g. Bkash / Nagad Txn ID #84920" 
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary" style={{ flex: 1 }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={loading || !proofInput}>
                  {loading ? 'Uploading...' : 'Confirm & Upload'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Lightbox Preview Modal Portaled directly to document.body */}
      {previewProof && ReactDOM.createPortal(
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(2, 6, 23, 0.88)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          zIndex: 99999,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <button 
            onClick={() => setPreviewProof(null)} 
            style={{ position: 'absolute', right: '20px', top: '20px', background: 'rgba(255,255,255,0.15)', border: 'none', color: '#fff', borderRadius: '50%', padding: '8px', cursor: 'pointer' }}
          >
            <X size={24} />
          </button>

          <div style={{ maxWidth: '90vw', maxHeight: '75vh', overflow: 'hidden', borderRadius: '12px', marginBottom: '16px' }}>
            {previewProof.file_type === 'video' ? (
              <video src={previewProof.proof_url} controls style={{ maxWidth: '100%', maxHeight: '75vh' }} />
            ) : (
              <img src={previewProof.proof_url} alt="Proof Full" style={{ maxWidth: '100%', maxHeight: '75vh', objectFit: 'contain' }} />
            )}
          </div>

          <div style={{ color: '#fff', textAlign: 'center' }}>
            <span className="badge badge-sent">{previewProof.uploader_role}</span>
            <p style={{ marginTop: '8px', fontSize: '0.9rem', color: '#cbd5e1' }}>
              Uploaded by: <strong>{previewProof.uploader_username}</strong> | {previewProof.caption}
            </p>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
