'use strict';

const Keyboard = (() => {
    const ROWS_AR = [
        ['ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح', 'ج', 'د'],
        ['ش', 'س', 'ي', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ك', 'ط'],
        ['ئ', 'ء', 'ؤ', 'ر', 'لا', 'ى', 'ة', 'و', 'ز', 'ظ'],
        ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']
    ];

    const ROWS_EN = [
        ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
        ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
        ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
        ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']
    ];

    let _value = '';
    let _targetField = null;
    let _onDone = null;
    let _mode = 'ar';
    let _isPassword = false;

    function _renderKeys() {
        const rows = _mode === 'ar' ? ROWS_AR : ROWS_EN;
        const container = document.getElementById('keyboard-rows');
        container.innerHTML = '';
        rows.forEach(row => {
            const rowEl = document.createElement('div');
            rowEl.className = 'key-row';
            row.forEach(char => {
                const btn = document.createElement('button');
                btn.className = 'key-btn focusable';
                btn.textContent = char;
                btn.addEventListener('click', () => _typeChar(char));
                rowEl.appendChild(btn);
            });
            container.appendChild(rowEl);
        });

        // Lang toggle row
        const langRow = document.createElement('div');
        langRow.className = 'key-row';
        const langBtn = document.createElement('button');
        langBtn.className = 'key-btn key-lang focusable';
        langBtn.textContent = _mode === 'ar' ? 'EN' : 'ع';
        langBtn.addEventListener('click', () => {
            _mode = _mode === 'ar' ? 'en' : 'ar';
            _renderKeys();
            Nav.focusFirst(document.getElementById('keyboard-overlay'));
        });
        langRow.appendChild(langBtn);
        container.appendChild(langRow);
    }

    function _updateDisplay() {
        const display = document.getElementById('keyboard-current-value');
        display.textContent = _isPassword ? '•'.repeat(_value.length) : _value;
    }

    function _typeChar(char) {
        _value += char;
        _updateDisplay();
    }

    document.addEventListener('DOMContentLoaded', () => {
        const overlay = document.getElementById('keyboard-overlay');

        document.querySelector('[data-action="space"]').addEventListener('click', () => {
            _value += ' ';
            _updateDisplay();
        });

        document.querySelector('[data-action="backspace"]').addEventListener('click', () => {
            _value = _value.slice(0, -1);
            _updateDisplay();
        });

        document.querySelector('[data-action="done"]').addEventListener('click', () => {
            close();
        });
    });

    function open(fieldId, currentValue = '', isPassword = false, onDone) {
        _targetField = fieldId;
        _value = currentValue;
        _isPassword = isPassword;
        _onDone = onDone;

        _renderKeys();
        _updateDisplay();

        const overlay = document.getElementById('keyboard-overlay');
        overlay.classList.remove('hidden');
        Nav.focusFirst(overlay);
    }

    function close() {
        const overlay = document.getElementById('keyboard-overlay');
        overlay.classList.add('hidden');
        if (_onDone) _onDone(_value);

        // Update the display field
        if (_targetField) {
            const el = document.getElementById(_targetField + '-display') ||
                       document.getElementById('search-query-display');
            if (el) {
                if (_isPassword) {
                    el.textContent = _value ? '•'.repeat(_value.length) : '';
                } else {
                    el.textContent = _value || '';
                }
            }
        }
    }

    function getValue() { return _value; }

    return { open, close, getValue };
})();
