/* HAZIQ Technologies Limited · www.haziqtechbd.com · fifth edition */

/* ---------- settings you can change ---------- */
// Free form key from web3forms.com for info@haziqtechbd.com. Leave empty and the form opens the visitor's email app instead.
var W3F_KEY = '';
// Support WhatsApp number with country code, digits only, for example '8801712345678'. Leave empty to show "coming soon".
var WHATSAPP = '';
/* ---------------------------------------------- */

(function () {
  var root = document.documentElement, bn = root.lang === 'bn';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return [].slice.call((el || document).querySelectorAll(s)); };
  var digits = function (s) { s = String(s); return bn ? s.replace(/[0-9]/g, function (d) { return '০১২৩৪৫৬৭৮৯'[d]; }) : s; };
  var watch = function (el, fn) {               // fn(true|false) as el comes on and off the screen
    if (!('IntersectionObserver' in window)) { fn(true); return; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { fn(e.isIntersecting); }); }, { threshold: 0.08 }).observe(el);
  };
  var nums = function (s) { return s ? s.split(' ').filter(Boolean).map(Number) : null; };

  /* theme: follows the device until the visitor chooses */
  var themeBtn = $('.theme-sw');
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var cur = root.getAttribute('data-theme');
    if (!cur) cur = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    var next = cur === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('hz-theme', next); } catch (e) {}
  });

  /* small-screen menu */
  var menuBtn = $('.menu-sw'), mnav = document.getElementById('mnav');
  if (menuBtn && mnav) {
    var label = $('.menu-t', menuBtn), open = label ? label.textContent : '';
    var setMenu = function (on) {
      menuBtn.setAttribute('aria-expanded', on ? 'true' : 'false'); mnav.hidden = !on;
      if (label) label.textContent = on ? (bn ? 'বন্ধ' : 'Close') : open;
    };
    menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !mnav.hidden) { setMenu(false); menuBtn.focus(); } });
    window.addEventListener('resize', function () { if (window.innerWidth > 1260) setMenu(false); });
  }

  /* reading progress under the header */
  var bar = $('.progress span');
  if (bar) {
    var tick = false;
    var upd = function () { var h = document.documentElement.scrollHeight - innerHeight; bar.style.setProperty('--sp', h > 0 ? Math.min(1, scrollY / h) : 0); tick = false; };
    window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true }); upd();
  }

  /* ================================================================ diagrams on a loop
     Each figure[data-loop] has a length (data-dur, seconds) and the moments its story moves on (data-ph, fractions of the loop).
     Elements carry data-on / data-bad / data-dim / data-ok with the moments they take that state.
     Packets (data-pk) ride along a path: data-n laps inside the window data-w, starting at offset data-o.
     A figure only runs while it is on screen. With reduced motion it stays on the moment baked into the HTML. */
  var loops = [], running = false;
  var Loop = function (fig) {
    var self = this;
    self.fig = fig; self.D = parseFloat(fig.getAttribute('data-dur')) * 1000;
    self.ph = nums(fig.getAttribute('data-ph')) || [0];
    self.cur = -1; self.acc = Math.random() * 0; self.last = null; self.on = false;
    self.st = $$('[data-on],[data-bad],[data-dim],[data-ok]', fig).map(function (el) {
      return { el: el, on: nums(el.getAttribute('data-on')), bad: nums(el.getAttribute('data-bad')), dim: nums(el.getAttribute('data-dim')), ok: nums(el.getAttribute('data-ok')) };
    });
    self.svgs = $$('svg.dgs', fig).map(function (svg) {
      return { svg: svg, pk: $$('[data-pk]', svg).map(function (el) {
        var w = nums(el.getAttribute('data-w')) || [0, 1];
        var mp = el.getAttribute('data-map'), mt = null, mv = null;
        if (mp) { mt = []; mv = []; mp.split(' ').forEach(function (pr) { var a = pr.split(':'); mt.push(+a[0]); mv.push(+a[1]); }); w = [mt[0], mt[mt.length - 1]]; }
        return { el: el, id: el.getAttribute('data-pk'), path: null, len: 0, n: parseFloat(el.getAttribute('data-n')) || 1, o: parseFloat(el.getAttribute('data-o')) || 0, w0: w[0], w1: w[1], mt: mt, mv: mv, vis: false };
      }) };
    });
    watch(fig, function (v) { self.on = v; fig.classList.toggle('live', v); if (v) start(); });
  };
  Loop.prototype.phase = function (i) {
    if (i === this.cur) return; this.cur = i;
    this.fig.setAttribute('data-p', i);
    var has = function (a) { return a && a.indexOf(i) >= 0; };
    this.st.forEach(function (s) {
      var c = s.el.classList;
      if (s.on) c.toggle('on', has(s.on)); if (s.bad) c.toggle('bad', has(s.bad));
      if (s.dim) c.toggle('dim', has(s.dim)); if (s.ok) c.toggle('ok', has(s.ok));
    });
  };
  Loop.prototype.frame = function (now) {
    if (this.last !== null) this.acc += Math.min(80, now - this.last);
    this.last = now;
    var t = (this.acc % this.D) / this.D, i = 0;
    for (var k = 0; k < this.ph.length; k++) if (t >= this.ph[k]) i = k;
    this.phase(i);
    for (var s = 0; s < this.svgs.length; s++) {
      var S = this.svgs[s];
      if (!S.svg.getBoundingClientRect().width) continue;
      for (var j = 0; j < S.pk.length; j++) {
        var P = S.pk[j];
        if (!P.path) { P.path = document.getElementById(P.id); if (!P.path) continue; P.len = P.path.getTotalLength(); }
        var inW = t >= P.w0 && t < P.w1;
        if (!inW) { if (P.vis) { P.el.style.opacity = 0; P.vis = false; } continue; }
        var p, op;
        if (P.mt) {
          var q = 0; while (q < P.mt.length - 2 && t > P.mt[q + 1]) q++;
          var span = P.mt[q + 1] - P.mt[q], g = span > 0 ? (t - P.mt[q]) / span : 1;
          g = g < 0.5 ? 2 * g * g : 1 - Math.pow(-2 * g + 2, 2) / 2;
          p = P.mv[q] + (P.mv[q + 1] - P.mv[q]) * g;
          op = Math.max(0, Math.min(1, (t - P.w0) * 30, (P.w1 - t) * 30));
        } else {
          var f = (t - P.w0) / (P.w1 - P.w0); p = (f * P.n + P.o) % 1;
          op = Math.max(0, Math.min(1, p * 14, (1 - p) * 14));
        }
        var pt = P.path.getPointAtLength(Math.max(0, Math.min(1, p)) * P.len);
        P.el.setAttribute('transform', 'translate(' + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1) + ')');
        P.el.style.opacity = op;
        P.vis = true;
      }
    }
  };
  var tickAll = function (now) {
    var any = false;
    loops.forEach(function (L) { if (L.on) { any = true; L.frame(now); } else L.last = null; });
    if (any && !document.hidden) requestAnimationFrame(tickAll); else running = false;
  };
  var start = function () { if (!running && !reduce) { running = true; requestAnimationFrame(tickAll); } };
  if (!reduce) {
    $$('figure[data-loop]').forEach(function (f) { loops.push(new Loop(f)); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) start(); });
  }

  /* ================================================================ the year follows the visitor's date */
  var Y = new Date().getFullYear();
  if (Y >= 2026) {
    $$('[data-yr]').forEach(function (el) { el.textContent = digits(Y); });
    document.title = document.title.replace(/20\d\d|২০[০-৯][০-৯]/, bn ? digits(Y) : String(Y));
  }

  /* ================================================================ the chapter rail: one line through the page */
  $$('.flow').forEach(function (fl) {
    var rail = $('.rail', fl), chaps = $$('.chap', fl);
    if (!rail) return;
    var t = false;
    var upd = function () {
      t = false;
      var r = rail.getBoundingClientRect(), mid = innerHeight * 0.55;
      var p = Math.max(0, Math.min(1, (mid - r.top) / Math.max(1, r.height)));
      rail.style.setProperty('--rp', p.toFixed(4));
      chaps.forEach(function (c) { c.classList.toggle('past', c.getBoundingClientRect().top < mid); });
    };
    window.addEventListener('scroll', function () { if (!t) { t = true; requestAnimationFrame(upd); } }, { passive: true });
    window.addEventListener('resize', upd); upd();
  });

  /* chapters come in once */
  var rvs = $$('.rv');
  if (reduce || !('IntersectionObserver' in window)) rvs.forEach(function (el) { el.classList.add('in'); });
  else {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    rvs.forEach(function (el) { io.observe(el); });
  }

  /* numbers count up once */
  $$('[data-count]').forEach(function (el) {
    var to = parseInt(el.getAttribute('data-count'), 10); if (reduce || !to) return;
    var done = false;
    watch(el, function (vis) {
      if (!vis || done) return; done = true;
      var t0 = null, dur = 900;
      var step = function (now) { if (!t0) t0 = now; var k = Math.min(1, (now - t0) / dur); el.textContent = digits(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); };
      el.textContent = digits(0); requestAnimationFrame(step);
    });
  });

  /* what's changing: the jump bar follows the reader */
  var jl = $$('.jump a');
  if (jl.length && 'IntersectionObserver' in window) {
    var jo = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) jl.forEach(function (a) { var on = a.getAttribute('href') === '#' + e.target.id; a.classList.toggle('on', on); if (on && a.scrollIntoView) a.parentNode.parentNode.scrollLeft = a.offsetLeft - 20; }); });
    }, { rootMargin: '-40% 0px -55% 0px' });
    $$('.sa').forEach(function (s) { jo.observe(s); });
  }

  /* floating contact panel and back to top */
  $$('[data-fab]').forEach(function (fb) {
    var btn = $('.fab-b', fb), pan = $('.fab-p', fb), top = $('.fab-top', fb), lab = $('.fab-t', fb);
    var set = function (on) { btn.setAttribute('aria-expanded', on ? 'true' : 'false'); pan.hidden = !on; if (lab) lab.textContent = btn.getAttribute(on ? 'data-close' : 'data-open'); };
    btn.addEventListener('click', function () { set(btn.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('click', function (e) { if (!fb.contains(e.target)) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !pan.hidden) { set(false); btn.focus(); } });
    var tk = false, upd = function () { tk = false; top.hidden = scrollY < innerHeight * 0.9; };
    window.addEventListener('scroll', function () { if (!tk) { tk = true; requestAnimationFrame(upd); } }, { passive: true }); upd();
    top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); var m = document.getElementById('main'); if (m) { m.setAttribute('tabindex', '-1'); m.focus({ preventScroll: true }); } });
  });

  /* ================================================================ lists that step through on their own
     [data-cycle] lights its [data-ci] items in turn; hovering, focusing or tapping one holds it for a while. */
  $$('[data-cycle]').forEach(function (box) {
    var items = $$('[data-ci]', box), n = 0, cur = -1, hold = 0, live = false, timer = null;
    items.forEach(function (el) { n = Math.max(n, +el.getAttribute('data-ci') + 1); });
    var per = parseInt(box.getAttribute('data-int'), 10) || 3000;
    var set = function (i) {
      cur = i;
      items.forEach(function (el) { var k = +el.getAttribute('data-ci'); el.classList.toggle('on', k === i); el.classList.toggle('done', k < i); });
    };
    items.forEach(function (el) {
      var k = +el.getAttribute('data-ci');
      var pick = function () { hold = Date.now() + 9000; set(k); };
      el.addEventListener('mouseenter', pick); el.addEventListener('focusin', pick);
    });
    set(0);
    if (reduce) { set(-1); items.forEach(function (el) { el.classList.add('done'); }); return; }
    timer = setInterval(function () { if (live && Date.now() > hold) set((cur + 1) % n); }, per);
    watch(box, function (v) { live = v; });
  });

  /* sectors as tabs, moving on by themselves until someone chooses */
  $$('[data-tabs]').forEach(function (tb) {
    var btns = $$('.st-b', tb), pans = $$('.sp', tb), cur = 0, timer = null, live = false, stopped = false;
    var set = function (i, focus) {
      cur = i;
      btns.forEach(function (b, j) { b.setAttribute('aria-selected', j === i ? 'true' : 'false'); b.tabIndex = j === i ? 0 : -1; });
      pans.forEach(function (p, j) { p.classList.toggle('on', j === i); });
      if (focus) btns[i].focus();
      if (!stopped && !reduce) { tb.classList.remove('auto'); void tb.offsetWidth; tb.classList.add('auto'); }
    };
    var stop = function () { stopped = true; clearInterval(timer); tb.classList.remove('auto'); };
    var go = function () { clearInterval(timer); if (reduce) return; tb.classList.add('auto'); timer = setInterval(function () { if (live && !stopped) set((cur + 1) % btns.length); }, 5000); };
    btns.forEach(function (b, j) {
      b.addEventListener('click', function () { stop(); set(j); });
      b.addEventListener('keydown', function (e) {
        var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (d) { e.preventDefault(); stop(); set((cur + d + btns.length) % btns.length, true); }
      });
    });
    tb.addEventListener('mouseenter', function () { if (!stopped) { clearInterval(timer); tb.classList.remove('auto'); } });
    tb.addEventListener('mouseleave', function () { if (!stopped && live) { set(cur); go(); } });
    set(0);
    watch(tb, function (v) { live = v; if (v && !stopped) go(); else clearInterval(timer); });
  });

  /* partners: filter by practice */
  $$('[data-filter]').forEach(function (fl) {
    var chips = $$('.chip', fl), items = $$('.partner', fl);
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        var f = c.getAttribute('data-f');
        chips.forEach(function (x) { var on = x === c; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
        items.forEach(function (it) { it.classList.toggle('hide', f !== 'all' && (' ' + it.getAttribute('data-prac') + ' ').indexOf(' ' + f + ' ') < 0); });
      });
    });
  });

  /* glossary: search and filter */
  $$('[data-gloss]').forEach(function (gl) {
    var input = $('#gl-q', gl), chips = $$('.chip', gl), items = $$('.gl-i', gl), groups = $$('.gl-g', gl), none = $('.gl-none', gl), cat = 'all';
    var apply = function () {
      var qv = (input.value || '').trim().toLowerCase(), shown = 0;
      items.forEach(function (it) {
        var ok = (cat === 'all' || it.getAttribute('data-cat') === cat) && (!qv || it.getAttribute('data-s').indexOf(qv) >= 0);
        it.classList.toggle('hide', !ok); if (ok) shown++;
      });
      groups.forEach(function (g) { g.classList.toggle('hide', !$$('.gl-i:not(.hide)', g).length); });
      none.hidden = shown > 0;
    };
    input.addEventListener('input', apply);
    chips.forEach(function (c) { c.addEventListener('click', function () { cat = c.getAttribute('data-f'); chips.forEach(function (x) { var on = x === c; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); apply(); }); });
  });

  /* yes / not yet buttons */
  var yn = function (box, cb) {
    $$('.yn', box).forEach(function (g) {
      var bs = $$('button', g);
      bs.forEach(function (b) { b.addEventListener('click', function () { bs.forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); g.setAttribute('data-v', b.getAttribute('data-v')); cb(); }); });
    });
  };
  $$('[data-check]').forEach(function (ck) {
    var sc = $('.sc-score', ck), msg = $('.sc-msg', ck);
    var upd = function () {
      var gs = $$('.yn', ck), yes = gs.filter(function (g) { return g.getAttribute('data-v') === '1'; }).length;
      sc.textContent = ck.getAttribute('data-score').replace('{n}', digits(yes));
      msg.textContent = ck.getAttribute(yes >= 5 ? 'data-hi' : yes >= 3 ? 'data-mid' : 'data-lo');
    };
    yn(ck, upd); upd();
  });
  $$('[data-chooser]').forEach(function (ch) {
    var plans = JSON.parse(ch.getAttribute('data-plans')), why = JSON.parse(ch.getAttribute('data-why'));
    var pl = $('.ch-plan', ch), wy = $('.ch-why', ch), cells = $$('[data-plan]');
    var upd = function () {
      var v = {}; $$('.yn', ch).forEach(function (g) { v[g.getAttribute('data-k')] = g.getAttribute('data-v'); });
      var k = v.hour === '1' ? 'critical' : v.after === '1' ? 'business' : 'essential';
      pl.textContent = plans[k]; wy.textContent = why[k];
      cells.forEach(function (c) { c.classList.toggle('pick', c.getAttribute('data-plan') === k); });
    };
    yn(ch, upd);
  });

  /* technical words: hover, focus or tap to see the meaning */
  var data = $('#gl-data'), tip = $('#tip');
  if (data && tip) {
    var gl = JSON.parse(data.textContent), owner = null, hideT = null;
    var place = function (el) {
      var r = el.getBoundingClientRect(), tw = Math.min(340, innerWidth - 32);
      tip.style.maxWidth = tw + 'px'; tip.hidden = false;
      var th = tip.offsetHeight, left = Math.max(16, Math.min(r.left + scrollX, scrollX + innerWidth - tw - 16));
      var top = r.bottom + scrollY + 10;
      if (r.bottom + th + 20 > innerHeight && r.top > th + 20) top = r.top + scrollY - th - 10;
      tip.style.left = left + 'px'; tip.style.top = top + 'px';
    };
    var show = function (el) {
      clearTimeout(hideT); var d = gl[el.getAttribute('data-t')]; if (!d) return;
      owner = el; $('.tip-t', tip).textContent = d[0]; $('.tip-d', tip).textContent = d[1]; $('.tip-a', tip).href = d[2];
      el.setAttribute('aria-describedby', 'tip'); place(el);
    };
    var hide = function () { hideT = setTimeout(function () { tip.hidden = true; if (owner) owner.removeAttribute('aria-describedby'); owner = null; }, 160); };
    var termOf = function (e) { return e.target && e.target.closest ? e.target.closest('.term') : null; };
    document.addEventListener('mouseover', function (e) { var t = termOf(e); if (t) show(t); });
    document.addEventListener('mouseout', function (e) { var t = termOf(e); if (t && !t.contains(e.relatedTarget)) hide(); });
    document.addEventListener('focusin', function (e) { var t = termOf(e); if (t) show(t); });
    document.addEventListener('focusout', function (e) { if (termOf(e)) hide(); });
    document.addEventListener('click', function (e) {
      var t = termOf(e);
      if (t) { e.preventDefault(); show(t); return; }
      if (!tip.hidden && !tip.contains(e.target)) { tip.hidden = true; owner = null; }
    });
    tip.addEventListener('mouseenter', function () { clearTimeout(hideT); });
    tip.addEventListener('mouseleave', hide);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { tip.hidden = true; owner = null; } });
    window.addEventListener('resize', function () { if (owner && !tip.hidden) place(owner); });
  }

  /* WhatsApp, once a number is set */
  if (WHATSAPP) $$('.fab-wa').forEach(function (el) {
    var a = document.createElement('a'); a.href = 'https://wa.me/' + WHATSAPP.replace(/\D/g, ''); a.rel = 'noopener'; a.className = 'fab-wa';
    a.innerHTML = el.innerHTML; var n = a.querySelector('[data-wa]'); if (n) { n.removeAttribute('data-wa'); n.textContent = '+' + WHATSAPP.replace(/\D/g, ''); }
    el.replaceWith(a);
  });
  if (WHATSAPP) $$('[data-wa]').forEach(function (el) {
    var a = document.createElement('a'); a.href = 'https://wa.me/' + WHATSAPP.replace(/\D/g, '');
    a.textContent = '+' + WHATSAPP.replace(/\D/g, ''); a.rel = 'noopener'; el.replaceWith(a);
  });

  /* footer: copy the office address */
  $$('.copy-addr').forEach(function (b) {
    var lab = b.textContent;
    b.addEventListener('click', function () {
      var t = b.getAttribute('data-copy'), done = function () { b.textContent = b.getAttribute('data-done'); setTimeout(function () { b.textContent = lab; }, 2400); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () {});
      else { var r = document.createElement('textarea'); r.value = t; r.style.position = 'fixed'; r.style.opacity = '0'; document.body.appendChild(r); r.select(); try { document.execCommand('copy'); done(); } catch (e) {} r.remove(); }
    });
  });

  /* enquiry form */
  var form = document.getElementById('enquiry');
  if (!form) return;
  var sm = (location.search.match(/[?&]sector=([a-z]+)/) || [])[1], secs = form.getAttribute('data-sectors');
  if (sm && secs) { try { var nm = JSON.parse(secs)[sm], ta = form.querySelector('textarea'); if (nm && ta && !ta.value) ta.value = form.getAttribute('data-spre') + nm + '\n\n'; } catch (e) {} }
  var status = $('.f-status', form), sel = $('select', form);
  var qm = (location.search.match(/[?&]topic=([^&]+)/) || [])[1];
  if (qm && sel) [].forEach.call(sel.options, function (o) { if (o.getAttribute('data-topic') === qm) sel.value = o.value; });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = null;
    $$('[required]', form).forEach(function (f) {
      var ok = f.value.trim() !== '' && (f.type !== 'email' || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.value.trim()));
      f.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (!ok && !bad) bad = f;
    });
    if (bad) { bad.focus(); return; }
    var F = form.elements;
    if (F['botcheck'].checked) return;
    var d = {
      name: F['name'].value.trim(), organisation: F['organisation'].value.trim(), email: F['email'].value.trim(), phone: F['phone'].value.trim(),
      topic: sel.value ? sel.options[sel.selectedIndex].text : (bn ? 'উল্লেখ নেই' : 'Not stated'), message: F['message'].value.trim()
    };
    var subject = 'Website enquiry: ' + d.topic + (d.organisation ? ' (' + d.organisation + ')' : '');
    if (!W3F_KEY) {
      var body = d.message + '\n\n' + d.name + (d.organisation ? '\n' + d.organisation : '') + '\n' + d.email + (d.phone ? '\n' + d.phone : '');
      status.className = 'f-status ok'; status.textContent = form.getAttribute('data-mail');
      location.href = 'mailto:info@haziqtechbd.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      return;
    }
    var btn = $('button[type=submit]', form), btnHtml = btn.innerHTML;
    btn.disabled = true; btn.textContent = form.getAttribute('data-sending');
    fetch('https://api.web3forms.com/submit', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ access_key: W3F_KEY, subject: subject, from_name: 'HAZIQ website', replyto: d.email,
        name: d.name, organisation: d.organisation, email: d.email, phone: d.phone, topic: d.topic, message: d.message, page_language: bn ? 'Bangla' : 'English' })
    }).then(function (r) { return r.json(); }).then(function (r) {
      if (!r.success) throw new Error();
      form.reset(); status.className = 'f-status ok'; status.textContent = form.getAttribute('data-ok');
    }).catch(function () {
      status.className = 'f-status err'; status.textContent = form.getAttribute('data-err');
    }).then(function () { btn.disabled = false; btn.innerHTML = btnHtml; });
  });
})();

/* phone menu: Solutions and Industries open and close to show their pages */
(function () {
  var btns = document.querySelectorAll('.m-tg');
  for (var i = 0; i < btns.length; i++) (function (b) {
    var list = document.getElementById(b.getAttribute('aria-controls'));
    if (!list) return;
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', on ? 'true' : 'false'); list.hidden = !on;
    });
  })(btns[i]);
})();
