'use strict';

const Home = (() => {
    let _sliderItems = [];
    let _sliderIndex = 0;
    let _sliderTimer = null;
    let _currentSliderVideo = null;

    // --- Slider ---
    function _renderSlider(items) {
        _sliderItems = items;
        if (!items.length) return;

        const track = document.getElementById('slider-track');
        const dots = document.getElementById('slider-dots');
        track.innerHTML = '';
        dots.innerHTML = '';

        items.forEach((item, i) => {
            const slide = document.createElement('div');
            slide.className = 'slide';
            slide.style.backgroundImage = `url("${_imgUrl(item.imgObjUrl || item.img)}")`;
            track.appendChild(slide);

            const dot = document.createElement('button');
            dot.className = 'slider-dot focusable' + (i === 0 ? ' active' : '');
            dot.addEventListener('click', () => _goToSlide(i));
            dots.appendChild(dot);
        });

        _goToSlide(0);
        _startAutoSlide();
    }

    function _goToSlide(index) {
        _sliderIndex = (index + _sliderItems.length) % _sliderItems.length;
        const track = document.getElementById('slider-track');
        track.style.transform = `translateX(-${_sliderIndex * 100}%)`;

        document.querySelectorAll('.slider-dot').forEach((d, i) => {
            d.classList.toggle('active', i === _sliderIndex);
        });

        const item = _sliderItems[_sliderIndex];
        _updateSliderInfo(item);
    }

    function _updateSliderInfo(item) {
        const lang = Storage.getSetting('language') || 'ar';
        const title = lang === 'ar' ? (item.arTitle || item.enTitle) : (item.enTitle || item.arTitle);
        const desc = lang === 'ar' ? item.arContent : item.enContent;
        const isMovie = String(item.kind) === CINEMANA.VIDEO_KIND.MOVIE;

        document.getElementById('slider-badge').textContent = isMovie ? '🎬 فيلم' : '📺 مسلسل';
        document.getElementById('slider-title').textContent = title || '';
        document.getElementById('slider-meta').innerHTML =
            `<span>${item.year || ''}</span><span class="dot">•</span><span>${item.duration || ''}</span><span class="dot">•</span><span>${_ratingStars(item.rate)}</span>`;
        document.getElementById('slider-desc').textContent = (desc || '').slice(0, 200) + ((desc || '').length > 200 ? '...' : '');

        // Wire action buttons
        document.getElementById('btn-hero-play').onclick = () => {
            App.openVideoInfo(item.nb, item);
        };
        document.getElementById('btn-hero-info').onclick = () => {
            App.openVideoInfo(item.nb, item);
        };
        document.getElementById('btn-hero-watchlater').onclick = () => {
            _toggleWatchLater(item);
        };

        _currentSliderVideo = item;
    }

    function _startAutoSlide() {
        _stopAutoSlide();
        _sliderTimer = setInterval(() => {
            _goToSlide(_sliderIndex + 1);
        }, 6000);
    }

    function _stopAutoSlide() {
        if (_sliderTimer) { clearInterval(_sliderTimer); _sliderTimer = null; }
    }

    // --- Content Rows ---
    function _renderRows(sections) {
        const container = document.getElementById('content-rows');
        container.innerHTML = '';

        sections.forEach(section => {
            if (!section.videos || section.videos.length === 0) return;
            const row = _buildRow(section.title, section.videos, section.showMoreType);
            container.appendChild(row);
        });
    }

    function _buildRow(title, videos, showMoreType) {
        const row = document.createElement('div');
        row.className = 'content-row';

        const header = document.createElement('div');
        header.className = 'row-header';

        const titleEl = document.createElement('h2');
        titleEl.className = 'row-title';
        titleEl.textContent = title;
        header.appendChild(titleEl);

        if (showMoreType) {
            const moreBtn = document.createElement('button');
            moreBtn.className = 'row-more-btn focusable';
            moreBtn.textContent = 'عرض المزيد ›';
            moreBtn.addEventListener('click', () => App.showMore(showMoreType));
            header.appendChild(moreBtn);
        }

        row.appendChild(header);

        const track = document.createElement('div');
        track.className = 'row-scroll-track';

        videos.forEach(item => {
            track.appendChild(_buildVideoCard(item));
        });

        row.appendChild(track);
        return row;
    }

    function _buildVideoCard(item) {
        const lang = Storage.getSetting('language') || 'ar';
        const title = lang === 'ar' ? (item.arTitle || item.enTitle) : (item.enTitle || item.arTitle);
        const isMovie = String(item.kind) === CINEMANA.VIDEO_KIND.MOVIE;
        const progress = Storage.getProgress(item.nb);
        const duration = _parseDurationSecs(item.duration);

        const card = document.createElement('div');
        card.className = 'video-card focusable';
        card.tabIndex = 0;
        card.dataset.nb = item.nb;

        const thumb = document.createElement('div');
        thumb.className = 'card-thumb';
        const img = document.createElement('img');
        img.src = _imgUrl(item.imgObjUrl || item.imgMediumThumbObjUrl || item.img);
        img.alt = title;
        img.loading = 'lazy';
        img.onerror = () => { img.src = 'images/placeholder.png'; };
        thumb.appendChild(img);

        if (progress > 60) {
            const bar = document.createElement('div');
            bar.className = 'progress-indicator';
            const pct = duration > 0 ? Math.min(100, (progress / duration) * 100) : 0;
            bar.innerHTML = `<div class="prog-fill" style="width:${pct}%"></div>`;
            thumb.appendChild(bar);
        }

        const badge = document.createElement('span');
        badge.className = 'card-badge ' + (isMovie ? 'badge-movie' : 'badge-series');
        badge.textContent = isMovie ? 'فيلم' : 'مسلسل';
        thumb.appendChild(badge);

        if (item.rate && parseFloat(item.rate) > 0) {
            const rating = document.createElement('span');
            rating.className = 'card-rating';
            rating.textContent = '★ ' + parseFloat(item.rate).toFixed(1);
            thumb.appendChild(rating);
        }

        const info = document.createElement('div');
        info.className = 'card-info';
        info.innerHTML = `<span class="card-title">${title}</span><span class="card-year">${item.year || ''}</span>`;

        card.appendChild(thumb);
        card.appendChild(info);

        card.addEventListener('click', () => App.openVideoInfo(item.nb, item));
        card.addEventListener('focus', () => _stopAutoSlide());

        return card;
    }

    // --- Watch Later Toggle ---
    async function _toggleWatchLater(item) {
        try {
            const cache = Storage.getWatchLaterCache();
            const exists = cache.find(i => i.nb === item.nb);
            if (exists) {
                await API.removeFromWatchLater(item.nb);
                Storage.setWatchLaterCache(cache.filter(i => i.nb !== item.nb));
                App.showToast('تم الإزالة من مشاهدة لاحقاً');
            } else {
                await API.addToWatchLater(item.nb);
                Storage.setWatchLaterCache([...cache, item]);
                App.showToast('تمت الإضافة إلى مشاهدة لاحقاً');
            }
        } catch (e) {
            App.showToast('حدث خطأ، حاول مرة أخرى');
        }
    }

    // --- Load Home Data ---
    async function load() {
        App.showLoading(true);

        try {
            // Load in parallel: slider, featured movies, featured series, recently added, groups
            const [sliderData, moviesData, seriesData, recentData, groupsData] = await Promise.allSettled([
                API.getSlider(),
                API.getFeaturedMovies(),
                API.getFeaturedSeries(),
                API.getRecentlyAdded(),
                API.getVideosGroups()
            ]);

            const slider = sliderData.status === 'fulfilled' ? _extractVideos(sliderData.value) : [];
            const movies = moviesData.status === 'fulfilled' ? _extractVideos(moviesData.value) : [];
            const series = seriesData.status === 'fulfilled' ? _extractVideos(seriesData.value) : [];
            const recent = recentData.status === 'fulfilled' ? _extractVideos(recentData.value) : [];
            const groups = groupsData.status === 'fulfilled' ? _extractGroups(groupsData.value) : [];

            if (slider.length) _renderSlider(slider);
            else if (movies.length) _renderSlider(movies.slice(0, 8));

            const sections = [
                { title: 'أفلام مميزة', videos: movies, showMoreType: 'movies' },
                { title: 'مسلسلات مميزة', videos: series, showMoreType: 'series' },
                { title: 'أضيف حديثاً', videos: recent, showMoreType: 'recent' },
                ...groups
            ];

            _renderRows(sections.filter(s => s.videos && s.videos.length));

            // Try to load franchises
            try {
                const franchisesData = await API.getFranchises();
                const franchises = _extractFranchises(franchisesData);
                if (franchises.length) {
                    const fr = _buildFranchisesRow(franchises);
                    document.getElementById('content-rows').appendChild(fr);
                }
            } catch (_) {}

        } catch (err) {
            console.error('[Home] load error:', err);
            App.showToast('تعذر تحميل المحتوى');
        } finally {
            App.showLoading(false);
            Nav.focusFirst(document.getElementById('view-home'));
        }
    }

    function _extractVideos(data) {
        if (!data) return [];
        if (Array.isArray(data)) return data;
        if (data.videos) return data.videos;
        if (data.data) return Array.isArray(data.data) ? data.data : (data.data.videos || []);
        return [];
    }

    function _extractGroups(data) {
        if (!data) return [];
        const groups = data.groups || data.data?.groups || [];
        return groups.map(g => ({
            title: Storage.getSetting('language') === 'ar' ? (g.arTitle || g.enTitle) : (g.enTitle || g.arTitle),
            videos: g.videos || [],
            showMoreType: g.id ? { type: 'group', id: g.id } : null
        }));
    }

    function _extractFranchises(data) {
        if (!data) return [];
        return data.franchises || data.data?.franchises || data.data || [];
    }

    function _buildFranchisesRow(franchises) {
        const row = document.createElement('div');
        row.className = 'content-row franchises-row';

        const header = document.createElement('div');
        header.className = 'row-header';
        header.innerHTML = '<h2 class="row-title">تجميعات</h2>';
        row.appendChild(header);

        const track = document.createElement('div');
        track.className = 'row-scroll-track';

        franchises.forEach(f => {
            const lang = Storage.getSetting('language') || 'ar';
            const title = lang === 'ar' ? (f.arTitle || f.enTitle) : (f.enTitle || f.arTitle);

            const card = document.createElement('div');
            card.className = 'franchise-card focusable';
            card.tabIndex = 0;
            card.innerHTML = `
                <div class="franchise-thumb">
                    <img src="${_imgUrl(f.imgObjUrl || f.img)}" alt="${title}" onerror="this.src='images/placeholder.png'" loading="lazy">
                </div>
                <div class="franchise-title">${title}</div>
            `;
            card.addEventListener('click', () => App.openFranchise(f));
            track.appendChild(card);
        });

        row.appendChild(track);
        return row;
    }

    // --- Helpers ---
    function _imgUrl(path) {
        if (!path) return 'images/placeholder.png';
        if (path.startsWith('http')) return path;
        return `${CINEMANA.IMAGE_BASE}/${path}`;
    }

    function _ratingStars(rate) {
        const r = parseFloat(rate) || 0;
        const stars = Math.round(r / 2);
        return '★'.repeat(stars) + '☆'.repeat(5 - stars);
    }

    function _parseDurationSecs(durationStr) {
        if (!durationStr) return 0;
        const parts = String(durationStr).split(':').map(Number);
        if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
        if (parts.length === 2) return parts[0] * 60 + parts[1];
        return parseInt(durationStr) * 60;
    }

    function buildVideoCard(item) {
        return _buildVideoCard(item);
    }

    function imgUrl(path) {
        return _imgUrl(path);
    }

    return { load, buildVideoCard, imgUrl };
})();
