'use strict';

const API = (() => {
    let _token = null;
    let _lang = 'ar';
    let _userId = null;

    function _buildUrl(path, params = {}) {
        const base = path.startsWith('http') ? path : `${CINEMANA.API_BASE}/${path}`;
        const url = new URL(base);
        if (_lang) url.searchParams.set('language', _lang);
        if (_token) url.searchParams.set('token', _token);
        if (_userId) url.searchParams.set('userId', _userId);
        Object.entries(params).forEach(([k, v]) => {
            if (v !== null && v !== undefined) url.searchParams.set(k, v);
        });
        return url.toString();
    }

    async function _request(path, params = {}, options = {}) {
        const url = _buildUrl(path, params);
        try {
            const res = await fetch(url, {
                method: options.method || 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    ...(options.headers || {})
                },
                body: options.body ? JSON.stringify(options.body) : undefined,
                signal: options.signal
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return await res.json();
        } catch (err) {
            console.error('[API] Error:', url, err.message);
            throw err;
        }
    }

    function setToken(token) { _token = token; }
    function setLang(lang) { _lang = lang; }
    function setUserId(id) { _userId = id; }
    function getToken() { return _token; }

    // Auth
    async function login(email, password) {
        return _request('initialSettings', {}, {
            method: 'POST',
            body: { email, password, platform: 'tv' }
        });
    }

    async function getUserInfo() {
        return _request(`${CINEMANA.API_INFO}/userInfo`);
    }

    async function logout() {
        return _request('logout', {}, { method: 'POST' });
    }

    // Home
    async function getHomePage() {
        return _request('videos/getVideos', {
            pageNb: 0,
            language: _lang
        });
    }

    async function getSlider() {
        return _request('videos/getVideos', {
            type: 'slider',
            language: _lang
        });
    }

    async function getFeaturedMovies(page = 0) {
        return _request('videos/getVideos', {
            type: 'featuredMovies',
            pageNb: page,
            language: _lang
        });
    }

    async function getFeaturedSeries(page = 0) {
        return _request('videos/getVideos', {
            type: 'featuredTVShows',
            pageNb: page,
            language: _lang
        });
    }

    async function getRecentlyAdded(page = 0) {
        return _request('videos/getVideos', {
            type: 'recentlyAdded',
            pageNb: page,
            language: _lang
        });
    }

    async function getVideosGroups() {
        return _request('videos/getVideos', {
            type: 'groups',
            language: _lang
        });
    }

    async function getFranchises() {
        return _request('franchises/getFranchises', { language: _lang });
    }

    // Browse
    async function getMovies(page = 0, filters = {}) {
        return _request('videos/getVideos', {
            kind: '1',
            pageNb: page,
            language: _lang,
            ...filters
        });
    }

    async function getSeries(page = 0, filters = {}) {
        return _request('videos/getVideos', {
            kind: '3',
            pageNb: page,
            language: _lang,
            ...filters
        });
    }

    async function getVideosByCategory(categoryNb, page = 0, kind = '') {
        return _request('videos/getVideos', {
            categoryNb,
            kind,
            pageNb: page,
            language: _lang
        });
    }

    // Categories
    async function getCategories() {
        return _request('categories/getCategories', { language: _lang });
    }

    // Video Info
    async function getVideoInfo(nb) {
        return _request('videos/getVideoInfo', { nb, language: _lang });
    }

    async function getVideoTranscodeFiles(nb) {
        return _request('videos/getTranscodeFiles', { nb, language: _lang });
    }

    async function getVideoSubtitles(nb) {
        return _request('videos/getSubtitles', { nb, language: _lang });
    }

    async function getVideoComments(nb, page = 0) {
        return _request('videos/getComments', { nb, pageNb: page });
    }

    async function getSeasonEpisodes(rootSeries, season) {
        return _request('videos/getSeasonEpisodes', {
            rootSeries,
            season,
            language: _lang
        });
    }

    async function getSeriesSeasons(rootSeries) {
        return _request('videos/getSeasons', { rootSeries, language: _lang });
    }

    async function getRelatedVideos(nb) {
        return _request('videos/getRelatedVideos', { nb, language: _lang });
    }

    async function getStaffInfo(nb) {
        return _request('videos/getStaffInfo', { nb, language: _lang });
    }

    async function getIntroSkipping(nb) {
        return _request('videos/getIntroSkipping', { nb });
    }

    // Rating / Actions
    async function rateVideo(nb, rating) {
        return _request('videos/rateVideo', {}, {
            method: 'POST',
            body: { nb, rating }
        });
    }

    async function addToWatchLater(nb) {
        return _request('userLists/addToWatchLater', {}, {
            method: 'POST',
            body: { nb }
        });
    }

    async function removeFromWatchLater(nb) {
        return _request('userLists/removeFromWatchLater', {}, {
            method: 'POST',
            body: { nb }
        });
    }

    async function getWatchLater() {
        return _request('userLists/getWatchLater', { language: _lang });
    }

    async function updateProgress(nb, progress) {
        return _request('videos/updateProgress', {}, {
            method: 'POST',
            body: { nb, videoProgress: Math.floor(progress) }
        });
    }

    // Search
    async function search(query, kind = '', page = 0) {
        return _request('videos/searchAll', {
            query,
            kind,
            pageNb: page,
            language: _lang
        });
    }

    // User Settings
    async function getUserSettings() {
        return _request('userSettings/getSettings');
    }

    async function updateSettings(settings) {
        return _request('userSettings/updateSettings', {}, {
            method: 'POST',
            body: settings
        });
    }

    async function getNotifications(page = 0) {
        return _request('notifications/getNotifications', { pageNb: page });
    }

    async function getUserLists() {
        return _request('userLists/getLists', { language: _lang });
    }

    async function getSubscriptions() {
        return _request('userSubscriptions/getSubscriptions');
    }

    async function getQrLoginCode() {
        return _request('qrLogin/generateCode');
    }

    async function checkQrLoginStatus(code) {
        return _request('qrLogin/checkStatus', { code });
    }

    return {
        setToken, setLang, setUserId, getToken,
        login, getUserInfo, logout,
        getHomePage, getSlider, getFeaturedMovies, getFeaturedSeries,
        getRecentlyAdded, getVideosGroups, getFranchises,
        getMovies, getSeries, getVideosByCategory,
        getCategories,
        getVideoInfo, getVideoTranscodeFiles, getVideoSubtitles,
        getVideoComments, getSeasonEpisodes, getSeriesSeasons,
        getRelatedVideos, getStaffInfo, getIntroSkipping,
        rateVideo, addToWatchLater, removeFromWatchLater, getWatchLater,
        updateProgress,
        search,
        getUserSettings, updateSettings,
        getNotifications, getUserLists, getSubscriptions,
        getQrLoginCode, checkQrLoginStatus
    };
})();
