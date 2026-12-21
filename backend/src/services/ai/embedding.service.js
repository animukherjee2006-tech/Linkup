const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL || 'text-embedding-004';

const generateEmbedding = async (text) => {
  if (!text || !text.trim() || !GEMINI_API_KEY) {
    return null;
  }

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${EMBEDDING_MODEL}:embedContent?key=${GEMINI_API_KEY}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: `models/${EMBEDDING_MODEL}`,
        content: {
          parts: [{ text: text.trim().slice(0, 4000) }],
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.warn('Gemini embedding API error:', response.status, errText);
      return null;
    }

    const data = await response.json();
    return data?.embedding?.values || null;
  } catch (error) {
    console.warn('Embedding generation failed:', error.message);
    return null;
  }
};

module.exports = {
  generateEmbedding,
};
