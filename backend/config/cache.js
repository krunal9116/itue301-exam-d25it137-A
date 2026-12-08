const NodeCache = require('node-cache');

const HUBS_CACHE_KEY = 'hubs:all';

// 60-second TTL for hub listings
const cache = new NodeCache({ stdTTL: 60, checkperiod: 120 });

module.exports = {
  cache,
  HUBS_CACHE_KEY,
};
