'use strict';

const Settings = (() => {
    let _settings = {};

    function load() {
        _settings = Storage.getSettings();
        _render();
    }

    function _render() {
        document.getElementById('val-language').textContent =
            CINEMANA.LANGUAGES[_settings.language] || 'العربية';
        document.getElementById('val-content-lang').textContent =
            CINEMANA.CONTENT_LANGUAGES[_settings.contentLanguage] || 'العربية';
        document.getElementById('val-quality').textContent =
            CINEMANA.QUALITY_LABELS[_settings.quality] || 'تلقائي';
        document.getElementById('val-seek').textContent =
            `${_settings.seekSeconds || 10} ثواني`;
        document.getElementById('val-subtitle-font').textContent =
            _settings.subtitleFont || 'الافتراضي';
        document.getElementById('val-subtitle-size').textContent =
            CINEMANA.SUBTITLE_SIZES[_settings.subtitleSize] || 'متوسط';
        document.getElementById('val-subtitle-color').textContent =
            CINEMANA.SUBTITLE_COLORS[_settings.subtitleColor] || 'أبيض';
        document.getElementById('val-parental').textContent =
            CINEMANA.PARENTAL_LEVELS[_settings.parentalLevel] || 'غير محدد';

        const toggle = document.getElementById('toggle-skip-intro');
        toggle.classList.toggle('active', !!_settings.autoSkipIntro);
    }

    function _wireEvents() {
        document.getElementById('setting-language').addEventListener('click', () => {
            _showOptions('لغة التطبيق', Object.entries(CINEMANA.LANGUAGES), _settings.language,
                (val) => { _set('language', val); API.setLang(val); });
        });

        document.getElementById('setting-content-lang').addEventListener('click', () => {
            _showOptions('لغة المحتوى', Object.entries(CINEMANA.CONTENT_LANGUAGES),
                _settings.contentLanguage,
                (val) => _set('contentLanguage', val));
        });

        document.getElementById('setting-quality').addEventListener('click', () => {
            const opts = Object.entries(CINEMANA.QUALITY_LABELS);
            _showOptions('جودة الفيديو', opts, _settings.quality,
                (val) => _set('quality', val));
        });

        document.getElementById('setting-seek').addEventListener('click', () => {
            const opts = CINEMANA.SEEK_SECONDS.map(s => [String(s), `${s} ثواني`]);
            _showOptions('مدة التخطي', opts, String(_settings.seekSeconds || 10),
                (val) => _set('seekSeconds', parseInt(val)));
        });

        document.getElementById('setting-skip-intro').addEventListener('click', () => {
            _set('autoSkipIntro', !_settings.autoSkipIntro);
        });

        document.getElementById('setting-subtitle-font').addEventListener('click', () => {
            const opts = CINEMANA.SUBTITLE_FONTS.map(f => [f, f]);
            _showOptions('خط الترجمة', opts, _settings.subtitleFont,
                (val) => _set('subtitleFont', val));
        });

        document.getElementById('setting-subtitle-size').addEventListener('click', () => {
            const opts = Object.entries(CINEMANA.SUBTITLE_SIZES);
            _showOptions('حجم الترجمة', opts, _settings.subtitleSize,
                (val) => _set('subtitleSize', val));
        });

        document.getElementById('setting-subtitle-color').addEventListener('click', () => {
            const opts = Object.entries(CINEMANA.SUBTITLE_COLORS);
            _showOptions('لون الترجمة', opts, _settings.subtitleColor,
                (val) => _set('subtitleColor', val));
        });

        document.getElementById('setting-parental').addEventListener('click', () => {
            const opts = Object.entries(CINEMANA.PARENTAL_LEVELS);
            _showOptions('مستوى الرقابة الأبوية', opts, _settings.parentalLevel,
                (val) => _set('parentalLevel', val));
        });

        document.getElementById('setting-logout').addEventListener('click', () => {
            App.confirmLogout();
        });

        document.getElementById('setting-account').addEventListener('click', () => {
            App.navigateTo('profile');
        });
    }

    function _set(key, value) {
        _settings[key] = value;
        Storage.setSetting(key, value);
        _render();

        // Sync with API
        if (API.getToken()) {
            API.updateSettings({ [key]: value }).catch(() => {});
        }
    }

    function _showOptions(title, options, current, onSelect) {
        const dialog = document.getElementById('confirm-dialog');
        const titleEl = document.getElementById('dialog-title');
        const msgEl = document.getElementById('dialog-message');

        titleEl.textContent = title;
        msgEl.innerHTML = '';

        const list = document.createElement('div');
        list.className = 'options-list';
        options.forEach(([val, label]) => {
            const btn = document.createElement('button');
            btn.className = 'option-btn focusable' + (val === current ? ' active' : '');
            btn.textContent = label;
            btn.addEventListener('click', () => {
                onSelect(val);
                dialog.classList.add('hidden');
                Nav.focusFirst(document.getElementById('view-settings'));
            });
            list.appendChild(btn);
        });
        msgEl.appendChild(list);

        document.getElementById('dialog-confirm').classList.add('hidden');
        document.getElementById('dialog-cancel').textContent = 'إغلاق';
        document.getElementById('dialog-cancel').onclick = () => {
            dialog.classList.add('hidden');
            document.getElementById('dialog-confirm').classList.remove('hidden');
        };

        dialog.classList.remove('hidden');
        Nav.focusFirst(list);
    }

    function init() {
        _wireEvents();
    }

    function onActivate() {
        load();
        Nav.focusFirst(document.getElementById('view-settings'));
    }

    return { init, load, onActivate };
})();
