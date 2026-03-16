import { supabase } from './supabaseClient';

const BASE = 'http://localhost:4000/api';

async function authHeaders() {
  const { data: { session } } = await supabase.auth.getSession();
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${session?.access_token}`
  };
}

export async function apiGetConversations() {
  const headers = await authHeaders();
  const res = await fetch(`${BASE}/chat/conversations`, { headers });
  return res.json();
}

export async function apiGetHistory(conversationId) {
  const headers = await authHeaders();
  const res = await fetch(`${BASE}/chat/history?conversation_id=${conversationId}`, { headers });
  return res.json();
}

export async function apiSendMessage(text, conversationId = null) {
  const headers = await authHeaders();
  const res = await fetch(`${BASE}/chat/message`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ text, conversation_id: conversationId })
  });
  return res.json();
}
