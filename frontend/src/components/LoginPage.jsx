import React from 'react';
import { Heart } from 'lucide-react';

export default function LoginPage({ onGoogleLogin }) {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--off-white)',
      padding: '20px',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Background blobs */}
      <div style={{
        position: 'absolute', borderRadius: '50%',
        filter: 'blur(80px)', opacity: 0.35, pointerEvents: 'none',
        width: 400, height: 400, background: '#f5c4bc', top: -100, right: -100
      }} />
      <div style={{
        position: 'absolute', borderRadius: '50%',
        filter: 'blur(80px)', opacity: 0.35, pointerEvents: 'none',
        width: 300, height: 300, background: '#c8dfd9', bottom: -50, left: -50
      }} />

      <div style={{
        background: 'var(--white)',
        borderRadius: 'var(--radius-lg)',
        padding: '48px 44px',
        width: '100%',
        maxWidth: '400px',
        boxShadow: 'var(--shadow-lg)',
        border: '1px solid var(--border)',
        position: 'relative',
        zIndex: 1,
        textAlign: 'center',
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 32 }}>
          <Heart size={28} color="var(--rose)" fill="var(--rose)" />
          <span style={{
            fontFamily: 'var(--font-display)',
            fontSize: '24px',
            fontWeight: 300,
            color: 'var(--ink)',
            letterSpacing: '-0.02em',
          }}>
            HEART Sync
          </span>
        </div>

        <h1 style={{
          fontFamily: 'var(--font-display)',
          fontSize: '26px',
          fontWeight: 400,
          color: 'var(--ink)',
          marginBottom: 8,
          letterSpacing: '-0.02em',
          fontStyle: 'italic',
        }}>
          Your safe space to be heard
        </h1>
        <p style={{
          fontSize: '14px',
          color: 'var(--ink-3)',
          marginBottom: 36,
          lineHeight: 1.6,
        }}>
          An empathetic AI companion that listens, understands your emotions, and responds with care.
        </p>

        {/* Google Login Button */}
        <button
          onClick={onGoogleLogin}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            padding: '13px 20px',
            background: 'var(--white)',
            border: '1.5px solid var(--border)',
            borderRadius: 'var(--radius-sm)',
            fontSize: '15px',
            fontWeight: 500,
            color: 'var(--ink)',
            cursor: 'pointer',
            transition: 'all 0.2s',
            boxShadow: 'var(--shadow-sm)',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.borderColor = 'var(--rose)';
            e.currentTarget.style.boxShadow = '0 0 0 3px var(--rose-light)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.borderColor = 'var(--border)';
            e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
          }}
        >
          {/* Google SVG icon */}
          <svg width="18" height="18" viewBox="0 0 18 18">
            <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"/>
            <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z"/>
            <path fill="#FBBC05" d="M3.964 10.706c-.18-.54-.282-1.117-.282-1.706s.102-1.166.282-1.706V4.962H.957C.347 6.175 0 7.55 0 9s.348 2.825.957 4.038l3.007-2.332z"/>
            <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.962L3.964 6.294C4.672 4.167 6.656 3.58 9 3.58z"/>
          </svg>
          Continue with Google
        </button>

        <p style={{ fontSize: '12px', color: 'var(--ink-4)', marginTop: 24, lineHeight: 1.6 }}>
          HEART Sync is not a substitute for professional mental health care.
        </p>
      </div>
    </div>
  );
}
