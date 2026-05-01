'use strict';

const Nav = (() => {
    let _focused = null;
    let _history = [];
    let _disabled = false;

    function getFocused() { return _focused; }

    function focus(el) {
        if (!el || _disabled) return;
        if (_focused && _focused !== el) {
            _focused.classList.remove('focused');
            _focused.blur();
        }
        _focused = el;
        el.classList.add('focused');
        el.focus();
        _scrollIntoView(el);
    }

    function _scrollIntoView(el) {
        const rect = el.getBoundingClientRect();
        const viewH = window.innerHeight;
        const viewW = window.innerWidth;
        if (rect.bottom > viewH - 80) {
            el.scrollIntoView({ behavior: 'smooth', block: 'end' });
        } else if (rect.top < 80) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        if (rect.right > viewW - 40) {
            el.scrollIntoView({ behavior: 'smooth', inline: 'end' });
        }
    }

    function focusFirst(container) {
        const el = container
            ? container.querySelector('.focusable:not([disabled]):not(.hidden)')
            : document.querySelector('.screen.active .focusable:not([disabled]):not(.hidden)');
        if (el) focus(el);
    }

    function disable() { _disabled = true; }
    function enable() { _disabled = false; }

    function pushHistory(id) { _history.push(id); }
    function popHistory() { return _history.pop(); }
    function clearHistory() { _history = []; }

    function _getVisibleFocusables(container) {
        const root = container || document.querySelector('.screen.active, .screen.overlay.active');
        if (!root) return [];
        return Array.from(root.querySelectorAll('.focusable:not([disabled])'))
            .filter(el => {
                const r = el.getBoundingClientRect();
                return r.width > 0 && r.height > 0 &&
                    !el.closest('.hidden') &&
                    !el.closest('[style*="display: none"]');
            });
    }

    function _findNearest(current, direction, candidates) {
        if (!current || candidates.length === 0) return null;

        const cr = current.getBoundingClientRect();
        const cx = cr.left + cr.width / 2;
        const cy = cr.top + cr.height / 2;

        let best = null;
        let bestScore = Infinity;

        candidates.forEach(el => {
            if (el === current) return;
            const r = el.getBoundingClientRect();
            const ex = r.left + r.width / 2;
            const ey = r.top + r.height / 2;
            const dx = ex - cx;
            const dy = ey - cy;

            let inDirection = false;
            let primary = 0;
            let secondary = 0;

            switch (direction) {
                case 'up':
                    inDirection = dy < -5;
                    primary = -dy;
                    secondary = Math.abs(dx);
                    break;
                case 'down':
                    inDirection = dy > 5;
                    primary = dy;
                    secondary = Math.abs(dx);
                    break;
                case 'left':
                    inDirection = dx < -5;
                    primary = -dx;
                    secondary = Math.abs(dy);
                    break;
                case 'right':
                    inDirection = dx > 5;
                    primary = dx;
                    secondary = Math.abs(dy);
                    break;
            }

            if (!inDirection) return;

            const score = primary + secondary * 0.5;
            if (score < bestScore) {
                bestScore = score;
                best = el;
            }
        });

        return best;
    }

    function navigate(direction) {
        if (_disabled) return false;
        const candidates = _getVisibleFocusables();
        const current = _focused || candidates[0];
        if (!current) return false;

        const next = _findNearest(current, direction, candidates);
        if (next) {
            focus(next);
            return true;
        }

        // Edge scroll for horizontal rows
        if ((direction === 'left' || direction === 'right') && current) {
            const row = current.closest('.row-scroll-track, .episodes-list, .cast-list, .related-list');
            if (row) {
                const delta = direction === 'left' ? -300 : 300;
                row.scrollLeft += delta;
            }
        }

        return false;
    }

    function handleKey(e) {
        if (_disabled) return;
        const k = CINEMANA.KEY_CODES;

        switch (e.keyCode) {
            case k.UP:    e.preventDefault(); navigate('up'); break;
            case k.DOWN:  e.preventDefault(); navigate('down'); break;
            case k.LEFT:  e.preventDefault(); navigate('left'); break;
            case k.RIGHT: e.preventDefault(); navigate('right'); break;
            case k.ENTER:
                e.preventDefault();
                if (_focused) _focused.click();
                break;
            case k.BACK:
            case k.ESCAPE:
                e.preventDefault();
                App && App.handleBack();
                break;
            case k.PLAY_PAUSE:
            case k.PLAY:
            case k.PAUSE:
                Player && Player.handlePlayPause();
                break;
            case k.FAST_FORWARD:
                Player && Player.fastForward();
                break;
            case k.REWIND:
                Player && Player.rewind();
                break;
            case k.NEXT:
                Player && Player.nextEpisode();
                break;
            case k.PREV:
                Player && Player.prevEpisode();
                break;
            case k.RED:
                break;
            case k.GREEN:
                break;
            case k.INFO:
                break;
        }
    }

    function init() {
        document.addEventListener('keydown', handleKey, true);
    }

    return {
        init, focus, focusFirst, getFocused,
        navigate, disable, enable,
        pushHistory, popHistory, clearHistory
    };
})();
