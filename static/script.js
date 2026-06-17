document.addEventListener('DOMContentLoaded', () => {
    // Theme Switcher Logic
    const themeToggleBtn = document.getElementById('theme-toggle');
    const savedTheme = localStorage.getItem('app-theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    
    themeToggleBtn.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('app-theme', newTheme);
    });

    // State management
    let releaseNotesData = [];
    let currentFilter = 'all';
    let searchQuery = '';
    let selectedNoteId = null;

    // DOM Elements
    const btnRefresh = document.getElementById('btn-refresh');
    const spinnerIcon = document.getElementById('spinner-icon');
    const btnRetry = document.getElementById('btn-retry');
    const feedLoader = document.getElementById('feed-loader');
    const feedError = document.getElementById('feed-error');
    const errorMessage = document.getElementById('error-message');
    const notesFeed = document.getElementById('notes-feed');
    const feedStats = document.getElementById('feed-stats');
    const searchInput = document.getElementById('search-input');
    const filterButtons = document.querySelectorAll('.filter-btn');
    
    // Tweet Composer Elements
    const tweetTextarea = document.getElementById('tweet-textarea');
    const charCounter = document.getElementById('char-counter');
    const charProgressCircle = document.getElementById('char-progress-circle');
    const btnShareTweet = document.getElementById('btn-share-tweet');

    // Progress circle specs
    const circleRadius = 10;
    const circleCircumference = 2 * Math.PI * circleRadius; // ~62.8318
    charProgressCircle.style.strokeDasharray = `${circleCircumference} ${circleCircumference}`;
    charProgressCircle.style.strokeDashoffset = circleCircumference;

    // Fetch release notes from backend
    async function loadReleaseNotes() {
        toggleLoading(true);
        try {
            const response = await fetch('/api/release-notes');
            const result = await response.json();
            
            if (result.success) {
                releaseNotesData = result.data;
                renderFeed();
                toggleLoading(false);
            } else {
                showError(result.error || 'Server error occurred.');
            }
        } catch (error) {
            showError('Network error. Check server connectivity.');
        }
    }

    // Toggle loader state
    function toggleLoading(isLoading) {
        if (isLoading) {
            feedLoader.classList.remove('hidden');
            feedError.classList.add('hidden');
            notesFeed.classList.add('hidden');
            btnRefresh.disabled = true;
            spinnerIcon.classList.add('spinning');
        } else {
            feedLoader.classList.add('hidden');
            btnRefresh.disabled = false;
            spinnerIcon.classList.remove('spinning');
            notesFeed.classList.remove('hidden');
        }
    }

    // Show error state
    function showError(msg) {
        errorMessage.textContent = msg;
        feedLoader.classList.add('hidden');
        notesFeed.classList.add('hidden');
        feedError.classList.remove('hidden');
        btnRefresh.disabled = false;
        spinnerIcon.classList.remove('spinning');
    }

    // URL-aware Twitter character counting (X counts all links as 23 characters)
    function getTweetLength(text) {
        const urlRegex = /https?:\/\/[^\s]+/g;
        let length = text.length;
        const matches = text.match(urlRegex);
        if (matches) {
            for (const match of matches) {
                length = length - match.length + 23;
            }
        }
        return length;
    }

    // Update Tweet Composer Preview details
    function updateTweetComposer(text) {
        tweetTextarea.value = text;
        handleTweetTextareaChange();
    }

    function handleTweetTextareaChange() {
        const text = tweetTextarea.value;
        const length = getTweetLength(text);
        const remaining = 280 - length;
        
        charCounter.textContent = remaining;

        // Progress indicator math
        let progressPercent = Math.min(length / 280, 1);
        let offset = circleCircumference - (progressPercent * circleCircumference);
        charProgressCircle.style.strokeDashoffset = offset;

        // Styling status classes based on character limits
        if (remaining < 0) {
            charCounter.style.color = '#ef4444';
            charProgressCircle.style.stroke = '#ef4444';
            btnShareTweet.disabled = true;
        } else if (remaining <= 20) {
            charCounter.style.color = '#f59e0b';
            charProgressCircle.style.stroke = '#f59e0b';
            btnShareTweet.disabled = text.trim().length === 0;
        } else {
            charCounter.style.color = '#71767b';
            charProgressCircle.style.stroke = '#1d9bf0';
            btnShareTweet.disabled = text.trim().length === 0;
        }
    }

    // Filter and render data based on filters & search text
    function renderFeed() {
        notesFeed.innerHTML = '';
        let totalCount = 0;

        releaseNotesData.forEach(entry => {
            // Filter sections in this entry
            const filteredSections = entry.sections.filter(sec => {
                const matchesFilter = currentFilter === 'all' || sec.type.toLowerCase() === currentFilter.toLowerCase();
                const matchesSearch = searchQuery === '' || 
                    sec.text.toLowerCase().includes(searchQuery) || 
                    sec.type.toLowerCase().includes(searchQuery) ||
                    entry.date.toLowerCase().includes(searchQuery);
                
                return matchesFilter && matchesSearch;
            });

            if (filteredSections.length > 0) {
                totalCount += filteredSections.length;
                
                // Create Date Group Container
                const dateGroup = document.createElement('div');
                dateGroup.className = 'date-group';

                const title = document.createElement('div');
                title.className = 'date-group-title';
                title.innerHTML = `<i class="fa-regular fa-calendar-days"></i> ${entry.date}`;
                dateGroup.appendChild(title);

                const sectionsList = document.createElement('div');
                sectionsList.className = 'sections-list';

                filteredSections.forEach(sec => {
                    const card = document.createElement('div');
                    card.className = `note-card ${selectedNoteId === sec.id ? 'selected' : ''}`;
                    card.setAttribute('data-id', sec.id);
                    card.setAttribute('data-type', sec.type);

                    // Map badge colors
                    let badgeClass = 'badge-general';
                    const lowerType = sec.type.toLowerCase();
                    if (lowerType === 'feature') badgeClass = 'badge-feature';
                    else if (lowerType === 'announcement') badgeClass = 'badge-announcement';
                    else if (lowerType === 'changed') badgeClass = 'badge-changed';
                    else if (lowerType === 'deprecated') badgeClass = 'badge-deprecated';
                    else if (lowerType === 'fixed') badgeClass = 'badge-fixed';

                    card.innerHTML = `
                        <div class="card-selector"></div>
                        <div class="card-content-wrap">
                            <div class="card-meta">
                                <span class="badge ${badgeClass}">${sec.type}</span>
                                <a href="${entry.link}" class="card-link" target="_blank" rel="noopener" onclick="event.stopPropagation()">
                                    <i class="fa-solid fa-arrow-up-right-from-square"></i> Docs Link
                                </a>
                            </div>
                            <div class="card-body">
                                ${sec.html}
                            </div>
                            <div class="card-actions">
                                <button class="btn-card-tweet" title="Load update into Post Composer" onclick="event.stopPropagation(); selectCardForTweet('${sec.id}', \`${encodeURIComponent(sec.tweet_text)}\`)">
                                    <i class="fa-brands fa-x-twitter"></i>
                                </button>
                            </div>
                        </div>
                    `;

                    // Card select listeners
                    card.addEventListener('click', () => {
                        selectCard(sec.id, sec.tweet_text);
                    });

                    sectionsList.appendChild(card);
                });

                dateGroup.appendChild(sectionsList);
                notesFeed.appendChild(dateGroup);
            }
        });

        // Update counts
        feedStats.textContent = `Showing ${totalCount} update${totalCount === 1 ? '' : 's'}`;
        if (totalCount === 0) {
            notesFeed.innerHTML = `
                <div class="feed-loader">
                    <i class="fa-solid fa-magnifying-glass" style="font-size: 2.5rem; color: var(--text-muted);"></i>
                    <p>No release notes matched your criteria.</p>
                </div>
            `;
        }
    }

    // Select a note card from list
    function selectCard(id, tweetText) {
        selectedNoteId = id;
        document.querySelectorAll('.note-card').forEach(card => {
            if (card.getAttribute('data-id') === id) {
                card.classList.add('selected');
            } else {
                card.classList.remove('selected');
            }
        });
        updateTweetComposer(tweetText);
    }

    // Select helper explicitly triggered by tweet button inside a card
    window.selectCardForTweet = function(id, encodedTweetText) {
        const tweetText = decodeURIComponent(encodedTweetText);
        selectCard(id, tweetText);
        // Scroll tweet composer into view on mobile
        if (window.innerWidth <= 1100) {
            document.querySelector('.composer-pane').scrollIntoView({ behavior: 'smooth' });
        }
    };

    // Filter Navigation Handlers
    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.getAttribute('data-filter');
            renderFeed();
        });
    });

    // Search Input handler
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        renderFeed();
    });

    // Refresh controls
    btnRefresh.addEventListener('click', loadReleaseNotes);
    btnRetry.addEventListener('click', loadReleaseNotes);

    // Composer Input Handlers
    tweetTextarea.addEventListener('input', handleTweetTextareaChange);

    // Share Twitter Web Intent
    btnShareTweet.addEventListener('click', () => {
        const tweetText = tweetTextarea.value;
        if (tweetText.trim().length > 0 && getTweetLength(tweetText) <= 280) {
            const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
            window.open(url, '_blank', 'width=550,height=420');
        }
    });

    // Initialization
    loadReleaseNotes();
});
