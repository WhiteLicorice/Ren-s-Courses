'use strict';

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '../../..');
const siteSource = fs.readFileSync(path.join(__dirname, '../site.js'), 'utf8');
const mainLayoutRazor = fs.readFileSync(path.join(root, 'Components/Layout/MainLayout.razor'), 'utf8');

function loadSiteScript() {
    // eslint-disable-next-line no-new-func
    new Function(siteSource)();
}

describe('Skip to main content link', () => {
    afterEach(() => {
        document.head.innerHTML = '';
        document.body.innerHTML = '';
        delete window.initSkipToMain;
    });

    test('MainLayout.razor renders #main with tabindex="-1"', () => {
        expect(mainLayoutRazor).toMatch(/<main\s+id="main"\s+tabindex="-1"/);
    });

    test.each([
        { baseHref: '/', pagePath: '/calendar' },
        { baseHref: '/Ren-s-Courses/', pagePath: '/Ren-s-Courses/materials/fixture-11' },
    ])('focuses #main on the current subpage ($pagePath) under <base href="$baseHref"> without navigating', ({ baseHref, pagePath }) => {
        window.history.replaceState({}, '', pagePath);
        document.head.innerHTML = `<base href="${baseHref}" />`;
        document.body.innerHTML = `
            <a id="skip-link" href="#main">Skip to main content</a>
            <main id="main" tabindex="-1">Main content</main>
        `;

        loadSiteScript();
        window.initSkipToMain();

        const skipLink = document.getElementById('skip-link');
        const main = document.getElementById('main');
        const clickEvent = new MouseEvent('click', { bubbles: true, cancelable: true });

        skipLink.dispatchEvent(clickEvent);

        expect(clickEvent.defaultPrevented).toBe(true);
        expect(document.activeElement).toBe(main);
        expect(window.location.pathname).toBe(pagePath);
    });

    test('adds tabindex="-1" to #main if missing before focusing', () => {
        document.body.innerHTML = `
            <a id="skip-link" href="#main">Skip to main content</a>
            <main id="main">Main content</main>
        `;

        loadSiteScript();
        window.initSkipToMain();

        const skipLink = document.getElementById('skip-link');
        const main = document.getElementById('main');
        const clickEvent = new MouseEvent('click', { bubbles: true, cancelable: true });

        skipLink.dispatchEvent(clickEvent);

        expect(clickEvent.defaultPrevented).toBe(true);
        expect(main.getAttribute('tabindex')).toBe('-1');
        expect(document.activeElement).toBe(main);
    });
});
