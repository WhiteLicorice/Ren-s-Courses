// wwwroot/js/submission-menu.js

window.initSubmissionMenus = () => {
    const menus = Array.from(document.querySelectorAll('[data-submission-menu]'));

    const closeMenu = (menu, returnFocus = false, suppressHover = false) => {
        const trigger = menu.querySelector('[data-submission-trigger]');
        menu.removeAttribute('data-open');
        if (trigger) trigger.setAttribute('aria-expanded', 'false');
        if (suppressHover) menu.setAttribute('data-hover-suppressed', '');
        if (returnFocus && trigger) trigger.focus();
    };

    menus.forEach(menu => {
        if (menu.dataset.submissionMenuInitialized) return;

        const trigger = menu.querySelector('[data-submission-trigger]');
        if (!trigger) return;
        trigger.addEventListener('click', () => {
            const willOpen = !menu.hasAttribute('data-open');
            document.querySelectorAll('[data-submission-menu]').forEach(otherMenu => closeMenu(otherMenu));
            if (willOpen) {
                menu.removeAttribute('data-hover-suppressed');
                menu.setAttribute('data-open', '');
                trigger.setAttribute('aria-expanded', 'true');
            } else {
                closeMenu(menu, false, true);
            }
        });

        const markHovered = () => { menu.dataset.submissionHovered = 'true'; };
        const clearHover = () => {
            delete menu.dataset.submissionHovered;
            menu.removeAttribute('data-hover-suppressed');
        };
        menu.addEventListener('pointerenter', markHovered);
        menu.addEventListener('mouseenter', markHovered);
        menu.addEventListener('pointerleave', clearHover);
        menu.addEventListener('mouseleave', clearHover);

        menu.dataset.submissionMenuInitialized = 'true';
    });

    if (document.documentElement.dataset.submissionMenuOutsideClick) return;
    if (window.__submissionMenuDocListeners) {
        document.removeEventListener('click', window.__submissionMenuDocListeners.click);
        document.removeEventListener('keydown', window.__submissionMenuDocListeners.keydown);
    }

    const onDocumentClick = event => {
        document.querySelectorAll('[data-submission-menu]').forEach(menu => {
            if (!menu.contains(event.target)) closeMenu(menu);
        });
    };

    const onDocumentKeydown = event => {
        if (event.key !== 'Escape') return;
        document.querySelectorAll('[data-submission-menu]').forEach(menu => {
            const isFocused = menu.contains(document.activeElement) || menu.contains(event.target);
            const isOpen = menu.hasAttribute('data-open');
            let isHovered = menu.dataset.submissionHovered === 'true';
            if (!isHovered) {
                try { isHovered = menu.matches(':hover'); } catch {}
            }
            if (!isOpen && !isFocused && !isHovered) return;
            if (isFocused) event.preventDefault();
            closeMenu(menu, isFocused, true);
        });
    };

    document.addEventListener('click', onDocumentClick);
    document.addEventListener('keydown', onDocumentKeydown);
    window.__submissionMenuDocListeners = { click: onDocumentClick, keydown: onDocumentKeydown };
    document.documentElement.dataset.submissionMenuOutsideClick = 'true';
};
