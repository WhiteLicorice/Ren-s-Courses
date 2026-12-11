// wwwroot/js/theme.js

/**
 * MULTI-THEME SWITCHER & PRISM / THEME-COLOR / SELECT SYNC
 * Registry-driven: window.siteThemeRegistry is rendered by App.razor from
 * Models/SiteThemeRegistry. Falls back to the full 17-theme registry when
 * absent (e.g. Jest unit tests).
 */
(function () {
    const DEFAULT_THEME = 'rens-courses-dark';
    const STORAGE_KEY = 'user-theme';
    const LEGACY_THEME_MAP = {
        dark: 'rens-courses-dark',
        light: 'rens-courses-light',
    };

    const FALLBACK_REGISTRY = [
        { site: 'rens-courses-dark',  label: "Ren's Courses Dark",  group: "Ren's Courses", scheme: 'dark',  mermaid: 'dark',    color: '#0d1117', shadowFlood: '#FFFFFF' },
        { site: 'rens-courses-light', label: "Ren's Courses Light", group: "Ren's Courses", scheme: 'light', mermaid: 'default', color: '#ffffff', shadowFlood: '#000000' },
        { site: 'upv-light',          label: 'UPV Light',           group: 'UP',            scheme: 'light', mermaid: 'default', color: '#f7f3ee', shadowFlood: '#000000' },
        { site: 'upv-dark',           label: 'UPV Dark',            group: 'UP',            scheme: 'dark',  mermaid: 'dark',    color: '#17110f', shadowFlood: '#FFFFFF' },
        { site: 'github-light',       label: 'GitHub Light',        group: 'GitHub',        scheme: 'light', mermaid: 'default', color: '#ffffff', shadowFlood: '#000000' },
        { site: 'github-dark',        label: 'GitHub Dark',         group: 'GitHub',        scheme: 'dark',  mermaid: 'dark',    color: '#0d1117', shadowFlood: '#FFFFFF' },
        { site: 'one-dark',           label: 'One Dark',            group: 'Community',     scheme: 'dark',  mermaid: 'dark',    color: '#282c34', shadowFlood: '#FFFFFF' },
        { site: 'nord',               label: 'Nord',                group: 'Community',     scheme: 'dark',  mermaid: 'dark',    color: '#2e3440', shadowFlood: '#FFFFFF' },
        { site: 'solarized-light',    label: 'Solarized Light',     group: 'Community',     scheme: 'light', mermaid: 'default', color: '#fdf6e3', shadowFlood: '#000000' },
        { site: 'solarized-dark',     label: 'Solarized Dark',      group: 'Community',     scheme: 'dark',  mermaid: 'dark',    color: '#002b36', shadowFlood: '#FFFFFF' },
        { site: 'catppuccin-latte',   label: 'Catppuccin Latte',    group: 'Community',     scheme: 'light', mermaid: 'default', color: '#e6e9ef', shadowFlood: '#000000' },
        { site: 'catppuccin-mocha',   label: 'Catppuccin Mocha',    group: 'Community',     scheme: 'dark',  mermaid: 'dark',    color: '#1e1e2e', shadowFlood: '#FFFFFF' },
        { site: 'tokyo-night',        label: 'Tokyo Night',         group: 'Community',     scheme: 'dark',  mermaid: 'dark',    color: '#24283b', shadowFlood: '#FFFFFF' },
        { site: 'gruvbox-light',      label: 'Gruvbox Light',       group: 'Community',     scheme: 'light', mermaid: 'default', color: '#f2e5bc', shadowFlood: '#000000' },
        { site: 'gruvbox-dark',       label: 'Gruvbox Dark',        group: 'Community',     scheme: 'dark',  mermaid: 'dark',    color: '#282828', shadowFlood: '#FFFFFF' },
        { site: 'sofia-light',        label: 'Sofia Light',         group: 'Community',     scheme: 'light', mermaid: 'default', color: '#fbf2ef', shadowFlood: '#000000' },
        { site: 'sofia-dark',         label: 'Sofia Dark',          group: 'Community',     scheme: 'dark',  mermaid: 'dark',    color: '#1d1416', shadowFlood: '#FFFFFF' },
    ];

    function getRegistryEntries() {
        if (Array.isArray(window.siteThemeRegistry) && window.siteThemeRegistry.length > 0) {
            const filtered = window.siteThemeRegistry.filter(entry => entry && typeof entry.site === 'string' && entry.site.length > 0);
            if (filtered.length > 0) return filtered;
        }
        return FALLBACK_REGISTRY;
    }

    function getRootDefault(entries) {
        if (typeof window.siteThemeRootDefault === 'string') {
            const found = entries.find(e => e.site === window.siteThemeRootDefault);
            if (found) return found.site;
        }
        const preferred = entries.find(e => e.site === DEFAULT_THEME);
        return preferred ? preferred.site : entries[0].site;
    }

    function safeGetStorage(key) {
        try {
            return localStorage.getItem(key);
        } catch {
            return null;
        }
    }

    function safeSetStorage(key, value) {
        try {
            localStorage.setItem(key, value);
        } catch {
            // Storage unavailable (private/restricted mode): ignore gracefully.
        }
    }

    function safeRemoveStorage(key) {
        try {
            localStorage.removeItem(key);
        } catch {
            // Storage unavailable: ignore gracefully.
        }
    }

    function normalizeThemeName(theme, entries) {
        const rootDefault = getRootDefault(entries);
        if (!theme || theme === 'default') return rootDefault;

        const migrated = Object.prototype.hasOwnProperty.call(LEGACY_THEME_MAP, theme)
            ? LEGACY_THEME_MAP[theme]
            : theme;

        if (entries.some(e => e.site === migrated)) return migrated;
        if (entries.some(e => e.site === theme)) return theme;
        return rootDefault;
    }

    function resolveScheme(entry, mode) {
        if (entry && (entry.scheme === 'light' || entry.scheme === 'dark')) {
            return entry.scheme;
        }
        if (entry && entry.mermaid === 'default') return 'light';
        if (typeof mode === 'string' && mode.endsWith('-light')) return 'light';
        return mode === 'light' ? 'light' : 'dark';
    }

    function updateThemeColorMeta(mode, entry) {
        let meta = document.querySelector('meta[name="theme-color"]');
        if (!meta) {
            meta = document.createElement('meta');
            meta.name = 'theme-color';
            document.head.appendChild(meta);
        }
        const registryColors = window.siteThemeColors ?? {};
        const color = (Object.prototype.hasOwnProperty.call(registryColors, mode) ? registryColors[mode] : undefined)
            ?? (entry && entry.color)
            ?? (resolveScheme(entry, mode) === 'light' ? '#ffffff' : '#0d1117');
        meta.content = color;
        return color;
    }

    function syncThemeSelects(mode) {
        const selects = document.querySelectorAll('select[data-theme-select], #theme-select');
        selects.forEach(select => {
            if (select.value !== mode) {
                select.value = mode;
            }
        });
    }

    function dispatchThemeEvent(mode, scheme, color) {
        try {
            const event = new CustomEvent('site:theme', {
                detail: { theme: mode, scheme, color },
            });
            document.dispatchEvent(event);
            window.dispatchEvent(new CustomEvent('site:theme', {
                detail: { theme: mode, scheme, color },
            }));
        } catch {
            // CustomEvent unsupported or blocked: non-fatal.
        }
    }

    function bindThemeSelects() {
        const entries = getRegistryEntries();
        const current = normalizeThemeName(
            document.documentElement.getAttribute('data-theme') || safeGetStorage(STORAGE_KEY),
            entries
        );
        const selects = document.querySelectorAll('select[data-theme-select], #theme-select');
        selects.forEach(select => {
            if (select.value !== current) {
                select.value = current;
            }
            if (select.dataset.themeBound === 'true') return;
            select.dataset.themeBound = 'true';
            select.addEventListener('change', (event) => {
                window.switchPrismTheme(event.target.value);
            });
        });
    }

    window.normalizeSiteTheme = (theme) => normalizeThemeName(theme, getRegistryEntries());

    window.switchPrismTheme = (theme) => {
        const entries = getRegistryEntries();
        const targetMode = normalizeThemeName(theme, entries);
        const entry = entries.find(e => e.site === targetMode) ?? entries[0];
        const scheme = resolveScheme(entry, targetMode);

        // 1. Swap Prism stylesheet when link exists (missing link must never block theme).
        const link = document.getElementById('prism-theme-link');
        if (link) {
            const newHref = link.getAttribute(`data-${targetMode}-href`)
                || link.getAttribute(`data-${scheme}-href`)
                || `css/prism-${scheme}.css`
                || link.getAttribute('href');
            if (newHref) link.href = newHref;
        }

        // 2. Update DOM data-theme (diagrams repaint via CSS variables).
        document.documentElement.setAttribute('data-theme', targetMode);
        document.documentElement.setAttribute('data-color-scheme', scheme);

        // 3. Persist resolved mode safely ('default' clears storage).
        if (theme === 'default') {
            safeRemoveStorage(STORAGE_KEY);
        } else {
            safeSetStorage(STORAGE_KEY, targetMode);
        }

        // 4. Update browser chrome theme-color meta tag.
        const color = updateThemeColorMeta(targetMode, entry);

        // 5. Keep all grouped <select> switchers in sync.
        syncThemeSelects(targetMode);

        // 6. Notify listeners (e.g. interactive diagrams / custom widgets).
        dispatchThemeEvent(targetMode, scheme, color);

        return targetMode;
    };

    window.initThemeSwitcher = bindThemeSelects;

    // Migrate legacy stored value if boot script didn't run (e.g. direct script load).
    const entries = getRegistryEntries();
    const stored = safeGetStorage(STORAGE_KEY);
    if (stored && Object.prototype.hasOwnProperty.call(LEGACY_THEME_MAP, stored)) {
        const migrated = LEGACY_THEME_MAP[stored];
        safeSetStorage(STORAGE_KEY, migrated);
        if (!document.documentElement.getAttribute('data-theme') || document.documentElement.getAttribute('data-theme') === stored) {
            document.documentElement.setAttribute('data-theme', migrated);
        }
    } else if (!document.documentElement.getAttribute('data-theme')) {
        const initial = normalizeThemeName(stored, entries);
        document.documentElement.setAttribute('data-theme', initial);
    }
    const resolvedInitial = normalizeThemeName(document.documentElement.getAttribute('data-theme'), entries);
    const initialEntry = entries.find(e => e.site === resolvedInitial) ?? entries[0];
    document.documentElement.setAttribute('data-color-scheme', resolveScheme(initialEntry, resolvedInitial));

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bindThemeSelects);
    } else {
        bindThemeSelects();
    }
})();
