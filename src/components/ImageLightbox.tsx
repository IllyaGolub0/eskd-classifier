import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ImageLightboxProps {
  src: string;
  caption: string;
  onClose: () => void;
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({ src, caption, onClose }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="lightbox-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: 12 }}>
          <strong style={{ fontSize: 14, color: '#0f172a' }}>{caption}</strong>
          <button
            type="button"
            className="icon-btn"
            style={{ background: '#f1f5f9', color: '#0f172a', borderColor: '#cbd5e1' }}
            onClick={onClose}
            aria-label="Закрити"
          >
            <X size={16} />
          </button>
        </div>
        <img src={src} alt={caption} />
      </div>
    </div>
  );
};
