(function () {
  'use strict';

  var hasGsap = function () {
    return typeof window.gsap !== 'undefined';
  };

  var ALLOWED_THEMES = {
    'color-red': 'css/color-red.css',
    'color-purple': 'css/color-purple.css',
    'color-malt': 'css/color-malt.css',
    'color-green': 'css/color-green.css',
    'color-blue': 'css/color-blue.css',
    'color-orange': 'css/color-orange.css'
  };

  var SECTIONS = ['#header', '#about', '#portfolio', '#blog', '#contact'];

  var loaderDismissed = false;
  function dismissLoader() {
    if (loaderDismissed) return;
    loaderDismissed = true;

    if (hasGsap()) {
      gsap.to('#loader', 0.8, { y: '-100%', opacity: 0 });
      gsap.to('#loader', 0, { display: 'none', delay: 0.8 });
      gsap.to('#header', 0, { display: 'block', delay: 0.2 });
      gsap.to('#navigation-content', 0, { display: 'flex', delay: 0.8 });
    } else {
      var loader = document.getElementById('loader');
      var header = document.getElementById('header');
      var nav = document.getElementById('navigation-content');
      if (loader) loader.style.display = 'none';
      if (header) header.style.display = 'block';
      if (nav) nav.style.display = 'flex';
    }
  }

  /* Dismiss loader on window load, with fallback timeout so slow external assets never block the site */
  if (document.readyState === 'complete') {
    dismissLoader();
  } else {
    $(window).on('load', dismissLoader);
    setTimeout(dismissLoader, 3000);
  }

  /* Color theme switcher — validates against allowlist and reuses a single <link> tag */
  $(function () {
    $('.color-panel').on('click', function (e) {
      e.preventDefault();
      $('.color-changer').toggleClass('color-changer-active');
    });

    $('.colors a').on('click', function (e) {
      e.preventDefault();
      var themeKey = $(this).attr('title');
      var href = ALLOWED_THEMES[themeKey];
      if (!href) return;

      var link = document.getElementById('theme-color-link');
      if (!link) {
        link = document.createElement('link');
        link.id = 'theme-color-link';
        link.rel = 'stylesheet';
        document.head.appendChild(link);
      }
      link.setAttribute('href', href);
    });
  });

  /* Fullscreen navigation drawer */
  $(function () {
    function openMenu() {
      var nav = document.getElementById('navigation-content');
      if (!nav) return;
      nav.style.display = 'flex';
      if (hasGsap()) {
        gsap.killTweensOf(nav);
        gsap.to(nav, 0.5, { y: 0 });
      } else {
        nav.style.transform = 'translateY(0)';
      }
    }

    function closeMenu() {
      var nav = document.getElementById('navigation-content');
      if (!nav) return;
      if (hasGsap()) {
        gsap.killTweensOf(nav);
        gsap.to(nav, 0.5, { y: '-100%' });
      } else {
        nav.style.transform = 'translateY(-200%)';
      }
    }

    $('.menubar').on('click', openMenu);
    $('.menubar').on('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openMenu();
      }
    });

    $('.navigation-close').on('click', closeMenu);
    $('.navigation-close').on('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        closeMenu();
      }
    });

    $(document).on('keydown', function (e) {
      if (e.key === 'Escape') {
        closeMenu();
      }
    });

    /* Safe section navigation with animation cleanup */
    function navigateTo(targetSelector) {
      var breaker = document.getElementById('breaker');
      var nav = document.getElementById('navigation-content');

      if (hasGsap()) {
        SECTIONS.forEach(function (sel) {
          gsap.killTweensOf(sel);
        });
        if (breaker) gsap.killTweensOf(breaker);
        if (nav) gsap.killTweensOf(nav);

        if (nav) {
          gsap.to(nav, 0, { y: '-100%', delay: 0.4 });
        }
        SECTIONS.forEach(function (sel) {
          if (sel !== targetSelector) {
            gsap.to(sel, 0, { display: 'none', delay: 0.4 });
          }
        });
        if (breaker) {
          gsap.set(breaker, { display: 'none' });
          gsap.to(breaker, 0, { display: 'block' });
          gsap.to(breaker, 0, { display: 'none', delay: 1.5 });
        }
        gsap.to(targetSelector, 0, { display: 'block', delay: 0.45 });
      } else {
        if (nav) nav.style.transform = 'translateY(-200%)';
        SECTIONS.forEach(function (sel) {
          var el = document.querySelector(sel);
          if (el) el.style.display = sel === targetSelector ? 'block' : 'none';
        });
      }

      window.scrollTo({ top: 0, behavior: 'auto' });
    }

    var navMap = {
      '#home-link': '#header',
      '#about-link': '#about',
      '#portfolio-link': '#portfolio',
      '#blog-link': '#blog',
      '#contact-link': '#contact'
    };

    Object.keys(navMap).forEach(function (linkSel) {
      $(linkSel).on('click', function (e) {
        e.preventDefault();
        navigateTo(navMap[linkSel]);
      });
    });

    $('.logo img, #navigation-bar img').on('click', function () {
      navigateTo('#header');
    });
  });

  /* Rotating headline text using safe textContent updates */
  $(function () {
    function TxtRotate(el, toRotate, period) {
      this.toRotate = toRotate;
      this.el = el;
      this.loopNum = 0;
      this.period = parseInt(period, 10) || 2000;
      this.txt = '';
      this.isDeleting = false;
      this.wrap = document.createElement('span');
      this.wrap.className = 'wrap';
      this.el.textContent = '';
      this.el.appendChild(this.wrap);
      this.tick();
    }

    TxtRotate.prototype.tick = function () {
      var i = this.loopNum % this.toRotate.length;
      var fullTxt = String(this.toRotate[i]);

      if (this.isDeleting) {
        this.txt = fullTxt.substring(0, this.txt.length - 1);
      } else {
        this.txt = fullTxt.substring(0, this.txt.length + 1);
      }

      this.wrap.textContent = this.txt;

      var self = this;
      var delta = 200 - Math.random() * 100;
      if (this.isDeleting) delta /= 2;

      if (!this.isDeleting && this.txt === fullTxt) {
        delta = this.period;
        this.isDeleting = true;
      } else if (this.isDeleting && this.txt === '') {
        this.isDeleting = false;
        this.loopNum++;
        delta = 100;
      }

      setTimeout(function () {
        self.tick();
      }, delta);
    };

    var elements = document.getElementsByClassName('txt-rotate');
    for (var i = 0; i < elements.length; i++) {
      var raw = elements[i].getAttribute('data-rotate');
      var period = elements[i].getAttribute('data-period');
      if (!raw) continue;
      try {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          new TxtRotate(elements[i], parsed, period);
        }
      } catch (_err) {
        // Ignore malformed data-rotate attribute
      }
    }
  });

  /* Custom cursor follower (desktop fine-pointer devices only) */
  $(function () {
    if (!hasGsap()) return;
    if (window.matchMedia && !window.matchMedia('(pointer: fine)').matches) return;

    var $cursor = $('.cursor');
    if (!$cursor.length) return;

    $(window).on('mousemove', function (e) {
      gsap.to($cursor, {
        x: e.clientX,
        y: e.clientY,
        duration: 0.15
      });
    });

    function cursorHover() {
      gsap.to($cursor, { scale: 1.4, opacity: 1 });
    }

    function cursorReset() {
      gsap.to($cursor, { scale: 1, opacity: 0.6 });
    }

    $('.menubar, a, .navigation-close').hover(cursorHover, cursorReset);
  });

  /* Header image slider (auto) */
  $(function () {
    var slides = $('.header-slider .slide');
    if (slides.length < 2) return;
    var idx = 0;
    setInterval(function () {
      slides.eq(idx).removeClass('active');
      idx = (idx + 1) % slides.length;
      slides.eq(idx).addClass('active');
    }, 3500);
  });

  /* Contact form: send message to email (FormSubmit) */
  $(function () {
    var form = document.getElementById('contact-form');
    if (!form) return;

    var status = form.querySelector('.form-status');
    var btn = form.querySelector('button[type=submit]');
    var next = form.querySelector('input[name=_next]');
    if (next) next.value = window.location.href.split('#')[0];

    function show(cls, msg) {
      if (!status) return;
      status.className = 'form-status ' + cls;
      status.textContent = msg;
    }

    function resetBtn() {
      if (!btn) return;
      btn.disabled = false;
      btn.textContent = 'Send Message';
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var honey = form.elements._honey;
      if (honey && honey.value) return;

      var nameVal = String((form.elements.name && form.elements.name.value) || '').trim();
      var emailVal = String((form.elements.email && form.elements.email.value) || '').trim();
      var subjectVal = String((form.elements.subject && form.elements.subject.value) || '').trim();
      var messageVal = String((form.elements.message && form.elements.message.value) || '').trim();

      if (!nameVal || !emailVal || !subjectVal || !messageVal) {
        show('err', 'Please fill out all fields before sending.');
        return;
      }

      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Sending...';
      }
      show('', '');

      fetch('https://formsubmit.co/ajax/mukeshbkonetvm@gmail.com', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(form)
      })
        .then(function (r) {
          return r.text().then(function (t) {
            var d = null;
            try {
              d = JSON.parse(t);
            } catch (_err) {}
            return { ok: r.ok, data: d };
          });
        })
        .then(function (res) {
          var d = res.data;
          if (res.ok && d && (d.success === true || d.success === 'true')) {
            show('ok', 'Thank you! Your message has been sent.');
            form.reset();
            resetBtn();
          } else if (d && d.message) {
            var m = String(d.message);
            if (/activat/i.test(m)) {
              show('err', 'Almost done! Check the inbox/spam of mukeshbkonetvm@gmail.com, click the FormSubmit activation link, then send again.');
            } else {
              show('err', m);
            }
            resetBtn();
          } else {
            show('err', 'Could not send your message right now. Please email mukeshbkonetvm@gmail.com directly.');
            resetBtn();
          }
        })
        .catch(function () {
          show('err', 'Network error. Please try again or email mukeshbkonetvm@gmail.com directly.');
          resetBtn();
        });
    });
  });
})();
