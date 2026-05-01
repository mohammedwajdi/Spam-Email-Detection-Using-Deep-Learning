'use strict';

const Profile = (() => {
    async function load() {
        const userInfo = Storage.getUserInfo();
        if (!userInfo) return;

        const lang = Storage.getSetting('language') || 'ar';
        const name = userInfo.name || userInfo.username || userInfo.email?.split('@')[0] || 'مستخدم';
        const email = userInfo.email || '-';

        document.getElementById('profile-name').textContent = name;
        document.getElementById('profile-email').textContent = email;
        document.getElementById('sidebar-username').textContent = name;

        // Load stats
        const watchLater = Storage.getWatchLaterCache();
        const downloads = Storage.getDownloads();
        document.getElementById('stat-watchlater').textContent = watchLater.length;
        document.getElementById('stat-downloads').textContent = downloads.length;

        _wireEvents();
    }

    function _wireEvents() {
        document.getElementById('pm-edit').onclick = () => {
            App.showToast('تعديل الملف الشخصي غير متاح على التلفزيون');
        };

        document.getElementById('pm-history').onclick = async () => {
            App.showToast('جاري تحميل سجل المشاهدة...');
        };

        document.getElementById('pm-lists').onclick = async () => {
            try {
                App.showLoading(true);
                const data = await API.getUserLists();
                App.showLoading(false);
                App.showToast('قوائمي: ' + (data.lists?.length || 0) + ' قائمة');
            } catch (e) {
                App.showLoading(false);
            }
        };

        document.getElementById('pm-subscriptions').onclick = async () => {
            try {
                App.showLoading(true);
                const data = await API.getSubscriptions();
                App.showLoading(false);
                const subs = data.subscriptions || data.data || [];
                App.showToast(subs.length > 0 ? 'اشتراك نشط' : 'لا يوجد اشتراك نشط');
            } catch (e) {
                App.showLoading(false);
            }
        };

        document.getElementById('pm-notifications').onclick = async () => {
            try {
                App.showLoading(true);
                const data = await API.getNotifications();
                App.showLoading(false);
                const notifs = data.notifications || data.data?.new || [];
                App.showToast(`لديك ${notifs.length} إشعار`);
            } catch (e) {
                App.showLoading(false);
            }
        };

        document.getElementById('pm-logout').onclick = () => {
            App.confirmLogout();
        };
    }

    async function loadWatchLater() {
        App.showLoading(true);
        try {
            const data = await API.getWatchLater();
            const items = data.videos || data.data?.videos || data.data || [];
            Storage.setWatchLaterCache(items);

            const grid = document.getElementById('watchlater-grid');
            const empty = document.getElementById('watchlater-empty');
            grid.innerHTML = '';

            if (!items.length) {
                empty.classList.remove('hidden');
                return;
            }
            empty.classList.add('hidden');
            items.forEach(item => grid.appendChild(Home.buildVideoCard(item)));
            Nav.focusFirst(grid);
        } catch (e) {
            console.error('[Profile] watch later error:', e);
        } finally {
            App.showLoading(false);
        }
    }

    function onActivate() {
        load();
        Nav.focusFirst(document.getElementById('view-profile'));
    }

    return { load, loadWatchLater, onActivate };
})();
