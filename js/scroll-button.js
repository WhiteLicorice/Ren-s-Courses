// wwwroot/scroll-button.js

/**
 * INITIALIZE SCROLL-TO-TOP BUTTON
 * Manages the visibility and keyboard focusability of the FAB.
 * Logic:
 * 1. Hide when near top of page.
 * 2. Show when scrolling UP.
 * 3. Hide when scrolling DOWN (to clear view while reading).
 */
window.initScrollButton = () => {
    if (typeof window.__scrollButtonCleanup === 'function') {
        window.__scrollButtonCleanup();
    }

    const btn = document.getElementById('scroll-btn');
    if (!btn) return;

    let lastScrollY = window.scrollY;
    let isScrolling;

    const setHidden = (hidden) => {
        if (hidden) {
            if (document.activeElement === btn && typeof btn.blur === 'function') {
                btn.blur();
            }
            btn.classList.add('opacity-0', 'pointer-events-none', 'translate-y-4');
            btn.classList.remove('opacity-100', 'translate-y-0');
            btn.setAttribute('tabindex', '-1');
            btn.setAttribute('aria-hidden', 'true');
        } else {
            btn.classList.remove('opacity-0', 'pointer-events-none', 'translate-y-4');
            btn.classList.add('opacity-100', 'translate-y-0');
            btn.removeAttribute('tabindex');
            btn.removeAttribute('aria-hidden');
        }
    };

    const updateButton = () => {
        const currentScrollY = window.scrollY;
        const showThreshold = 300; // Pixels from top before button enables

        if (currentScrollY < showThreshold) {
            setHidden(true);
        } else if (currentScrollY < lastScrollY) {
            setHidden(false);
        } else {
            setHidden(true);
        }
        // Prevent negative scroll values (iOS bounce effect)
        lastScrollY = currentScrollY > 0 ? currentScrollY : 0;
    };

    // Ensure initial hidden state is not keyboard-focusable
    setHidden(true);

    const onScroll = () => {
        if (!isScrolling) {
            isScrolling = true;
            window.requestAnimationFrame(() => {
                updateButton();
                isScrolling = false;
            });
        }
    };

    const onClick = () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Throttle scroll events via requestAnimationFrame
    window.addEventListener('scroll', onScroll);
    btn.addEventListener('click', onClick);

    window.__scrollButtonCleanup = () => {
        window.removeEventListener('scroll', onScroll);
        btn.removeEventListener('click', onClick);
        window.__scrollButtonCleanup = null;
    };
};
