// ============================================================================
// Speaking Opportunity Finder - Frontend Logic
// ============================================================================

// State management
const state = {
    profile: null,
    opportunities: [],
    filteredOpportunities: [],
    selectedTopics: new Set()
};

// ============================================================================
// Topic Management
// ============================================================================

function initializeTopicButtons() {
    const topicButtons = document.querySelectorAll('#topicsContainer .tag');
    
    topicButtons.forEach(button => {
        button.addEventListener('click', (e) => {
            e.preventDefault();
            const topic = button.dataset.topic;
            
            if (state.selectedTopics.has(topic)) {
                state.selectedTopics.delete(topic);
                button.classList.remove('active');
            } else {
                state.selectedTopics.add(topic);
                button.classList.add('active');
            }
            updateSelectedTopicsDisplay();
        });
    });
}

function updateSelectedTopicsDisplay() {
    const container = document.getElementById('selectedTopics');
    const topicsArray = Array.from(state.selectedTopics);
    
    if (topicsArray.length === 0) {
        container.innerHTML = '<span class="text-gray-500 text-sm">No topics selected yet</span>';
    } else {
        container.innerHTML = topicsArray
            .map(topic => `<span class="badge">${topic} <button type="button" class="remove-topic ml-1" data-topic="${topic}">✕</button></span>`)
            .join('');
        
        document.querySelectorAll('.remove-topic').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const topic = btn.dataset.topic;
                state.selectedTopics.delete(topic);
                document.querySelector(`[data-topic="${topic}"]`).classList.remove('active');
                updateSelectedTopicsDisplay();
            });
        });
    }
}

// Handle custom topic input
document.getElementById('customTopic')?.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        const topic = e.target.value.trim();
        if (topic && !state.selectedTopics.has(topic)) {
            state.selectedTopics.add(topic);
            updateSelectedTopicsDisplay();
            e.target.value = '';
        }
    }
});

// ============================================================================
// Form Submission & Profile Building
// ============================================================================

document.getElementById('profileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const profile = {
        name: document.getElementById('speakerName').value,
        title: document.getElementById('jobTitle').value,
        experience: document.getElementById('experience').value,
        topics: Array.from(state.selectedTopics),
        eventTypes: Array.from(document.querySelectorAll('.event-type:checked')).map(el => el.value),
        regions: Array.from(document.querySelectorAll('.region:checked')).map(el => el.value),
        bio: document.getElementById('bio').value
    };

    if (profile.topics.length === 0) {
        alert('Please select at least one topic of expertise');
        return;
    }

    state.profile = profile;
    await searchOpportunities(profile);
});

// ============================================================================
// Opportunity Search & Aggregation
// ============================================================================

async function searchOpportunities(profile) {
    const resultsSection = document.getElementById('resultsSection');
    resultsSection.classList.remove('hidden');
    
    // Simulate loading state
    document.getElementById('opportunitiesList').innerHTML = `
        <div class="text-center py-8">
            <div class="loading mx-auto mb-3"></div>
            <p class="text-gray-600 text-sm">Searching across platforms...</p>
        </div>
    `;

    try {
        // Fetch opportunities from backend
        const response = await fetch('/api/opportunities', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(profile)
        }).catch(() => null);

        if (response?.ok) {
            const data = await response.json();
            state.opportunities = data.opportunities || [];
        } else {
            // Use mock data for demo
            state.opportunities = generateMockOpportunities(profile);
        }

        state.filteredOpportunities = [...state.opportunities];
        displayOpportunities(state.filteredOpportunities);
        setupFilters();
    } catch (error) {
        console.error('Error searching opportunities:', error);
        state.opportunities = generateMockOpportunities(profile);
        state.filteredOpportunities = [...state.opportunities];
        displayOpportunities(state.filteredOpportunities);
        setupFilters();
    }
}

// ============================================================================
// Mock Data Generation (for demo)
// ============================================================================

function generateMockOpportunities(profile) {
    const platforms = [
        { id: 'speakerhub', name: 'SpeakerHub', url: 'https://speakerhub.com' },
        { id: 'conference-alerts', name: 'Conference Alerts', url: 'https://conferencealerts.com' },
        { id: 'all-conference', name: 'All Conference Alert', url: 'https://allconferencealert.com' },
        { id: 'linkedin', name: 'LinkedIn Events', url: 'https://linkedin.com/events' },
        { id: 'eventbrite', name: 'Eventbrite', url: 'https://eventbrite.com' },
        { id: 'sessionize', name: 'Sessionize', url: 'https://sessionize.com' },
        { id: 'papercall', name: 'PaperCall', url: 'https://papercall.io' },
        { id: 'cfp-land', name: 'CFP Land', url: 'https://cfp.land' },
        { id: 'women-in-tech', name: 'Women in Tech', url: 'https://womenintech.net/events' },
        { id: 'meetup', name: 'Meetup', url: 'https://meetup.com' }
    ];

    const eventNames = [
        'Tech Innovation Summit 2025',
        'Web Development Conference',
        'AI & Machine Learning Expo',
        'Cloud Architecture Week',
        'DevOps Days',
        'Data Science International',
        'Cybersecurity Summit',
        'Mobile Dev Conference',
        'Product Leadership Forum',
        'Design Systems Conference',
        'Engineering Leadership Summit',
        'Full Stack Development Bootcamp',
        'Frontend Masters Workshop',
        'Backend Optimization Conference',
        'Microservices & Cloud Native',
        'Women in Technology Forum',
        'Startup Tech Meetup',
        'Open Source Summit',
        'JavaScript Pioneers Conference',
        'Python Software Conference'
    ];

    const opportunities = [];
    const topicMatches = {
        'Web Development': ['speakerhub', 'conference-alerts', 'eventbrite', 'sessionize', 'papercall', 'meetup'],
        'AI/ML': ['speakerhub', 'conference-alerts', 'all-conference', 'eventbrite', 'sessionize', 'papercall'],
        'Cloud Architecture': ['conference-alerts', 'sessionize', 'papercall', 'cfp-land', 'eventbrite'],
        'DevOps': ['speakerhub', 'conference-alerts', 'sessionize', 'papercall', 'cfp-land'],
        'Data Science': ['conference-alerts', 'all-conference', 'eventbrite', 'sessionize', 'papercall'],
        'Security': ['speakerhub', 'conference-alerts', 'papercall', 'cfp-land', 'sessionize'],
        'Mobile Development': ['speakerhub', 'eventbrite', 'papercall', 'cfp-land'],
        'Product Management': ['linkedin', 'eventbrite', 'speakerhub', 'meetup'],
        'Leadership': ['speakerhub', 'linkedin', 'eventbrite', 'meetup'],
        'Design': ['speakerhub', 'eventbrite', 'papercall', 'meetup', 'sessionize']
    };

    for (let i = 0; i < 25; i++) {
        const randomTopic = profile.topics[Math.floor(Math.random() * profile.topics.length)];
        const relevantPlatforms = topicMatches[randomTopic] || [];
        const platformId = relevantPlatforms[Math.floor(Math.random() * relevantPlatforms.length)] || 'speakerhub';
        const platform = platforms.find(p => p.id === platformId);

        const daysUntilDeadline = Math.floor(Math.random() * 120) + 1;
        const deadlineDate = new Date();
        deadlineDate.setDate(deadlineDate.getDate() + daysUntilDeadline);

        const eventType = profile.eventTypes[Math.floor(Math.random() * profile.eventTypes.length)] || 'conference';
        const region = profile.regions[Math.floor(Math.random() * profile.regions.length)] || 'remote';

        // Calculate relevance score
        let relevanceScore = 50;
        if (eventType === 'conference') relevanceScore += 15;
        if (profile.experience.startsWith('10')) relevanceScore += 20;
        if (profile.experience.startsWith('6')) relevanceScore += 15;
        if (region === 'remote') relevanceScore += 10;
        relevanceScore = Math.min(relevanceScore + Math.floor(Math.random() * 20), 100);

        opportunities.push({
            id: `opp-${i}`,
            name: eventNames[i % eventNames.length] + (i > eventNames.length ? ` - Part ${Math.floor(i / eventNames.length)}` : ''),
            platform: {
                id: platformId,
                name: platform.name,
                url: platform.url
            },
            eventType: eventType,
            location: region === 'remote' ? 'Virtual' : ['New York', 'San Francisco', 'London', 'Berlin', 'Tokyo', 'Sydney'][Math.floor(Math.random() * 6)],
            region: region,
            deadline: deadlineDate.toISOString().split('T')[0],
            daysUntilDeadline: daysUntilDeadline,
            relevanceScore: relevanceScore,
            description: `Looking for speakers with expertise in ${randomTopic}. Share your insights and experience with our community of professionals.`,
            topics: [randomTopic, profile.topics[Math.floor(Math.random() * profile.topics.length)]].filter((v, i, a) => a.indexOf(v) === i),
            cfpUrl: `${platform.url}/cfp/${i}`,
            speakerHonorarium: Math.random() > 0.7 ? Math.floor(Math.random() * 2000) + 500 : null,
            travelReimbursement: Math.random() > 0.6
        });
    }

    return opportunities.sort((a, b) => b.relevanceScore - a.relevanceScore);
}

// ============================================================================
// Display & Rendering
// ============================================================================

function displayOpportunities(opportunities) {
    const list = document.getElementById('opportunitiesList');
    const noResults = document.getElementById('noResults');
    const resultCount = document.getElementById('resultCount');

    resultCount.textContent = opportunities.length;

    if (opportunities.length === 0) {
        list.innerHTML = '';
        noResults.classList.remove('hidden');
        return;
    }

    noResults.classList.add('hidden');
    list.innerHTML = opportunities.map((opp, index) => `
        <div class="opportunity-card stagger-enter" style="animation-delay: ${index * 30}ms">
            <div class="flex items-start justify-between mb-3">
                <div class="flex-1">
                    <h3 class="heading-display text-lg text-gray-900 mb-1">${escapeHtml(opp.name)}</h3>
                    <p class="text-sm text-gray-600 mb-2">
                        <span class="source-badge">${escapeHtml(opp.platform.name)}</span>
                    </p>
                </div>
                <div class="text-right">
                    <div class="text-2xl font-bold text-blue-600">${opp.relevanceScore}%</div>
                    <p class="text-xs text-gray-500">match</p>
                </div>
            </div>

            <p class="text-sm text-gray-700 mb-3">${escapeHtml(opp.description)}</p>

            <div class="flex flex-wrap gap-2 mb-3">
                ${opp.topics.map(topic => `<span class="badge">${escapeHtml(topic)}</span>`).join('')}
            </div>

            <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4 text-sm">
                <div class="bg-gray-50 p-2 rounded">
                    <p class="text-xs text-gray-600">Event Type</p>
                    <p class="font-medium text-gray-900 capitalize">${escapeHtml(opp.eventType)}</p>
                </div>
                <div class="bg-gray-50 p-2 rounded">
                    <p class="text-xs text-gray-600">Location</p>
                    <p class="font-medium text-gray-900">${escapeHtml(opp.location)}</p>
                </div>
                <div class="bg-gray-50 p-2 rounded">
                    <p class="text-xs text-gray-600">CFP Deadline</p>
                    <p class="font-medium text-gray-900">${formatDate(opp.deadline)}</p>
                    <p class="text-xs text-blue-600 font-medium">${opp.daysUntilDeadline} days left</p>
                </div>
                <div class="bg-gray-50 p-2 rounded">
                    <p class="text-xs text-gray-600">Details</p>
                    <div class="space-y-1">
                        ${opp.speakerHonorarium ? `<p class="text-xs text-green-700 font-medium">💰 $${opp.speakerHonorarium}</p>` : ''}
                        ${opp.travelReimbursement ? `<p class="text-xs text-green-700 font-medium">✈️ Travel covered</p>` : ''}
                    </div>
                </div>
            </div>

            <div class="flex gap-3">
                <a href="${escapeHtml(opp.cfpUrl)}" target="_blank" rel="noopener noreferrer" class="btn-primary text-sm flex-1 text-center">
                    View & Apply
                </a>
                <a href="${escapeHtml(opp.platform.url)}" target="_blank" rel="noopener noreferrer" class="px-4 py-2 border border-gray-300 rounded-md text-gray-700 text-sm hover:bg-gray-50 transition">
                    Visit Platform
                </a>
            </div>
        </div>
    `).join('');
}

// ============================================================================
// Filtering & Sorting
// ============================================================================

function setupFilters() {
    const platformFilter = document.getElementById('platformFilter');
    const typeFilter = document.getElementById('typeFilter');
    const deadlineFilter = document.getElementById('deadlineFilter');
    const scoreFilter = document.getElementById('scoreFilter');
    const sortBy = document.getElementById('sortBy');
    const clearFiltersBtn = document.getElementById('clearFilters');

    const applyFilters = () => {
        let filtered = [...state.opportunities];

        // Platform filter
        if (platformFilter.value) {
            filtered = filtered.filter(opp => opp.platform.id === platformFilter.value);
        }

        // Event type filter
        if (typeFilter.value) {
            filtered = filtered.filter(opp => opp.eventType === typeFilter.value);
        }

        // Deadline filter
        if (deadlineFilter.value) {
            const days = parseInt(deadlineFilter.value);
            filtered = filtered.filter(opp => opp.daysUntilDeadline <= days);
        }

        // Score filter
        if (scoreFilter.value) {
            const minScore = parseInt(scoreFilter.value);
            filtered = filtered.filter(opp => opp.relevanceScore >= minScore);
        }

        // Sorting
        if (sortBy.value === 'deadline') {
            filtered.sort((a, b) => a.daysUntilDeadline - b.daysUntilDeadline);
        } else if (sortBy.value === 'recent') {
            filtered.reverse();
        } else {
            filtered.sort((a, b) => b.relevanceScore - a.relevanceScore);
        }

        state.filteredOpportunities = filtered;
        displayOpportunities(filtered);
    };

    platformFilter.addEventListener('change', applyFilters);
    typeFilter.addEventListener('change', applyFilters);
    deadlineFilter.addEventListener('change', applyFilters);
    scoreFilter.addEventListener('change', applyFilters);
    sortBy.addEventListener('change', applyFilters);

    clearFiltersBtn.addEventListener('click', () => {
        platformFilter.value = '';
        typeFilter.value = '';
        deadlineFilter.value = '';
        scoreFilter.value = '0';
        sortBy.value = 'relevance';
        applyFilters();
    });
}

// ============================================================================
// Utilities
// ============================================================================

function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// ============================================================================
// Initialization
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
    initializeTopicButtons();
    updateSelectedTopicsDisplay();
});