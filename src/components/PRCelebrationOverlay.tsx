import React, { useEffect, useMemo } from 'react';
import { Trophy, Flame, Zap, X } from 'lucide-react';
import { PRRewardEvent } from '../types';

interface Props {
  reward: PRRewardEvent | null;
  onDismiss: () => void;
}

const CONFETTI_COLORS = ['#fbbf24', '#f59e0b', '#38bdf8', '#10b981', '#fef08a', '#f43f5e'];

export const PRCelebrationOverlay: React.FC<Props> = ({ reward, onDismiss }) => {
  useEffect(() => {
    if (!reward) return;
    const timer = setTimeout(onDismiss, 3500);
    return () => clearTimeout(timer);
  }, [reward, onDismiss]);

  const particles = useMemo(() => {
    if (!reward) return [];
    return Array.from({ length: 28 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 28 + (Math.random() - 0.5) * 0.35;
      const dist = 70 + Math.random() * 140;
      return {
        id: `${reward.id}-p-${i}`,
        tx: `${Math.cos(angle) * dist}px`,
        ty: `${Math.sin(angle) * dist * 0.75 + 45}px`,
        rot: `${Math.round((Math.random() - 0.5) * 540)}deg`,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        delay: `${(Math.random() * 0.12).toFixed(2)}s`,
      };
    });
  }, [reward]);

  if (!reward) return null;

  const Icon =
    reward.primaryType === 'WEIGHT_PR'
      ? Trophy
      : reward.primaryType === 'REP_PR'
      ? Flame
      : Zap;

  return (
    <>
      {/* Confetti / Particle Burst */}
      {particles.map((p) => (
        <div
          key={p.id}
          className="pr-confetti-particle"
          style={
            {
              backgroundColor: p.color,
              animationDelay: p.delay,
              '--tx': p.tx,
              '--ty': p.ty,
              '--rot': p.rot,
            } as React.CSSProperties
          }
        />
      ))}

      {/* Non-blocking Floating Reward Card */}
      <div className="pr-overlay-container" role="status" aria-live="polite">
        <div className="pr-reward-card" onClick={onDismiss}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #f59e0b, #fbbf24)',
                color: '#1a1000',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                boxShadow: '0 0 20px rgba(251, 191, 36, 0.5)',
              }}
            >
              <Icon size={24} strokeWidth={2.4} />
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span
                  style={{
                    fontWeight: 800,
                    fontSize: '0.92rem',
                    letterSpacing: '0.03em',
                    color: '#fde68a',
                  }}
                >
                  {reward.headline}
                </span>
                <span className="badge badge-gold mono">{reward.deltaText}</span>
              </div>
              <div style={{ fontSize: '0.9rem', color: '#f4f5f7', marginTop: 4, fontWeight: 500 }}>
                {reward.detail}
              </div>
              {reward.types.length > 1 && (
                <div style={{ display: 'flex', gap: 6, marginTop: 7, flexWrap: 'wrap' }}>
                  {reward.types.map((t) => (
                    <span key={t} className="badge badge-gold" style={{ fontSize: '0.68rem' }}>
                      {t === 'WEIGHT_PR' ? 'Gewichts-PR' : t === 'REP_PR' ? 'Rep-PR' : 'Kracht / e1RM-PR'}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <button
              aria-label="Sluit PR melding"
              onClick={(e) => {
                e.stopPropagation();
                onDismiss();
              }}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#9ca3af',
                cursor: 'pointer',
                padding: 4,
              }}
            >
              <X size={18} />
            </button>
          </div>
          <div
            style={{
              marginTop: 10,
              height: 3,
              borderRadius: 99,
              background: 'rgba(251, 191, 36, 0.2)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                height: '100%',
                background: 'linear-gradient(90deg, #f59e0b, #fde68a)',
                width: '100%',
                transformOrigin: 'left',
                animation: 'shrinkBar 3.5s linear forwards',
              }}
            />
          </div>
          <style>{`@keyframes shrinkBar { from { transform: scaleX(1); } to { transform: scaleX(0); } }`}</style>
        </div>
      </div>
    </>
  );
};
