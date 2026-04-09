/**
 * OpportunityCache - Simple in-memory cache for opportunities
 * TTL: 1 hour by default
 */
class OpportunityCache {
    constructor(ttlMs = 3600000) {
        this.cache = new Map();
        this.ttl = ttlMs;
    }

    /**
     * Get cached opportunities by key
     */
    get(key) {
        const entry = this.cache.get(key);
        
        if (!entry) return null;

        // Check if expired
        if (Date.now() - entry.timestamp > this.ttl) {
            this.cache.delete(key);
            return null;
        }

        return entry.data;
    }

    /**
     * Set cached opportunities
     */
    set(key, data) {
        this.cache.set(key, {
            data,
            timestamp: Date.now()
        });

        // Clean up old entries periodically
        if (this.cache.size > 100) {
            this.cleanup();
        }
    }

    /**
     * Clear cache of expired entries
     */
    cleanup() {
        const now = Date.now();
        for (const [key, entry] of this.cache.entries()) {
            if (now - entry.timestamp > this.ttl) {
                this.cache.delete(key);
            }
        }
    }

    /**
     * Clear all cache
     */
    clear() {
        this.cache.clear();
    }

    /**
     * Get cache size
     */
    size() {
        return this.cache.size;
    }
}

module.exports = { OpportunityCache };