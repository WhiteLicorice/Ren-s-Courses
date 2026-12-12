'use strict';

const fs = require('fs');
const path = require('path');

const source = fs.readFileSync(path.join(__dirname, '../code-features.js'), 'utf8');

function loadScript() {
    // eslint-disable-next-line no-new-func
    new Function(source)();
}

function buildDOM(langClass = 'language-python') {
    document.body.innerHTML = `
        <div class="prose">
            <pre class="${langClass}"><code>print("hello")</code></pre>
        </div>
    `;
}

afterEach(() => {
    document.body.innerHTML = '';
    jest.restoreAllMocks();
});

describe('addCodeFeatures: wrapping', () => {
    test('wraps <pre> in a .code-wrapper div', () => {
        buildDOM();
        loadScript();
        window.addCodeFeatures();
        expect(document.querySelector('.code-wrapper')).not.toBeNull();
        expect(document.querySelector('.code-wrapper pre')).not.toBeNull();
    });

    test('does not double-wrap when called twice', () => {
        buildDOM();
        loadScript();
        window.addCodeFeatures();
        window.addCodeFeatures();
        expect(document.querySelectorAll('.code-wrapper').length).toBe(1);
    });

    test('no-op when no .prose pre blocks exist', () => {
        document.body.innerHTML = '<div class="prose"><p>No code</p></div>';
        loadScript();
        expect(() => window.addCodeFeatures()).not.toThrow();
        expect(document.querySelector('.code-wrapper')).toBeNull();
    });

    test('does not treat interactive diagram source as a Markdown code block', () => {
        document.body.innerHTML = `
            <div class="prose">
                <section data-interactive-diagram>
                    <pre data-diagram-source>flowchart LR\nA --> B</pre>
                </section>
            </div>`;
        loadScript();

        window.addCodeFeatures();

        expect(document.querySelector('[data-diagram-source]').parentElement.classList)
            .not.toContain('code-wrapper');
        expect(document.querySelector('.copy-button')).toBeNull();
    });
});

describe('addCodeFeatures: language label', () => {
    test.each([
        ['language-python', 'python'],
        ['language-cs', 'c#'],
        ['language-csharp', 'c#'],
        ['language-bash', 'bash'],
        ['language-js', 'js'],
        ['language-nasm', 'asm'],
    ])('sets data-language for %s', (cls, expected) => {
        buildDOM(cls);
        loadScript();
        window.addCodeFeatures();
        expect(document.querySelector('.code-wrapper').getAttribute('data-language')).toBe(expected);
    });

    test('uses raw lang for unknown language class', () => {
        buildDOM('language-cobol');
        loadScript();
        window.addCodeFeatures();
        expect(document.querySelector('.code-wrapper').getAttribute('data-language')).toBe('cobol');
    });

    test('no data-language attribute when <pre> has no language class', () => {
        buildDOM('');
        loadScript();
        window.addCodeFeatures();
        expect(document.querySelector('.code-wrapper').hasAttribute('data-language')).toBe(false);
    });
});

describe('addCodeFeatures: copy button', () => {
    test('injects a .copy-button inside the wrapper', () => {
        buildDOM();
        loadScript();
        window.addCodeFeatures();
        expect(document.querySelector('.copy-button')).not.toBeNull();
    });

    test('copy button click writes code text to clipboard', async () => {
        buildDOM();
        loadScript();
        window.addCodeFeatures();

        const writeTextMock = jest.fn().mockResolvedValue(undefined);
        Object.defineProperty(navigator, 'clipboard', {
            value: { writeText: writeTextMock },
            configurable: true,
        });

        document.querySelector('.copy-button').click();
        // Let the microtask queue drain.
        await Promise.resolve();
        expect(writeTextMock).toHaveBeenCalledWith('print("hello")');
    });

    test('copy button adds "copied" class after successful copy', async () => {
        buildDOM();
        loadScript();
        window.addCodeFeatures();

        jest.useFakeTimers();
        Object.defineProperty(navigator, 'clipboard', {
            value: { writeText: jest.fn().mockResolvedValue(undefined) },
            configurable: true,
        });

        const btn = document.querySelector('.copy-button');
        btn.click();
        await Promise.resolve();
        expect(btn.classList.contains('copied')).toBe(true);
        jest.runAllTimers();
        expect(btn.classList.contains('copied')).toBe(false);
        jest.useRealTimers();
    });

    test('rapid clicks reset the 2-second copied timer instead of clearing early', async () => {
        buildDOM();
        loadScript();
        window.addCodeFeatures();

        jest.useFakeTimers();
        Object.defineProperty(navigator, 'clipboard', {
            value: { writeText: jest.fn().mockResolvedValue(undefined) },
            configurable: true,
        });

        const btn = document.querySelector('.copy-button');
        btn.click();
        await Promise.resolve();
        expect(btn.classList.contains('copied')).toBe(true);

        jest.advanceTimersByTime(1500);
        btn.click();
        await Promise.resolve();

        jest.advanceTimersByTime(1000);
        expect(btn.classList.contains('copied')).toBe(true);

        jest.advanceTimersByTime(1000);
        expect(btn.classList.contains('copied')).toBe(false);
        jest.useRealTimers();
    });
});

describe('copy-code screen reader live region (B-043)', () => {
    test('announces copy success to an aria-live polite status region', async () => {
        buildDOM('language-js');
        Object.defineProperty(navigator, 'clipboard', {
            value: { writeText: jest.fn().mockResolvedValue(undefined) },
            configurable: true
        });
        loadScript();

        window.addCodeFeatures();
        const btn = document.querySelector('.copy-button');
        expect(btn.type).toBe('button');
        btn.click();
        await Promise.resolve();
        await Promise.resolve();

        const region = document.getElementById('copy-code-live-region');
        expect(region).not.toBeNull();
        expect(region.getAttribute('aria-live')).toBe('polite');
        expect(region.textContent).toBe('Code copied to clipboard');
    });

    test('guards missing navigator.clipboard.writeText and announces failure', () => {
        buildDOM('language-js');
        Object.defineProperty(navigator, 'clipboard', {
            value: undefined,
            configurable: true,
        });
        loadScript();

        window.addCodeFeatures();
        const btn = document.querySelector('.copy-button');
        expect(() => btn.click()).not.toThrow();

        const region = document.getElementById('copy-code-live-region');
        expect(region).not.toBeNull();
        expect(region.textContent).toBe('Failed to copy code');
        expect(btn.classList.contains('copied')).toBe(false);
    });
});

describe('code-features.js prototype key guard', () => {
    test('uses raw language name for Object.prototype keys like language-constructor', () => {
        buildDOM('language-constructor');
        loadScript();
        window.addCodeFeatures();

        const wrapper = document.querySelector('.code-wrapper');
        expect(wrapper).not.toBeNull();
        expect(wrapper.getAttribute('data-language')).toBe('constructor');
    });
});
