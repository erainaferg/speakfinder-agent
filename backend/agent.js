const { ScraperService } = require('./scrapers');
const { OpportunityMatcher } = require('./matcher');
const { OpportunityCache } = require('./cache');

/**
 * OpportunityAgent - Main agent for finding speaking opportunities
 * Coordinates scraping, matching, and caching across multiple platforms
 */
class OpportunityAgent {
    constructor() {
        this.scrapers = new ScraperService();
        this.matcher = new OpportunityMatcher();
        this.cache = new OpportunityCache();
    }

    /**
     * Find speaking opportunities based on speaker profile
     * @param {Object} profile - Speaker profile with topics, experience, preferences
     * @returns {Promise<Array>} Array of matched opportunities
     */
    async findOpportunities(profile) {
        try {
            // Check cache first
            const cacheKey = this.getCacheKey(profile);
            const cached = this.cache.get(cacheKey);
            if (cached) {
                console.log('Returning cached results');
                return cached;
            }

            // Fetch opportunities from all platforms
            console.log(`Searching for opportunities matching profile: ${profile.topics.join(', ')}`);
            
            const platformOpportunities = await Promise.allSettled([
                this.scrapers.scrapeSpeckerHub(profile),
                this.scrapers.scrapeConferenceAlerts(profile),
                this.scrapers.scrapeAllConferenceAlert(profile),
                this.scrapers.scrapeLinkedInEvents(profile),
                this.scrapers.scrapeEventbrite(profile),
                this.scrapers.scrapeSessionize(profile),
                this.scrapers.scrapePaperCall(profile),
                this.scrapers.scrapeCfpLand(profile),
                this.scrapers.scrapeWomenInTech(profile),
                this.scrapers.scrapeMeetup(profile)
            ]);

            // Aggregate results from all platforms
            const allOpportunities = [];
            const platformNames = [
                'SpeakerHub',
                'ConferenceAlerts',
                'AllConferenceAlert',
                'LinkedInEvents',
                'Eventbrite',
                'Sessionize',
                'PaperCall',
                'CfpLand',
                'WomenInTech',
                'Meetup'
            ];

            platformOpportunities.forEach((result, index) => {
                if (result.status === 'fulfilled' && result.value) {
                    allOpportunities.push(...result.value);
                    console.log(`✓ ${platformNames[index]}: ${result.value.length} opportunities`);
                } else {
                    console.log(`✗ ${platformNames[index]}: Failed or no results`);
                }
            });

            // Match and rank opportunities
            const matchedOpportunities = this.matcher.matchOpportunities(profile, allOpportunities);

            // Sort by relevance score
            const sortedOpportunities = matchedOpportunities.sort((a, b) => b.relevanceScore - a.relevanceScore);

            // Cache results
            this.cache.set(cacheKey, sortedOpportunities);

            console.log(`Found and ranked ${sortedOpportunities.length} opportunities`);
            return sortedOpportunities;
        } catch (error) {
            console.error('Error finding opportunities:', error);
            throw error;
        }
    }

    /**
     * Generate cache key from profile
     */
    getCacheKey(profile) {
        const key = [
            profile.topics.sort().join(','),
            profile.eventTypes.sort().join(','),
            profile.regions.sort().join(','),
            profile.experience
        ].join('|');
        return Buffer.from(key).toString('hex');
    }
}

module.exports = { OpportunityAgent };