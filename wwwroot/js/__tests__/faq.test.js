'use strict';

const fs = require('fs');
const path = require('path');

const faqSource = fs.readFileSync(path.join(__dirname, '../faq.js'), 'utf8');

function loadFaqScript() {
    // eslint-disable-next-line no-new-func
    new Function(faqSource)();
}

function buildDOM() {
    document.body.innerHTML = `
        <nav>
            <a data-faq-target="fixture-what-is-course">What is Fixture Course?</a>
            <a data-faq-target="q-how-to-enroll">How to enroll?</a>
        </nav>
        <details id="fixture-what-is-course">
            <summary>What is Fixture Course?</summary>
            <p>Synthetic course overview.</p>
        </details>
        <details id="q-how-to-enroll">
            <summary>How to enroll?</summary>
            <p>Visit the registrar.</p>
        </details>
    `;
}

// Call the real pushState (bypasses any active jest.spyOn mock on pushState).
function realPushState(url) {
    Object.getPrototypeOf(window.history).pushState.call(window.history, {}, '', url);
}

afterEach(() => {
    jest.restoreAllMocks();
    window.history.pushState({}, '', '/');
});

// ─── replaceState vs pushState ────────────────────────────────────────────────

describe('initFaqToc: replaceState vs pushState', () => {
    let replaceStateSpy;
    let pushStateSpy;

    beforeEach(() => {
        realPushState('/faqs'); // non-root path, no hash, before mocking
        buildDOM();
        jest.useFakeTimers();
        Element.prototype.scrollIntoView = jest.fn();
        replaceStateSpy = jest.spyOn(window.history, 'replaceState').mockImplementation(() => {});
        pushStateSpy    = jest.spyOn(window.history, 'pushState').mockImplementation(() => {});
        loadFaqScript();
        window.initFaqToc();
    });

    afterEach(() => {
        jest.runAllTimers();
        jest.useRealTimers();
        // Note: global afterEach handles restoreAllMocks + URL reset.
    });

    test('clicking a FAQ TOC link keeps the page path in the URL', () => {
        // A bare '#id' would be resolved against document.baseURI (App.razor sets
        // <base href="/">), rewriting the URL to the site root.
        document.querySelector('[data-faq-target="fixture-what-is-course"]').click();
        expect(replaceStateSpy).toHaveBeenCalledWith(null, '', '/faqs#fixture-what-is-course');
    });

    test('clicking a FAQ TOC link does NOT call pushState', () => {
        document.querySelector('[data-faq-target="fixture-what-is-course"]').click();
        expect(pushStateSpy).not.toHaveBeenCalled();
    });

    test('re-running initFaqToc does not double-bind the TOC links', () => {
        window.initFaqToc();
        document.querySelector('[data-faq-target="q-how-to-enroll"]').click();
        jest.runAllTimers();
        expect(document.getElementById('q-how-to-enroll').scrollIntoView).toHaveBeenCalledTimes(1);
    });

    test('clicking a link opens the target <details> element', () => {
        document.querySelector('[data-faq-target="q-how-to-enroll"]').click();
        expect(document.getElementById('q-how-to-enroll').open).toBe(true);
    });
});

// ─── initial load with hash ───────────────────────────────────────────────────

describe('initFaqToc: initial load with hash', () => {
    beforeEach(() => {
        buildDOM();
        jest.useFakeTimers();
        Element.prototype.scrollIntoView = jest.fn();
        jest.spyOn(window.history, 'replaceState').mockImplementation(() => {});
        jest.spyOn(window.history, 'pushState').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.runAllTimers();
        jest.useRealTimers();
    });

    test('_openDetailsForHash opens correct <details> on load when hash present', () => {
        // Set hash via real pushState BEFORE mocking so window.location.hash is set.
        realPushState('#q-how-to-enroll');
        loadFaqScript();
        window.initFaqToc();
        expect(document.getElementById('q-how-to-enroll').open).toBe(true);
    });

    test('_openDetailsForHash scrolls to target after delay', () => {
        realPushState('#fixture-what-is-course');
        loadFaqScript();
        window.initFaqToc();
        jest.runAllTimers();
        expect(document.getElementById('fixture-what-is-course').scrollIntoView)
            .toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    });

    test('no accordion opens when hash is absent on load', () => {
        realPushState('/');
        loadFaqScript();
        window.initFaqToc();
        document.querySelectorAll('details').forEach(d => expect(d.open).toBe(false));
    });
});

// ─── hashchange listener ──────────────────────────────────────────────────────

describe('initFaqToc: hashchange listener', () => {
    beforeEach(() => {
        window.history.pushState({}, '', '/'); // start with no hash before mocking
        buildDOM();
        jest.useFakeTimers();
        Element.prototype.scrollIntoView = jest.fn();
        jest.spyOn(window.history, 'replaceState').mockImplementation(() => {});
        jest.spyOn(window.history, 'pushState').mockImplementation(() => {});
        loadFaqScript();
        window.initFaqToc();
    });

    afterEach(() => {
        jest.runAllTimers();
        jest.useRealTimers();
    });

    test('hashchange opens the matching FAQ accordion', () => {
        realPushState('#fixture-what-is-course');
        window.dispatchEvent(new Event('hashchange'));
        expect(document.getElementById('fixture-what-is-course').open).toBe(true);
    });

    test('hashchange scrolls to the FAQ item after delay', () => {
        realPushState('#q-how-to-enroll');
        window.dispatchEvent(new Event('hashchange'));
        jest.runAllTimers();
        expect(document.getElementById('q-how-to-enroll').scrollIntoView)
            .toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    });

    test('re-running initFaqToc does not register a duplicate hashchange listener', () => {
        window.initFaqToc();
        realPushState('#q-how-to-enroll');
        window.dispatchEvent(new Event('hashchange'));
        jest.runAllTimers();
        expect(document.getElementById('q-how-to-enroll').scrollIntoView).toHaveBeenCalledTimes(1);
    });
});

// ─── summary focus & FAQ prose anchor rewriting ──────────────────────────────

describe('initFaqToc: summary focus', () => {
    beforeEach(() => {
        realPushState('/faqs');
        buildDOM();
        jest.useFakeTimers();
        Element.prototype.scrollIntoView = jest.fn();
        jest.spyOn(window.history, 'replaceState').mockImplementation(() => {});
        loadFaqScript();
        window.initFaqToc();
    });

    afterEach(() => {
        jest.runAllTimers();
        jest.useRealTimers();
    });

    test('clicking a FAQ TOC link focuses the target <summary>', () => {
        const summary = document.querySelector('#q-how-to-enroll > summary');
        const focusSpy = jest.spyOn(summary, 'focus');

        document.querySelector('[data-faq-target="q-how-to-enroll"]').click();

        expect(document.getElementById('q-how-to-enroll').open).toBe(true);
        expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
    });

    test('hashchange focuses the opened <details> <summary>', () => {
        const summary = document.querySelector('#fixture-what-is-course > summary');
        const focusSpy = jest.spyOn(summary, 'focus');

        realPushState('/faqs#fixture-what-is-course');
        window.dispatchEvent(new Event('hashchange'));

        expect(document.getElementById('fixture-what-is-course').open).toBe(true);
        expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
    });
});

describe('site.js: global .prose #anchor rewrite on pages without TOC (e.g. FAQs)', () => {
    const siteSource = fs.readFileSync(path.join(__dirname, '../site.js'), 'utf8');

    beforeEach(() => {
        realPushState('/faqs?course=fixture-course-a');
        document.documentElement.dataset.environment = 'Development';
        document.body.innerHTML = `
            <details id="q-first">
                <summary>First</summary>
                <div class="prose">
                    <a id="faq-anchor-1" href="#q-second">See second</a>
                    <a id="faq-bare" href="#">Bare</a>
                    <a id="faq-ext" href="https://example.com/#frag">External</a>
                </div>
            </details>
            <details id="q-second">
                <summary>Second</summary>
                <div class="prose">
                    <a id="faq-anchor-2" href="#q-first">Back to first</a>
                </div>
            </details>
        `;
        // eslint-disable-next-line no-new-func
        new Function(siteSource)();
    });

    test('rewrites #anchor links across all .prose blocks even when no #toc-content exists', () => {
        window.rewriteProseAnchors();

        expect(document.getElementById('faq-anchor-1').getAttribute('href'))
            .toBe('/faqs?course=fixture-course-a#q-second');
        expect(document.getElementById('faq-anchor-2').getAttribute('href'))
            .toBe('/faqs?course=fixture-course-a#q-first');
        expect(document.getElementById('faq-bare').getAttribute('href')).toBe('#');
        expect(document.getElementById('faq-ext').getAttribute('href'))
            .toBe('https://example.com/#frag');
    });

    test('re-running rewriteProseAnchors is idempotent and does not double-prefix', () => {
        window.rewriteProseAnchors();
        window.rewriteProseAnchors();

        expect(document.getElementById('faq-anchor-1').getAttribute('href'))
            .toBe('/faqs?course=fixture-course-a#q-second');
    });
});
