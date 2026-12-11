'use strict';

const fs = require('fs');
const path = require('path');

const cssPath = path.join(__dirname, '../../css/site.css');
const cssSource = fs.readFileSync(cssPath, 'utf8');

const EXPECTED_THEMES = [
    'rens-courses-dark',
    'rens-courses-light',
    'upv-light',
    'upv-dark',
    'github-light',
    'github-dark',
    'one-dark',
    'nord',
    'solarized-light',
    'solarized-dark',
    'catppuccin-latte',
    'catppuccin-mocha',
    'tokyo-night',
    'gruvbox-light',
    'gruvbox-dark',
    'sofia-light',
    'sofia-dark',
];

function stripComments(css) {
    return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function parseThemeBlocks(css) {
    const clean = stripComments(css);
    const themes = {};
    // Match top-level selector blocks (excluding nested @media blocks by parsing top-level rules).
    const ruleRegex = /([^{}@]+)\{([^{}]*)\}/g;
    let match;
    while ((match = ruleRegex.exec(clean)) !== null) {
        const selectorText = match[1].trim();
        const body = match[2];
        const attrMatches = [...selectorText.matchAll(/\[data-theme="([^"]+)"\]/g)];
        if (attrMatches.length === 0) continue;

        const vars = {};
        const varRegex = /(--[a-zA-Z0-9-]+)\s*:\s*([^;]+);/g;
        let vm;
        while ((vm = varRegex.exec(body)) !== null) {
            vars[vm[1].trim()] = vm[2].trim();
        }

        for (const am of attrMatches) {
            const themeName = am[1];
            themes[themeName] = { ...(themes[themeName] || {}), ...vars };
        }
    }
    return themes;
}

function hexToRgb(hex) {
    const clean = hex.trim().replace(/^#/, '');
    if (clean.length !== 6) {
        throw new Error(`Expected 6-digit hex color, got "${hex}"`);
    }
    return [
        parseInt(clean.slice(0, 2), 16) / 255,
        parseInt(clean.slice(2, 4), 16) / 255,
        parseInt(clean.slice(4, 6), 16) / 255,
    ];
}

function parseRgba(color) {
    const trimmed = color.trim();
    if (trimmed.startsWith('#')) {
        const [r, g, b] = hexToRgb(trimmed);
        return [r, g, b, 1];
    }
    const match = trimmed.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/);
    if (!match) {
        throw new Error(`Expected hex or rgb(a) color, got "${color}"`);
    }
    return [
        parseFloat(match[1]) / 255,
        parseFloat(match[2]) / 255,
        parseFloat(match[3]) / 255,
        match[4] !== undefined ? parseFloat(match[4]) : 1,
    ];
}

function compositeOver(fgColor, bgHex) {
    const [fr, fg, fb, a] = parseRgba(fgColor);
    const [br, bg, bb] = hexToRgb(bgHex);
    return [
        fr * a + br * (1 - a),
        fg * a + bg * (1 - a),
        fb * a + bb * (1 - a),
    ];
}

function relativeLuminanceFromRgb(rgb) {
    const [r, g, b] = rgb.map(c =>
        c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
    );
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function relativeLuminance(hex) {
    return relativeLuminanceFromRgb(hexToRgb(hex));
}

function contrastRatio(fg, bg) {
    const l1 = Array.isArray(fg) ? relativeLuminanceFromRgb(fg) : relativeLuminance(fg);
    const l2 = Array.isArray(bg) ? relativeLuminanceFromRgb(bg) : relativeLuminance(bg);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

describe('site.css WCAG AA contrast audit (all 17 themes)', () => {
    const themeMap = parseThemeBlocks(cssSource);

    test('defines all 17 expected [data-theme] blocks', () => {
        for (const name of EXPECTED_THEMES) {
            expect(themeMap[name]).toBeDefined();
        }
        expect(EXPECTED_THEMES).toHaveLength(17);
    });

    test('includes @media print light mode override', () => {
        expect(cssSource).toMatch(/@media\s+print[\s\S]*color-scheme:\s*light/);
    });

    test.each(EXPECTED_THEMES)('theme "%s" meets WCAG AA contrast thresholds', (themeName) => {
        const tokens = themeMap[themeName];
        expect(tokens).toBeDefined();

        const required = [
            '--bg-base',
            '--bg-surface',
            '--surface-hover',
            '--border-muted',
            '--text-main',
            '--text-dim',
            '--accent',
            '--accent-dim',
            '--accent-contrast',
        ];
        for (const key of required) {
            expect(tokens[key]).toBeDefined();
        }

        // Normal text >= 4.5:1 on --bg-base, --bg-surface, and --surface-hover
        expect(contrastRatio(tokens['--text-main'], tokens['--bg-base'])).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(tokens['--text-main'], tokens['--bg-surface'])).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(tokens['--text-main'], tokens['--surface-hover'])).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(tokens['--text-dim'], tokens['--bg-base'])).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(tokens['--text-dim'], tokens['--bg-surface'])).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(tokens['--text-dim'], tokens['--surface-hover'])).toBeGreaterThanOrEqual(4.5);

        // Accent links/code >= 4.5:1 on --bg-base, --bg-surface, and --surface-hover
        expect(contrastRatio(tokens['--accent'], tokens['--bg-base'])).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(tokens['--accent'], tokens['--bg-surface'])).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(tokens['--accent'], tokens['--surface-hover'])).toBeGreaterThanOrEqual(4.5);

        // Active chip/button foreground (--accent-contrast) >= 4.5:1 on --accent
        expect(contrastRatio(tokens['--accent-contrast'], tokens['--accent'])).toBeGreaterThanOrEqual(4.5);

        // UI borders >= 3.0:1 on both --bg-base and --bg-surface
        expect(contrastRatio(tokens['--border-muted'], tokens['--bg-base'])).toBeGreaterThanOrEqual(3.0);
        expect(contrastRatio(tokens['--border-muted'], tokens['--bg-surface'])).toBeGreaterThanOrEqual(3.0);
    });

    test.each(EXPECTED_THEMES)('theme "%s" --accent over composited --accent-dim meets WCAG AA (>= 4.5:1)', (themeName) => {
        const tokens = themeMap[themeName];
        const accentRgb = hexToRgb(tokens['--accent']);
        const dimOnBase = compositeOver(tokens['--accent-dim'], tokens['--bg-base']);
        const dimOnSurface = compositeOver(tokens['--accent-dim'], tokens['--bg-surface']);

        expect(contrastRatio(accentRgb, dimOnBase)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(accentRgb, dimOnSurface)).toBeGreaterThanOrEqual(4.5);
    });

    test('copied copy-button hover preserves pass background and forced-colors styles active chip counts', () => {
        expect(cssSource).toMatch(/\.copy-button\.copied,\s*\.copy-button\.copied:hover\s*\{[\s\S]*background-color:\s*var\(--pass-bg\);/);
        expect(cssSource).toMatch(/@media\s*\(forced-colors:\s*active\)[\s\S]*button\[aria-pressed="true"\]\s+\[data-chip-count\]\s*\{[\s\S]*color:\s*HighlightText;[\s\S]*border-color:\s*HighlightText;/);
    });

    test.each(EXPECTED_THEMES)('theme "%s" semantic calendar and copied button tokens meet WCAG AA', (themeName) => {
        const tokens = themeMap[themeName];
        expect(contrastRatio(tokens['--copy-success'], tokens['--pass-bg'])).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(tokens['--copy-success'], tokens['--code-bg'])).toBeGreaterThanOrEqual(3.0);
        expect(contrastRatio(tokens['--info'], tokens['--info-bg'])).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(tokens['--fail'], tokens['--fail-bg'])).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(tokens['--warn'], tokens['--warn-bg'])).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(tokens['--pass'], tokens['--pass-bg'])).toBeGreaterThanOrEqual(4.5);
    });

    test('@media print semantic calendar and copied button tokens meet WCAG AA', () => {
        const printMatch = cssSource.match(/@media\s+print\s*\{([\s\S]*?)\n\}/);
        expect(printMatch).not.toBeNull();
        const vars = {};
        const varRegex = /(--[a-zA-Z0-9-]+)\s*:\s*([^;]+);/g;
        let vm;
        while ((vm = varRegex.exec(printMatch[1])) !== null) {
            vars[vm[1].trim()] = vm[2].trim();
        }
        const accentDimOnSurface = compositeOver(vars['--accent-dim'], vars['--bg-surface']);
        expect(contrastRatio(vars['--accent'], accentDimOnSurface)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(vars['--copy-success'], vars['--pass-bg'])).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(vars['--copy-success'], vars['--code-bg'])).toBeGreaterThanOrEqual(3.0);
        expect(contrastRatio(vars['--info'], vars['--info-bg'])).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(vars['--fail'], vars['--fail-bg'])).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(vars['--warn'], vars['--warn-bg'])).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(vars['--pass'], vars['--pass-bg'])).toBeGreaterThanOrEqual(4.5);
    });
});
