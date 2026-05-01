'use strict';

const CINEMANA = {
    API_BASE: 'https://cinemana.shabakaty.cc/api/android',
    API_INFO: 'https://cinemana.shabakaty.cc/api/info',
    CDN_BASE: 'https://cinemana.shabakaty.cc',
    IMAGE_BASE: 'https://cinemana.shabakaty.cc',

    VIDEO_KIND: {
        MOVIE: '1',
        EPISODE: '2',
        SERIES: '3'
    },

    SEEK_SECONDS: [5, 10, 15, 30],
    DEFAULT_SEEK: 10,

    QUALITY_LABELS: {
        '1080': 'Full HD 1080p',
        '720': 'HD 720p',
        '480': 'SD 480p',
        '360': '360p',
        '240': '240p',
        'auto': 'تلقائي'
    },

    SUBTITLE_FONTS: ['الافتراضي', 'Almarai', 'Arial', 'Roboto'],
    SUBTITLE_SIZES: { small: 'صغير', medium: 'متوسط', large: 'كبير', xlarge: 'كبير جداً' },
    SUBTITLE_COLORS: { white: 'أبيض', yellow: 'أصفر', cyan: 'سماوي', green: 'أخضر' },

    PARENTAL_LEVELS: {
        '0': 'الكل',
        '1': 'عائلي',
        '2': 'للكبار فقط (18+)',
        '3': 'للكبار فقط (16+)'
    },

    LANGUAGES: {
        ar: 'العربية',
        en: 'English'
    },

    CONTENT_LANGUAGES: {
        ar: 'العربية',
        en: 'الإنجليزية',
        fr: 'الفرنسية',
        tr: 'التركية'
    },

    KEY_CODES: {
        UP: 38,
        DOWN: 40,
        LEFT: 37,
        RIGHT: 39,
        ENTER: 13,
        BACK: 10009,
        RETURN: 10009,
        PLAY_PAUSE: 10252,
        PLAY: 415,
        PAUSE: 19,
        STOP: 413,
        FAST_FORWARD: 417,
        REWIND: 412,
        NEXT: 10233,
        PREV: 10232,
        RED: 403,
        GREEN: 404,
        YELLOW: 405,
        BLUE: 406,
        INFO: 457,
        CH_UP: 427,
        CH_DOWN: 428,
        ESCAPE: 27,
        ZERO: 48,
        ONE: 49,
        TWO: 50,
        THREE: 51,
        FOUR: 52,
        FIVE: 53,
        SIX: 54,
        SEVEN: 55,
        EIGHT: 56,
        NINE: 57
    },

    APP_VERSION: '4.5.5',
    APP_NAME: 'Cinemana TV',
    APP_NAME_AR: 'سينمانا TV'
};
