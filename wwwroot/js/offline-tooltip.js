// wwwroot/js/offline-tooltip.js
(function () {
    'use strict';

    function initOfflineTooltip(root = document) {
        const badge = root.querySelector('#offline-status-badge');
        if (!badge || badge.dataset.offlineTooltipBound === 'true') return null;

        const tooltip = badge.parentElement?.querySelector('[data-offline-tooltip]')
            || root.querySelector('#offline-status-tooltip')
            || document.querySelector('#offline-status-tooltip');
        if (!tooltip) return null;

        const setOpen = (open, suppressHover = false) => {
            if (open) {
                badge.removeAttribute('data-tooltip-dismissed');
                badge.setAttribute('data-tooltip-open', 'true');
                badge.setAttribute('aria-expanded', 'true');
            } else {
                badge.removeAttribute('data-tooltip-open');
                badge.setAttribute('aria-expanded', 'false');
                if (suppressHover) {
                    badge.setAttribute('data-tooltip-dismissed', 'true');
                } else {
                    badge.removeAttribute('data-tooltip-dismissed');
                }
            }
        };

        const isOpen = () => badge.getAttribute('aria-expanded') === 'true'
            || badge.getAttribute('data-tooltip-open') === 'true';

        if (!badge.hasAttribute('aria-expanded')) {
            badge.setAttribute('aria-expanded', 'false');
        }
        if (tooltip.id && !badge.hasAttribute('aria-controls')) {
            badge.setAttribute('aria-controls', tooltip.id);
        }

        const onBadgeClick = () => {
            if (isOpen()) {
                setOpen(false, true);
            } else {
                setOpen(true);
            }
        };

        const onDocumentClick = (event) => {
            if (!badge.isConnected) {
                destroy();
                return;
            }
            if (!isOpen()) return;
            if (!badge.contains(event.target) && !tooltip.contains(event.target)) {
                setOpen(false);
            }
        };

        const onDocumentKeydown = (event) => {
            if (!badge.isConnected) {
                destroy();
                return;
            }
            if (event.key !== 'Escape') return;
            if (!isOpen() && document.activeElement !== badge) return;
            setOpen(false, true);
        };

        const clearHoverSuppression = () => {
            badge.removeAttribute('data-tooltip-dismissed');
        };

        badge.addEventListener('click', onBadgeClick);
        badge.addEventListener('pointerleave', clearHoverSuppression);
        badge.addEventListener('blur', clearHoverSuppression);
        document.addEventListener('click', onDocumentClick);
        document.addEventListener('keydown', onDocumentKeydown);

        badge.dataset.offlineTooltipBound = 'true';

        const destroy = () => {
            badge.removeEventListener('click', onBadgeClick);
            badge.removeEventListener('pointerleave', clearHoverSuppression);
            badge.removeEventListener('blur', clearHoverSuppression);
            document.removeEventListener('click', onDocumentClick);
            document.removeEventListener('keydown', onDocumentKeydown);
            delete badge.dataset.offlineTooltipBound;
        };

        return { setOpen, isOpen, destroy };
    }

    window.initOfflineTooltip = initOfflineTooltip;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => initOfflineTooltip(), { once: true });
    } else {
        initOfflineTooltip();
    }
})();
