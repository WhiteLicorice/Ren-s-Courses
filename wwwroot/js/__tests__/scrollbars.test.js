'use strict';

const fs = require('fs');
const path = require('path');

const source = fs.readFileSync(path.join(__dirname, '../scrollbars.js'), 'utf8');

function loadScript() {
    // eslint-disable-next-line no-new-func
    new Function(source)();
}

describe('initScrollbarDrag', () => {
    beforeEach(() => {
        document.body.innerHTML = '<div id="panel" class="scrollbar-slim"></div>';
        delete window.__scrollbarDragCleanup;
        loadScript();
    });

    afterEach(() => {
        if (typeof window.__scrollbarDragCleanup === 'function') {
            window.__scrollbarDragCleanup();
        }
        jest.restoreAllMocks();
    });

    test('marks scroll container while dragging the scrollbar edge and clears on pointerup', () => {
        const panel = document.getElementById('panel');
        Object.defineProperty(panel, 'scrollHeight', { value: 500, configurable: true });
        Object.defineProperty(panel, 'clientHeight', { value: 200, configurable: true });
        Object.defineProperty(panel, 'scrollWidth', { value: 200, configurable: true });
        Object.defineProperty(panel, 'clientWidth', { value: 200, configurable: true });
        panel.getBoundingClientRect = () => ({ left: 0, right: 200, top: 0, bottom: 200 });

        window.initScrollbarDrag();

        const downEvent = new Event('pointerdown', { bubbles: true });
        Object.defineProperty(downEvent, 'clientX', { value: 195 });
        Object.defineProperty(downEvent, 'clientY', { value: 50 });
        panel.dispatchEvent(downEvent);
        expect(panel.classList.contains('scrollbar-dragging')).toBe(true);

        document.dispatchEvent(new Event('pointerup', { bubbles: true }));
        expect(panel.classList.contains('scrollbar-dragging')).toBe(false);
    });

    test('is idempotent and removes previous listeners when called repeatedly', () => {
        const removeDocSpy = jest.spyOn(document, 'removeEventListener');
        const removeWinSpy = jest.spyOn(window, 'removeEventListener');

        window.initScrollbarDrag();
        window.initScrollbarDrag();

        expect(removeDocSpy).toHaveBeenCalledWith('pointerdown', expect.any(Function), true);
        expect(removeDocSpy).toHaveBeenCalledWith('pointerup', expect.any(Function), true);
        expect(removeDocSpy).toHaveBeenCalledWith('pointercancel', expect.any(Function), true);
        expect(removeWinSpy).toHaveBeenCalledWith('blur', expect.any(Function));
    });
});
