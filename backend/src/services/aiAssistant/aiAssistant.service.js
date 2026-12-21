const { LINKUP_SYSTEM_PROMPT, OUT_OF_SCOPE_MESSAGE } = require('./systemPrompt');
const { validateScope } = require('./scopeValidator.service');

const GROQ_API_KEY = process.env.GROQ_API_KEY;
const CHAT_MODEL = process.env.GROQ_CHAT_MODEL || 'openai/gpt-oss-20b';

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

  if (!GROQ_API_KEY) {
    return {
      reply:
        "Linkup AI is ready, but `GROQ_API_KEY` is not configured in `backend/.env` yet. Add your Groq API key to enable live AI generation.",
      blocked: false,
    };
  }

  const messages = [
    { role: 'system', content: LINKUP_SYSTEM_PROMPT },
    ...history.slice(-8).map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: String(m.content || '').slice(0, 1500),
    })),
    {
      role: 'user',
      content: prompt,
    },
  ];

  const url = 'https://api.groq.com/openai/v1/chat/completions';
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: CHAT_MODEL,
      messages,
      temperature: 0.7,
      max_tokens: 600,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error('Groq AI Assistant error:', response.status, errText);
    throw new Error('AI service is temporarily unavailable');
  }

  const data = await response.json();
  const reply =
    data?.choices?.[0]?.message?.content?.trim() || OUT_OF_SCOPE_MESSAGE;

  return { reply, blocked: false };
};

module.exports = { generateLinkupResponse };
