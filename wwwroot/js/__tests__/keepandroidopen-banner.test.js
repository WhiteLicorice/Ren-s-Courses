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

describe('keepandroidopen-banner.js hardening', () => {
    function runBannerWithSrc(src) {
        const script = document.createElement('script');
        script.src = src;
        Object.defineProperty(document, 'currentScript', {
            configurable: true,
            value: script,
        });
        // eslint-disable-next-line no-new-func
        new Function(bannerSource)();
    }

    test('sets closeBtn.type to "button" when close button is shown', () => {
        runBannerWithSrc('https://example.test/js/keepandroidopen-banner.js?id=header&hidebutton=on');

        const closeBtn = document.querySelector('#header .kao-banner-close');
        expect(closeBtn).not.toBeNull();
        expect(closeBtn.getAttribute('type')).toBe('button');
    });

    test.each([
        'javascript:alert(1)',
        'JAVASCRIPT:alert(1)',
        'data:text/html,<script>alert(1)</script>',
        'not-a-valid-url',
    ])('rejects non-http(s) params.link (%s) and falls back to default link', maliciousLink => {
        runBannerWithSrc(
            `https://example.test/js/keepandroidopen-banner.js?id=header&hidebutton=off&link=${encodeURIComponent(maliciousLink)}`
        );

        const link = document.querySelector('#header .kao-banner a');
        expect(link).not.toBeNull();
        expect(link.href).toBe('https://keepandroidopen.org/');
    });

    test('allows valid https params.link', () => {
        runBannerWithSrc(
            'https://example.test/js/keepandroidopen-banner.js?id=header&hidebutton=off&link=https%3A%2F%2Fexample.org%2Finfo'
        );

        const link = document.querySelector('#header .kao-banner a');
        expect(link).not.toBeNull();
        expect(link.href).toBe('https://example.org/info');
    });

    test('clamps countdown distance to 0 so negative values never flash past target date', () => {
        jest.setSystemTime(new Date('2027-01-02T00:00:00Z'));

        runBannerWithSrc('https://example.test/js/keepandroidopen-banner.js?id=header&hidebutton=off');

        const countdown = document.querySelector('#header .kao-banner span');
        expect(countdown).not.toBeNull();
        expect(countdown.textContent).not.toContain('-');
        expect(countdown.textContent).toMatch(/0/);
    });

    test('ignores Object.prototype keys in lang query param and falls back to English', () => {
        runBannerWithSrc('https://example.test/js/keepandroidopen-banner.js?id=header&hidebutton=off&lang=constructor');

        const link = document.querySelector('#header .kao-banner a');
        expect(link).not.toBeNull();
        expect(link.textContent).toBe('Android will become a locked-down platform in');
    });

    test('clears the countdown interval when the close button is clicked', () => {
        const clearIntervalSpy = jest.spyOn(global, 'clearInterval');
        runBannerWithSrc('https://example.test/js/keepandroidopen-banner.js?id=header&hidebutton=on');

        const closeBtn = document.querySelector('#header .kao-banner-close');
        expect(closeBtn).not.toBeNull();
        closeBtn.click();

        expect(clearIntervalSpy).toHaveBeenCalled();
        clearIntervalSpy.mockRestore();
    });

    test('skips injecting a style tag when previously dismissed in localStorage', () => {
        localStorage.setItem('kao-banner-dismissed', String(Date.now()));
        const stylesBefore = document.head.querySelectorAll('style').length;

        runBannerWithSrc('https://example.test/js/keepandroidopen-banner.js?id=header&hidebutton=on');

        expect(document.head.querySelectorAll('style').length).toBe(stylesBefore);
        expect(document.querySelector('#header .kao-banner')).toBeNull();
        localStorage.removeItem('kao-banner-dismissed');
    });
});
