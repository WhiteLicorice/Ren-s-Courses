'use strict';

const fs = require('fs');
const path = require('path');

const source = fs.readFileSync(path.join(__dirname, '../theme.js'), 'utf8');

const ALL_THEMES = [
    { site: 'rens-courses-dark',  label: "Ren's Courses Dark",  group: "Ren's Courses", scheme: 'dark',  color: '#0d1117' },
    { site: 'rens-courses-light', label: "Ren's Courses Light", group: "Ren's Courses", scheme: 'light', color: '#ffffff' },
    { site: 'upv-light',          label: 'UPV Light',           group: 'UP',            scheme: 'light', color: '#f7f3ee' },
    { site: 'upv-dark',           label: 'UPV Dark',            group: 'UP',            scheme: 'dark',  color: '#17110f' },
    { site: 'github-light',       label: 'GitHub Light',        group: 'GitHub',        scheme: 'light', color: '#ffffff' },
    { site: 'github-dark',        label: 'GitHub Dark',         group: 'GitHub',        scheme: 'dark',  color: '#0d1117' },
    { site: 'one-dark',           label: 'One Dark',            group: 'Community',     scheme: 'dark',  color: '#282c34' },
    { site: 'nord',               label: 'Nord',                group: 'Community',     scheme: 'dark',  color: '#2e3440' },
    { site: 'solarized-light',    label: 'Solarized Light',     group: 'Community',     scheme: 'light', color: '#fdf6e3' },
    { site: 'solarized-dark',     label: 'Solarized Dark',      group: 'Community',     scheme: 'dark',  color: '#002b36' },
    { site: 'catppuccin-latte',   label: 'Catppuccin Latte',    group: 'Community',     scheme: 'light', color: '#e6e9ef' },
    { site: 'catppuccin-mocha',   label: 'Catppuccin Mocha',    group: 'Community',     scheme: 'dark',  color: '#1e1e2e' },
    { site: 'tokyo-night',        label: 'Tokyo Night',         group: 'Community',     scheme: 'dark',  color: '#24283b' },
    { site: 'gruvbox-light',      label: 'Gruvbox Light',       group: 'Community',     scheme: 'light', color: '#f2e5bc' },
    { site: 'gruvbox-dark',       label: 'Gruvbox Dark',        group: 'Community',     scheme: 'dark',  color: '#282828' },
    { site: 'sofia-light',        label: 'Sofia Light',         group: 'Community',     scheme: 'light', color: '#fbf2ef' },
    { site: 'sofia-dark',         label: 'Sofia Dark',          group: 'Community',     scheme: 'dark',  color: '#1d1416' },
];

function loadScript() {
    // eslint-disable-next-line no-new-func
    new Function(source)();
}

function buildPaletteSwitcherMarkup(triggerId, menuId) {
    const groups = new Map();
    for (const t of ALL_THEMES) {
        if (!groups.has(t.group)) groups.set(t.group, []);
        groups.get(t.group).push(t);
    }

    let groupsHtml = '';
    for (const [groupName, themes] of groups.entries()) {
        const items = themes.map(t => {
            const isDefault = t.site === 'rens-courses-dark';
            return `<button type="button" role="menuitemradio" data-theme-option="${t.site}" data-theme-label="${t.label}" aria-checked="${isDefault ? 'true' : 'false'}" class="theme-switcher-option${isDefault ? ' is-active' : ''}">${t.label}</button>`;
        }).join('');
        groupsHtml += `<div role="group" aria-label="${groupName}" data-theme-group="${groupName}">${items}</div>`;
    }

    return `
        <div class="theme-switcher" data-theme-switcher>
            <button id="${triggerId}" type="button" data-theme-trigger aria-label="Color theme" aria-haspopup="true" aria-expanded="false" aria-controls="${menuId}" title="Color theme: Ren's Courses Dark">Palette</button>
            <div id="${menuId}" data-theme-menu role="menu" aria-label="Color themes" class="theme-switcher-menu hidden">
                <span data-theme-current-label>Ren's Courses Dark</span>
                <div class="theme-switcher-list">${groupsHtml}</div>
            </div>
        </div>
    `;
}

function buildSelectMarkup(id) {
    const options = ALL_THEMES.map(t => `<option value="${t.site}">${t.label}</option>`).join('');
    return `<select id="${id}" data-theme-select>${options}</select>`;
}

function buildDOM() {
    document.head.innerHTML = `<link id="prism-theme-link" rel="stylesheet" href="css/prism-dark.css" data-dark-href="css/prism-dark.css" data-light-href="css/prism-light.css">`;
    document.body.innerHTML = `
        <main id="outside-target">Outside</main>
        ${buildPaletteSwitcherMarkup('theme-switcher-btn', 'theme-switcher-menu')}
        ${buildPaletteSwitcherMarkup('theme-switcher-mobile-btn', 'theme-switcher-mobile-menu')}
    `;
}

afterEach(() => {
    jest.restoreAllMocks();
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-color-scheme');
    document.head.innerHTML = '';
    document.body.innerHTML = '';
    delete window.siteThemeRegistry;
    delete window.siteThemeRootDefault;
    delete window.siteThemeColors;
    delete window.switchPrismTheme;
    delete window.normalizeSiteTheme;
    delete window.initThemeSwitcher;
    delete window.closeThemeSwitchers;
    delete window.refreshInteractiveDiagrams;
    delete window.initInteractiveDiagrams;
});

describe('theme.js (17-theme Palette icon switcher)', () => {
    beforeEach(() => {
        buildDOM();
        loadScript();
    });

    test('defaults to rens-courses-dark when no theme is stored and syncs both switchers', () => {
        expect(document.documentElement.getAttribute('data-theme')).toBe('rens-courses-dark');

        const desktopBtn = document.getElementById('theme-switcher-btn');
        const mobileBtn = document.getElementById('theme-switcher-mobile-btn');
        expect(desktopBtn.getAttribute('title')).toBe("Color theme: Ren's Courses Dark");
        expect(mobileBtn.getAttribute('title')).toBe("Color theme: Ren's Courses Dark");

        const checkedDesktop = document.querySelectorAll('#theme-switcher-menu [aria-checked="true"]');
        const checkedMobile = document.querySelectorAll('#theme-switcher-mobile-menu [aria-checked="true"]');
        expect(checkedDesktop).toHaveLength(1);
        expect(checkedMobile).toHaveLength(1);
        expect(checkedDesktop[0].getAttribute('data-theme-option')).toBe('rens-courses-dark');
        expect(checkedMobile[0].getAttribute('data-theme-option')).toBe('rens-courses-dark');
    });

    test.each(ALL_THEMES)(
        'supports theme "$site" (Prism $scheme, theme-color $color, popover sync)',
        ({ site, label, scheme, color }) => {
            const events = [];
            const handler = (e) => events.push(e.detail);
            document.addEventListener('site:theme', handler);

            window.switchPrismTheme(site);

            expect(document.documentElement.getAttribute('data-theme')).toBe(site);
            expect(localStorage.getItem('user-theme')).toBe(site);
            expect(document.getElementById('prism-theme-link').href).toContain(`prism-${scheme}.css`);
            expect(document.querySelector('meta[name="theme-color"]').content).toBe(color);

            const desktopBtn = document.getElementById('theme-switcher-btn');
            const mobileBtn = document.getElementById('theme-switcher-mobile-btn');
            expect(desktopBtn.getAttribute('title')).toBe(`Color theme: ${label}`);
            expect(mobileBtn.getAttribute('title')).toBe(`Color theme: ${label}`);

            const activeDesktop = document.querySelector('#theme-switcher-menu [aria-checked="true"]');
            const activeMobile = document.querySelector('#theme-switcher-mobile-menu [aria-checked="true"]');
            expect(activeDesktop.getAttribute('data-theme-option')).toBe(site);
            expect(activeMobile.getAttribute('data-theme-option')).toBe(site);
            expect(activeDesktop.classList.contains('is-active')).toBe(true);
            expect(activeMobile.classList.contains('is-active')).toBe(true);

            expect(events).toHaveLength(1);
            expect(events[0]).toEqual({ theme: site, scheme, color });

            document.removeEventListener('site:theme', handler);
        }
    );

    test('clicking trigger toggles popover visibility and aria-expanded', () => {
        const trigger = document.getElementById('theme-switcher-btn');
        const menu = document.getElementById('theme-switcher-menu');

        expect(menu.classList.contains('hidden')).toBe(true);
        expect(trigger.getAttribute('aria-expanded')).toBe('false');

        trigger.click();
        expect(menu.classList.contains('hidden')).toBe(false);
        expect(trigger.getAttribute('aria-expanded')).toBe('true');

        trigger.click();
        expect(menu.classList.contains('hidden')).toBe(true);
        expect(trigger.getAttribute('aria-expanded')).toBe('false');
    });

    test('clicking an option applies theme, closes popover, returns focus, and syncs mobile switcher', () => {
        const trigger = document.getElementById('theme-switcher-btn');
        const menu = document.getElementById('theme-switcher-menu');
        const mobileBtn = document.getElementById('theme-switcher-mobile-btn');

        trigger.click();
        const option = menu.querySelector('[data-theme-option="upv-light"]');
        option.click();

        expect(document.documentElement.getAttribute('data-theme')).toBe('upv-light');
        expect(localStorage.getItem('user-theme')).toBe('upv-light');
        expect(document.querySelector('meta[name="theme-color"]').content).toBe('#f7f3ee');
        expect(menu.classList.contains('hidden')).toBe(true);
        expect(trigger.getAttribute('aria-expanded')).toBe('false');
        expect(document.activeElement).toBe(trigger);
        expect(trigger.getAttribute('title')).toBe('Color theme: UPV Light');
        expect(mobileBtn.getAttribute('title')).toBe('Color theme: UPV Light');
        expect(document.querySelector('#theme-switcher-mobile-menu [data-theme-option="upv-light"]').getAttribute('aria-checked')).toBe('true');
    });

    test('Escape closes open popover and returns focus to trigger', () => {
        const trigger = document.getElementById('theme-switcher-btn');
        const menu = document.getElementById('theme-switcher-menu');

        trigger.click();
        expect(menu.classList.contains('hidden')).toBe(false);

        const nordOption = menu.querySelector('[data-theme-option="nord"]');
        nordOption.focus();
        nordOption.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

        expect(menu.classList.contains('hidden')).toBe(true);
        expect(trigger.getAttribute('aria-expanded')).toBe('false');
        expect(document.activeElement).toBe(trigger);
    });

    test('clicking outside closes open popover', () => {
        const trigger = document.getElementById('theme-switcher-btn');
        const menu = document.getElementById('theme-switcher-menu');

        trigger.click();
        expect(menu.classList.contains('hidden')).toBe(false);

        document.getElementById('outside-target').click();

        expect(menu.classList.contains('hidden')).toBe(true);
        expect(trigger.getAttribute('aria-expanded')).toBe('false');
    });

    test('ArrowDown, ArrowUp, Home, and End navigate options inside open popover', () => {
        const trigger = document.getElementById('theme-switcher-btn');
        const menu = document.getElementById('theme-switcher-menu');
        const options = Array.from(menu.querySelectorAll('[data-theme-option]'));

        trigger.click();
        options[0].focus();

        options[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        expect(document.activeElement).toBe(options[1]);

        options[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
        expect(document.activeElement).toBe(options[0]);

        options[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
        expect(document.activeElement).toBe(options[options.length - 1]);

        options[options.length - 1].dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
        expect(document.activeElement).toBe(options[0]);
    });

    test('opening one switcher closes any other open switcher', () => {
        const desktopBtn = document.getElementById('theme-switcher-btn');
        const desktopMenu = document.getElementById('theme-switcher-menu');
        const mobileBtn = document.getElementById('theme-switcher-mobile-btn');
        const mobileMenu = document.getElementById('theme-switcher-mobile-menu');

        desktopBtn.click();
        expect(desktopMenu.classList.contains('hidden')).toBe(false);

        mobileBtn.click();
        expect(mobileMenu.classList.contains('hidden')).toBe(false);
        expect(desktopMenu.classList.contains('hidden')).toBe(true);
        expect(desktopBtn.getAttribute('aria-expanded')).toBe('false');
    });

    test('window.closeThemeSwitchers closes all open popovers', () => {
        const trigger = document.getElementById('theme-switcher-btn');
        const menu = document.getElementById('theme-switcher-menu');

        trigger.click();
        expect(menu.classList.contains('hidden')).toBe(false);

        window.closeThemeSwitchers();
        expect(menu.classList.contains('hidden')).toBe(true);
        expect(trigger.getAttribute('aria-expanded')).toBe('false');
    });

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
        expect(document.querySelector('#theme-switcher-menu [aria-checked="true"]').getAttribute('data-theme-option')).toBe('rens-courses-light');
    });

    test('migrates legacy "dark" stored in localStorage on script load', () => {
        document.documentElement.removeAttribute('data-theme');
        localStorage.setItem('user-theme', 'dark');
        buildDOM();
        loadScript();

        expect(document.documentElement.getAttribute('data-theme')).toBe('rens-courses-dark');
        expect(localStorage.getItem('user-theme')).toBe('rens-courses-dark');
        expect(document.querySelector('#theme-switcher-menu [aria-checked="true"]').getAttribute('data-theme-option')).toBe('rens-courses-dark');
    });

    test('"default" resets to rens-courses-dark and clears localStorage', () => {
        window.switchPrismTheme('nord');
        expect(localStorage.getItem('user-theme')).toBe('nord');

        window.switchPrismTheme('default');
        expect(document.documentElement.getAttribute('data-theme')).toBe('rens-courses-dark');
        expect(localStorage.getItem('user-theme')).toBeNull();
        expect(document.querySelector('#theme-switcher-menu [aria-checked="true"]').getAttribute('data-theme-option')).toBe('rens-courses-dark');
    });

    test('unknown theme name falls back to rens-courses-dark', () => {
        window.switchPrismTheme('nonexistent-theme');
        expect(document.documentElement.getAttribute('data-theme')).toBe('rens-courses-dark');
        expect(localStorage.getItem('user-theme')).toBe('rens-courses-dark');
    });

    test('preserves backward compatibility for legacy select[data-theme-select]', () => {
        document.body.insertAdjacentHTML('beforeend', buildSelectMarkup('legacy-theme-select'));
        window.initThemeSwitcher();

        const legacySelect = document.getElementById('legacy-theme-select');
        legacySelect.value = 'nord';
        legacySelect.dispatchEvent(new Event('change', { bubbles: true }));

        expect(document.documentElement.getAttribute('data-theme')).toBe('nord');
        expect(document.querySelector('#theme-switcher-menu [aria-checked="true"]').getAttribute('data-theme-option')).toBe('nord');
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
        expect(document.querySelector('#theme-switcher-menu [aria-checked="true"]').getAttribute('data-theme-option')).toBe('sofia-dark');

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
