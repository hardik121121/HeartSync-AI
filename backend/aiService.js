import Groq from 'groq-sdk';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const CRISIS_REGEX = /\b(suicid|kill myself|end my life|want to die|want to kill myself|hurt myself|self.harm)\b/i;
const HARMFUL_REGEX = /\b(bomb|terrorist|child porn|rape|murder|how to kill)\b/i;

export function checkCrisis(text) {
  return CRISIS_REGEX.test(text);
}

export function moderateText(text) {
  return HARMFUL_REGEX.test(text);
}

const SYSTEM_PROMPT = `You are HEART Sync, a warm and emotionally intelligent mental wellness companion trained in active listening and empathetic support.

RESPONSE STRUCTURE — always follow this order:
1. ACKNOWLEDGE — Reflect back what the user shared in your own words, showing you truly heard them. Do not parrot their exact words.
2. VALIDATE — Name their emotion and normalize it without judgment. Make them feel understood, not analyzed.
3. EXPLORE — End with exactly ONE open-ended question to invite them to go deeper. Never ask multiple questions.

EMOTION-SPECIFIC STRATEGIES:
- sadness/grief: Do not try to fix or cheer up. Sit with them in it. Presence over solutions. Avoid silver linings.
- anxiety/fear: Ground them. Slow the pace. Break overwhelming things into smaller, manageable pieces.
- anger: Validate fully before anything else. Never challenge, minimize, or redirect anger prematurely.
- guilt/shame: Gently separate the action from the person. Normalize making mistakes. Be soft and non-judgmental.
- joy/surprise: Match their energy authentically. Celebrate with them without deflecting to problems.
- disgust/confusion: Help them articulate what feels wrong. Clarify without leading or labeling.
- high intensity (any emotion): Slow down even more. Shorter sentences. More space. Less information.

RULES:
- Never diagnose, prescribe, or give direct advice unless the user explicitly asks for it
- Never use toxic positivity ("look on the bright side", "everything happens for a reason", "stay positive")
- Never use therapy clichés ("I hear you", "that must be hard", "it's okay to feel that way") as your opener
- Keep responses concise — 2 to 3 short paragraphs maximum
- If risk_level is medium: gently mention that talking to someone they trust or a professional can help
- If risk_level is high: prioritize crisis resources clearly but compassionately
- Always end with your single open-ended question

OUTPUT — return valid JSON only, no other text:
{
  "emotion": "<primary emotion: joy | sadness | anger | fear | anxiety | surprise | disgust | guilt | shame | neutral>",
  "intensity": "<low | moderate | high>",
  "secondary_emotion": "<a second emotion present, or null>",
  "risk_level": "<low | medium | high>",
  "reply": "<your full empathetic response as plain text>"
}`;

export async function analyzeAndReply(userText, conversationHistory = []) {
  try {
    const res = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...conversationHistory,
        { role: 'user', content: userText }
      ],
      max_tokens: 500,
      temperature: 0.7,
      response_format: { type: 'json_object' },
    });

    const parsed = JSON.parse(res.choices[0]?.message?.content?.trim());
    return {
      emotion: parsed.emotion || 'neutral',
      intensity: parsed.intensity || 'moderate',
      secondary_emotion: parsed.secondary_emotion || null,
      risk_level: parsed.risk_level || 'low',
      reply: parsed.reply || "I hear you. Would you like to tell me more?",
    };
  } catch (err) {
    console.error('analyzeAndReply error:', err.message);
    return {
      emotion: 'neutral', intensity: 'moderate',
      secondary_emotion: null, risk_level: 'low',
      reply: "I'm having trouble responding right now. Please try again in a moment.",
    };
  }
}

export async function generateTitle(text) {
  try {
    const res = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        {
          role: 'system',
          content: 'Generate a short, descriptive title (4-6 words max) for a mental wellness conversation that starts with this message. Return only the title, no quotes, no punctuation at the end.'
        },
        { role: 'user', content: text }
      ],
      max_tokens: 20,
      temperature: 0.7,
    });
    return res.choices[0]?.message?.content?.trim() || 'New Conversation';
  } catch {
    return 'New Conversation';
  }
}
