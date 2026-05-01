'use strict';

const Search = (() => {
    let _query = '';
    let _currentTab = 'all';
    let _searchTimer = null;

    function init() {
        const inputBox = document.getElementById('search-input-box');
        inputBox.addEventListener('click', _openKeyboard);

        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                _currentTab = btn.dataset.tab;
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                if (_query) _doSearch(_query);
            });
        });
    }

    function _openKeyboard() {
        Keyboard.open('search-query', _query, false, (val) => {
            _query = val;
            const display = document.getElementById('search-query-display');
            display.textContent = val || 'ابحث عن فيلم أو مسلسل...';
            if (val && val.trim().length >= 2) {
                _doSearch(val.trim());
                Storage.addSearchHistory(val.trim());
            } else {
                _showRecent();
            }
        });
    }

    function _showRecent() {
        const history = Storage.getSearchHistory();
        const recentSection = document.getElementById('search-recent');
        const resultsSection = document.getElementById('search-results');
        const emptySection = document.getElementById('search-empty');

        resultsSection.classList.add('hidden');
        emptySection.classList.add('hidden');

        if (history.length > 0) {
            recentSection.classList.remove('hidden');
            const list = document.getElementById('recent-list');
            list.innerHTML = '';
            history.forEach(term => {
                const item = document.createElement('button');
                item.className = 'recent-item focusable';
                item.tabIndex = 0;
                item.innerHTML = `<span class="recent-icon">🕐</span><span>${term}</span>`;
                item.addEventListener('click', () => {
                    _query = term;
                    document.getElementById('search-query-display').textContent = term;
                    _doSearch(term);
                });
                list.appendChild(item);
            });
        } else {
            recentSection.classList.add('hidden');
        }
    }

    async function _doSearch(query) {
        document.getElementById('search-recent').classList.add('hidden');
        document.getElementById('search-results').classList.remove('hidden');
        document.getElementById('search-empty').classList.add('hidden');
        document.getElementById('search-grid').innerHTML = '<div class="searching-msg">جاري البحث...</div>';

        try {
            const kind = _currentTab === 'movies' ? '1' : (_currentTab === 'series' ? '3' : '');
            const data = await API.search(query, kind);
            const results = _extractResults(data);

            const grid = document.getElementById('search-grid');
            grid.innerHTML = '';

            if (!results.length) {
                document.getElementById('search-results').classList.add('hidden');
                document.getElementById('search-empty').classList.remove('hidden');
                document.getElementById('no-results-query').textContent = query;
                return;
            }

            results.forEach(item => {
                grid.appendChild(Home.buildVideoCard(item));
            });

            Nav.focusFirst(document.getElementById('search-grid'));
        } catch (e) {
            console.error('[Search] error:', e);
            document.getElementById('search-grid').innerHTML =
                '<div class="error-msg">حدث خطأ أثناء البحث</div>';
        }
    }

    function _extractResults(data) {
        if (!data) return [];
        return data.videos || data.data?.videos || data.data || [];
    }

    function onActivate() {
        _showRecent();
        Nav.focusFirst(document.getElementById('view-search'));
    }

    return { init, onActivate };
})();
