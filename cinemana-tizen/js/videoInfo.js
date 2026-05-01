'use strict';

const VideoInfo = (() => {
    let _currentItem = null;
    let _videoData = null;
    let _seasons = [];
    let _currentSeason = null;
    let _episodes = [];
    let _watchLaterIds = new Set();

    function _imgUrl(path) {
        if (!path) return 'images/placeholder.png';
        if (path.startsWith('http')) return path;
        return `${CINEMANA.IMAGE_BASE}/${path}`;
    }

    function _lang() {
        return Storage.getSetting('language') || 'ar';
    }

    function _title(item) {
        return _lang() === 'ar' ? (item.arTitle || item.enTitle) : (item.enTitle || item.arTitle);
    }

    function _ratingStars(rate, max = 5) {
        const r = Math.min(max, Math.max(0, parseFloat(rate) || 0));
        const full = Math.floor(r);
        const half = r - full >= 0.5 ? 1 : 0;
        return '★'.repeat(full) + (half ? '½' : '') + '☆'.repeat(max - full - half);
    }

    async function open(nb, previewItem = null) {
        App.showLoading(true);
        const screen = document.getElementById('screen-video-info');
        screen.classList.remove('hidden');
        screen.classList.add('active');

        // Show preview while loading full data
        if (previewItem) {
            _currentItem = previewItem;
            _renderPreview(previewItem);
        }

        try {
            const data = await API.getVideoInfo(nb);
            _videoData = _extractVideoData(data);
            _currentItem = _videoData;
            _render(_videoData);

            // Load tabs data in parallel
            const isSeries = String(_videoData.kind) !== CINEMANA.VIDEO_KIND.MOVIE;
            if (isSeries) {
                _loadSeasons(_videoData.rootSeries || _videoData.nb);
            } else {
                document.querySelector('[data-tab="episodes"]').classList.add('hidden');
            }
            _loadCast(nb);
            _loadRelated(nb);

            // Update watch later state
            const cache = Storage.getWatchLaterCache();
            _watchLaterIds = new Set(cache.map(i => i.nb));
            _updateWatchLaterBtn();

        } catch (err) {
            console.error('[VideoInfo] load error:', err);
            App.showToast('تعذر تحميل معلومات المحتوى');
        } finally {
            App.showLoading(false);
            Nav.focusFirst(screen);
        }
    }

    function _extractVideoData(data) {
        if (!data) return {};
        return data.video || data.data || data;
    }

    function _renderPreview(item) {
        const backdrop = document.getElementById('vi-backdrop');
        backdrop.style.backgroundImage = `url("${_imgUrl(item.imgObjUrl || item.img)}")`;
        document.getElementById('vi-title').textContent = _title(item);
        document.getElementById('vi-poster').style.backgroundImage =
            `url("${_imgUrl(item.imgObjUrl || item.img)}")`;
    }

    function _render(item) {
        if (!item) return;
        const lang = _lang();
        const isMovie = String(item.kind) === CINEMANA.VIDEO_KIND.MOVIE;
        const title = lang === 'ar' ? (item.arTitle || item.enTitle) : (item.enTitle || item.arTitle);
        const otherTitle = lang === 'ar' ? item.enTitle : item.arTitle;
        const desc = lang === 'ar' ? (item.arContent || item.description) : (item.enContent || item.description);
        const category = lang === 'ar' ? item.categoryAr : item.categoryEn;

        // Backdrop
        document.getElementById('vi-backdrop').style.backgroundImage =
            `url("${_imgUrl(item.imgObjUrl || item.img)}")`;

        // Poster
        document.getElementById('vi-poster').style.backgroundImage =
            `url("${_imgUrl(item.imgObjUrl || item.img)}")`;

        // Badge
        document.getElementById('vi-badge').textContent = isMovie ? '🎬 فيلم' : '📺 مسلسل';

        // Rating badge
        const rb = document.getElementById('vi-rating-badge');
        if (item.filmRating || item.tvShowRating) {
            rb.textContent = item.filmRating || item.tvShowRating;
            rb.classList.remove('hidden');
        } else {
            rb.classList.add('hidden');
        }

        // Titles
        document.getElementById('vi-title').textContent = title || '';
        document.getElementById('vi-subtitle-title').textContent = otherTitle || '';

        // Meta
        document.getElementById('vi-year').textContent = item.year || '';
        document.getElementById('vi-duration').textContent = item.duration || '';
        document.getElementById('vi-category').textContent = category || '';
        document.getElementById('vi-rating').textContent = item.rate ? `★ ${parseFloat(item.rate).toFixed(1)}` : '';

        // Stars
        document.getElementById('vi-stars').innerHTML = item.rate
            ? `<span class="stars-display">${_ratingStars(parseFloat(item.rate) / 2)}</span>`
            : '';

        // Description
        document.getElementById('vi-desc').textContent = desc || '';

        // Social stats
        document.getElementById('vi-likes').textContent = _formatNumber(item.videoLikesNumber);
        document.getElementById('vi-dislikes').textContent = _formatNumber(item.videoDisLikesNumber);
        document.getElementById('vi-views').textContent = _formatNumber(item.videoViewsNumber);

        // Wire action buttons
        document.getElementById('vi-btn-play').onclick = () => _playVideo(item, null);
        document.getElementById('vi-btn-trailer').onclick = () => _playTrailer(item);
        document.getElementById('vi-btn-watchlater').onclick = () => _toggleWatchLater(item);
        document.getElementById('vi-btn-share').onclick = () =>
            App.showToast(`شاهد "${title}" على سينمانا`);

        // Hide episode tab for movies
        const episodesTab = document.querySelector('[data-tab="episodes"]');
        if (isMovie) {
            episodesTab.classList.add('hidden');
            _switchTab('cast');
        } else {
            episodesTab.classList.remove('hidden');
            _switchTab('episodes');
        }

        // Bind tabs
        document.querySelectorAll('.vi-tab-btn').forEach(btn => {
            btn.onclick = () => _switchTab(btn.dataset.tab);
        });

        document.getElementById('vi-back-btn').onclick = () => close();
    }

    function _switchTab(tab) {
        document.querySelectorAll('.vi-tab-btn').forEach(b =>
            b.classList.toggle('active', b.dataset.tab === tab));
        document.querySelectorAll('.vi-panel').forEach(p =>
            p.classList.toggle('active', p.id === `panel-${tab}`));
    }

    async function _loadSeasons(rootSeries) {
        try {
            const data = await API.getSeriesSeasons(rootSeries);
            _seasons = _extractSeasons(data);
            _renderSeasons();
            if (_seasons.length > 0) {
                await _loadEpisodes(rootSeries, _seasons[0]);
            }
        } catch (e) {
            console.error('[VideoInfo] seasons error:', e);
        }
    }

    function _extractSeasons(data) {
        if (!data) return [];
        const arr = data.seasons || data.data?.seasons || data.data || [];
        if (!arr.length && _currentItem?.season) return [_currentItem.season];
        return arr.map(s => typeof s === 'object' ? s.season || s.nb : s);
    }

    function _renderSeasons() {
        const sel = document.getElementById('season-selector');
        sel.innerHTML = '';
        if (_seasons.length <= 1) {
            sel.classList.add('hidden');
            return;
        }
        sel.classList.remove('hidden');
        _seasons.forEach((season, i) => {
            const btn = document.createElement('button');
            btn.className = 'season-btn focusable' + (i === 0 ? ' active' : '');
            btn.textContent = `الموسم ${season}`;
            btn.addEventListener('click', async () => {
                document.querySelectorAll('.season-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                _currentSeason = season;
                await _loadEpisodes(_currentItem.rootSeries || _currentItem.nb, season);
            });
            sel.appendChild(btn);
        });
        _currentSeason = _seasons[0];
    }

    async function _loadEpisodes(rootSeries, season) {
        try {
            const data = await API.getSeasonEpisodes(rootSeries, season);
            _episodes = _extractEpisodes(data);
            _renderEpisodes();
        } catch (e) {
            console.error('[VideoInfo] episodes error:', e);
        }
    }

    function _extractEpisodes(data) {
        if (!data) return [];
        return data.episodes || data.data?.episodes || data.data || [];
    }

    function _renderEpisodes() {
        const list = document.getElementById('episodes-list');
        list.innerHTML = '';

        _episodes.forEach((ep, i) => {
            const lang = _lang();
            const title = lang === 'ar' ? (ep.arTitle || ep.enTitle) : (ep.enTitle || ep.arTitle);
            const epNum = ep.episodeNummer || ep.episodeNumber || (i + 1);
            const desc = lang === 'ar' ? ep.arContent : ep.enContent;
            const progress = Storage.getProgress(ep.nb);
            const duration = ep.duration || '';

            const item = document.createElement('div');
            item.className = 'episode-item focusable';
            item.tabIndex = 0;
            item.innerHTML = `
                <div class="ep-thumb">
                    <img src="${_imgUrl(ep.imgObjUrl || ep.imgMediumThumbObjUrl || ep.img)}"
                         alt="حلقة ${epNum}"
                         onerror="this.src='images/placeholder.png'"
                         loading="lazy">
                    <div class="ep-play-overlay">▶</div>
                    ${progress > 60 ? `<div class="ep-progress"><div class="ep-prog-fill" style="width:${Math.min(100, (progress / 3600) * 100)}%"></div></div>` : ''}
                </div>
                <div class="ep-info">
                    <div class="ep-number">الحلقة ${epNum}</div>
                    <div class="ep-title">${title || ''}</div>
                    <div class="ep-meta">${duration}</div>
                    <div class="ep-desc">${(desc || '').slice(0, 120)}</div>
                </div>
            `;
            item.addEventListener('click', () => _playVideo(ep, i));
            list.appendChild(item);
        });
    }

    async function _loadCast(nb) {
        try {
            const data = await API.getStaffInfo(nb);
            const cast = data.actors || data.data?.actors || [];
            const directors = data.directors || data.data?.directors || [];
            _renderCast([...directors.map(d => ({ ...d, role: 'مخرج' })), ...cast]);
        } catch (e) {}
    }

    function _renderCast(cast) {
        const list = document.getElementById('cast-list');
        list.innerHTML = '';
        if (!cast.length) {
            list.innerHTML = '<div class="empty-msg">لا توجد معلومات عن طاقم العمل</div>';
            return;
        }
        cast.forEach(person => {
            const name = _lang() === 'ar' ? (person.arName || person.name) : (person.name || person.arName);
            const item = document.createElement('div');
            item.className = 'cast-item focusable';
            item.tabIndex = 0;
            item.innerHTML = `
                <div class="cast-photo">
                    <img src="${_imgUrl(person.img || person.imgObjUrl)}"
                         alt="${name}"
                         onerror="this.src='images/avatar-placeholder.png'"
                         loading="lazy">
                </div>
                <div class="cast-name">${name || '-'}</div>
                <div class="cast-role">${person.role || ''}</div>
            `;
            list.appendChild(item);
        });
    }

    async function _loadRelated(nb) {
        try {
            const data = await API.getRelatedVideos(nb);
            const related = data.videos || data.data?.videos || data.data || [];
            _renderRelated(related);
        } catch (e) {}
    }

    function _renderRelated(videos) {
        const list = document.getElementById('related-list');
        list.innerHTML = '';
        if (!videos.length) {
            list.innerHTML = '<div class="empty-msg">لا توجد محتويات ذات صلة</div>';
            return;
        }
        videos.slice(0, 12).forEach(item => {
            list.appendChild(Home.buildVideoCard(item));
        });
    }

    async function _loadComments(nb) {
        try {
            const data = await API.getVideoComments(nb);
            const comments = data.comments || data.data?.comments || [];
            _renderComments(comments);
        } catch (e) {}
    }

    function _renderComments(comments) {
        const list = document.getElementById('comments-list');
        list.innerHTML = '';
        if (!comments.length) {
            list.innerHTML = '<div class="empty-msg">لا توجد تعليقات</div>';
            return;
        }
        comments.forEach(c => {
            const item = document.createElement('div');
            item.className = 'comment-item';
            item.innerHTML = `
                <div class="comment-avatar">👤</div>
                <div class="comment-body">
                    <div class="comment-user">${c.userName || 'مجهول'}</div>
                    <div class="comment-text">${c.comment || c.text || ''}</div>
                    <div class="comment-date">${_formatDate(c.commentDate || c.date)}</div>
                </div>
            `;
            list.appendChild(item);
        });
    }

    function _playVideo(item, episodeIndex) {
        const episodes = episodeIndex !== null ? _episodes : [];
        const startIndex = episodeIndex !== null ? episodeIndex : 0;
        Player.open(item, episodes, startIndex);
    }

    function _playTrailer(item) {
        if (!item.trailer) {
            App.showToast('المقطع الترويجي غير متاح');
            return;
        }
        Player.openTrailer(item.trailer, _title(item));
    }

    async function _toggleWatchLater(item) {
        try {
            if (_watchLaterIds.has(item.nb)) {
                await API.removeFromWatchLater(item.nb);
                _watchLaterIds.delete(item.nb);
                App.showToast('تم الإزالة من مشاهدة لاحقاً');
            } else {
                await API.addToWatchLater(item.nb);
                _watchLaterIds.add(item.nb);
                App.showToast('تمت الإضافة إلى مشاهدة لاحقاً');
            }
            _updateWatchLaterBtn();
        } catch (e) {
            App.showToast('حدث خطأ');
        }
    }

    function _updateWatchLaterBtn() {
        const btn = document.getElementById('vi-btn-watchlater');
        if (!btn || !_currentItem) return;
        const added = _watchLaterIds.has(_currentItem.nb);
        btn.textContent = added ? '✓ في مشاهدة لاحقاً' : '+ مشاهدة لاحقاً';
        btn.classList.toggle('btn-active', added);
    }

    function _formatNumber(n) {
        if (!n) return '0';
        const num = parseInt(n);
        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'م';
        if (num >= 1000) return (num / 1000).toFixed(1) + 'ك';
        return String(num);
    }

    function _formatDate(dateStr) {
        if (!dateStr) return '';
        try {
            return new Date(dateStr).toLocaleDateString('ar-SA');
        } catch (_) { return dateStr; }
    }

    function close() {
        const screen = document.getElementById('screen-video-info');
        screen.classList.add('hidden');
        screen.classList.remove('active');
        _currentItem = null;
        _videoData = null;
        _seasons = [];
        _episodes = [];
        Nav.focusFirst(document.getElementById('screen-main'));
    }

    return { open, close };
})();
