const rateMap = new Map();

const aiRateLimit = (req, res, next) => {
  const userId = req.user?._id?.toString() || req.ip;
  const now = Date.now();
  const windowMs = 60 * 1000; // 1 minute
  const maxRequests = 20;

  const entry = rateMap.get(userId) || { count: 0, resetAt: now + windowMs };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + windowMs;
  }

  entry.count += 1;
  rateMap.set(userId, entry);

  if (entry.count > maxRequests) {
    return res.status(429).json({
      success: false,
      message: 'Too many AI requests. Please wait a minute and try again.',
    });
  }

  next();
};

module.exports = aiRateLimit;
