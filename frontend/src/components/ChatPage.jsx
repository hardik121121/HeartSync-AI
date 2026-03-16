import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Send, LogOut, Heart, AlertTriangle, Sparkles, Mic, MicOff, Plus, MessageSquare } from 'lucide-react';
import { apiGetConversations, apiGetHistory, apiSendMessage } from '../api';

const EMOTION_META = {
  joy:      { label: 'Joyful',    color: '#c97b2e', bg: 'var(--amber-light)' },
  sadness:  { label: 'Sad',       color: '#4a6fa5', bg: 'var(--blue-light)'  },
  anger:    { label: 'Angry',     color: '#e8604c', bg: 'var(--rose-light)'  },
  fear:     { label: 'Anxious',   color: '#7a5fa5', bg: '#f3f0f9'            },
  anxiety:  { label: 'Anxious',   color: '#7a5fa5', bg: '#f3f0f9'            },
  neutral:  { label: 'Calm',      color: '#3d7a6e', bg: 'var(--teal-light)'  },
  surprise: { label: 'Surprised', color: '#c97b2e', bg: 'var(--amber-light)' },
  disgust:  { label: 'Unsettled', color: '#6e7a3d', bg: '#f4f5ed'            },
  confused: { label: 'Confused',  color: '#4a6fa5', bg: 'var(--blue-light)'  },
  shame:    { label: 'Ashamed',   color: '#a56060', bg: '#fdf0f0'            },
  guilt:    { label: 'Guilty',    color: '#a56060', bg: '#fdf0f0'            },
  crisis:   { label: 'Crisis',    color: '#e8604c', bg: 'var(--rose-light)'  },
};

function EmotionBadge({ emotion }) {
  if (!emotion || emotion === 'neutral') return null;
  const meta = EMOTION_META[emotion] || EMOTION_META.neutral;
  return (
    <span style={{
      display: 'inline-block', fontSize: '11px', fontWeight: 600,
      letterSpacing: '0.06em', textTransform: 'uppercase',
      color: meta.color, background: meta.bg,
      padding: '2px 8px', borderRadius: 'var(--radius-full)', marginTop: '6px',
    }}>
      {meta.label}
    </span>
  );
}

function Message({ msg }) {
  const isUser = msg.role === 'user';
  const isCrisis = msg.is_crisis || msg.isCrisis;
  return (
    <div style={{
      display: 'flex', justifyContent: isUser ? 'flex-end' : 'flex-start',
      padding: '0 4px', animation: 'fadeUp 0.3s ease',
    }}>
      {!isUser && (
        <div style={{
          width: 30, height: 30, borderRadius: '50%',
          background: isCrisis ? 'var(--rose)' : 'var(--surface)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0, marginRight: 10, marginTop: 2, border: '1px solid var(--border)',
        }}>
          {isCrisis ? <AlertTriangle size={14} color="white" /> : <Heart size={13} color="var(--rose)" fill="var(--rose)" />}
        </div>
      )}
      <div style={{ maxWidth: '72%' }}>
        <div style={{
          padding: '12px 16px',
          borderRadius: isUser
            ? 'var(--radius-md) var(--radius-md) 4px var(--radius-md)'
            : 'var(--radius-md) var(--radius-md) var(--radius-md) 4px',
          background: isUser ? 'var(--ink)' : isCrisis ? 'var(--rose-light)' : 'var(--white)',
          color: isUser ? 'var(--white)' : 'var(--ink)',
          fontSize: '15px', lineHeight: '1.6',
          boxShadow: 'var(--shadow-sm)',
          border: isUser ? 'none' : isCrisis ? '1px solid var(--rose-mid)' : '1px solid var(--border)',
          whiteSpace: 'pre-wrap', wordBreak: 'break-word',
        }}>
          {msg.text}
        </div>
        {!isUser && <EmotionBadge emotion={msg.emotion} />}
      </div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 4px' }}>
      <div style={{
        width: 30, height: 30, borderRadius: '50%', background: 'var(--surface)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        border: '1px solid var(--border)', flexShrink: 0,
      }}>
        <Heart size={13} color="var(--rose)" fill="var(--rose)" />
      </div>
      <div style={{
        background: 'var(--white)', border: '1px solid var(--border)',
        borderRadius: 'var(--radius-md) var(--radius-md) var(--radius-md) 4px',
        padding: '14px 18px', display: 'flex', gap: 5, alignItems: 'center',
        boxShadow: 'var(--shadow-sm)',
      }}>
        {[0, 1, 2].map(i => (
          <span key={i} style={{
            width: 6, height: 6, borderRadius: '50%', background: 'var(--ink-4)',
            animation: `bounce 1.2s ease ${i * 0.2}s infinite`, display: 'inline-block',
          }} />
        ))}
      </div>
    </div>
  );
}

const QUICK_PROMPTS = [
  "I'm feeling anxious today",
  "I need to vent about something",
  "Help me calm down",
  "I'm feeling really low",
];

function formatDate(dateStr) {
  const date = new Date(dateStr);
  const now = new Date();
  const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return date.toLocaleDateString('en-US', { weekday: 'long' });
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function ChatPage({ user, onLogout }) {
  const [conversations, setConversations] = useState([]);
  const [currentConvId, setCurrentConvId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const recognitionRef = useRef(null);

  const displayName = user?.user_metadata?.full_name
    || user?.user_metadata?.name
    || user?.email?.split('@')[0]
    || 'Friend';

  // Load conversations on mount
  useEffect(() => {
    apiGetConversations().then(data => {
      if (data.conversations) setConversations(data.conversations);
    });
  }, []);

  // Auto-scroll
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const selectConversation = useCallback(async (convId) => {
    setCurrentConvId(convId);
    setLoading(true);
    setMessages([]);
    try {
      const data = await apiGetHistory(convId);
      if (data.messages) setMessages(data.messages);
    } finally {
      setLoading(false);
    }
  }, []);

  const startNewChat = useCallback(() => {
    setCurrentConvId(null);
    setMessages([]);
    setInput('');
    inputRef.current?.focus();
  }, []);

  const sendMessage = useCallback(async (text = input) => {
    const trimmed = text.trim();
    if (!trimmed || isTyping) return;

    const tempMsg = { role: 'user', text: trimmed, id: Date.now() };
    setMessages(prev => [...prev, tempMsg]);
    setInput('');
    setIsTyping(true);
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
      inputRef.current.focus();
    }

    try {
      const data = await apiSendMessage(trimmed, currentConvId);

      // If a new conversation was created, add it to sidebar and set as current
      if (data.conversation_id && !currentConvId) {
        setCurrentConvId(data.conversation_id);
        setConversations(prev => [{
          id: data.conversation_id,
          title: data.title || 'New Conversation',
          created_at: new Date().toISOString()
        }, ...prev]);
      }

      if (data.message) {
        setMessages(prev => [...prev, data.message]);
      }
    } catch {
      setMessages(prev => [...prev, {
        role: 'assistant',
        text: "I couldn't reach the server. Please check your connection.",
        id: Date.now() + 1
      }]);
    } finally {
      setIsTyping(false);
    }
  }, [input, isTyping, currentConvId]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const toggleListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Speech recognition is not supported in this browser. Please use Chrome.');
      return;
    }
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      setInput(prev => prev ? prev + ' ' + transcript : transcript);
      setIsListening(false);
      inputRef.current?.focus();
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
  };

  const isEmpty = messages.length === 0 && !loading;

  return (
    <div style={{ display: 'flex', height: '100vh', background: 'var(--off-white)' }}>

      {/* ── Sidebar ── */}
      <aside style={{
        width: 260, flexShrink: 0,
        background: 'var(--white)',
        borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden',
      }}>
        {/* Sidebar header */}
        <div style={{
          padding: '16px 16px 12px',
          borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <Heart size={16} color="var(--rose)" fill="var(--rose)" />
          <span style={{
            fontFamily: 'var(--font-display)', fontSize: '16px',
            fontWeight: 300, color: 'var(--ink)', letterSpacing: '-0.01em', flex: 1,
          }}>
            HEART Sync
          </span>
        </div>

        {/* New Chat button */}
        <div style={{ padding: '12px 12px 8px' }}>
          <button
            onClick={startNewChat}
            style={{
              width: '100%', display: 'flex', alignItems: 'center', gap: 8,
              padding: '9px 12px',
              background: currentConvId === null ? 'var(--rose-light)' : 'var(--off-white)',
              border: `1px solid ${currentConvId === null ? 'var(--rose-mid)' : 'var(--border)'}`,
              borderRadius: 'var(--radius-sm)',
              color: currentConvId === null ? 'var(--rose)' : 'var(--ink-2)',
              fontSize: '13px', fontWeight: 500, cursor: 'pointer',
              transition: 'all 0.2s',
            }}
            onMouseEnter={e => { if (currentConvId !== null) { e.currentTarget.style.borderColor = 'var(--rose)'; e.currentTarget.style.color = 'var(--rose)'; }}}
            onMouseLeave={e => { if (currentConvId !== null) { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--ink-2)'; }}}
          >
            <Plus size={15} />
            New Chat
          </button>
        </div>

        {/* Conversation list */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '4px 8px 12px' }}>
          {conversations.length === 0 && (
            <p style={{ fontSize: '12px', color: 'var(--ink-4)', textAlign: 'center', padding: '24px 12px' }}>
              No conversations yet
            </p>
          )}
          {conversations.map(conv => (
            <button
              key={conv.id}
              onClick={() => selectConversation(conv.id)}
              style={{
                width: '100%', textAlign: 'left',
                display: 'flex', alignItems: 'flex-start', gap: 8,
                padding: '9px 10px',
                background: currentConvId === conv.id ? 'var(--rose-light)' : 'transparent',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer', transition: 'background 0.15s',
                marginBottom: 2,
              }}
              onMouseEnter={e => { if (currentConvId !== conv.id) e.currentTarget.style.background = 'var(--off-white)'; }}
              onMouseLeave={e => { if (currentConvId !== conv.id) e.currentTarget.style.background = 'transparent'; }}
            >
              <MessageSquare
                size={14}
                color={currentConvId === conv.id ? 'var(--rose)' : 'var(--ink-4)'}
                style={{ flexShrink: 0, marginTop: 2 }}
              />
              <div style={{ overflow: 'hidden' }}>
                <div style={{
                  fontSize: '13px', fontWeight: 500,
                  color: currentConvId === conv.id ? 'var(--rose)' : 'var(--ink)',
                  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                }}>
                  {conv.title}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--ink-4)', marginTop: 2 }}>
                  {formatDate(conv.created_at)}
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* User + logout at bottom */}
        <div style={{
          padding: '12px 14px',
          borderTop: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <div style={{
            width: 28, height: 28, borderRadius: '50%',
            background: 'var(--rose-light)', border: '1px solid var(--rose-mid)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '12px', fontWeight: 600, color: 'var(--rose)', flexShrink: 0,
          }}>
            {displayName[0]?.toUpperCase()}
          </div>
          <span style={{
            fontSize: '13px', color: 'var(--ink-2)', flex: 1,
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>
            {displayName}
          </span>
          <button
            onClick={onLogout}
            title="Sign out"
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--ink-4)', display: 'flex', alignItems: 'center',
              padding: 4, borderRadius: 6, transition: 'color 0.2s',
            }}
            onMouseEnter={e => e.currentTarget.style.color = 'var(--rose)'}
            onMouseLeave={e => e.currentTarget.style.color = 'var(--ink-4)'}
          >
            <LogOut size={15} />
          </button>
        </div>
      </aside>

      {/* ── Main chat area ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '28px 0', display: 'flex', flexDirection: 'column' }}>
          <div style={{
            maxWidth: 720, width: '100%', margin: '0 auto',
            padding: '0 20px', display: 'flex', flexDirection: 'column', gap: 16,
          }}>
            {loading && (
              <div style={{ textAlign: 'center', color: 'var(--ink-4)', fontSize: '14px', padding: '40px 0' }}>
                Loading conversation…
              </div>
            )}

            {isEmpty && (
              <div style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center',
                justifyContent: 'center', textAlign: 'center', padding: '60px 20px', gap: 16,
              }}>
                <div style={{
                  width: 60, height: 60, borderRadius: '50%', background: 'var(--rose-light)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  border: '1px solid var(--rose-mid)',
                }}>
                  <Sparkles size={26} color="var(--rose)" />
                </div>
                <h2 style={{
                  fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 400,
                  fontStyle: 'italic', color: 'var(--ink)', letterSpacing: '-0.02em',
                }}>
                  Hi {displayName}, how are you feeling?
                </h2>
                <p style={{ fontSize: '15px', color: 'var(--ink-3)', maxWidth: 340, lineHeight: 1.6 }}>
                  This is your safe space. Share anything — I'm here to listen without judgment.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 8 }}>
                  {QUICK_PROMPTS.map(p => (
                    <button
                      key={p}
                      onClick={() => !isTyping && sendMessage(p)}
                      disabled={isTyping}
                      style={{
                        padding: '8px 16px', background: 'var(--white)',
                        border: '1px solid var(--border)', borderRadius: 'var(--radius-full)',
                        fontSize: '13px', color: 'var(--ink-2)', transition: 'all 0.2s',
                        cursor: isTyping ? 'not-allowed' : 'pointer', opacity: isTyping ? 0.5 : 1,
                      }}
                      onMouseEnter={e => { if (!isTyping) { e.currentTarget.style.borderColor = 'var(--rose)'; e.currentTarget.style.color = 'var(--rose)'; e.currentTarget.style.background = 'var(--rose-light)'; }}}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--ink-2)'; e.currentTarget.style.background = 'var(--white)'; }}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, i) => <Message key={msg.id || i} msg={msg} />)}
            {isTyping && <TypingIndicator />}
            <div ref={scrollRef} />
          </div>
        </div>

        {/* Input area */}
        <div style={{
          flexShrink: 0, padding: '16px 20px 24px',
          background: 'var(--white)', borderTop: '1px solid var(--border)',
        }}>
          <div style={{ maxWidth: 720, margin: '0 auto', display: 'flex', gap: 8, alignItems: 'flex-end' }}>
            {/* Mic button */}
            <button
              onClick={toggleListening}
              title={isListening ? 'Stop listening' : 'Speak your message'}
              style={{
                width: 46, height: 46, display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: isListening ? 'var(--rose)' : 'var(--surface)',
                border: isListening ? 'none' : '1.5px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                color: isListening ? 'var(--white)' : 'var(--ink-3)',
                transition: 'all 0.2s', flexShrink: 0, cursor: 'pointer',
                animation: isListening ? 'pulse 1.5s ease infinite' : 'none',
              }}
              onMouseEnter={e => { if (!isListening) { e.currentTarget.style.borderColor = 'var(--rose)'; e.currentTarget.style.color = 'var(--rose)'; }}}
              onMouseLeave={e => { if (!isListening) { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--ink-3)'; }}}
            >
              {isListening ? <MicOff size={18} /> : <Mic size={18} />}
            </button>

            {/* Text input */}
            <div style={{
              flex: 1, display: 'flex', alignItems: 'center',
              background: 'var(--off-white)', border: '1.5px solid var(--border)',
              borderRadius: 'var(--radius-md)', padding: '4px 8px 4px 16px',
              transition: 'border-color 0.2s, box-shadow 0.2s',
            }}
              onFocusCapture={e => { e.currentTarget.style.borderColor = 'var(--rose)'; e.currentTarget.style.boxShadow = '0 0 0 3px var(--rose-light)'; }}
              onBlurCapture={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.boxShadow = 'none'; }}
            >
              <textarea
                ref={inputRef}
                rows={1}
                style={{
                  flex: 1, background: 'transparent', border: 'none', outline: 'none',
                  fontSize: '15px', color: 'var(--ink)', resize: 'none',
                  lineHeight: '1.5', padding: '10px 0', maxHeight: '120px', overflowY: 'auto',
                }}
                placeholder={isListening ? 'Listening…' : "Tell me what's on your mind…"}
                value={input}
                onChange={e => {
                  setInput(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
                }}
                onKeyDown={handleKeyDown}
              />
            </div>

            {/* Send button */}
            <button
              onClick={() => sendMessage()}
              disabled={!input.trim() || isTyping}
              style={{
                width: 46, height: 46, display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: input.trim() && !isTyping ? 'var(--ink)' : 'var(--surface)',
                border: 'none', borderRadius: 'var(--radius-md)',
                color: input.trim() && !isTyping ? 'var(--white)' : 'var(--ink-4)',
                transition: 'all 0.2s', flexShrink: 0,
                cursor: input.trim() && !isTyping ? 'pointer' : 'not-allowed',
              }}
              onMouseEnter={e => { if (input.trim() && !isTyping) e.currentTarget.style.background = 'var(--rose)'; }}
              onMouseLeave={e => { if (input.trim() && !isTyping) e.currentTarget.style.background = 'var(--ink)'; }}
            >
              <Send size={18} />
            </button>
          </div>
          <p style={{ textAlign: 'center', fontSize: '12px', color: 'var(--ink-4)', marginTop: 10 }}>
            HEART Sync is not a substitute for professional mental health care.
          </p>
        </div>
      </div>

      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes bounce {
          0%, 60%, 100% { transform: translateY(0); }
          30% { transform: translateY(-6px); }
        }
        @keyframes pulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(232,96,76,0.4); }
          50% { box-shadow: 0 0 0 8px rgba(232,96,76,0); }
        }
      `}</style>
    </div>
  );
}
