'use strict';

const fs = require('fs');
const path = require('path');

const source = fs.readFileSync(path.join(__dirname, '../theme.js'), 'utf8');

const ALL_THEMES = [
    { site: 'rens-courses-dark',  scheme: 'dark',  color: '#0d1117' },
    { site: 'rens-courses-light', scheme: 'light', color: '#ffffff' },
    { site: 'upv-light',          scheme: 'light', color: '#f7f3ee' },
    { site: 'upv-dark',           scheme: 'dark',  color: '#17110f' },
    { site: 'github-light',       scheme: 'light', color: '#ffffff' },
    { site: 'github-dark',        scheme: 'dark',  color: '#0d1117' },
    { site: 'one-dark',           scheme: 'dark',  color: '#282c34' },
    { site: 'nord',               scheme: 'dark',  color: '#2e3440' },
    { site: 'solarized-light',    scheme: 'light', color: '#fdf6e3' },
    { site: 'solarized-dark',     scheme: 'dark',  color: '#002b36' },
    { site: 'catppuccin-latte',   scheme: 'light', color: '#e6e9ef' },
    { site: 'catppuccin-mocha',   scheme: 'dark',  color: '#1e1e2e' },
    { site: 'tokyo-night',        scheme: 'dark',  color: '#24283b' },
    { site: 'gruvbox-light',      scheme: 'light', color: '#f2e5bc' },
    { site: 'gruvbox-dark',       scheme: 'dark',  color: '#282828' },
    { site: 'sofia-light',        scheme: 'light', color: '#fbf2ef' },
    { site: 'sofia-dark',         scheme: 'dark',  color: '#1d1416' },
];

function loadScript() {
    // eslint-disable-next-line no-new-func
    new Function(source)();
}

function buildSelectMarkup(id) {
    const options = ALL_THEMES.map(t => `<option value="${t.site}">${t.site}</option>`).join('');
    return `<select id="${id}" data-theme-select>${options}</select>`;
}

function buildDOM() {
    document.head.innerHTML = `<link id="prism-theme-link" rel="stylesheet" href="css/prism-dark.css" data-dark-href="css/prism-dark.css" data-light-href="css/prism-light.css">`;
    document.body.innerHTML = `
        ${buildSelectMarkup('theme-select')}
        ${buildSelectMarkup('theme-select-mobile')}
    `;
}

afterEach(() => {
    jest.restoreAllMocks();
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.head.innerHTML = '';
    document.body.innerHTML = '';
    delete window.siteThemeRegistry;
    delete window.siteThemeRootDefault;
    delete window.siteThemeColors;
    delete window.switchPrismTheme;
    delete window.normalizeSiteTheme;
    delete window.initThemeSwitcher;
    delete window.refreshInteractiveDiagrams;
    delete window.initInteractiveDiagrams;
});

describe('theme.js (17-theme switcher)', () => {
    beforeEach(() => {
        buildDOM();
        loadScript();
    });

    test('defaults to rens-courses-dark when no theme is stored', () => {
        expect(document.documentElement.getAttribute('data-theme')).toBe('rens-courses-dark');
        expect(document.getElementById('theme-select').value).toBe('rens-courses-dark');
        expect(document.getElementById('theme-select-mobile').value).toBe('rens-courses-dark');
    });

    test.each(ALL_THEMES)(
        'supports theme "$site" (Prism $scheme, theme-color $color, select sync)',
        ({ site, scheme, color }) => {
            const events = [];
            const handler = (e) => events.push(e.detail);
            document.addEventListener('site:theme', handler);

            window.switchPrismTheme(site);

            expect(document.documentElement.getAttribute('data-theme')).toBe(site);
            expect(localStorage.getItem('user-theme')).toBe(site);
            expect(document.getElementById('prism-theme-link').href).toContain(`prism-${scheme}.css`);
            expect(document.querySelector('meta[name="theme-color"]').content).toBe(color);
            expect(document.getElementById('theme-select').value).toBe(site);
            expect(document.getElementById('theme-select-mobile').value).toBe(site);
            expect(events).toHaveLength(1);
            expect(events[0]).toEqual({ theme: site, scheme, color });

            document.removeEventListener('site:theme', handler);
        }
    );

    test('migrates legacy "dark" to "rens-courses-dark"', () => {
        window.switchPrismTheme('dark');
        expect(document.documentElement.getAttribute('data-theme')).toBe('rens-courses-dark');
        expect(localStorage.getItem('user-theme')).toBe('rens-courses-dark');
        expect(document.getElementById('prism-theme-link').href).toContain('prism-dark.css');
        expect(document.querySelector('meta[name="theme-color"]').content).toBe('#0d1117');
    });

    test('migrates legacy "light" to "rens-courses-light"', () => {
        window.switchPrismTheme('light');
        expect(document.documentElement.getAttribute('data-theme')).toBe('rens-courses-light');
        expect(localStorage.getItem('user-theme')).toBe('rens-courses-light');
        expect(document.getElementById('prism-theme-link').href).toContain('prism-light.css');
        expect(document.querySelector('meta[name="theme-color"]').content).toBe('#ffffff');
    });

    test('migrates legacy "light" stored in localStorage on script load', () => {
        document.documentElement.removeAttribute('data-theme');
        localStorage.setItem('user-theme', 'light');
        buildDOM();
        loadScript();

        expect(document.documentElement.getAttribute('data-theme')).toBe('rens-courses-light');
        expect(localStorage.getItem('user-theme')).toBe('rens-courses-light');
        expect(document.getElementById('theme-select').value).toBe('rens-courses-light');
    });

    test('migrates legacy "dark" stored in localStorage on script load', () => {
        document.documentElement.removeAttribute('data-theme');
        localStorage.setItem('user-theme', 'dark');
        buildDOM();
        loadScript();

        expect(document.documentElement.getAttribute('data-theme')).toBe('rens-courses-dark');
        expect(localStorage.getItem('user-theme')).toBe('rens-courses-dark');
        expect(document.getElementById('theme-select').value).toBe('rens-courses-dark');
    });

    test('"default" resets to rens-courses-dark and clears localStorage', () => {
        window.switchPrismTheme('nord');
        expect(localStorage.getItem('user-theme')).toBe('nord');

        window.switchPrismTheme('default');
        expect(document.documentElement.getAttribute('data-theme')).toBe('rens-courses-dark');
        expect(localStorage.getItem('user-theme')).toBeNull();
        expect(document.getElementById('theme-select').value).toBe('rens-courses-dark');
    });

    test('unknown theme name falls back to rens-courses-dark', () => {
        window.switchPrismTheme('nonexistent-theme');
        expect(document.documentElement.getAttribute('data-theme')).toBe('rens-courses-dark');
        expect(localStorage.getItem('user-theme')).toBe('rens-courses-dark');
    });

    test('changing #theme-select updates data-theme, storage, and mobile select', () => {
        const desktopSelect = document.getElementById('theme-select');
        const mobileSelect = document.getElementById('theme-select-mobile');

        desktopSelect.value = 'upv-light';
        desktopSelect.dispatchEvent(new Event('change', { bubbles: true }));

        expect(document.documentElement.getAttribute('data-theme')).toBe('upv-light');
        expect(localStorage.getItem('user-theme')).toBe('upv-light');
        expect(mobileSelect.value).toBe('upv-light');
        expect(document.querySelector('meta[name="theme-color"]').content).toBe('#f7f3ee');
    });

    test('creates and updates theme-color meta tag', () => {
        document.querySelector('meta[name="theme-color"]')?.remove();
        window.switchPrismTheme('tokyo-night');
        const meta = document.querySelector('meta[name="theme-color"]');
        expect(meta).not.toBeNull();
        expect(meta.content).toBe('#24283b');

        window.switchPrismTheme('solarized-light');
        expect(meta.content).toBe('#fdf6e3');
    });

    test('applies site theme even when prism-theme-link element is absent', () => {
        document.getElementById('prism-theme-link').remove();
        expect(() => window.switchPrismTheme('catppuccin-latte')).not.toThrow();
        expect(document.documentElement.getAttribute('data-theme')).toBe('catppuccin-latte');
        expect(localStorage.getItem('user-theme')).toBe('catppuccin-latte');
        expect(document.querySelector('meta[name="theme-color"]').content).toBe('#e6e9ef');
    });

    test('guards against throwing localStorage in restricted/private mode', () => {
        const securityError = new Error('SecurityError: storage denied');
        jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw securityError; });
        jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw securityError; });
        jest.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw securityError; });

        expect(() => loadScript()).not.toThrow();
        expect(() => window.switchPrismTheme('sofia-dark')).not.toThrow();
        expect(document.documentElement.getAttribute('data-theme')).toBe('sofia-dark');
        expect(document.querySelector('meta[name="theme-color"]').content).toBe('#1d1416');
        expect(document.getElementById('theme-select').value).toBe('sofia-dark');

        expect(() => window.switchPrismTheme('default')).not.toThrow();
        expect(document.documentElement.getAttribute('data-theme')).toBe('rens-courses-dark');
    });

    test('switching themes does not directly call Mermaid diagram entry points', () => {
        window.refreshInteractiveDiagrams = jest.fn();
        window.initInteractiveDiagrams = jest.fn();

        window.switchPrismTheme('gruvbox-light');

        expect(window.refreshInteractiveDiagrams).not.toHaveBeenCalled();
        expect(window.initInteractiveDiagrams).not.toHaveBeenCalled();
    });

    test('sets data-color-scheme on documentElement for both light and dark themes', () => {
        window.switchPrismTheme('catppuccin-mocha');
        expect(document.documentElement.getAttribute('data-color-scheme')).toBe('dark');

        window.switchPrismTheme('catppuccin-latte');
        expect(document.documentElement.getAttribute('data-color-scheme')).toBe('light');

        window.switchPrismTheme('nord');
        expect(document.documentElement.getAttribute('data-color-scheme')).toBe('dark');
    });
});

describe('theme.js registry fallback and prototype guards', () => {
    test('falls back to default registry when window.siteThemeRegistry contains only invalid entries', () => {
        window.siteThemeRegistry = [null, {}, { site: '' }];
        loadScript();

        expect(() => window.switchPrismTheme('nord')).not.toThrow();
        expect(document.documentElement.getAttribute('data-theme')).toBe('nord');
    });

    test('ignores Object.prototype properties on window.siteThemeColors', () => {
        window.siteThemeColors = {};
        loadScript();

        const resolved = window.switchPrismTheme('constructor');
        const meta = document.querySelector('meta[name="theme-color"]');
        expect(resolved).toBe('rens-courses-dark');
        expect(meta.content).toBe('#0d1117');
    });
});
