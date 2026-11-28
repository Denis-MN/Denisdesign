(function () {
  'use strict';

  // ---- Settings you can change ----
  var CONTACT_EMAIL = 'Mugambid47@gmail.com';

  var root = document.documentElement;
  root.classList.remove('no-js');

  var hasGsap = typeof window.gsap !== 'undefined';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var MOTION = hasGsap && !reduce;
  var finePointer = window.matchMedia('(pointer: fine)').matches;

  var views = {};
  document.querySelectorAll('.view').forEach(function (v) { views[v.dataset.view] = v; });
  var ROUTES = Object.keys(views);
  var current = null;
  var ctx = null;
  var busy = false;
  var heroNoteDelay = 1.6;

  // fill email placeholders
  document.querySelectorAll('[data-email-text]').forEach(function (el) {
    if (CONTACT_EMAIL && CONTACT_EMAIL !== 'your@email.com') el.textContent = CONTACT_EMAIL;
  });

  // shared CTA for inner pages
  var ctaTpl = '<section class="dark cta"><div class="wrap section">' +
    '<h2 class="display" data-split>Ready when you are</h2>' +
    '<span class="script" data-script>let’s talk</span>' +
    '<div class="cta-row"><p class="lead" style="max-width:520px">Tell me what you need. I’ll reply within two working days with honest next steps.</p>' +
    '<div class="btn-row"><a class="btn btn-primary" href="#start" data-magnetic>Start a project</a></div></div></div></section>';
  ['work', 'services', 'about'].forEach(function (k) {
    if (views[k]) views[k].insertAdjacentHTML('beforeend', ctaTpl);
  });


  // copy email button
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = b.getAttribute('data-copy');
      var st = document.querySelector('.email-cta .form-status');
      var done = function () { if (st) st.textContent = 'Email copied. Paste it into your email app.'; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(done, function () { if (st) st.textContent = v; });
      else if (st) st.textContent = v;
    });
  });

  function routeFromHash() {
    var h = (location.hash || '').replace('#', '');
    return ROUTES.indexOf(h) > -1 ? h : 'home';
  }

  function setNav(name) {
    document.querySelectorAll('[data-nav]').forEach(function (a) {
      if (a.dataset.nav === name) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    var titles = { home: 'Denis, Creative Designer | Websites for NGOs that people trust', work: 'Work | Denis, Creative Designer', services: 'Services | Denis, Creative Designer', about: 'About | Denis, Creative Designer', start: 'Start a project | Denis, Creative Designer', 'ficha-uchi': 'Ficha Uchi case study | Denis, Creative Designer' };
    document.title = titles[name] || titles.home;
  }

  function show(name) {
    ROUTES.forEach(function (k) { views[k].hidden = k !== name; });
    current = name;
    setNav(name);
    window.scrollTo(0, 0);
  }

  // =================== NO MOTION PATH ===================
  if (!MOTION) {
    document.querySelectorAll('.loader, .curtain').forEach(function (el) { el.style.display = 'none'; });
    show(routeFromHash());
    window.addEventListener('hashchange', function () {
      var n = routeFromHash();
      if (n !== current) { show(n); var h1 = views[n].querySelector('h1'); if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); } }
    });
    setupMenu(false);
    setupChips();
    setupForm();
    setupFilters(false);
    return;
  }

  // =================== MOTION PATH ===================
  root.classList.add('motion');
  if (finePointer) root.classList.add('has-cursor');
  gsap.registerPlugin(ScrollTrigger, ScrollSmoother, SplitText, Flip, DrawSVGPlugin);
  gsap.defaults({ ease: 'power3.out', duration: 0.9 });
  gsap.config({ nullTargetWarn: false });

  var loader = document.querySelector('.loader');
  var curtain = document.querySelector('.curtain');
  var curtainB = document.querySelector('.curtain-b');
  var curtainLabel = curtain.querySelector('.label');
  var header = document.querySelector('.site-header');
  var content = document.getElementById('smooth-content');
  gsap.set([curtain, curtainB], { yPercent: 100, visibility: 'visible' });

  // ---------- smooth scroll ----------
  var smoother = ScrollSmoother.create({
    wrapper: '#smooth-wrapper', content: '#smooth-content',
    smooth: 1.35, smoothTouch: 0.12, effects: false, normalizeScroll: false
  });
  var effectTriggers = [];
  root.style.setProperty('--hdr', header.offsetHeight + 'px');

  // smooth in-page skip link
  document.querySelector('.skip').addEventListener('click', function (e) { e.preventDefault(); var m = document.getElementById('content'); m.setAttribute('tabindex', '-1'); m.focus({ preventScroll: true }); });

  // ---------- button label roll ----------
  document.querySelectorAll('.btn').forEach(function (b) {
    var node = Array.prototype.find.call(b.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); });
    if (!node) return;
    var t = node.textContent.trim();
    var wrap = document.createElement('span'); wrap.className = 'btn-label';
    wrap.innerHTML = '<span></span><span aria-hidden="true"></span>';
    wrap.children[0].textContent = t; wrap.children[1].textContent = t;
    b.replaceChild(wrap, node);
  });

  // ---------- header behaviour ----------
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: function (self) {
      var y = self.scroll();
      header.classList.toggle('is-solid', y > 30);
      if (document.body.classList.contains('menu-open')) return;
      if (y > 240 && self.direction === 1) gsap.to(header, { yPercent: -110, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
      else if (self.direction === -1 || y < 240) gsap.to(header, { yPercent: 0, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
    }
  });

  // ---------- velocity skew on project shots ----------
  var skewProxy = { skew: 0 };
  var skewSetter = function (v) { document.querySelectorAll('.view:not([hidden]) .plate').forEach(function (p) { p.style.setProperty('--skew', v + 'deg'); }); };
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: function (self) {
      var s = gsap.utils.clamp(-3.5, 3.5, self.getVelocity() / -450);
      if (Math.abs(s) > Math.abs(skewProxy.skew)) {
        skewProxy.skew = s;
        gsap.to(skewProxy, { skew: 0, duration: 0.9, ease: 'power3', overwrite: true, onUpdate: function () { skewSetter(skewProxy.skew.toFixed(2)); } });
      }
    }
  });

  // ---------- cursor ----------
  if (finePointer) {
    var cursor = document.querySelector('.cursor');
    var cursorText = cursor.querySelector('span');
    var cx = gsap.quickTo(cursor, 'x', { duration: 0.5, ease: 'power3' });
    var cy = gsap.quickTo(cursor, 'y', { duration: 0.5, ease: 'power3' });
    gsap.set(cursor, { autoAlpha: 0 });
    var cursorShown = false;
    window.addEventListener('pointermove', function (e) { if (!cursorShown) { cursorShown = true; gsap.set(cursor, { x: e.clientX, y: e.clientY }); gsap.to(cursor, { autoAlpha: 1, duration: 0.3 }); } cx(e.clientX); cy(e.clientY); }, { passive: true });
    document.addEventListener('pointerover', function (e) {
      var t = e.target.closest('[data-cursor]');
      var link = e.target.closest('a, button, input, select, textarea');
      if (t) {
        cursorText.textContent = t.dataset.cursor;
        gsap.to(cursor, { width: 96, height: 96, margin: '-48px 0 0 -48px', backgroundColor: '#1F1F1F', duration: 0.5, ease: 'expo.out', overwrite: 'auto' });
        gsap.to(cursorText, { opacity: 1, scale: 1, duration: 0.35, overwrite: 'auto' });
      } else if (link) {
        gsap.to(cursor, { width: 44, height: 44, margin: '-22px 0 0 -22px', backgroundColor: 'rgba(18,116,104,0.22)', duration: 0.4, ease: 'expo.out', overwrite: 'auto' });
        gsap.to(cursorText, { opacity: 0, scale: 0.6, duration: 0.2, overwrite: 'auto' });
      } else {
        gsap.to(cursor, { width: 14, height: 14, margin: '-7px 0 0 -7px', backgroundColor: '#127468', duration: 0.4, ease: 'expo.out', overwrite: 'auto' });
        gsap.to(cursorText, { opacity: 0, scale: 0.6, duration: 0.2, overwrite: 'auto' });
      }
    });
    document.addEventListener('pointerdown', function () { gsap.to(cursor, { scale: 0.8, duration: 0.15 }); });
    document.addEventListener('pointerup', function () { gsap.to(cursor, { scale: 1, duration: 0.4, ease: 'back.out(3)' }); });
    document.documentElement.addEventListener('pointerleave', function () { gsap.to(cursor, { autoAlpha: 0, duration: 0.2 }); });
    document.documentElement.addEventListener('pointerenter', function () { gsap.to(cursor, { autoAlpha: 1, duration: 0.2 }); });
  }

  // ---------- view animations ----------
  var TA = 'play none none reverse';

  function heroIntro(view) {
    var tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    var title = view.querySelector('[data-hero-title]');
    if (title) {
      var split = SplitText.create(title, { type: 'lines,chars', mask: 'lines', linesClass: 'line' });
      tl.from(split.chars, { yPercent: 120, rotation: 6, duration: 1.15, stagger: { each: 0.022 } }, 0);
    }
    var script = view.querySelector('[data-hero-script]');
    if (script) tl.fromTo(script, { clipPath: 'inset(-30% 100% -30% 0)' }, { clipPath: 'inset(-30% 0% -30% 0)', duration: 1.3, ease: 'power2.inOut' }, 0.55);
    var ins = view.querySelectorAll('[data-hero-in]');
    if (ins.length) tl.from(ins, { y: 50, autoAlpha: 0, filter: 'blur(8px)', duration: 1.1, stagger: 0.09, clearProps: 'filter' }, 0.6);
    var col = view.querySelector('[data-hero-collage]');
    if (col) {
      tl.fromTo(col, { clipPath: 'inset(100% 0% 0% 0% round 8px)' }, { clipPath: 'inset(0% 0% 0% 0% round 8px)', duration: 1.4, ease: 'expo.inOut' }, 0.25);
      var imgs = col.querySelectorAll('img');
      if (imgs.length) tl.from(imgs, { scale: 1.25, rotation: function (i) { return i ? -6 : 6; }, duration: 1.8, stagger: 0.12, ease: 'expo.out' }, 0.5);
    }
    var vals = view.querySelectorAll('[data-hero-value]');
    if (vals.length) tl.from(vals, { y: 40, autoAlpha: 0, stagger: 0.1, duration: 0.9 }, 1.0);
    return tl;
  }

  function noteAnim(note) {
    var paths = note.querySelectorAll('path');
    var txt = note.querySelector('.script');
    var tl = gsap.timeline({ paused: true });
    if (paths.length) tl.fromTo(paths, { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.75, stagger: 0.28, ease: 'power2.inOut' }, 0);
    if (txt) tl.fromTo(txt, { clipPath: 'inset(-30% 100% -30% 0)' }, { clipPath: 'inset(-30% 0% -30% 0)', duration: 1, ease: 'power2.inOut' }, 0.15);
    return tl;
  }

  function splitReveal(h) {
    var split = SplitText.create(h, { type: 'lines', mask: 'lines' });
    gsap.from(split.lines, { yPercent: 115, duration: 1.15, stagger: 0.12, ease: 'power4.out', scrollTrigger: { trigger: h, start: 'top 88%', toggleActions: TA } });
  }

  function plateFx(p, horizontalAnim) {
    var shot = p.querySelector('.shot');
    if (horizontalAnim) {
      if (shot) gsap.fromTo(shot, { xPercent: -6, scale: 1.12 }, { xPercent: 6, scale: 1.02, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: horizontalAnim, start: 'left right', end: 'right left', scrub: true } });
      gsap.fromTo(p, { clipPath: 'inset(8% 10% 8% 0% round 8px)' }, { clipPath: 'inset(0% 0% 0% 0% round 8px)', ease: 'none', scrollTrigger: { trigger: p, containerAnimation: horizontalAnim, start: 'left 95%', end: 'left 35%', scrub: true } });
      return;
    }
    var tl = gsap.timeline({ scrollTrigger: { trigger: p, start: 'top bottom', end: 'bottom top', scrub: 0.8 } });
    tl.fromTo(p, { clipPath: 'inset(16% 9% 0% 9% round 8px)' }, { clipPath: 'inset(0% 0% 0% 0% round 8px)', ease: 'power2.out', duration: 0.4 }, 0)
      .to(p, { clipPath: 'inset(0% 0% 10% 0% round 8px)', ease: 'power1.in', duration: 0.3 }, 0.7);
    if (shot) tl.fromTo(shot, { yPercent: 5, scale: 1.12 }, { yPercent: -10, scale: 1, ease: 'none', duration: 1 }, 0);
  }

  function plateHover(p) {
    var shot = p.querySelector('.shot');
    if (!shot || !finePointer) return;
    p.addEventListener('pointerenter', function () { gsap.to(shot, { rotation: -1.2, y: -10, duration: 0.8, ease: 'expo.out', overwrite: 'auto' }); });
    p.addEventListener('pointerleave', function () { gsap.to(shot, { rotation: 0, y: 0, duration: 0.8, ease: 'expo.out', overwrite: 'auto' }); });
  }

  function common(view, opts) {
    view.querySelectorAll('[data-split]').forEach(function (h) { if (!h.closest('[data-hwork]') || !opts.horizontal) splitReveal(h); else splitReveal(h); });
    view.querySelectorAll('[data-script]').forEach(function (s) {
      gsap.fromTo(s, { clipPath: 'inset(-30% 100% -30% 0)' }, { clipPath: 'inset(-30% 0% -30% 0)', duration: 1.2, ease: 'power2.inOut', scrollTrigger: { trigger: s, start: 'top 90%', toggleActions: TA } });
    });
    view.querySelectorAll('[data-note]').forEach(function (n) {
      if (opts.horizontal && n.closest('.hpanel')) return; // handled by horizontal
      var tl = noteAnim(n);
      if (n.closest('.hero') || n.closest('.page-hero')) { tl.delay(heroNoteDelay); tl.play(); }
      else ScrollTrigger.create({ trigger: n, start: 'top 88%', onEnter: function () { tl.play(); }, onLeaveBack: function () { tl.reverse(); } });
    });
    var reveals = view.querySelectorAll('[data-reveal]');
    reveals.forEach(function (el) {
      gsap.fromTo(el, { y: 60, autoAlpha: 0, filter: 'blur(6px)' }, { y: 0, autoAlpha: 1, filter: 'blur(0px)', duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: TA } });
    });
    view.querySelectorAll('[data-reveal-group]').forEach(function (g) {
      gsap.fromTo(g.children, { y: 50, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.08, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: g, start: 'top 88%', toggleActions: TA } });
    });
    view.querySelectorAll('.plate').forEach(function (p) {
      plateHover(p);
      if (p.hasAttribute('data-hero-collage')) {
        var s0 = p.querySelector('.shot');
        if (s0) gsap.fromTo(s0, { yPercent: 0 }, { yPercent: -10, ease: 'none', scrollTrigger: { trigger: p, start: 'top 20%', end: 'bottom top', scrub: true } });
        return;
      }
      if (opts.horizontal && p.closest('.hpanel')) return;
      plateFx(p);
    });
    view.querySelectorAll('[data-photo]').forEach(function (ph) {
      var img = ph.querySelector('img');
      var tl = gsap.timeline({ scrollTrigger: { trigger: ph, start: 'top 88%', toggleActions: TA } });
      tl.fromTo(ph, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(-20% -20% -20% -20%)', duration: 1.3, ease: 'expo.inOut' });
      if (img) tl.from(img, { scale: 1.25, duration: 1.8, ease: 'expo.out' }, 0.1);
    });
    view.querySelectorAll('[data-expand]').forEach(function (sec) {
      gsap.fromTo(sec, { clipPath: 'inset(0% 3.5% 0% 3.5% round 32px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top 25%', scrub: true } });
    });
    view.querySelectorAll('.plan').forEach(function (pl) {
      if (!finePointer) return;
      var rx = gsap.quickTo(pl, 'rotationX', { duration: 0.6 }), ry = gsap.quickTo(pl, 'rotationY', { duration: 0.6 });
      gsap.set(pl, { transformPerspective: 900 });
      pl.addEventListener('pointermove', function (e) { var r = pl.getBoundingClientRect(); ry(((e.clientX - r.left) / r.width - 0.5) * 10); rx(((e.clientY - r.top) / r.height - 0.5) * -10); });
      pl.addEventListener('pointerleave', function () { rx(0); ry(0); });
    });
    if (finePointer) view.querySelectorAll('[data-magnetic]').forEach(magnetic);
    // smoother effects for this view
    effectTriggers = smoother.effects(view.querySelectorAll('[data-speed], [data-lag]'));
    view.querySelectorAll('.section-head .script, .note').forEach(function (el) {
      if (el.closest('.hpanel') && opts.horizontal) return;
      effectTriggers = effectTriggers.concat(smoother.effects(el, { lag: 0.18 }));
    });
  }

  function magnetic(el) {
    var xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.5)' });
    var yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.5)' });
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * 0.3);
      yTo((e.clientY - (r.top + r.height / 2)) * 0.4);
    });
    el.addEventListener('pointerleave', function () { xTo(0); yTo(0); });
  }

  function horizontalWork(view) {
    var sec = view.querySelector('[data-hwork]');
    if (!sec) return null;
    var pin = sec.querySelector('.hwork-pin');
    var track = sec.querySelector('.hwork-track');
    var panels = track.querySelectorAll('.hpanel:not(.hpanel-end)');
    var bar = sec.querySelector('[data-bar]');
    var count = sec.querySelector('[data-count]');
    function dist() { return Math.max(0, track.scrollWidth - window.innerWidth); }
    var anim = gsap.to(track, {
      x: function () { return -dist(); }, ease: 'none',
      scrollTrigger: {
        trigger: sec, pin: pin, start: 'top top', end: function () { return '+=' + dist(); },
        scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
        onUpdate: function (self) {
          if (bar) gsap.set(bar, { scaleX: self.progress });
          var n = Math.min(panels.length, Math.floor(self.progress * (panels.length + 0.6)) + 1);
          if (count) count.textContent = '0' + n;
        }
      }
    });
    panels.forEach(function (pn) {
      var p = pn.querySelector('.plate');
      if (p) plateFx(p, anim);
      var txt = pn.querySelector('.proj-text');
      if (txt) gsap.from(txt.children, { x: 80, autoAlpha: 0, stagger: 0.07, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: pn, containerAnimation: anim, start: 'left 70%', toggleActions: TA } });
      var n = pn.querySelector('[data-note]');
      if (n) { var tl = noteAnim(n); ScrollTrigger.create({ trigger: pn, containerAnimation: anim, start: 'left 55%', onEnter: function () { tl.play(); }, onLeaveBack: function () { tl.reverse(); } }); }
    });
    var end = track.querySelector('.hpanel-end');
    if (end) gsap.from(end, { scale: 0.85, rotation: 3, autoAlpha: 0, ease: 'power2.out', scrollTrigger: { trigger: end, containerAnimation: anim, start: 'left right', end: 'left 60%', scrub: true } });
    return anim;
  }

  function home(view, opts) {
    // hero exit parallax
    var hero = view.querySelector('[data-hero]');
    if (hero) {
      var lines = hero.querySelectorAll('[data-hero-title] .line');
      var ex = gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      if (lines.length) ex.to(lines, { y: function (i) { return -90 * (i + 1); }, ease: 'none' }, 0);
      ex.to(hero.querySelector('[data-hero-script]'), { x: 140, ease: 'none' }, 0)
        .to(hero.querySelector('.hero-row'), { y: -60, ease: 'none' }, 0)
        .to(hero.querySelector('[data-hero-collage]'), { rotation: -2, scale: 0.96, ease: 'none' }, 0);
    }
    // marquee with scroll direction + velocity
    var mTrack = view.querySelector('.marquee-in');
    if (mTrack) {
      var loop = gsap.fromTo(mTrack, { xPercent: 0 }, { xPercent: -50, duration: 28, ease: 'none', repeat: -1 });
      ScrollTrigger.create({ trigger: mTrack, start: 'top bottom', end: 'bottom top', onUpdate: function (self) {
        var v = gsap.utils.clamp(1, 6, Math.abs(self.getVelocity()) / 250);
        gsap.to(loop, { timeScale: self.direction * v, duration: 0.25, overwrite: true });
        gsap.to(loop, { timeScale: self.direction, duration: 1.4, delay: 0.25, ease: 'power2.out' });
      } });
    }
    // services rows
    view.querySelectorAll('[data-svc]').forEach(function (row) {
      var tl = gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 88%', toggleActions: TA } });
      tl.from(row.children, { y: 50, autoAlpha: 0, stagger: 0.1, duration: 0.9 }, 0)
        .from(row.querySelectorAll('.chips li'), { scale: 0.6, autoAlpha: 0, stagger: 0.05, duration: 0.6, ease: 'back.out(2.2)' }, 0.3);
    });
    // process
    var proc = view.querySelector('[data-process]');
    if (proc) {
      var fill = proc.querySelector('.process-fill');
      var track2 = proc.querySelector('.process-track');
      gsap.to(fill, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: track2, start: 'top 62%', end: 'bottom 55%', scrub: 0.5 } });
      proc.querySelectorAll('.step').forEach(function (s) {
        gsap.fromTo(s, { x: 60, autoAlpha: 0.12 }, { x: 0, autoAlpha: 1, duration: 0.9, scrollTrigger: { trigger: s, start: 'top 66%', toggleActions: TA,
          onEnter: function () { s.classList.add('is-on'); gsap.fromTo(s.querySelector('.dot'), { scale: 0.4 }, { scale: 1, duration: 0.6, ease: 'back.out(3)' }); },
          onLeaveBack: function () { s.classList.remove('is-on'); } } });
      });
      if (opts.wide) ScrollTrigger.create({ trigger: proc.querySelector('[data-process-head]'), start: 'top 130px', endTrigger: track2, end: 'bottom 72%', pin: true, pinSpacing: false });
    }
    // testimonial words
    var q = view.querySelector('[data-words]');
    if (q) {
      var sp = SplitText.create(q, { type: 'words' });
      gsap.fromTo(sp.words, { opacity: 0.12, y: 12 }, { opacity: 1, y: 0, stagger: 0.08, ease: 'none', scrollTrigger: { trigger: q, start: 'top 82%', end: 'bottom 45%', scrub: 0.6 } });
    }
    // collage tilt
    var col = view.querySelector('.collage');
    if (col && finePointer) {
      gsap.set(col, { transformPerspective: 1100 });
      var rx = gsap.quickTo(col, 'rotationX', { duration: 0.8 }), ry = gsap.quickTo(col, 'rotationY', { duration: 0.8 });
      col.addEventListener('pointermove', function (e) { var r = col.getBoundingClientRect(); ry(((e.clientX - r.left) / r.width - 0.5) * 8); rx(((e.clientY - r.top) / r.height - 0.5) * -8); });
      col.addEventListener('pointerleave', function () { rx(0); ry(0); });
    }
    // CTA heading drift
    var cta = view.querySelector('.cta h2');
    if (cta) gsap.fromTo(cta, { xPercent: -4 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: cta, start: 'top bottom', end: 'top 30%', scrub: true } });
  }

  var lastWide = null;
  function initView(name) {
    if (ctx) ctx.revert();
    effectTriggers.forEach(function (t) { t && t.kill && t.kill(); });
    effectTriggers = [];
    var view = views[name];
    var wide = window.innerWidth >= 1024;
    lastWide = wide;
    var horizontal = name === 'home' && wide;
    root.classList.toggle('is-horizontal', horizontal);
    var intro;
    ctx = gsap.context(function () {
      intro = heroIntro(view);
      var opts = { horizontal: horizontal, wide: wide };
      if (horizontal) horizontalWork(view);
      common(view, opts);
      if (name === 'home') home(view, opts);
    }, view);
    ScrollTrigger.refresh();
    return intro;
  }

  var rT;
  window.addEventListener('resize', function () {
    clearTimeout(rT);
    rT = setTimeout(function () {
      root.style.setProperty('--hdr', header.offsetHeight + 'px');
      var wide = window.innerWidth >= 1024;
      if (wide !== lastWide && current) { var i2 = initView(current); if (i2) i2.progress(1); }
    }, 250);
  });

  // ---------- routing with a two layer curtain ----------
  function go(name, first) {
    if (busy) return;
    if (name === current) return;
    busy = true;
    curtainLabel.textContent = views[name].dataset.label || name;
    var tl = gsap.timeline({ onComplete: function () { busy = false; gsap.set([curtain, curtainB], { yPercent: 100 }); } });
    tl.set([curtain, curtainB], { yPercent: 100 })
      .set(curtainLabel, { clipPath: 'inset(-30% 100% -30% 0)' })
      .to(views[current], { y: -90, scale: 0.97, autoAlpha: 0.4, transformOrigin: '50% 0%', duration: 0.8, ease: 'power3.in' }, 0)
      .to(curtainB, { yPercent: 0, duration: 0.7, ease: 'power4.inOut' }, 0)
      .to(curtain, { yPercent: 0, duration: 0.7, ease: 'power4.inOut' }, 0.1)
      .to(curtainLabel, { clipPath: 'inset(-30% 0% -30% 0)', duration: 0.65, ease: 'power2.inOut' }, 0.55)
      .add(function () {
        if (document.body.classList.contains('menu-open')) closeMenu(true);
        var oldView = views[current];
        show(name);
        gsap.set(oldView, { clearProps: 'transform,opacity,visibility' });
        smoother.scrollTop(0);
        gsap.set(header, { yPercent: 0 });
        var intro = initView(name);
        if (intro) { intro.pause(0); gsap.delayedCall(0.45, function () { intro.play(0); }); }
        var h1 = views[name].querySelector('h1');
        if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
      }, 1.25)
      .set(curtainB, { yPercent: 0 }, 1.3)
      .to(curtain, { yPercent: -100, duration: 0.85, ease: 'power4.inOut' }, 1.35)
      .to(curtainB, { yPercent: -100, duration: 0.85, ease: 'power4.inOut' }, 1.45)
      .fromTo(views[name], { y: 120 }, { y: 0, duration: 1.2, ease: 'power4.out', immediateRender: false, clearProps: 'transform' }, 1.4);
  }

  window.addEventListener('hashchange', function () { go(routeFromHash()); });

  // ---------- loader ----------
  function playLoader(done) {
    var seen = false;
    try { seen = sessionStorage.getItem('dz-intro') === '1'; } catch (e) {}
    if (seen) { gsap.set(loader, { display: 'none' }); done(); return; }
    try { sessionStorage.setItem('dz-intro', '1'); } catch (e) {}
    var tl = gsap.timeline();
    tl.from(loader.querySelectorAll('.word span'), { yPercent: 130, rotation: 8, autoAlpha: 0, stagger: 0.05, duration: 0.8, ease: 'power4.out' })
      .to(loader.querySelector('.sig'), { clipPath: 'inset(0 0% 0 0)', duration: 1, ease: 'power2.inOut' }, '-=0.35')
      .to(loader.querySelector('.loader-bar'), { scaleX: 1, duration: 1.6, ease: 'power2.inOut' }, 0)
      .to(loader.querySelectorAll('.word span, .sig'), { yPercent: -120, autoAlpha: 0, stagger: 0.02, duration: 0.6, ease: 'power3.in' }, '+=0.1')
      .to(loader, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1, ease: 'expo.inOut', onStart: done }, '-=0.2')
      .set(loader, { display: 'none' });
  }

  // ---------- menu, chips, form, filters ----------
  var menuTl;
  function setupMenu(animated) {
    var btn = document.querySelector('.menu-btn');
    var menu = document.getElementById('mobile-menu');
    var closeBtn = menu.querySelector('.close');
    btn.addEventListener('click', function () { openMenu(); });
    closeBtn.addEventListener('click', function () { closeMenu(); });
    menu.querySelectorAll('nav a').forEach(function (a) { a.addEventListener('click', function () { if (!animated) closeMenu(true); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) closeMenu(); });
    function openMenu() {
      document.body.classList.add('menu-open');
      btn.setAttribute('aria-expanded', 'true');
      if (animated) {
        menuTl = gsap.timeline();
        menuTl.set(menu, { visibility: 'visible' })
          .fromTo(menu, { clipPath: 'circle(0% at 92% 4%)' }, { clipPath: 'circle(150% at 92% 4%)', duration: 0.8, ease: 'power3.inOut' })
          .from(menu.querySelectorAll('nav a span'), { yPercent: 110, stagger: 0.06, duration: 0.7, ease: 'power4.out' }, '-=0.35');
      } else menu.style.visibility = 'visible';
      closeBtn.focus();
    }
    window.closeMenu = closeMenu;
    function closeMenu(instant) {
      document.body.classList.remove('menu-open');
      btn.setAttribute('aria-expanded', 'false');
      if (animated && !instant) gsap.to(menu, { clipPath: 'circle(0% at 92% 4%)', duration: 0.6, ease: 'power3.inOut', onComplete: function () { menu.style.visibility = 'hidden'; } });
      else menu.style.visibility = 'hidden';
      btn.focus({ preventScroll: true });
    }
  }
  function closeMenu(instant) { if (window.closeMenu) window.closeMenu(instant); }

  function setupChips() {
    document.querySelectorAll('.chip-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        var on = b.getAttribute('aria-pressed') === 'true';
        b.setAttribute('aria-pressed', on ? 'false' : 'true');
        if (MOTION) gsap.fromTo(b, { scale: 0.92 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
      });
    });
  }

  function setupForm() {
    var form = document.querySelector('[data-brief]');
    if (!form) return;
    var status = form.querySelector('.form-status');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = form.elements.name.value.trim();
      var email = form.elements.email.value.trim();
      status.classList.remove('err');
      if (!name || !/^\S+@\S+\.\S+$/.test(email)) {
        status.classList.add('err');
        status.textContent = !name ? 'Add your name so I know who to reply to.' : 'Add a valid email so I can reply.';
        (!name ? form.elements.name : form.elements.email).focus();
        return;
      }
      var picks = Array.prototype.map.call(form.querySelectorAll('.chip-btn[aria-pressed="true"]'), function (b) { return b.textContent; });
      var org = form.elements.org.value.trim();
      var lines = [
        'Hi Denis,', '',
        'Name: ' + name,
        'Organisation: ' + (org || 'Not given'),
        'Email: ' + email,
        'Needs: ' + (picks.join(', ') || 'Not sure yet'),
        'Budget: ' + form.elements.budget.value,
        'Start: ' + form.elements.time.value, '',
        form.elements.msg.value.trim()
      ];
      var subject = 'New project brief' + (org ? ' from ' + org : '');
      var href = 'mailto:' + CONTACT_EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n'));
      status.innerHTML = 'Opening your email app with your brief. If nothing opens, <a href="' + href + '">tap here to send it</a>.';
      window.location.href = href;
    });
  }

  function setupFilters(animated) {
    var btns = document.querySelectorAll('[data-filter]');
    var cards = document.querySelectorAll('.work-card');
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var f = b.dataset.filter;
        btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        var state = animated ? Flip.getState(cards) : null;
        cards.forEach(function (c) { c.hidden = !(f === 'all' || c.dataset.cat === f); });
        if (animated) {
          Flip.from(state, {
            duration: 0.7, ease: 'power3.inOut', absolute: true, scale: true,
            onEnter: function (els) { return gsap.fromTo(els, { autoAlpha: 0, scale: 0.9 }, { autoAlpha: 1, scale: 1, duration: 0.6 }); },
            onLeave: function (els) { return gsap.to(els, { autoAlpha: 0, scale: 0.9, duration: 0.4 }); },
            onComplete: function () { ScrollTrigger.refresh(); }
          });
        }
      });
    });
  }

  setupMenu(true);
  setupChips();
  setupForm();
  setupFilters(true);

  // ---------- start ----------
  var firstRoute = routeFromHash();
  show(firstRoute);
  var started = false;
  function start() {
    if (started) return; started = true;
    var seen = false;
    try { seen = sessionStorage.getItem('dz-intro') === '1'; } catch (e) {}
    if (!seen) heroNoteDelay = 3.1;
    var intro = initView(firstRoute);
    heroNoteDelay = 1.6;
    if (intro) intro.pause(0);
    playLoader(function () { if (intro) intro.play(0); });
  }
  var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  Promise.race([fontsReady, new Promise(function (r) { setTimeout(r, 2500); })]).then(start);
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
