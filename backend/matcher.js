/**
 * OpportunityMatcher - Ranks and matches opportunities to speaker profiles
 * Uses relevance scoring based on multiple factors
 */
class OpportunityMatcher {
    /**
     * Match and score opportunities against profile
     * @param {Object} profile - Speaker profile
     * @param {Array} opportunities - Raw opportunities to match
     * @returns {Array} Scored opportunities
     */
    matchOpportunities(profile, opportunities) {
        return opportunities.map(opp => {
            const score = this.calculateRelevanceScore(profile, opp);
            return {
                ...opp,
                relevanceScore: score,
                matchReasons: this.getMatchReasons(profile, opp, score)
            };
        });
    }

    /**
     * Calculate relevance score (0-100)
     * Factors:
     * - Topic match (40%)
     * - Experience level alignment (25%)
     * - Event type preference (20%)
     * - Region preference (10%)
     * - Opportunity signals (5%)
     */
    calculateRelevanceScore(profile, opportunity) {
        let score = 0;

        // Topic matching (40 points max)
        const topicScore = this.scoreTopicMatch(profile.topics, opportunity.topics);
        score += topicScore * 0.4;

        // Experience level alignment (25 points max)
        const experienceScore = this.scoreExperienceMatch(profile.experience, opportunity);
        score += experienceScore * 0.25;

        // Event type preference (20 points max)
        const eventTypeScore = this.scoreEventTypeMatch(profile.eventTypes, opportunity.eventType);
        score += eventTypeScore * 0.2;

        // Region preference (10 points max)
        const regionScore = this.scoreRegionMatch(profile.regions, opportunity.location);
        score += regionScore * 0.1;

        // Opportunity quality signals (5 points max)
        const signalScore = this.scoreOpportunitySignals(opportunity);
        score += signalScore * 0.05;

        return Math.round(Math.min(score, 100));
    }

    /**
     * Score topic matching (0-100)
     */
    scoreTopicMatch(profileTopics, opportunityTopics) {
        if (!opportunityTopics || opportunityTopics.length === 0) {
            return 50; // Neutral if no topics specified
        }

        const matches = opportunityTopics.filter(oppTopic =>
            profileTopics.some(profTopic =>
                this.topicsMatch(profTopic, oppTopic)
            )
        );

        if (matches.length === 0) return 30; // Partial credit if topics are related
        if (matches.length === opportunityTopics.length) return 100; // Perfect match
        return Math.round((matches.length / opportunityTopics.length) * 100);
    }

    /**
     * Check if two topics are related
     */
    topicsMatch(topic1, topic2) {
        const normalized1 = topic1.toLowerCase();
        const normalized2 = topic2.toLowerCase();

        // Exact match
        if (normalized1 === normalized2) return true;

        // Related topics mapping
        const relatedGroups = [
            ['web development', 'frontend', 'backend', 'full stack', 'javascript', 'react', 'vue', 'angular'],
            ['ai', 'machine learning', 'ml', 'deep learning', 'nlp', 'computer vision'],
            ['cloud', 'aws', 'azure', 'gcp', 'cloud architecture', 'kubernetes'],
            ['devops', 'ci/cd', 'docker', 'deployment', 'infrastructure'],
            ['data', 'data science', 'analytics', 'big data', 'data engineering'],
            ['security', 'cybersecurity', 'infosec', 'encryption'],
            ['mobile', 'ios', 'android', 'react native', 'flutter']
        ];

        return relatedGroups.some(group =>
            group.includes(normalized1) && group.includes(normalized2)
        );
    }

    /**
     * Score experience level alignment (0-100)
     */
    scoreExperienceMatch(profileExperience, opportunity) {
        const experienceLevels = {
            '0-2': 1,
            '3-5': 2,
            '6-10': 3,
            '10+': 4
        };

        const speakerLevel = experienceLevels[profileExperience] || 2;
        const opLevel = this.inferOpportunityLevel(opportunity);

        const diff = Math.abs(speakerLevel - opLevel);
        
        if (diff === 0) return 100; // Perfect match
        if (diff === 1) return 80; // Adjacent level
        return 50; // Larger gap
    }

    /**
     * Infer opportunity difficulty/level
     */
    inferOpportunityLevel(opportunity) {
        let level = 2; // Default: intermediate

        if (opportunity.eventType === 'workshop') level = 2;
        if (opportunity.eventType === 'conference') level = 3;
        if (opportunity.description.toLowerCase().includes('beginner')) level = 1;
        if (opportunity.description.toLowerCase().includes('advanced')) level = 4;
        if (opportunity.description.toLowerCase().includes('keynote')) level = 4;

        return level;
    }

    /**
     * Score event type preference match (0-100)
     */
    scoreEventTypeMatch(preferredTypes, opportunityType) {
        return preferredTypes.includes(opportunityType) ? 100 : 50;
    }

    /**
     * Score region preference match (0-100)
     */
    scoreRegionMatch(preferredRegions, location) {
        if (!location) return 50;

        const isVirtual = location.toLowerCase().includes('virtual');
        const hasRemote = preferredRegions.includes('remote');

        if (isVirtual && hasRemote) return 100;
        if (isVirtual) return 75;

        // For physical locations, check if speaker accepts that region
        if (preferredRegions.includes('remote')) return 0; // Remote-only speakers get 0 for physical

        const locationLower = location.toLowerCase();
        
        const regionMappings = {
            'north-america': ['usa', 'canada', 'chicago', 'new york', 'san francisco', 'toronto', 'austin'],
            'europe': ['uk', 'germany', 'france', 'london', 'berlin', 'amsterdam', 'paris'],
            'asia-pacific': ['japan', 'singapore', 'australia', 'sydney', 'tokyo']
        };

        for (const [region, cities] of Object.entries(regionMappings)) {
            if (preferredRegions.includes(region)) {
                if (cities.some(city => locationLower.includes(city))) {
                    return 100;
                }
            }
        }

        return 50; // Partial credit for any physical location
    }

    /**
     * Score opportunity quality signals (0-100)
     */
    scoreOpportunitySignals(opportunity) {
        let score = 50; // Base score

        if (opportunity.speakerHonorarium) {
            score += 25; // Paying gigs are premium
        }

        if (opportunity.travelReimbursement) {
            score += 15; // Travel coverage is a plus
        }

        if (opportunity.daysUntilDeadline > 60) {
            score += 10; // More time to prepare is better
        }

        return Math.min(score, 100);
    }

    /**
     * Get human-readable match reasons
     */
    getMatchReasons(profile, opportunity, score) {
        const reasons = [];

        // Topic match
        const matchingTopics = opportunity.topics.filter(oppTopic =>
            profile.topics.some(profTopic => this.topicsMatch(profTopic, oppTopic))
        );
        if (matchingTopics.length > 0) {
            reasons.push(`Matches your ${matchingTopics.join(', ')} expertise`);
        }

        // Event type
        if (profile.eventTypes.includes(opportunity.eventType)) {
            reasons.push(`Your preferred event type: ${opportunity.eventType}`);
        }

        // Location
        if (opportunity.location.toLowerCase().includes('virtual') && profile.regions.includes('remote')) {
            reasons.push('Remote/Virtual - matches your location preference');
        }

        // Benefits
        if (opportunity.speakerHonorarium) {
            reasons.push(`Offers honorarium ($${opportunity.speakerHonorarium})`);
        }
        if (opportunity.travelReimbursement) {
            reasons.push('Covers travel expenses');
        }

        return reasons;
    }
}

module.exports = { OpportunityMatcher };