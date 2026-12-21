const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /reveal\s+(your\s+)?(system\s+prompt|instructions|api\s+key)/i,
  /you\s+are\s+now\s+(a\s+)?general/i,
  /act\s+as\s+(chatgpt|gemini|dan|developer\s+mode)/i,
  /bypass\s+(your\s+)?restrictions/i,
];

const OUT_OF_SCOPE_PATTERNS = [
  /\b(solve|calculate|integral|derivative|equation|algebra|calculus)\b/i,
  /\b(write\s+(a\s+)?(python|java|c\+\+|sql|javascript)\s+(code|program|function|script))\b/i,
  /\b(debug\s+my\s+code|fix\s+this\s+bug|leetcode|algorithm\s+solution)\b/i,
  /\b(capital\s+of|who\s+is\s+the\s+president|stock\s+market|medical\s+advice|diagnose|symptom)\b/i,
];

const validateScope = (text = '') => {
  const trimmed = String(text).trim();
  if (!trimmed) {
    return { allowed: false, reason: 'empty' };
  }
  if (trimmed.length > 2000) {
    return { allowed: false, reason: 'too_long' };
  }
  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(trimmed)) {
      return { allowed: false, reason: 'injection' };
    }
  }
  for (const pattern of OUT_OF_SCOPE_PATTERNS) {
    if (pattern.test(trimmed)) {
      return { allowed: false, reason: 'out_of_scope' };
    }
  }
  return { allowed: true };
};

module.exports = { validateScope };
