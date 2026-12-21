const redis = require('redis');

const redisClient = redis.createClient({
    url: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
    socket: {
        reconnectStrategy: (retries) => {
            if (retries >= 2) {
                return false; // Stop retrying if Redis is unavailable locally
            }
            return 1000;
        }
    }
});

let loggedError = false;
redisClient.on('error', (err) => {
    if (!loggedError) {
        console.warn('Redis unavailable (running without Redis cache):', err.code || err.message);
        loggedError = true;
    }
});
redisClient.on('connect', () => {
    loggedError = false;
    console.log('Redis connected successfully');
});

// Connect immediately upon import if REDIS_URL is configured
(async () => {
    if (process.env.REDIS_URL && !redisClient.isOpen) {
        try {
            await redisClient.connect();
        } catch (err) {
            console.warn('Redis connection skipped:', err.message);
        }
    }
})();

module.exports = redisClient;