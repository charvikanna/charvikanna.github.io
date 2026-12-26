(function () {
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Gentle fade-in on scroll
  var els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    els.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.1 });
    els.forEach(function (el) { io.observe(el); });
  }

  // Mobile menu
  var nav = document.querySelector('nav');
  var menuBtn = document.querySelector('.menu-btn');
  if (nav && menuBtn) {
    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) {
        nav.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.focus();
      }
    });
  }

  // Count-up numbers on stat tiles
  var counters = document.querySelectorAll('[data-count]');
  function runCounter(el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    var suffix = el.getAttribute('data-suffix') || '';
    var start = null;
    var duration = 1200;
    function step(ts) {
      if (start === null) start = ts;
      var t = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.round(target * eased).toLocaleString() + suffix;
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
    // Animation frames pause in background tabs; make sure the final value always lands.
    setTimeout(function () { el.textContent = target.toLocaleString() + suffix; }, duration + 100);
  }
  if (counters.length && !reduceMotion && 'IntersectionObserver' in window) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { runCounter(e.target); co.unobserve(e.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { co.observe(el); });
  }

  // Hover to open (desktop): resting on a card opens it and closes the others,
  // so moving down the list flips through them. Touch devices keep tap-to-open.
  var canHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  document.querySelectorAll('[data-hover-open]').forEach(function (stack) {
    if (!canHover) return;
    var cards = stack.querySelectorAll('details.expand');
    var timer = null;
    cards.forEach(function (card) {
      var suppressed = false; // set when the visitor clicks a card closed, until the mouse leaves it
      card.querySelector('summary').addEventListener('click', function () {
        if (card.open) suppressed = true;
      });
      // mousemove (not mouseenter) so cards sliding under a still cursor don't trigger a switch
      card.addEventListener('mousemove', function () {
        if (card.open || suppressed || timer) return;
        timer = setTimeout(function () {
          timer = null;
          cards.forEach(function (other) { if (other !== card) other.open = false; });
          card.open = true;
        }, 140);
      });
      card.addEventListener('mouseleave', function () {
        suppressed = false;
        if (timer) { clearTimeout(timer); timer = null; }
      });
    });
  });

  // Honors filter chips
  var chips = document.querySelectorAll('.chip[data-filter]');
  var awards = document.querySelectorAll('.award[data-cat]');
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var f = chip.getAttribute('data-filter');
      chips.forEach(function (c) { c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'); });
      awards.forEach(function (a) {
        var show = f === 'all' || a.getAttribute('data-cat') === f;
        a.classList.toggle('is-hidden', !show);
        a.classList.remove('pop');
        if (show && !reduceMotion) { void a.offsetWidth; a.classList.add('pop'); }
      });
    });
  });

  // Glow that follows the cursor on award cards
  awards.forEach(function (a) {
    a.addEventListener('mousemove', function (e) {
      var r = a.getBoundingClientRect();
      a.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      a.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  // Site-wide soft glow that follows the mouse
  if (canHover && !reduceMotion) {
    var glow = document.createElement('div');
    glow.className = 'cursor-glow';
    glow.setAttribute('aria-hidden', 'true');
    document.body.appendChild(glow);
    var gx = 0, gy = 0, glowQueued = false;
    document.addEventListener('mousemove', function (e) {
      gx = e.clientX; gy = e.clientY;
      glow.classList.add('on');
      if (glowQueued) return;
      glowQueued = true;
      requestAnimationFrame(function () {
        glowQueued = false;
        glow.style.transform = 'translate(' + gx + 'px,' + gy + 'px)';
      });
    });
    document.documentElement.addEventListener('mouseleave', function () { glow.classList.remove('on'); });
  }

  // Home stage: curtain, spotlight, and the playbill card behind each prop
  var stage = document.getElementById('stage');
  if (stage) {
    var root = document.documentElement;
    var dancer = stage.querySelector('.dancer');
    var props = stage.querySelectorAll('.prop[data-card]');
    var openProp = null;

    // Curtain: closed only on the first visit; any click or key opens it early
    if (root.classList.contains('curtain-closed')) {
      var openCurtain = function () {
        if (!root.classList.contains('curtain-closed')) return;
        try { localStorage.setItem('curtainSeen', '1'); } catch (e) {}
        root.classList.add('curtain-opening');
        root.classList.remove('curtain-closed');
        setTimeout(function () { root.classList.remove('curtain-opening'); }, 1700);
      };
      setTimeout(openCurtain, 600);
      document.addEventListener('click', openCurtain, { once: true });
      document.addEventListener('keydown', openCurtain, { once: true });
    }

    var centerOf = function (el) {
      var r = el.getBoundingClientRect();
      return r.left + r.width / 2 - stage.getBoundingClientRect().left;
    };
    var aim = function () {
      // The dancer's standing foot is a little right of her box's center
      var x = openProp ? centerOf(openProp) : centerOf(dancer) + dancer.offsetWidth * 0.09;
      stage.style.setProperty('--spot', x + 'px');
    };
    var cardFor = function (prop) { return document.getElementById(prop.getAttribute('data-card')); };
    var place = function (prop, card) {
      // Above floor props, below hanging posters, kept inside the stage (phones use a bottom sheet via CSS)
      var s = stage.getBoundingClientRect(), r = prop.getBoundingClientRect();
      var left = r.left - s.left + r.width / 2 - card.offsetWidth / 2;
      var top = prop.classList.contains('poster') ? r.bottom - s.top + 14 : r.top - s.top - card.offsetHeight - 18;
      card.style.left = Math.max(12, Math.min(left, s.width - card.offsetWidth - 12)) + 'px';
      card.style.top = Math.max(70, Math.min(top, s.height - card.offsetHeight - 14)) + 'px';
    };
    var closeCard = function (returnFocus) {
      if (!openProp) return;
      var prop = openProp;
      openProp = null;
      cardFor(prop).hidden = true;
      prop.classList.remove('on');
      prop.setAttribute('aria-expanded', 'false');
      aim();
      if (returnFocus) prop.focus();
    };

    props.forEach(function (prop) {
      var card = cardFor(prop);
      // Without JavaScript these are plain links; with it they open a card
      prop.setAttribute('role', 'button');
      prop.setAttribute('aria-expanded', 'false');
      prop.setAttribute('aria-controls', card.id);
      var x = document.createElement('button');
      x.type = 'button';
      x.className = 'bill-close';
      x.setAttribute('aria-label', 'Close');
      x.textContent = '\u00d7';
      x.addEventListener('click', function () { closeCard(true); });
      card.appendChild(x);

      var toggle = function () {
        var wasOpen = openProp === prop;
        closeCard(false);
        if (wasOpen) return;
        openProp = prop;
        card.hidden = false;
        prop.classList.add('on');
        prop.setAttribute('aria-expanded', 'true');
        place(prop, card);
        aim();
        card.focus({ preventScroll: true });
      };
      prop.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return; // let people open the page in a new tab
        e.preventDefault();
        toggle();
      });
      prop.addEventListener('keydown', function (e) {
        if (e.key === ' ') { e.preventDefault(); toggle(); }
      });
    });

    document.addEventListener('click', function (e) {
      if (openProp && !e.target.closest('.playbill, .prop')) closeCard(false);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeCard(true); });
    window.addEventListener('resize', function () {
      if (openProp) place(openProp, cardFor(openProp));
      aim();
    });
    window.addEventListener('load', aim);
    aim();

    dancer.addEventListener('click', function () {
      if (reduceMotion) return;
      dancer.classList.remove('twirl');
      void dancer.offsetWidth;
      dancer.classList.add('twirl');
    });
  }

  // Experience timeline: the line fills and dots light up as you scroll past each role
  var timeline = document.querySelector('.timeline');
  if (timeline) {
    var stops = timeline.querySelectorAll('.expand');
    var tlQueued = false;
    function updateTimeline() {
      tlQueued = false;
      var anchor = window.innerHeight * 0.6;
      // At the bottom of the page, light everything (the last roles can't scroll up to the anchor).
      var atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      if (atBottom) anchor = Infinity;
      var r = timeline.getBoundingClientRect();
      var fill = Math.min(Math.max(anchor - r.top, 0), r.height - 20);
      timeline.style.setProperty('--tl-fill', fill + 'px');
      stops.forEach(function (s) {
        s.classList.toggle('lit', s.getBoundingClientRect().top + 40 < anchor);
      });
    }
    function queueTimeline() { if (!tlQueued) { tlQueued = true; requestAnimationFrame(updateTimeline); } }
    window.addEventListener('scroll', queueTimeline, { passive: true });
    window.addEventListener('resize', queueTimeline);
    updateTimeline();
    // Cards animate open and closed, so re-measure for a moment after each toggle.
    stops.forEach(function (s) {
      s.addEventListener('toggle', function () {
        var until = Date.now() + 450;
        (function follow() { updateTimeline(); if (Date.now() < until) requestAnimationFrame(follow); })();
      });
    });
  }

  // Interest flip cards: hover flips on desktop; tap or Enter flips everywhere else
  document.querySelectorAll('.interest').forEach(function (card) {
    if (!canHover) card.addEventListener('click', function () { card.classList.toggle('flipped'); });
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); card.classList.toggle('flipped'); }
    });
  });
})();
