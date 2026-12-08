const NodeCache = require('node-cache');

// In-memory cache with 60-second TTL
const cache = new NodeCache({ stdTTL: 60 });

const DOCTORS_CACHE_KEY = 'doctors:all';

module.exports = {
  cache,
  DOCTORS_CACHE_KEY,
};
