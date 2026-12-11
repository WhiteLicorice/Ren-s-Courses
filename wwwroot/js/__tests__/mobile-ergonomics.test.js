'use strict';

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '../../..');
const codeFeaturesSource = fs.readFileSync(path.join(__dirname, '../code-features.js'), 'utf8');
const bookingsRazor = fs.readFileSync(path.join(root, 'Components/Pages/Bookings.razor'), 'utf8');
const projectsRazor = fs.readFileSync(path.join(root, 'Components/Pages/Projects.razor'), 'utf8');
const blogRazor = fs.readFileSync(path.join(root, 'Components/Pages/Blog.razor'), 'utf8');
const calendarRazor = fs.readFileSync(path.join(root, 'Components/Pages/Calendar.razor'), 'utf8');
const mainLayoutRazor = fs.readFileSync(path.join(root, 'Components/Layout/MainLayout.razor'), 'utf8');
const navMenuRazor = fs.readFileSync(path.join(root, 'Components/Layout/NavMenu.razor'), 'utf8');
const appCss = fs.readFileSync(path.join(root, 'Styles/app.css'), 'utf8');

function loadCodeFeatures() {
    // eslint-disable-next-line no-new-func
    new Function(codeFeaturesSource)();
}

describe('Sideways scroll overflow cues (B-013)', () => {
    beforeEach(() => {
        document.body.innerHTML = '';
        delete window.__overflowScrollCuesResizeBound;
        loadCodeFeatures();
    });

    test('sets data-overflow-right when table or code overflows and clears it at far edge', () => {
        document.body.innerHTML = `
            <div class="prose">
                <table id="wide-table"><tr><td>Col 1</td><td>Col 2</td></tr></table>
                <table id="fit-table"><tr><td>Fits</td></tr></table>
                <pre id="wide-code" class="language-js"><code>const veryLongLine = 1234567890;</code></pre>
            </div>`;

        const wideTable = document.getElementById('wide-table');
        const fitTable = document.getElementById('fit-table');
        const wideCode = document.getElementById('wide-code');

        Object.defineProperty(wideTable, 'scrollWidth', { value: 640, configurable: true });
        Object.defineProperty(wideTable, 'clientWidth', { value: 320, configurable: true });
        Object.defineProperty(wideTable, 'scrollLeft', { value: 0, writable: true, configurable: true });

        Object.defineProperty(fitTable, 'scrollWidth', { value: 280, configurable: true });
        Object.defineProperty(fitTable, 'clientWidth', { value: 320, configurable: true });

        Object.defineProperty(wideCode, 'scrollWidth', { value: 800, configurable: true });
        Object.defineProperty(wideCode, 'clientWidth', { value: 320, configurable: true });
        Object.defineProperty(wideCode, 'scrollLeft', { value: 0, writable: true, configurable: true });

        window.addCodeFeatures();

        expect(wideTable.getAttribute('data-overflow-right')).toBe('true');
        expect(wideTable.hasAttribute('data-overflow-left')).toBe(false);
        expect(fitTable.hasAttribute('data-overflow-right')).toBe(false);
        expect(fitTable.hasAttribute('data-overflow-left')).toBe(false);
        expect(wideCode.getAttribute('data-overflow-right')).toBe('true');

        // Mid-scroll shows both left and right cues
        wideTable.scrollLeft = 100;
        wideTable.dispatchEvent(new Event('scroll'));
        expect(wideTable.getAttribute('data-overflow-left')).toBe('true');
        expect(wideTable.getAttribute('data-overflow-right')).toBe('true');

        // Far right edge removes right cue and keeps left cue
        wideTable.scrollLeft = 320;
        wideTable.dispatchEvent(new Event('scroll'));
        expect(wideTable.getAttribute('data-overflow-left')).toBe('true');
        expect(wideTable.hasAttribute('data-overflow-right')).toBe(false);
    });
});

describe('Phone tap targets, tag size, and empty-state contrast (B-003, B-007, B-042)', () => {
    test('Bookings tags use >= 12px text-xs and omit sub-12px text-[10px]', () => {
        expect(bookingsRazor).not.toContain('text-[10px]');
        expect(bookingsRazor).toContain('font-mono text-xs text-accent bg-accent-dim');
    });

    test('Empty states do not dim text with opacity-50 or opacity-75', () => {
        expect(bookingsRazor).not.toContain('opacity-75');
        expect(projectsRazor).not.toContain('opacity-75');
        expect(blogRazor).not.toContain('opacity-75');
    });

    test('Phone touch targets enforce >= 44px across key interactive controls', () => {
        expect(blogRazor).toContain('min-h-[44px]');
        expect(calendarRazor).toContain('min-h-[44px]');
        expect(mainLayoutRazor).toContain('min-w-[44px] min-h-[44px]');
        expect(navMenuRazor).toContain('min-h-[44px]');
        expect(appCss).toContain('min-width: 44px');
        expect(appCss).toContain('min-height: 44px');
    });
});
