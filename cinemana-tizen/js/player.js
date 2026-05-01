'use strict';

const Player = (() => {
    let _videoEl = null;
    let _currentItem = null;
    let _playlist = [];
    let _playlistIndex = 0;
    let _isTrailer = false;
    let _subtitles = [];
    let _qualities = [];
    let _currentSubtitleTrack = null;
    let _progressSaveTimer = null;
    let _controlsTimer = null;
    let _controlsVisible = false;
    let _skipIntroData = null;
    let _seekSeconds = 10;
    let _nextEpTimer = null;
    let _hls = null;

    function _init() {
        _videoEl = document.getElementById('video-player');

        _videoEl.addEventListener('timeupdate', _onTimeUpdate);
        _videoEl.addEventListener('ended', _onEnded);
        _videoEl.addEventListener('waiting', () => App.showLoading(true));
        _videoEl.addEventListener('playing', () => App.showLoading(false));
        _videoEl.addEventListener('error', _onError);
        _videoEl.addEventListener('canplay', () => App.showLoading(false));

        document.getElementById('player-back-btn').addEventListener('click', close);
        document.getElementById('player-play-btn').addEventListener('click', togglePlayPause);
        document.getElementById('player-rewind-btn').addEventListener('click', rewind);
        document.getElementById('player-forward-btn').addEventListener('click', fastForward);
        document.getElementById('player-prev-btn').addEventListener('click', prevEpisode);
        document.getElementById('player-next-btn').addEventListener('click', nextEpisode);

        document.getElementById('player-quality-btn').addEventListener('click', toggleQualityPicker);
        document.getElementById('player-subtitles-btn').addEventListener('click', toggleSubtitlesPicker);
        document.getElementById('player-audio-btn').addEventListener('click', toggleAudioPicker);

        document.getElementById('screen-player').addEventListener('click', _onScreenClick);

        document.getElementById('skip-intro-btn').querySelector('button').addEventListener('click', _skipIntro);
        document.getElementById('next-episode-btn').querySelector('button').addEventListener('click', nextEpisode);

        _seekSeconds = Storage.getSetting('seekSeconds') || CINEMANA.DEFAULT_SEEK;
        document.getElementById('player-rewind-btn').querySelector
            ? (document.getElementById('player-rewind-btn').textContent = `⏪ ${_seekSeconds}`)
            : null;
        document.getElementById('player-forward-btn').textContent = `${_seekSeconds * 3} ⏩`;
    }

    async function open(item, playlist = [], index = 0) {
        _isTrailer = false;
        _playlist = playlist;
        _playlistIndex = index;
        _currentItem = item;
        _skipIntroData = null;
        _clearNextEpTimer();

        const screen = document.getElementById('screen-player');
        screen.classList.remove('hidden');

        Nav.disable();
        App.showLoading(true);

        try {
            await _loadAndPlay(item);
        } catch (e) {
            console.error('[Player] open error:', e);
            App.showToast('تعذر تشغيل المحتوى');
            close();
        }
    }

    function openTrailer(url, title) {
        _isTrailer = true;
        _currentItem = { nb: 'trailer', url, arTitle: title, enTitle: title };
        _playlist = [];

        const screen = document.getElementById('screen-player');
        screen.classList.remove('hidden');
        Nav.disable();

        document.getElementById('player-show-title').textContent = title;
        document.getElementById('player-episode-info').textContent = 'المقطع الترويجي';

        _playUrl(url);
    }

    async function _loadAndPlay(item) {
        _updatePlayerHeader(item);

        const saved = Storage.getProgress(item.nb);

        // Get stream URLs
        const data = await API.getVideoTranscodeFiles(item.nb);
        _qualities = _extractQualities(data);

        // Get subtitles
        try {
            const subData = await API.getVideoSubtitles(item.nb);
            _subtitles = _extractSubtitles(subData);
        } catch (_) { _subtitles = []; }

        // Get skip intro timings
        if (Storage.getSetting('autoSkipIntro')) {
            try {
                const introData = await API.getIntroSkipping(item.nb);
                _skipIntroData = introData.skippingDurations || introData.data || null;
            } catch (_) {}
        }

        // Choose quality
        const preferredQuality = Storage.getSetting('quality') || 'auto';
        const url = _selectQualityUrl(preferredQuality);

        if (!url) {
            // Fallback to item.url or fileFile
            const fallback = item.url || item.fileFile || item.streamUrl;
            if (fallback) {
                _playUrl(fallback, saved);
            } else {
                throw new Error('No stream URL found');
            }
            return;
        }

        _playUrl(url, saved);
        _renderQualityList();
        _renderSubtitlesList();
    }

    function _playUrl(url, startFrom = 0) {
        _destroyHls();
        App.showLoading(true);

        if (url.includes('.m3u8') || url.includes('m3u8')) {
            _playHls(url, startFrom);
        } else {
            _videoEl.src = url;
            if (startFrom > 60) {
                _videoEl.addEventListener('loadedmetadata', () => {
                    _videoEl.currentTime = startFrom;
                }, { once: true });
            }
            _videoEl.play().catch(_onError);
        }

        _showControls();
    }

    function _playHls(url, startFrom = 0) {
        if (window.Hls && Hls.isSupported()) {
            _hls = new Hls({
                startLevel: -1,
                enableWorker: true,
                lowLatencyMode: false
            });
            _hls.loadSource(url);
            _hls.attachMedia(_videoEl);
            _hls.on(Hls.Events.MANIFEST_PARSED, () => {
                if (startFrom > 60) _videoEl.currentTime = startFrom;
                _videoEl.play().catch(_onError);
                App.showLoading(false);
            });
            _hls.on(Hls.Events.ERROR, (event, data) => {
                if (data.fatal) _onError(data);
            });
        } else if (_videoEl.canPlayType('application/vnd.apple.mpegurl')) {
            _videoEl.src = url;
            if (startFrom > 60) {
                _videoEl.addEventListener('loadedmetadata', () => {
                    _videoEl.currentTime = startFrom;
                }, { once: true });
            }
            _videoEl.play().catch(_onError);
        } else {
            // Try direct
            _videoEl.src = url;
            _videoEl.play().catch(_onError);
        }
    }

    function _destroyHls() {
        if (_hls) {
            _hls.destroy();
            _hls = null;
        }
    }

    function _extractQualities(data) {
        if (!data) return [];
        const files = data.transcodeFiles || data.data?.transcodeFiles ||
                      data.qualities || data.data?.qualities || [];
        return files.map(f => ({
            label: f.qualityName || f.quality || f.name || 'Unknown',
            url: f.url || f.qualityUrl || f.fileUrl || '',
            resolution: f.resolution || ''
        })).filter(f => f.url);
    }

    function _extractSubtitles(data) {
        if (!data) return [];
        const subs = data.subtitles || data.data?.subtitles || data.data || [];
        return [
            { label: 'بدون ترجمة', url: null, lang: 'none' },
            ...subs.map(s => ({
                label: s.language || s.lang || s.label || 'ترجمة',
                url: s.url || s.fileUrl || '',
                lang: s.languageCode || s.lang || 'ar'
            }))
        ];
    }

    function _selectQualityUrl(preferred) {
        if (!_qualities.length) return null;
        if (preferred === 'auto') return _qualities[0].url;
        const match = _qualities.find(q =>
            q.label.includes(preferred) || q.resolution?.includes(preferred));
        return match ? match.url : _qualities[0].url;
    }

    function _updatePlayerHeader(item) {
        const lang = Storage.getSetting('language') || 'ar';
        const title = lang === 'ar' ? (item.arTitle || item.enTitle) : (item.enTitle || item.arTitle);
        const epNum = item.episodeNummer || item.episodeNumber || '';
        const season = item.season || '';

        document.getElementById('player-show-title').textContent = title || '';

        let epInfo = '';
        if (season && epNum) epInfo = `الموسم ${season} • الحلقة ${epNum}`;
        else if (epNum) epInfo = `الحلقة ${epNum}`;
        document.getElementById('player-episode-info').textContent = epInfo;
    }

    function _onTimeUpdate() {
        const current = _videoEl.currentTime;
        const total = _videoEl.duration || 0;

        // Update progress bar
        if (total > 0) {
            const pct = (current / total) * 100;
            document.getElementById('progress-played').style.width = pct + '%';
            document.getElementById('progress-handle').style.left = pct + '%';
        }

        // Buffered
        if (_videoEl.buffered.length > 0) {
            const buffPct = (_videoEl.buffered.end(_videoEl.buffered.length - 1) / total) * 100;
            document.getElementById('progress-buffered').style.width = buffPct + '%';
        }

        // Time display
        document.getElementById('time-current').textContent = _formatTime(current);
        document.getElementById('time-total').textContent = _formatTime(total);

        // Skip intro check
        if (_skipIntroData && !_isTrailer) {
            const start = parseFloat(_skipIntroData.start) || 0;
            const end = parseFloat(_skipIntroData.end) || 0;
            const skipBtn = document.getElementById('skip-intro-btn');
            if (current >= start && current < end) {
                skipBtn.classList.remove('hidden');
                if (Storage.getSetting('autoSkipIntro')) {
                    setTimeout(() => _skipIntro(), 1000);
                }
            } else {
                skipBtn.classList.add('hidden');
            }
        }

        // Next episode hint (last 30s)
        if (!_isTrailer && _playlist.length > 0 &&
            _playlistIndex < _playlist.length - 1 &&
            total > 60 && total - current < 30) {
            document.getElementById('next-episode-btn').classList.remove('hidden');
        }

        // Save progress every 15s
        if (!_progressSaveTimer) {
            _progressSaveTimer = setInterval(() => {
                if (_currentItem && !_isTrailer) {
                    Storage.saveProgress(_currentItem.nb, Math.floor(_videoEl.currentTime));
                    if (API.getToken()) {
                        API.updateProgress(_currentItem.nb, _videoEl.currentTime).catch(() => {});
                    }
                }
            }, 15000);
        }
    }

    function _onEnded() {
        if (_isTrailer) { close(); return; }

        // Clear progress on finish
        if (_currentItem) {
            Storage.clearProgress(_currentItem.nb);
        }

        // Auto-play next episode
        if (_playlist.length > 0 && _playlistIndex < _playlist.length - 1) {
            _nextEpTimer = setTimeout(() => nextEpisode(), 3000);
        } else {
            close();
        }
    }

    function _onError(e) {
        console.error('[Player] error:', e);
        App.showLoading(false);
        App.showToast('حدث خطأ أثناء التشغيل');
    }

    function _skipIntro() {
        if (_skipIntroData) {
            _videoEl.currentTime = parseFloat(_skipIntroData.end) || (_videoEl.currentTime + 90);
        }
        document.getElementById('skip-intro-btn').classList.add('hidden');
    }

    function _clearNextEpTimer() {
        if (_nextEpTimer) { clearTimeout(_nextEpTimer); _nextEpTimer = null; }
    }

    function togglePlayPause() {
        if (!_videoEl) return;
        if (_videoEl.paused) {
            _videoEl.play();
            document.getElementById('player-play-btn').textContent = '⏸';
        } else {
            _videoEl.pause();
            document.getElementById('player-play-btn').textContent = '▶';
        }
        _showControls();
    }

    function handlePlayPause() { togglePlayPause(); }

    function rewind() {
        if (!_videoEl) return;
        _videoEl.currentTime = Math.max(0, _videoEl.currentTime - _seekSeconds);
        _showControls();
    }

    function fastForward() {
        if (!_videoEl) return;
        _videoEl.currentTime = Math.min(_videoEl.duration || Infinity,
            _videoEl.currentTime + _seekSeconds * 3);
        _showControls();
    }

    function nextEpisode() {
        _clearNextEpTimer();
        if (_playlist.length === 0 || _playlistIndex >= _playlist.length - 1) return;
        _playlistIndex++;
        _currentItem = _playlist[_playlistIndex];
        document.getElementById('next-episode-btn').classList.add('hidden');
        App.showLoading(true);
        _loadAndPlay(_currentItem).catch(_onError);
    }

    function prevEpisode() {
        if (_playlist.length === 0 || _playlistIndex <= 0) return;
        _playlistIndex--;
        _currentItem = _playlist[_playlistIndex];
        App.showLoading(true);
        _loadAndPlay(_currentItem).catch(_onError);
    }

    function toggleQualityPicker() {
        const picker = document.getElementById('quality-picker');
        const isHidden = picker.classList.toggle('hidden');
        if (!isHidden) {
            document.getElementById('subtitles-picker').classList.add('hidden');
            document.getElementById('audio-picker').classList.add('hidden');
        }
    }

    function toggleSubtitlesPicker() {
        const picker = document.getElementById('subtitles-picker');
        const isHidden = picker.classList.toggle('hidden');
        if (!isHidden) {
            document.getElementById('quality-picker').classList.add('hidden');
            document.getElementById('audio-picker').classList.add('hidden');
        }
    }

    function toggleAudioPicker() {
        const picker = document.getElementById('audio-picker');
        const isHidden = picker.classList.toggle('hidden');
        if (!isHidden) {
            document.getElementById('quality-picker').classList.add('hidden');
            document.getElementById('subtitles-picker').classList.add('hidden');
        }
    }

    function _renderQualityList() {
        const list = document.getElementById('quality-list');
        list.innerHTML = '';
        const preferred = Storage.getSetting('quality') || 'auto';

        _qualities.forEach((q, i) => {
            const btn = document.createElement('button');
            btn.className = 'picker-item focusable' + (q.label.includes(preferred) ? ' active' : '');
            btn.textContent = q.label + (q.resolution ? ` (${q.resolution})` : '');
            btn.addEventListener('click', () => {
                Storage.setSetting('quality', q.label);
                const currentTime = _videoEl.currentTime;
                _destroyHls();
                _playUrl(q.url, currentTime);
                document.getElementById('quality-picker').classList.add('hidden');
                document.querySelectorAll('#quality-list .picker-item').forEach(b =>
                    b.classList.remove('active'));
                btn.classList.add('active');
            });
            list.appendChild(btn);
        });
    }

    function _renderSubtitlesList() {
        const list = document.getElementById('subtitles-list');
        list.innerHTML = '';

        _subtitles.forEach(sub => {
            const btn = document.createElement('button');
            btn.className = 'picker-item focusable' +
                (!sub.url && _currentSubtitleTrack === null ? ' active' : '');
            btn.textContent = sub.label;
            btn.addEventListener('click', () => {
                _setSubtitle(sub);
                document.getElementById('subtitles-picker').classList.add('hidden');
                document.querySelectorAll('#subtitles-list .picker-item').forEach(b =>
                    b.classList.remove('active'));
                btn.classList.add('active');
            });
            list.appendChild(btn);
        });
    }

    function _setSubtitle(sub) {
        _currentSubtitleTrack = sub.url || null;
        // Remove existing tracks
        while (_videoEl.firstChild) _videoEl.removeChild(_videoEl.firstChild);
        document.getElementById('subtitles-display').textContent = '';

        if (!sub.url) return;

        const track = document.createElement('track');
        track.kind = 'subtitles';
        track.label = sub.label;
        track.srclang = sub.lang || 'ar';
        track.src = sub.url;
        track.default = true;
        _videoEl.appendChild(track);

        _videoEl.textTracks[0].mode = 'showing';
        _videoEl.textTracks[0].addEventListener('cuechange', () => {
            const cues = _videoEl.textTracks[0].activeCues;
            const display = document.getElementById('subtitles-display');
            display.textContent = cues.length ? cues[0].text : '';
        });
    }

    function _showControls() {
        const controls = document.getElementById('player-controls');
        controls.classList.add('visible');
        _controlsVisible = true;

        clearTimeout(_controlsTimer);
        _controlsTimer = setTimeout(() => {
            controls.classList.remove('visible');
            _controlsVisible = false;
        }, 5000);

        Nav.enable();
        Nav.focusFirst(document.getElementById('screen-player'));
    }

    function _onScreenClick() {
        if (_controlsVisible) {
            togglePlayPause();
        } else {
            _showControls();
        }
    }

    function close() {
        _clearNextEpTimer();
        _destroyHls();

        if (_videoEl) {
            _videoEl.pause();
            _videoEl.src = '';
        }

        if (_progressSaveTimer) {
            clearInterval(_progressSaveTimer);
            _progressSaveTimer = null;
        }

        document.getElementById('screen-player').classList.add('hidden');
        document.getElementById('quality-picker').classList.add('hidden');
        document.getElementById('subtitles-picker').classList.add('hidden');
        document.getElementById('audio-picker').classList.add('hidden');
        document.getElementById('skip-intro-btn').classList.add('hidden');
        document.getElementById('next-episode-btn').classList.add('hidden');

        _currentItem = null;
        _playlist = [];
        _isTrailer = false;

        Nav.enable();
        Nav.focusFirst(document.getElementById('screen-main'));
    }

    function _formatTime(secs) {
        if (isNaN(secs) || secs < 0) return '00:00';
        const h = Math.floor(secs / 3600);
        const m = Math.floor((secs % 3600) / 60);
        const s = Math.floor(secs % 60);
        if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    function init() { _init(); }

    return {
        init, open, openTrailer, close,
        togglePlayPause, handlePlayPause,
        rewind, fastForward,
        nextEpisode, prevEpisode
    };
})();
