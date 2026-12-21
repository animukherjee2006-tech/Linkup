const cosineSimilarity = (vecA, vecB) => {
  if (!Array.isArray(vecA) || !Array.isArray(vecB) || vecA.length === 0 || vecA.length !== vecB.length) {
    return 0;
  }

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i += 1) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
};

const calculateTrendingScore = ({ likesCount = 0, commentsCount = 0, ageInHours = 0 }) => {
  const velocity = (likesCount + commentsCount) / Math.max(1, ageInHours);
  return 2 * likesCount + 3 * commentsCount + velocity * 5 - ageInHours * 0.5;
};

module.exports = {
  cosineSimilarity,
  calculateTrendingScore,
};
