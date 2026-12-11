'use strict';

const fs = require('fs');
const path = require('path');

const siteSource = fs.readFileSync(path.join(__dirname, '../site.js'), 'utf8');
const bannerScriptPath = path.join(__dirname, '../keepandroidopen-banner.js');
const bannerSource = fs.readFileSync(bannerScriptPath, 'utf8');

function setOnlineState(online) {
    Object.defineProperty(navigator, 'onLine', {
        configurable: true,
        get: () => online,
    });
}

function triggerPageLoad() {
    document.dispatchEvent(new Event('DOMContentLoaded'));
    window.dispatchEvent(new Event('load'));
    jest.runOnlyPendingTimers();
}

beforeAll(() => {
    // eslint-disable-next-line no-new-func
    new Function(siteSource)();
});

beforeEach(() => {
    jest.useFakeTimers();
    document.documentElement.lang = 'en';
    document.documentElement.dataset.environment = 'Development';
    document.head.innerHTML = '<base href="/" />';
    document.body.innerHTML = '<div id="header"></div>';
    setOnlineState(true);
});

afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
    Object.defineProperty(document, 'currentScript', {
        configurable: true,
        value: null,
    });
});

describe('keepandroidopen self-hosted banner loading in site.js', () => {
    test('site.js never references keepandroidopen.org', () => {
        expect(siteSource).not.toMatch(/https?:\/\/keepandroidopen\.org/i);
        expect(fs.existsSync(bannerScriptPath)).toBe(true);
    });

    test('injects the local self-hosted banner script on page load instead of a third-party URL', () => {
        triggerPageLoad();

        const scripts = Array.from(document.querySelectorAll('script[data-android-banner]'));
        expect(scripts).toHaveLength(1);

        const script = scripts[0];
        const resolved = new URL(script.src);
        expect(script.async).toBe(true);
        expect(resolved.origin).toBe(window.location.origin);
        expect(resolved.hostname).not.toBe('keepandroidopen.org');
        expect(resolved.pathname).toBe('/js/keepandroidopen-banner.js');
        expect(resolved.searchParams.get('id')).toBe('header');
        expect(resolved.searchParams.get('hidebutton')).toBe('off');
    });

    test('resolves the self-hosted banner script relative to document.baseURI', () => {
        document.head.innerHTML = '<base href="/courses/" />';

        triggerPageLoad();

        const script = document.querySelector('script[data-android-banner]');
        expect(script).not.toBeNull();
        const resolved = new URL(script.src);
        expect(resolved.origin).toBe(window.location.origin);
        expect(resolved.pathname).toBe('/courses/js/keepandroidopen-banner.js');
        expect(resolved.search).toBe('?id=header&hidebutton=off');
    });

    test('does not inject duplicate banner scripts when one is already present', () => {
        triggerPageLoad();
        triggerPageLoad();

        expect(document.querySelectorAll('script[data-android-banner]')).toHaveLength(1);
    });

    test('skips banner script injection when offline', () => {
        setOnlineState(false);

        triggerPageLoad();

        expect(document.querySelector('script[data-android-banner]')).toBeNull();
    });
});

describe('self-hosted keepandroidopen-banner.js behavior', () => {
    test('contains no external script injection or network fetch primitives', () => {
        expect(bannerSource).not.toMatch(/\b(fetch|XMLHttpRequest|importScripts|WebSocket|EventSource|sendBeacon)\b/);
        expect(bannerSource).not.toMatch(/createElement\s*\(\s*['"]script['"]\s*\)/i);
    });

    test('renders the countdown banner into #header without a close button when hidebutton=off', () => {
        triggerPageLoad();

        const injectedScript = document.querySelector('script[data-android-banner]');
        expect(injectedScript).not.toBeNull();

        Object.defineProperty(document, 'currentScript', {
            configurable: true,
            value: injectedScript,
        });

        // eslint-disable-next-line no-new-func
        new Function(bannerSource)();

        const header = document.getElementById('header');
        const banner = header.querySelector('.kao-banner');
        expect(banner).not.toBeNull();
        expect(banner.querySelector('.kao-banner-close')).toBeNull();

        const link = banner.querySelector('a');
        expect(link).not.toBeNull();
        expect(link.href).toBe('https://keepandroidopen.org/');
        expect(link.rel).toBe('noopener');
        expect(link.textContent).toContain('Android');

        const countdown = banner.querySelector('span');
        expect(countdown).not.toBeNull();
        expect(countdown.textContent.trim().length).toBeGreaterThan(0);

        // Executing the banner script must not inject any additional <script> tags.
        expect(document.querySelectorAll('script')).toHaveLength(1);
    });
});
