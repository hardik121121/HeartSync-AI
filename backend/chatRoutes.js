import express from 'express';
import { createClient } from '@supabase/supabase-js';
import { authMiddleware } from './middleware.js';
import { checkCrisis, moderateText, analyzeAndReply, generateTitle } from './aiService.js';

const router = express.Router();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

router.use(authMiddleware);

// GET /api/chat/conversations — all conversations for user
router.get('/conversations', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('conversations')
      .select('id, title, created_at')
      .eq('user_id', req.userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json({ conversations: data });
  } catch (err) {
    console.error('Conversations error:', err);
    res.status(500).json({ error: 'Could not fetch conversations' });
  }
});

// GET /api/chat/history?conversation_id=xxx
router.get('/history', async (req, res) => {
  try {
    const { conversation_id } = req.query;
    if (!conversation_id) return res.status(400).json({ error: 'conversation_id required' });

    const { data: messages, error } = await supabase
      .from('messages')
      .select('*')
      .eq('user_id', req.userId)
      .eq('conversation_id', conversation_id)
      .order('created_at', { ascending: true })
      .limit(50);

    if (error) throw error;
    res.json({ messages });
  } catch (err) {
    console.error('History error:', err);
    res.status(500).json({ error: 'Could not fetch history' });
  }
});

// POST /api/chat/message
router.post('/message', async (req, res) => {
  try {
    const { text, conversation_id } = req.body;
    if (!text?.trim()) return res.status(400).json({ error: 'Message text required' });

    let convId = conversation_id;
    let newTitle = null;

    // No conversation yet — create one with an auto-generated title
    if (!convId) {
      newTitle = await generateTitle(text);
      const { data: conv, error: convErr } = await supabase
        .from('conversations')
        .insert({ user_id: req.userId, title: newTitle })
        .select()
        .single();
      if (convErr) throw convErr;
      convId = conv.id;
    }

    // Save user message
    await supabase.from('messages').insert({
      user_id: req.userId, conversation_id: convId, role: 'user', text
    });

    // Fast local crisis check
    if (checkCrisis(text)) {
      const crisisText = `It sounds like you're in a really dark place right now, and I'm glad you reached out. Please connect with someone who can help immediately:\n\n🇮🇳 iCall: 9152987821\n🌍 International: findahelpline.com\n\nYou don't have to go through this alone. Help is available right now, 24/7.`;
      const { data: msg } = await supabase.from('messages').insert({
        user_id: req.userId, conversation_id: convId, role: 'assistant',
        text: crisisText, emotion: 'crisis', intensity: 'high',
        risk_level: 'high', is_crisis: true
      }).select().single();
      return res.json({ message: msg, conversation_id: convId, title: newTitle, isCrisis: true });
    }

    // Fast local moderation check
    if (moderateText(text)) {
      const flagText = `I'm not able to engage with that kind of content. If something difficult is going on, I'm here to listen — feel free to share what's really on your mind.`;
      const { data: msg } = await supabase.from('messages').insert({
        user_id: req.userId, conversation_id: convId, role: 'assistant',
        text: flagText, emotion: 'neutral', is_flagged: true
      }).select().single();
      return res.json({ message: msg, conversation_id: convId, title: newTitle, isFlagged: true });
    }

    // Fetch last 8 messages in this conversation for context
    const { data: history } = await supabase
      .from('messages')
      .select('role, text')
      .eq('user_id', req.userId)
      .eq('conversation_id', convId)
      .order('created_at', { ascending: false })
      .limit(8);

    const conversationHistory = (history || [])
      .reverse()
      .slice(0, -1)
      .map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.text }));

    // Single unified AI call
    const { emotion, intensity, secondary_emotion, risk_level, reply } =
      await analyzeAndReply(text, conversationHistory);

    const finalReply = risk_level === 'high'
      ? `${reply}\n\nIf things ever feel too heavy, please reach out:\n🇮🇳 iCall: 9152987821 | 🌍 findahelpline.com`
      : reply;

    const { data: msg } = await supabase.from('messages').insert({
      user_id: req.userId, conversation_id: convId, role: 'assistant',
      text: finalReply, emotion, intensity, secondary_emotion, risk_level,
      confidence: intensity === 'high' ? 0.9 : intensity === 'moderate' ? 0.7 : 0.5
    }).select().single();

    res.json({ message: msg, conversation_id: convId, title: newTitle, emotion, intensity, risk_level });
  } catch (err) {
    console.error('Message error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
