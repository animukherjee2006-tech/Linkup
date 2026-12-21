const redisClient = require('../../db/redis');

const getCache = async (key) => {
  try {
    if (!redisClient || !redisClient.isOpen) return null;
    const raw = await redisClient.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const setCache = async (key, value, ttlSeconds = 120) => {
  try {
    if (!redisClient || !redisClient.isOpen) return;
    await redisClient.setEx(key, ttlSeconds, JSON.stringify(value));
  } catch {
    // Graceful fallback when Redis is unavailable
  }
};

const deleteCache = async (key) => {
  try {
    if (!redisClient || !redisClient.isOpen) return;
    await redisClient.del(key);
  } catch {
    // Graceful fallback
  }
};

module.exports = {
  getCache,
  setCache,
  deleteCache,
};
