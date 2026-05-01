'use strict';

const Categories = (() => {
    let _categories = [];
    let _currentCategory = null;
    let _currentPage = 0;

    async function load() {
        App.showLoading(true);
        try {
            const data = await API.getCategories();
            _categories = _extractCategories(data);
            _renderGrid();
        } catch (e) {
            console.error('[Categories] load error:', e);
        } finally {
            App.showLoading(false);
        }
    }

    function _extractCategories(data) {
        if (!data) return [];
        return data.categories || data.data?.categories || data.data || [];
    }

    function _renderGrid() {
        const grid = document.getElementById('categories-grid');
        grid.innerHTML = '';
        const lang = Storage.getSetting('language') || 'ar';

        _categories.forEach(cat => {
            const title = lang === 'ar' ? (cat.arTitle || cat.enTitle) : (cat.enTitle || cat.arTitle);
            const card = document.createElement('div');
            card.className = 'category-card focusable';
            card.tabIndex = 0;
            card.innerHTML = `
                <div class="cat-icon">${_categoryIcon(cat)}</div>
                <div class="cat-title">${title}</div>
            `;
            card.style.backgroundColor = _categoryColor(cat.nb);
            card.addEventListener('click', () => _openCategory(cat));
            grid.appendChild(card);
        });

        Nav.focusFirst(document.getElementById('categories-grid'));
    }

    async function _openCategory(cat) {
        _currentCategory = cat;
        _currentPage = 0;

        const lang = Storage.getSetting('language') || 'ar';
        const title = lang === 'ar' ? (cat.arTitle || cat.enTitle) : (cat.enTitle || cat.arTitle);

        document.getElementById('category-content-title').textContent = title;
        document.getElementById('categories-grid').classList.add('hidden');
        document.getElementById('category-content').classList.remove('hidden');

        await _loadCategoryVideos(cat, 0);

        document.getElementById('btn-back-categories').onclick = () => {
            document.getElementById('category-content').classList.add('hidden');
            document.getElementById('categories-grid').classList.remove('hidden');
            Nav.focusFirst(document.getElementById('categories-grid'));
        };
    }

    async function _loadCategoryVideos(cat, page) {
        App.showLoading(true);
        try {
            const data = await API.getVideosByCategory(cat.nb, page);
            const videos = data.videos || data.data?.videos || data.data || [];
            const grid = document.getElementById('category-items-grid');

            if (page === 0) grid.innerHTML = '';

            videos.forEach(item => {
                grid.appendChild(Home.buildVideoCard(item));
            });

            Nav.focusFirst(grid);
        } catch (e) {
            console.error('[Categories] load videos error:', e);
        } finally {
            App.showLoading(false);
        }
    }

    function _categoryIcon(cat) {
        const name = (cat.enTitle || '').toLowerCase();
        if (name.includes('action')) return '💥';
        if (name.includes('drama')) return '🎭';
        if (name.includes('comedy')) return '😂';
        if (name.includes('horror')) return '👻';
        if (name.includes('romance')) return '❤️';
        if (name.includes('thriller')) return '😱';
        if (name.includes('animation')) return '🎨';
        if (name.includes('documentary')) return '📹';
        if (name.includes('sci')) return '🚀';
        if (name.includes('fantasy')) return '🧙';
        if (name.includes('history')) return '🏛️';
        if (name.includes('sport')) return '⚽';
        if (name.includes('music')) return '🎵';
        if (name.includes('family')) return '👨‍👩‍👧';
        return '🎬';
    }

    function _categoryColor(nb) {
        const colors = [
            '#1a1a3e', '#1e3a5f', '#2d1b69', '#1a3a1a',
            '#3a1a1a', '#1a2a3a', '#2a1a3a', '#3a2a1a',
            '#1a3a2a', '#2a3a1a', '#3a1a2a', '#1a2a2a'
        ];
        return colors[(parseInt(nb) || 0) % colors.length];
    }

    function onActivate() {
        if (!_categories.length) load();
        else Nav.focusFirst(document.getElementById('view-categories'));
    }

    return { load, onActivate };
})();
