/* =====================================================
   StatusHub — main.js
   - Phone card stack hover interaction
   - Mobile nav toggle
   ===================================================== */

(function () {
  'use strict';

  /* --------------------------------------------------
     Mobile Nav Toggle
  -------------------------------------------------- */
  function initMobileNav() {
    const toggle = document.querySelector('.nav-toggle');
    const navLinks = document.querySelector('.nav-links');
    if (!toggle || !navLinks) return;

    toggle.addEventListener('click', function () {
      const isOpen = navLinks.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(isOpen));
    });

    // Close nav when a link is clicked
    navLinks.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        navLinks.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });

    // Close nav when clicking outside
    document.addEventListener('click', function (e) {
      if (!toggle.contains(e.target) && !navLinks.contains(e.target)) {
        navLinks.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* --------------------------------------------------
     Card Stack Hover Interaction
     Cards fan out by default via CSS.
     On hover/focus, the hovered card straightens
     and JS bumps its z-index to the front.
  -------------------------------------------------- */
  function initCardStack() {
    const stack = document.querySelector('.card-stack');
    if (!stack) return;

    // Respect prefers-reduced-motion
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const cards = Array.from(stack.querySelectorAll('.phone-card'));
    const BASE_Z = [1, 2, 3, 2]; // default z-index per card position

    function activateCard(card) {
      cards.forEach(function (c, i) {
        if (c === card) {
          c.classList.add('is-active');
          c.style.zIndex = '10';
        } else {
          c.classList.remove('is-active');
          c.style.zIndex = String(BASE_Z[i] || 1);
        }
      });
    }

    function deactivateAll() {
      cards.forEach(function (c, i) {
        c.classList.remove('is-active');
        c.style.zIndex = String(BASE_Z[i] || 1);
      });
    }

    cards.forEach(function (card) {
      // Mouse events
      card.addEventListener('mouseenter', function () {
        activateCard(card);
      });

      card.addEventListener('mouseleave', function () {
        deactivateAll();
      });

      // Keyboard / focus events for accessibility
      card.addEventListener('focusin', function () {
        activateCard(card);
      });

      card.addEventListener('focusout', function (e) {
        // Only deactivate if focus leaves the stack entirely
        if (!stack.contains(e.relatedTarget)) {
          deactivateAll();
        }
      });

      // Touch: tap to bring forward
      card.addEventListener('click', function () {
        if (card.classList.contains('is-active')) {
          deactivateAll();
        } else {
          activateCard(card);
        }
      });
    });
  }

  /* --------------------------------------------------
     Smooth scroll for anchor links
  -------------------------------------------------- */
  function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
      anchor.addEventListener('click', function (e) {
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  /* --------------------------------------------------
     Init on DOM ready
  -------------------------------------------------- */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  function init() {
    initMobileNav();
    initCardStack();
    initSmoothScroll();
  }

})();
