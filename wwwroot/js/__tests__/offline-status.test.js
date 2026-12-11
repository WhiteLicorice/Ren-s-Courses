'use strict';

const fs = require('fs');
const path = require('path');

const siteSource = fs.readFileSync(path.join(__dirname, '../site.js'), 'utf8');
const tooltipSource = fs.readFileSync(path.join(__dirname, '../offline-tooltip.js'), 'utf8');
const navMenuSource = fs.readFileSync(
    path.join(__dirname, '../../../Components/Layout/NavMenu.razor'),
    'utf8'
);
const siteCssSource = fs.readFileSync(
    path.join(__dirname, '../../css/site.css'),
    'utf8'
);

let tooltipController = null;

function loadScripts() {
    // eslint-disable-next-line no-new-func
    new Function(siteSource)();
    // eslint-disable-next-line no-new-func
    new Function(tooltipSource)();
}

beforeEach(() => {
    document.body.innerHTML = `
        <header id="main-navbar">
            <div class="relative inline-flex items-center" data-offline-status-wrapper>
                <button id="offline-status-badge" type="button" data-offline-state="updating"
                    class="offline-status-control"
                    aria-label="Offline status: updating" aria-describedby="offline-status-tooltip"
                    aria-controls="offline-status-tooltip" aria-expanded="false"
                    aria-busy="true">
                    <span data-offline-icon aria-hidden="true"></span>
                </button>
                <span id="offline-status-tooltip" data-offline-tooltip class="offline-status-tooltip" role="tooltip"></span>
            </div>
            <button id="outside-target" type="button">Outside</button>
        </header>
        <div data-offline-live-region class="sr-only" aria-live="polite" aria-atomic="true"></div>`;
    loadScripts();
});

afterEach(() => {
    if (tooltipController && typeof tooltipController.destroy === 'function') {
        tooltipController.destroy();
        tooltipController = null;
    }
});

test.each(['ready', 'updating', 'error'])('renders the %s offline state on the persistent badge', state => {
    window.updateOfflineStatus({ state, buildId: 'a'.repeat(64), errorCode: null, detail: null });

    const badge = document.querySelector('#offline-status-badge');
    expect(badge.dataset.offlineState).toBe(state);
    expect(badge.querySelector('[data-offline-icon] svg')).not.toBeNull();
    expect(document.querySelector('#offline-status-tooltip').textContent.toLowerCase()).toContain('offline');
    expect(badge.getAttribute('title')).toBeNull();
});

test('uses a concise accessible name on the button and the full blurb on the sibling tooltip', () => {
    const expectedBlurb = 'Offline mode is ready. This site and its course files are saved for use without internet.';

    window.updateOfflineStatus({ state: 'ready', buildId: 'a'.repeat(64), errorCode: null, detail: null });

    const badge = document.querySelector('#offline-status-badge');
    const tooltip = document.querySelector('#offline-status-tooltip');
    expect(badge.contains(tooltip)).toBe(false);
    expect(badge.getAttribute('aria-label')).toBe('Offline status: ready');
    expect(tooltip.textContent).toBe(expectedBlurb);
    expect(badge.getAttribute('aria-describedby')).toBe('offline-status-tooltip');
});

test('keeps diagnostics in data attributes and does not add them to the one-sentence blurb', () => {
    window.updateOfflineStatus({
        state: 'error',
        buildId: 'a'.repeat(64),
        errorCode: 'missing-resource',
        detail: 'Missing required PDF'
    });

    const badge = document.querySelector('#offline-status-badge');
    expect(badge.getAttribute('data-offline-error-code')).toBe('missing-resource');
    expect(document.querySelector('#offline-status-tooltip').textContent).toBe(
        'Offline update failed. Select this button to retry saving course files.'
    );
    expect(badge.getAttribute('aria-label')).not.toContain('Missing required PDF');
});

test('uses non-actionable copy when service workers are unsupported', () => {
    const expected = 'Offline mode is unavailable in this browser. Use a current browser to save files offline.';

    window.updateOfflineStatus({
        state: 'error',
        buildId: null,
        errorCode: 'unsupported',
        detail: 'Offline mode is unavailable',
    });

    const badge = document.querySelector('#offline-status-badge');
    expect(document.querySelector('#offline-status-tooltip').textContent).toBe(expected);
    expect(badge.getAttribute('aria-label')).toBe('Offline status: unavailable');
    expect(badge.getAttribute('aria-busy')).toBe('false');
    expect(badge.hasAttribute('aria-disabled')).toBe(false);
});

test('does not duplicate state announcements', () => {
    const status = { state: 'ready', buildId: 'a'.repeat(64), errorCode: null, detail: null };
    window.updateOfflineStatus(status);
    const liveRegion = document.querySelector('[data-offline-live-region]');
    const firstAnnouncement = liveRegion.textContent;

    window.updateOfflineStatus(status);

    expect(liveRegion.textContent).toBe(firstAnnouncement);
});

describe('NavMenu offline tooltip markup (B-040 / B-009)', () => {
    test('NavMenu.razor emits data-offline-tooltip, disclosure ARIA attributes, and offline-tooltip.js without inline <style>, while site.css enforces >=44px target CSS', () => {
        expect(navMenuSource).toMatch(/id="offline-status-tooltip"[^>]*data-offline-tooltip[^>]*role="tooltip"/);
        expect(navMenuSource).toMatch(/id="offline-status-badge"[^>]*type="button"/);
        expect(navMenuSource).toMatch(/<\/button>\s*<span id="offline-status-tooltip"/);
        expect(siteCssSource).toContain('#offline-status-badge[aria-expanded="true"] + .offline-status-tooltip');
        expect(navMenuSource).toMatch(/id="offline-status-badge"[^>]*class="[^"]*\boffline-status-control\b[^"]*"/);
        expect(navMenuSource).toContain('aria-controls="offline-status-tooltip"');
        expect(navMenuSource).toContain('aria-expanded="false"');
        expect(navMenuSource).toContain('js/offline-tooltip.js');
        expect(navMenuSource).not.toMatch(/<style[\s>]/i);

        const controlRuleMatch = siteCssSource.match(/\.offline-status-control\s*\{[^}]*\}/);
        expect(controlRuleMatch).not.toBeNull();
        expect(controlRuleMatch[0]).toContain('min-width: 2.75rem');
        expect(controlRuleMatch[0]).toContain('min-height: 2.75rem');
    });
});

describe('offline tooltip touch/click disclosure (B-009)', () => {
    test('toggles tooltip open and closed on click/tap, even while aria-busy is true', () => {
        const badge = document.querySelector('#offline-status-badge');
        expect(badge.getAttribute('aria-expanded')).toBe('false');
        expect(badge.hasAttribute('data-tooltip-open')).toBe(false);

        badge.click();
        expect(badge.getAttribute('aria-expanded')).toBe('true');
        expect(badge.getAttribute('data-tooltip-open')).toBe('true');
        expect(badge.hasAttribute('data-tooltip-dismissed')).toBe(false);

        badge.click();
        expect(badge.getAttribute('aria-expanded')).toBe('false');
        expect(badge.hasAttribute('data-tooltip-open')).toBe(false);
        expect(badge.getAttribute('data-tooltip-dismissed')).toBe('true');
    });

    test('keeps tooltip open and syncs visible text and aria-label across status updates', () => {
        const badge = document.querySelector('#offline-status-badge');
        const tooltip = document.querySelector('#offline-status-tooltip');

        badge.click();
        expect(badge.getAttribute('aria-expanded')).toBe('true');

        window.updateOfflineStatus({ state: 'ready', buildId: 'b'.repeat(64), errorCode: null, detail: null });

        expect(badge.getAttribute('aria-expanded')).toBe('true');
        expect(badge.getAttribute('data-tooltip-open')).toBe('true');
        expect(badge.getAttribute('aria-label')).toBe('Offline status: ready');
        expect(tooltip.textContent).toContain('Offline mode is ready');
    });

    test('handles null or undefined status safely in updateOfflineStatus', () => {
        const badge = document.querySelector('#offline-status-badge');
        expect(() => window.updateOfflineStatus(null)).not.toThrow();
        expect(badge.dataset.offlineState).toBe('error');
        expect(badge.getAttribute('aria-label')).toBe('Offline status: update failed');

        expect(() => window.updateOfflineStatus(undefined)).not.toThrow();
        expect(badge.dataset.offlineState).toBe('error');
    });

    test('dismisses an open tooltip on Escape key and ignores non-Escape keys', () => {
        const badge = document.querySelector('#offline-status-badge');
        badge.click();
        expect(badge.getAttribute('aria-expanded')).toBe('true');

        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
        expect(badge.getAttribute('aria-expanded')).toBe('true');
        expect(badge.getAttribute('data-tooltip-open')).toBe('true');

        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        expect(badge.getAttribute('aria-expanded')).toBe('false');
        expect(badge.hasAttribute('data-tooltip-open')).toBe(false);
        expect(badge.getAttribute('data-tooltip-dismissed')).toBe('true');
    });

    test('dismisses an open tooltip when clicking outside the badge', () => {
        const badge = document.querySelector('#offline-status-badge');
        const outside = document.querySelector('#outside-target');

        badge.click();
        expect(badge.getAttribute('aria-expanded')).toBe('true');

        outside.click();
        expect(badge.getAttribute('aria-expanded')).toBe('false');
        expect(badge.hasAttribute('data-tooltip-open')).toBe(false);
    });

    test('clears hover suppression on pointerleave and blur', () => {
        const badge = document.querySelector('#offline-status-badge');
        badge.click();
        badge.click();
        expect(badge.getAttribute('data-tooltip-dismissed')).toBe('true');

        badge.dispatchEvent(new Event('pointerleave'));
        expect(badge.hasAttribute('data-tooltip-dismissed')).toBe(false);

        badge.click();
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        expect(badge.getAttribute('data-tooltip-dismissed')).toBe('true');

        badge.dispatchEvent(new Event('blur'));
        expect(badge.hasAttribute('data-tooltip-dismissed')).toBe(false);
    });

    test('is idempotent if initOfflineTooltip is called more than once', () => {
        const badge = document.querySelector('#offline-status-badge');
        expect(window.initOfflineTooltip()).toBeNull();

        badge.click();
        expect(badge.getAttribute('aria-expanded')).toBe('true');
        expect(badge.getAttribute('data-tooltip-open')).toBe('true');
    });
});
