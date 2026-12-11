'use strict';

const fs = require('fs');
const path = require('path');

const source = fs.readFileSync(path.join(__dirname, '../scroll-button.js'), 'utf8');

function loadScript() {
    // eslint-disable-next-line no-new-func
    new Function(source)();
}

function buildDOM() {
    document.body.innerHTML = `
        <button id="scroll-btn"
            class="opacity-0 pointer-events-none translate-y-4"
            aria-label="Scroll to top">
        </button>
    `;
}

afterEach(() => {
    jest.restoreAllMocks();
});

describe('initScrollButton — initial state', () => {
    test('returns early when #scroll-btn is absent', () => {
        document.body.innerHTML = '';
        loadScript();
        expect(() => window.initScrollButton()).not.toThrow();
    });
});

describe('initScrollButton — scroll behaviour', () => {
    beforeEach(() => {
        buildDOM();
        window.scrollTo = jest.fn();
        loadScript();
        window.initScrollButton();
    });

    test('button click scrolls to top', () => {
        document.getElementById('scroll-btn').click();
        expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
    });

    test('near top (<300px): button stays hidden on scroll', () => {
        jest.spyOn(window, 'requestAnimationFrame').mockImplementation(cb => { cb(); return 1; });
        Object.defineProperty(window, 'scrollY', { value: 100, writable: true, configurable: true });
        window.dispatchEvent(new Event('scroll'));
        const btn = document.getElementById('scroll-btn');
        expect(btn.classList.contains('opacity-0')).toBe(true);
        expect(btn.getAttribute('aria-hidden')).toBe('true');
        expect(btn.getAttribute('tabindex')).toBe('-1');
    });

    test('calling initScrollButton multiple times does not stack listeners', () => {
        window.initScrollButton();
        window.initScrollButton();
        document.getElementById('scroll-btn').click();
        expect(window.scrollTo).toHaveBeenCalledTimes(1);
    });
});

describe('scroll button keyboard focusability (B-043)', () => {
    test('sets tabindex=-1 and aria-hidden=true when hidden and clears them when visible', () => {
        buildDOM();
        Object.defineProperty(window, 'scrollY', { value: 0, writable: true, configurable: true });
        jest.spyOn(window, 'requestAnimationFrame').mockImplementation(cb => { cb(); return 1; });
        loadScript();

        window.initScrollButton();
        const btn = document.getElementById('scroll-btn');
        expect(btn.getAttribute('tabindex')).toBe('-1');
        expect(btn.getAttribute('aria-hidden')).toBe('true');

        window.scrollY = 500;
        window.dispatchEvent(new Event('scroll'));
        expect(btn.getAttribute('tabindex')).toBe('-1');
        expect(btn.getAttribute('aria-hidden')).toBe('true');

        window.scrollY = 420;
        window.dispatchEvent(new Event('scroll'));
        expect(btn.hasAttribute('tabindex')).toBe(false);
        expect(btn.hasAttribute('aria-hidden')).toBe(false);
    });

    test('blurs #scroll-btn when it is document.activeElement before setting aria-hidden="true"', () => {
        buildDOM();
        Object.defineProperty(window, 'scrollY', { value: 0, writable: true, configurable: true });
        jest.spyOn(window, 'requestAnimationFrame').mockImplementation(cb => { cb(); return 1; });
        loadScript();

        window.initScrollButton();
        const btn = document.getElementById('scroll-btn');

        // Reveal the scroll button (scroll down past 300px, then scroll up).
        window.scrollY = 500;
        window.dispatchEvent(new Event('scroll'));
        window.scrollY = 420;
        window.dispatchEvent(new Event('scroll'));
        expect(btn.hasAttribute('aria-hidden')).toBe(false);

        btn.focus();
        expect(document.activeElement).toBe(btn);

        let ariaHiddenAtBlur = 'not-called';
        const originalBlur = btn.blur.bind(btn);
        const blurSpy = jest.spyOn(btn, 'blur').mockImplementation(() => {
            ariaHiddenAtBlur = btn.getAttribute('aria-hidden');
            originalBlur();
        });

        // Scroll back to top so the button hides.
        window.scrollY = 0;
        window.dispatchEvent(new Event('scroll'));

        expect(blurSpy).toHaveBeenCalledTimes(1);
        expect(ariaHiddenAtBlur).toBeNull();
        expect(document.activeElement).not.toBe(btn);
        expect(btn.getAttribute('aria-hidden')).toBe('true');
        expect(btn.getAttribute('tabindex')).toBe('-1');
    });
});
