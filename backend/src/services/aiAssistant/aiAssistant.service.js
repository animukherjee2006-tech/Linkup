const { LINKUP_SYSTEM_PROMPT, OUT_OF_SCOPE_MESSAGE } = require('./systemPrompt');
const { validateScope } = require('./scopeValidator.service');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const CHAT_MODEL = process.env.GEMINI_CHAT_MODEL || 'gemini-2.0-flash';

const generateLinkupResponse = async ({ prompt, history = [] }) => {
  const scope = validateScope(prompt);
  if (!scope.allowed) {
    if (scope.reason === 'empty') {
      throw new Error('Prompt cannot be empty');
    }
    if (scope.reason === 'too_long') {
      throw new Error('Prompt cannot exceed 2000 characters');
    }
    return { reply: OUT_OF_SCOPE_MESSAGE, blocked: true };
  }

  if (!GEMINI_API_KEY) {
    return {
      reply:
        "Linkup AI is ready, but `GEMINI_API_KEY` is not configured in `backend/.env` yet. Add your Gemini API key to enable live AI generation.",
      blocked: false,
    };
  }

  const contents = [
    ...history.slice(-8).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(m.content || '').slice(0, 1500) }],
    })),
    {
      role: 'user',
      parts: [{ text: prompt }],
    },
  ];

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${CHAT_MODEL}:generateContent?key=${GEMINI_API_KEY}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: {
        parts: [{ text: LINKUP_SYSTEM_PROMPT }],
      },
      contents,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 600,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error('Gemini AI Assistant error:', response.status, errText);
    throw new Error('AI service is temporarily unavailable');
  }

  const data = await response.json();
  const reply =
    data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || OUT_OF_SCOPE_MESSAGE;

  return { reply, blocked: false };
};

module.exports = { generateLinkupResponse };
