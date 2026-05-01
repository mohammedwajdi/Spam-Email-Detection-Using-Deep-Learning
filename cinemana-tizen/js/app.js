'use strict';

const App = (() => {
    let _currentView = 'home';
    let _initialized = false;
    let _qrPollTimer = null;
    let _emailInput = '';
    let _passwordInput = '';

    // ── Startup ──────────────────────────────────────────────────────────────
    function init() {
        Nav.init();
        Player.init();
        Search.init();
        Settings.init();

        _splash();
    }

    function _splash() {
        showScreen('splash');

        const fill = document.querySelector('.loader-fill');
        if (fill) {
            fill.style.transition = 'width 2.5s ease';
            requestAnimationFrame(() => { fill.style.width = '100%'; });
        }

        setTimeout(() => {
            if (Storage.isLoggedIn()) {
                _restoreSession();
            } else {
                _showLogin();
            }
        }, 2800);
    }

    function _restoreSession() {
        const token = Storage.getToken();
        const userId = Storage.getUserId();
        const lang = Storage.getSetting('language') || 'ar';

        API.setToken(token);
        API.setLang(lang);
        if (userId) API.setUserId(userId);

        _showMain();
    }

    // ── Login ─────────────────────────────────────────────────────────────────
    function _showLogin() {
        showScreen('login');
        _wireLoginButtons();
        Nav.focusFirst(document.getElementById('screen-login'));
    }

    function _wireLoginButtons() {
        document.getElementById('input-email').onclick = () => {
            Keyboard.open('email', _emailInput, false, (val) => {
                _emailInput = val;
                document.getElementById('email-display').textContent = val || 'أدخل بريدك الإلكتروني';
            });
        };

        document.getElementById('input-password').onclick = () => {
            Keyboard.open('password', _passwordInput, true, (val) => {
                _passwordInput = val;
                document.getElementById('password-display').textContent =
                    val ? '•'.repeat(val.length) : 'أدخل كلمة المرور';
            });
        };

        document.getElementById('btn-login').onclick = _doLogin;
        document.getElementById('btn-signup').onclick = () => showToast('انتقل إلى تطبيق الجوال للتسجيل');
        document.getElementById('btn-qr-login').onclick = _showQrLogin;
        document.getElementById('btn-forgot').onclick = () => showToast('انتقل إلى cinemana.shabakaty.cc لاستعادة كلمة المرور');
        document.getElementById('btn-back-login').onclick = _hideQrLogin;
    }

    async function _doLogin() {
        if (!_emailInput || !_passwordInput) {
            showToast('أدخل البريد الإلكتروني وكلمة المرور');
            return;
        }
        showLoading(true);
        try {
            const data = await API.login(_emailInput, _passwordInput);
            const token = data.token || data.data?.token || data.userToken;
            const userId = data.userId || data.data?.userId || data.id;
            const userInfo = data.userInfo || data.data?.userInfo || data.data || {};

            if (!token) {
                showToast(data.message || 'بيانات الدخول غير صحيحة');
                return;
            }

            Storage.saveSession(token, userId, userInfo);
            API.setToken(token);
            if (userId) API.setUserId(userId);
            _passwordInput = '';

            _showMain();
        } catch (e) {
            showToast('تعذر الاتصال، تحقق من الإنترنت');
        } finally {
            showLoading(false);
        }
    }

    function _showQrLogin() {
        document.getElementById('login-form').classList.add('hidden');
        document.getElementById('qr-panel').classList.remove('hidden');
        _startQrPolling();
    }

    function _hideQrLogin() {
        document.getElementById('login-form').classList.remove('hidden');
        document.getElementById('qr-panel').classList.add('hidden');
        _stopQrPolling();
    }

    async function _startQrPolling() {
        try {
            const data = await API.getQrLoginCode();
            const code = data.code || data.data?.code;
            const qrUrl = data.qrUrl || data.data?.qrUrl;

            const display = document.getElementById('qr-code-display');
            if (qrUrl) {
                display.innerHTML = `<img src="${qrUrl}" alt="QR Code" style="width:200px;height:200px;">`;
            } else if (code) {
                display.innerHTML = `<div class="qr-code-text">${code}</div>`;
            }

            _qrPollTimer = setInterval(async () => {
                try {
                    const status = await API.checkQrLoginStatus(code);
                    if (status.loggedIn || status.data?.loggedIn) {
                        _stopQrPolling();
                        const token = status.token || status.data?.token;
                        const userId = status.userId || status.data?.userId;
                        const userInfo = status.userInfo || status.data || {};
                        Storage.saveSession(token, userId, userInfo);
                        API.setToken(token);
                        if (userId) API.setUserId(userId);
                        _showMain();
                    }
                } catch (_) {}
            }, 3000);
        } catch (e) {
            console.error('[App] QR error:', e);
        }
    }

    function _stopQrPolling() {
        if (_qrPollTimer) { clearInterval(_qrPollTimer); _qrPollTimer = null; }
    }

    // ── Main App ──────────────────────────────────────────────────────────────
    function _showMain() {
        showScreen('main');
        Profile.load();

        const lastView = Storage.get('lastView') || 'home';
        navigateTo(lastView);

        if (!_initialized) {
            _initialized = true;
            _wireSidebar();
            _wireDialogButtons();
        }
    }

    function _wireSidebar() {
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', () => {
                const view = item.dataset.view;
                if (view) navigateTo(view);
            });
        });
    }

    function _wireDialogButtons() {
        document.getElementById('dialog-confirm').addEventListener('click', () => {
            const fn = document.getElementById('confirm-dialog').dataset.onConfirm;
            if (fn === 'logout') _doLogout();
            document.getElementById('confirm-dialog').classList.add('hidden');
        });

        document.getElementById('dialog-cancel').addEventListener('click', () => {
            document.getElementById('confirm-dialog').classList.add('hidden');
            Nav.focusFirst(document.getElementById('screen-main'));
        });
    }

    function navigateTo(view) {
        _currentView = view;
        Storage.set('lastView', view);

        // Update sidebar active state
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.toggle('active', item.dataset.view === view);
        });

        // Show correct view
        document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
        const viewEl = document.getElementById(`view-${view}`);
        if (viewEl) viewEl.classList.add('active');

        // Load view data
        switch (view) {
            case 'home':
                Home.load();
                break;
            case 'movies':
                _loadBrowse('movies');
                break;
            case 'series':
                _loadBrowse('series');
                break;
            case 'categories':
                Categories.onActivate();
                break;
            case 'search':
                Search.onActivate();
                break;
            case 'watchlater':
                Profile.loadWatchLater();
                break;
            case 'downloads':
                _loadDownloads();
                break;
            case 'settings':
                Settings.onActivate();
                break;
            case 'profile':
                Profile.onActivate();
                break;
            default:
                Nav.focusFirst(viewEl);
        }
    }

    async function _loadBrowse(type) {
        showLoading(true);
        try {
            const data = type === 'movies' ? await API.getMovies() : await API.getSeries();
            const videos = data.videos || data.data?.videos || data.data || [];
            const gridId = type === 'movies' ? 'movies-grid' : 'series-grid';
            const grid = document.getElementById(gridId);
            grid.innerHTML = '';
            videos.forEach(item => grid.appendChild(Home.buildVideoCard(item)));
            Nav.focusFirst(grid);
        } catch (e) {
            showToast('تعذر تحميل المحتوى');
        } finally {
            showLoading(false);
        }
    }

    function _loadDownloads() {
        const downloads = Storage.getDownloads();
        const grid = document.getElementById('downloads-grid');
        const empty = document.getElementById('downloads-empty');
        grid.innerHTML = '';

        if (!downloads.length) {
            empty.classList.remove('hidden');
            return;
        }
        empty.classList.add('hidden');
        downloads.forEach(item => grid.appendChild(Home.buildVideoCard(item)));
        Nav.focusFirst(grid);
    }

    function showMore(type) {
        if (typeof type === 'string') navigateTo(type);
    }

    function openFranchise(franchise) {
        showToast(`تجميعة: ${franchise.arTitle || franchise.enTitle}`);
    }

    // ── Video Info ────────────────────────────────────────────────────────────
    function openVideoInfo(nb, previewItem) {
        VideoInfo.open(nb, previewItem);
    }

    // ── Auth ──────────────────────────────────────────────────────────────────
    function confirmLogout() {
        const dialog = document.getElementById('confirm-dialog');
        document.getElementById('dialog-title').textContent = 'تسجيل الخروج';
        document.getElementById('dialog-message').textContent = 'هل تريد تسجيل الخروج من حسابك؟';
        document.getElementById('dialog-confirm').classList.remove('hidden');
        document.getElementById('dialog-confirm').textContent = 'تسجيل الخروج';
        document.getElementById('dialog-cancel').textContent = 'إلغاء';
        dialog.dataset.onConfirm = 'logout';
        dialog.classList.remove('hidden');
        Nav.focusFirst(dialog);
    }

    async function _doLogout() {
        showLoading(true);
        try {
            await API.logout();
        } catch (_) {}

        Storage.clearSession();
        API.setToken(null);
        _initialized = false;
        showLoading(false);
        _showLogin();
    }

    // ── Screen Management ─────────────────────────────────────────────────────
    function showScreen(name) {
        document.querySelectorAll('.screen:not(.overlay)').forEach(s => s.classList.remove('active'));
        const el = document.getElementById(`screen-${name}`);
        if (el) el.classList.add('active');
    }

    function handleBack() {
        // Player
        if (!document.getElementById('screen-player').classList.contains('hidden')) {
            Player.close();
            return;
        }

        // Video info overlay
        if (!document.getElementById('screen-video-info').classList.contains('hidden')) {
            VideoInfo.close();
            return;
        }

        // Dialog
        const dialog = document.getElementById('confirm-dialog');
        if (!dialog.classList.contains('hidden')) {
            dialog.classList.add('hidden');
            Nav.focusFirst(document.getElementById('screen-main'));
            return;
        }

        // Keyboard
        const keyboard = document.getElementById('keyboard-overlay');
        if (!keyboard.classList.contains('hidden')) {
            Keyboard.close();
            return;
        }

        // Home is the root - confirm exit
        if (_currentView === 'home') {
            confirmExit();
        } else {
            navigateTo('home');
        }
    }

    function confirmExit() {
        const dialog = document.getElementById('confirm-dialog');
        document.getElementById('dialog-title').textContent = 'إغلاق التطبيق';
        document.getElementById('dialog-message').textContent = 'هل تريد الخروج من التطبيق؟';
        document.getElementById('dialog-confirm').classList.remove('hidden');
        document.getElementById('dialog-confirm').textContent = 'خروج';
        document.getElementById('dialog-confirm').onclick = () => {
            if (typeof tizen !== 'undefined') {
                tizen.application.getCurrentApplication().exit();
            } else {
                window.close();
            }
        };
        document.getElementById('dialog-cancel').textContent = 'إلغاء';
        dialog.classList.remove('hidden');
        Nav.focusFirst(dialog);
    }

    // ── UI Helpers ────────────────────────────────────────────────────────────
    function showLoading(show) {
        document.getElementById('loading-overlay').classList.toggle('hidden', !show);
    }

    let _toastTimer = null;
    function showToast(msg, duration = 3000) {
        const toast = document.getElementById('toast');
        document.getElementById('toast-message').textContent = msg;
        toast.classList.remove('hidden');
        toast.classList.add('visible');

        clearTimeout(_toastTimer);
        _toastTimer = setTimeout(() => {
            toast.classList.remove('visible');
            setTimeout(() => toast.classList.add('hidden'), 400);
        }, duration);
    }

    // ── Tizen Platform Init ───────────────────────────────────────────────────
    function _initTizen() {
        if (typeof tizen !== 'undefined') {
            try {
                tizen.tvinputdevice.registerKey('ColorF0Red');
                tizen.tvinputdevice.registerKey('ColorF1Green');
                tizen.tvinputdevice.registerKey('ColorF2Yellow');
                tizen.tvinputdevice.registerKey('ColorF3Blue');
                tizen.tvinputdevice.registerKey('MediaPlay');
                tizen.tvinputdevice.registerKey('MediaPause');
                tizen.tvinputdevice.registerKey('MediaStop');
                tizen.tvinputdevice.registerKey('MediaFastForward');
                tizen.tvinputdevice.registerKey('MediaRewind');
                tizen.tvinputdevice.registerKey('MediaTrackNext');
                tizen.tvinputdevice.registerKey('MediaTrackPrevious');
                tizen.tvinputdevice.registerKey('Info');
            } catch (e) {
                console.warn('[App] Tizen key registration:', e);
            }
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        _initTizen();
        init();
    });

    return {
        init, navigateTo, handleBack,
        openVideoInfo, openFranchise, showMore,
        confirmLogout,
        showScreen, showLoading, showToast
    };
})();
