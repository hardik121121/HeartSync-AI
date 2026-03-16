import React from 'react';
import useAuth from './useAuth';
import LoginPage from './components/LoginPage';
import ChatPage from './components/ChatPage';

export default function App() {
  const { user, loading, loginWithGoogle, logout } = useAuth();

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh', display: 'flex',
        alignItems: 'center', justifyContent: 'center',
        background: 'var(--off-white)',
        color: 'var(--ink-3)', fontSize: '15px'
      }}>
        Loading…
      </div>
    );
  }

  if (!user) {
    return <LoginPage onGoogleLogin={loginWithGoogle} />;
  }

  return <ChatPage user={user} onLogout={logout} />;
}
