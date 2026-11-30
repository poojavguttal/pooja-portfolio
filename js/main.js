/* Pooja Guttal — portfolio deck
   Full-screen slides that move sideways across the desk. Arrows, keyboard,
   wheel/trackpad, swipe, dots and links all move the deck.
   Without JavaScript the page falls back to a normal scrolling page. */
(function () {
  'use strict';

  var deck = document.getElementById('deck');
  var track = document.getElementById('track');
  var slides = Array.prototype.slice.call(track.querySelectorAll('.slide'));
  var ids = slides.map(function (s) { return s.id; });
  var prevBtn = document.getElementById('prev');
  var nextBtn = document.getElementById('next');
  var counter = document.getElementById('counter');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav a'));
  var dotGroups = Array.prototype.slice.call(document.querySelectorAll('.dots'));
  var current = 0;
  var lastChange = 0;

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  // ---- dots (built once, one set per location) ----
  dotGroups.forEach(function (group) {
    ids.forEach(function (id, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'dot';
      b.tabIndex = -1;
      b.setAttribute('aria-label', 'Go to ' + id);
      b.addEventListener('click', function () { go(i); });
      group.appendChild(b);
    });
  });

  function layout(animate) {
    if (!animate) track.classList.add('no-anim');
    track.style.transform = 'translate3d(' + (-100 * current) + '%, 0, 0)';
    // the browser's own jump-to-anchor can scroll the deck sideways; undo it
    deck.scrollLeft = 0;
    if (!animate) {
      track.getBoundingClientRect(); // flush
      track.classList.remove('no-anim');
    }
  }

  function render(animate) {
    slides.forEach(function (slide, i) {
      var active = i === current;
      slide.classList.toggle('is-active', active);
      slide.setAttribute('aria-hidden', active ? 'false' : 'true');
      if (active) slide.removeAttribute('inert');
      else slide.setAttribute('inert', '');
    });
    navLinks.forEach(function (a) {
      a.setAttribute('aria-current', a.getAttribute('data-go') === ids[current] ? 'true' : 'false');
    });
    dotGroups.forEach(function (group) {
      Array.prototype.forEach.call(group.children, function (d, i) {
        d.classList.toggle('is-current', i === current);
        d.classList.toggle('is-past', i < current);
      });
    });
    counter.textContent = pad(current + 1) + ' / ' + pad(slides.length);
    prevBtn.disabled = current === 0;
    nextBtn.setAttribute('aria-label', current === slides.length - 1 ? 'Back to start' : 'Next section');
    layout(animate);
  }

  function go(i, fromHash) {
    if (i < 0) i = 0;
    if (i > slides.length - 1) i = 0; // the last arrow loops back to the start
    if (i === current) return;
    current = i;
    lastChange = Date.now();
    var inner = slides[current].querySelector('.slide-inner');
    if (inner) inner.scrollTop = 0;
    render(true);
    if (!fromHash) {
      try { history.replaceState(null, '', '#' + ids[current]); } catch (e) { /* ignore */ }
    }
  }

  // ---- controls ----
  prevBtn.addEventListener('click', function () { go(current - 1); });
  nextBtn.addEventListener('click', function () { go(current + 1); });
  document.querySelectorAll('[data-go]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      go(ids.indexOf(el.getAttribute('data-go')));
    });
  });

  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); if (current < slides.length - 1) go(current + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(current - 1); }
    if (e.key === 'Home') { e.preventDefault(); go(0); }
    if (e.key === 'End') { e.preventDefault(); go(slides.length - 1); }
  });

  // ---- wheel / trackpad: scrolling moves the deck sideways ----
  // A slide taller than the screen scrolls inside itself first; once it hits
  // the edge, the next scroll moves the deck. Trackpad momentum keeps sending
  // events for a while, so the deck holds still until they die down.
  var wheelLock = 0, wheelSum = 0;
  deck.addEventListener('wheel', function (e) {
    var now = Date.now();
    var vertical = Math.abs(e.deltaY) >= Math.abs(e.deltaX);
    var d = vertical ? e.deltaY : e.deltaX;
    if (now < wheelLock) {
      wheelLock = Math.min(Math.max(wheelLock, now + 160), lastChange + 1600);
      e.preventDefault();
      return;
    }
    var inner = slides[current].querySelector('.slide-inner');
    if (inner && vertical) {
      var canDown = inner.scrollTop + inner.clientHeight < inner.scrollHeight - 2;
      var canUp = inner.scrollTop > 0;
      if ((d > 0 && canDown) || (d < 0 && canUp)) { wheelSum = 0; return; }
    }
    e.preventDefault();
    wheelSum += d;
    if (Math.abs(wheelSum) < 40) return;
    var dir = wheelSum > 0 ? 1 : -1;
    wheelSum = 0;
    if ((dir > 0 && current === slides.length - 1) || (dir < 0 && current === 0)) return;
    go(current + dir);
    wheelLock = now + 800;
  }, { passive: false });

  // ---- swipe ----
  var startX = null, startY = null;
  deck.addEventListener('touchstart', function (e) {
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
  }, { passive: true });
  deck.addEventListener('touchend', function (e) {
    if (startX === null) return;
    var dx = e.changedTouches[0].clientX - startX;
    var dy = e.changedTouches[0].clientY - startY;
    startX = startY = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0 && current < slides.length - 1) go(current + 1);
      if (dx > 0) go(current - 1);
    }
  }, { passive: true });

  // ---- hash links (#research etc.) ----
  function fromHash() {
    var i = ids.indexOf((location.hash || '').replace('#', ''));
    return i >= 0 ? i : 0;
  }
  window.addEventListener('hashchange', function () { go(fromHash(), true); layout(true); });
  deck.addEventListener('scroll', function () { if (deck.scrollLeft !== 0) layout(false); });
  window.addEventListener('resize', function () { layout(false); });

  // ---- start ----
  current = fromHash();
  render(false);
})();
