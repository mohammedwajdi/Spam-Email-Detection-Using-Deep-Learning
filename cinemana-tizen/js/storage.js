'use strict';

const Storage = (() => {
    const PREFIX = 'cinemana_tv_';

    function _key(k) { return PREFIX + k; }

    function set(key, value) {
        try {
            localStorage.setItem(_key(key), JSON.stringify(value));
        } catch (e) {
            console.warn('[Storage] set error:', e);
        }
    }

    function get(key, defaultValue = null) {
        try {
            const raw = localStorage.getItem(_key(key));
            if (raw === null) return defaultValue;
            return JSON.parse(raw);
        } catch (e) {
            return defaultValue;
        }
    }

    function remove(key) {
        localStorage.removeItem(_key(key));
    }

    function clear() {
        Object.keys(localStorage)
            .filter(k => k.startsWith(PREFIX))
            .forEach(k => localStorage.removeItem(k));
    }

    // Auth
    function saveSession(token, userId, userInfo) {
        set('token', token);
        set('userId', userId);
        set('userInfo', userInfo);
    }

    function clearSession() {
        remove('token');
        remove('userId');
        remove('userInfo');
    }

    function getToken() { return get('token'); }
    function getUserId() { return get('userId'); }
    function getUserInfo() { return get('userInfo', null); }
    function isLoggedIn() { return !!get('token'); }

    // Settings
    function getSettings() {
        return get('settings', {
            language: 'ar',
            contentLanguage: 'ar',
            quality: 'auto',
            seekSeconds: 10,
            autoSkipIntro: true,
            subtitleFont: 'الافتراضي',
            subtitleSize: 'medium',
            subtitleColor: 'white',
            parentalLevel: '0',
            theme: 'dark'
        });
    }

    function saveSettings(settings) {
        set('settings', { ...getSettings(), ...settings });
    }

    function getSetting(key) {
        return getSettings()[key];
    }

    function setSetting(key, value) {
        const s = getSettings();
        s[key] = value;
        saveSettings(s);
    }

    // Search History
    function getSearchHistory() {
        return get('searchHistory', []);
    }

    function addSearchHistory(query) {
        if (!query || query.trim().length < 2) return;
        const history = getSearchHistory().filter(h => h !== query);
        history.unshift(query.trim());
        set('searchHistory', history.slice(0, 20));
    }

    function clearSearchHistory() {
        remove('searchHistory');
    }

    // Watch Progress
    function saveProgress(nb, seconds) {
        const prog = get('progress', {});
        prog[nb] = { seconds, timestamp: Date.now() };
        set('progress', prog);
    }

    function getProgress(nb) {
        const prog = get('progress', {});
        return prog[nb] ? prog[nb].seconds : 0;
    }

    function clearProgress(nb) {
        const prog = get('progress', {});
        delete prog[nb];
        set('progress', prog);
    }

    // Watch Later (local cache)
    function getWatchLaterCache() {
        return get('watchLaterCache', []);
    }

    function setWatchLaterCache(items) {
        set('watchLaterCache', items);
    }

    // Downloads (metadata only — video files stored by OS)
    function getDownloads() {
        return get('downloads', []);
    }

    function addDownload(item) {
        const downloads = getDownloads();
        if (!downloads.find(d => d.nb === item.nb)) {
            downloads.push({ ...item, downloadedAt: Date.now() });
            set('downloads', downloads);
        }
    }

    function removeDownload(nb) {
        set('downloads', getDownloads().filter(d => d.nb !== nb));
    }

    return {
        set, get, remove, clear,
        saveSession, clearSession,
        getToken, getUserId, getUserInfo, isLoggedIn,
        getSettings, saveSettings, getSetting, setSetting,
        getSearchHistory, addSearchHistory, clearSearchHistory,
        saveProgress, getProgress, clearProgress,
        getWatchLaterCache, setWatchLaterCache,
        getDownloads, addDownload, removeDownload
    };
})();
