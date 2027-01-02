/* ═══════════════════════════════════════════════════════════════════
   Creative Sparx — Site Motion Controller
   Lenis smooth scroll · GSAP ScrollTrigger · Flip transitions
   SplitText editorial reveals · Clip-path gallery masks
   Pinned header with hide/show · Scroll progress bar
   ═══════════════════════════════════════════════════════════════════ */
(() => {
  const motionOff = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = Boolean(window.gsap && window.Flip && window.ScrollTrigger && window.SplitText && window.Lenis);

  /* ── Pinned floating header (index2.html pill style) ───────────── */
  const pinNavigation = () => {
    const nav = document.querySelector('.nav');
    if (!nav || nav.classList.contains('nav-pinned')) return null;

    const navLinks = nav.querySelector('.nav-links');
    const ctaBtn = navLinks ? navLinks.querySelector('.btn.o') : nav.querySelector('.btn.o');
    const toggleBtn = nav.querySelector('[data-menu-toggle]');

    /* Move CTA button to right side of pill, outside .nav-links */
    if (ctaBtn && navLinks && ctaBtn.parentElement === navLinks) {
      nav.append(ctaBtn);
    }

    /* Inject sliding pill indicator inside .nav-links */
    let activeLink = null;
    if (navLinks) {
      const ind = document.createElement('span');
      ind.className = 'nav-ind';
      ind.setAttribute('aria-hidden', 'true');
      navLinks.prepend(ind);

      const links = [...navLinks.querySelectorAll('a:not(.btn)')];
      activeLink = links.find((a) => a.getAttribute('aria-current') === 'page') || null;

      const moveInd = (target) => {
        if (!target) {
          ind.style.opacity = '0';
          return;
        }
        ind.style.opacity = '1';
        ind.style.left = `${target.offsetLeft}px`;
        ind.style.width = `${target.offsetWidth}px`;
      };

      links.forEach((a) => {
        a.addEventListener('pointerenter', () => moveInd(a));
        a.addEventListener('focus', () => moveInd(a));
      });
      navLinks.addEventListener('pointerleave', () => moveInd(activeLink));
      navLinks.addEventListener('focusout', () => moveInd(activeLink));

      if (activeLink) {
        requestAnimationFrame(() => moveInd(activeLink));
      }
    }

    /* Build full-screen circular mobile menu overlay (#mo style) */
    let mobileOverlay = null;
    if (toggleBtn && navLinks) {
      toggleBtn.textContent = 'Menu';
      mobileOverlay = document.createElement('div');
      mobileOverlay.className = 'mobile-nav-overlay';
      mobileOverlay.setAttribute('aria-label', 'Mobile navigation');
      const allMobileLinks = [...navLinks.querySelectorAll('a')];
      if (ctaBtn) allMobileLinks.push(ctaBtn);
      allMobileLinks.forEach((link, idx) => {
        const clone = link.cloneNode(true);
        clone.className = link === ctaBtn ? 'is-cta' : '';
        clone.style.setProperty('--i', String(idx));
        mobileOverlay.append(clone);
      });
      document.body.append(mobileOverlay);

      const setMenu = (open) => {
        toggleBtn.setAttribute('aria-expanded', String(open));
        toggleBtn.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
        toggleBtn.textContent = open ? 'Close' : 'Menu';
        mobileOverlay.classList.toggle('is-open', open);
        document.body.classList.toggle('menu-open', open);
      };

      toggleBtn.addEventListener('click', () => setMenu(toggleBtn.getAttribute('aria-expanded') !== 'true'));
      mobileOverlay.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && toggleBtn.getAttribute('aria-expanded') === 'true') {
          setMenu(false);
          toggleBtn.focus();
        }
      });
      const breakpoint = window.matchMedia('(min-width: 901px)');
      breakpoint.addEventListener('change', () => {
        if (breakpoint.matches) setMenu(false);
      });
    }

    const spacer = document.createElement('div');
    spacer.className = 'nav-spacer';
    spacer.setAttribute('aria-hidden', 'true');
    nav.insertAdjacentElement('afterend', spacer);
    nav.classList.add('nav-pinned');
    const updateSpace = () => { spacer.style.height = `${Math.round(nav.getBoundingClientRect().height + 24)}px`; };
    document.body.prepend(nav);
    updateSpace();
    if ('ResizeObserver' in window) new ResizeObserver(updateSpace).observe(nav);

    /* Hide/show + shrink on scroll */
    let lastScrollY = 0;
    let priorScrolledState = false;
    let scrollDirection = 'down';
    let hideTimeout = null;

    const updateScrollState = (scrollPosition = window.scrollY) => {
      const scrolled = scrollPosition > 20;
      nav.classList.toggle('is-scrolled', scrolled);

      /* Direction-aware hide/show */
      const delta = scrollPosition - lastScrollY;
      if (Math.abs(delta) > 5) {
        scrollDirection = delta > 0 ? 'down' : 'up';
      }
      if (scrollDirection === 'down' && scrolled && scrollPosition > 220) {
        if (!hideTimeout) {
          hideTimeout = window.setTimeout(() => {
            nav.classList.add('nav-hidden');
            hideTimeout = null;
          }, 300);
        }
      } else {
        if (hideTimeout) { window.clearTimeout(hideTimeout); hideTimeout = null; }
        nav.classList.remove('nav-hidden');
      }
      lastScrollY = scrollPosition;

      if (scrolled !== priorScrolledState) {
        priorScrolledState = scrolled;
        nav.dispatchEvent(new CustomEvent('creative-nav-state', { detail: { scrolled } }));
      }
    };
    window.addEventListener('scroll', () => updateScrollState(), { passive: true });
    updateScrollState();
    return updateScrollState;
  };

  const updateNavScrollState = pinNavigation();

  /* ── Scroll progress bar ───────────────────────────────────────── */
  const createScrollProgress = () => {
    if (motionOff) return null;
    const bar = document.createElement('div');
    bar.className = 'scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.prepend(bar);
    return bar;
  };
  const progressBar = createScrollProgress();

  /* ── Lenis smooth scroll (desktop wheel only; native touch on mobile) */
  const isTouchDevice = window.matchMedia('(pointer: coarse)').matches || ('ontouchstart' in window && navigator.maxTouchPoints > 0);
  const updateProgressBar = (scrollY) => {
    if (!progressBar) return;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? scrollY / docHeight : 0;
    progressBar.style.transform = `scaleX(${progress})`;
  };

  let lenis = null;
  if (!motionOff && window.Lenis && !isTouchDevice) {
    lenis = new Lenis({
      autoRaf: false,
      anchors: { offset: -20 },
      duration: 1.2,
      smoothWheel: true,
      wheelMultiplier: 0.92,
      stopInertiaOnNavigate: true,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t))
    });
    window.creativeSparxLenis = lenis;

    lenis.on('scroll', (event) => {
      if (window.ScrollTrigger) ScrollTrigger.update();
      if (updateNavScrollState) updateNavScrollState(event.scroll);
      updateProgressBar(event.scroll);
    });

    if (window.gsap) {
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const rafLoop = (time) => {
        lenis.raf(time);
        window.requestAnimationFrame(rafLoop);
      };
      window.requestAnimationFrame(rafLoop);
    }
  } else if (!motionOff && progressBar) {
    window.addEventListener('scroll', () => updateProgressBar(window.scrollY || 0), { passive: true });
    updateProgressBar(window.scrollY || 0);
  }

  /* ── GSAP + ScrollTrigger motion system ───────────────────────── */
  if (!motionOff && hasGsap) {
    gsap.registerPlugin(Flip, ScrollTrigger, SplitText);
    document.documentElement.classList.add('motion-ready', 'gsap-motion-ready');

    const heroScrollCue = document.querySelector('.hero-scroll-cue');
    if (heroScrollCue) {
      gsap.from(heroScrollCue, {
        y: 14,
        autoAlpha: 0,
        duration: .65,
        delay: .25,
        ease: 'power3.out'
      });
    }

    const heroStatement = document.querySelector('[data-hero-statement]');
    if (heroStatement) {
      SplitText.create(heroStatement, {
        type: 'lines',
        mask: 'lines',
        linesClass: 'editorial-line',
        autoSplit: true,
        aria: 'auto',
        onSplit: (split) => gsap.from(split.lines, {
          yPercent: 100,
          autoAlpha: 0,
          duration: .75,
          stagger: .06,
          delay: .35,
          ease: 'power3.out'
        })
      });
    }

    /* ── General element blur + rise scroll reveals (.rv) ──────────── */
    document.querySelectorAll('.rv:not(h1):not(h2):not(h3):not(.editorial-heading):not(.case-visual-item):not(.gallery-item):not(.approach-step):not(.story-block):not(.visual-block-heading):not(.project-card)').forEach((item, index) => {
      gsap.fromTo(item,
        { y: 16, filter: 'blur(5px)', autoAlpha: 0 },
        {
          y: 0, filter: 'blur(0px)', autoAlpha: 1,
          duration: .92, delay: (index % 3) * .08, ease: 'power2.out',
          clearProps: 'transform,filter',
          onComplete: () => item.classList.add('is-visible'),
          scrollTrigger: { trigger: item, start: 'top 94%', once: true, invalidateOnRefresh: true }
        });
    });

    /* ── Project cards (crisp GPU-only stagger, no blur/clip fighting) ─ */
    document.querySelectorAll('.work-grid').forEach((grid) => {
      const cards = [...grid.querySelectorAll('.project-card')];
      cards.forEach((card, localIdx) => {
        gsap.set(card, { clipPath: 'none' });
        gsap.fromTo(card,
          { y: 24, scale: .985, autoAlpha: 0 },
          {
            y: 0,
            scale: 1,
            autoAlpha: 1,
            duration: .72,
            delay: (localIdx % 2) * .08,
            ease: 'power3.out',
            clearProps: 'transform,opacity,visibility,clipPath',
            onStart: () => card.classList.add('is-visible'),
            scrollTrigger: { trigger: card, start: 'top 92%', once: true, invalidateOnRefresh: true }
          });
      });
    });

    /* ── Editorial heading blur-word scroll reveals (GSAP SplitText) ── */
    document.querySelectorAll('.w h1.d, .w h2.d, .w h3.d, .case-page h1.d, .case-page h2.d, .case-page h3.d').forEach((heading) => {
      if (heading.closest('.hero') && heading.tagName === 'H1') return;
      heading.classList.add('is-visible');
      SplitText.create(heading, {
        type: 'words',
        autoSplit: true,
        aria: 'auto',
        onSplit: (split) => gsap.fromTo(split.words,
          { y: 10, filter: 'blur(6px)', autoAlpha: 0 },
          {
            y: 0,
            filter: 'blur(0px)',
            autoAlpha: 1,
            duration: .88,
            stagger: .05,
            ease: 'power2.out',
            clearProps: 'transform,opacity,visibility,filter',
            scrollTrigger: { trigger: heading, start: 'top 92%', once: true, invalidateOnRefresh: true }
          }
        )
      });
    });

    /* ── Case-study metadata stagger ──────────────────────────────── */
    document.querySelectorAll('.case-meta>div,.case-meta>.text-link').forEach((item, index) => {
      gsap.fromTo(item,
        { y: 18, filter: 'blur(6px)', autoAlpha: 0 },
        {
          y: 0, filter: 'blur(0px)', autoAlpha: 1, duration: .72, delay: index * .08, ease: 'power3.out',
          clearProps: 'transform,filter',
          scrollTrigger: { trigger: item.parentElement, start: 'top 91%', once: true }
        });
    });

    /* ── Story blocks stagger (case studies) ──────────────────────── */
    document.querySelectorAll('.story-block').forEach((block, index) => {
      gsap.fromTo(block,
        { y: 24, filter: 'blur(7px)', autoAlpha: 0 },
        {
          y: 0, filter: 'blur(0px)', autoAlpha: 1, duration: .78, delay: index * .08, ease: 'power3.out',
          clearProps: 'transform,filter',
          onComplete: () => block.classList.add('is-visible'),
          scrollTrigger: { trigger: block, start: 'top 90%', once: true }
        });
    });

    /* ── Approach steps (staggered blur-rise) ─────────────────────── */
    document.querySelectorAll('.approach-step').forEach((step, index) => {
      gsap.fromTo(step,
        { y: 22, filter: 'blur(8px)', autoAlpha: 0 },
        {
          y: 0, filter: 'blur(0px)', autoAlpha: 1,
          duration: .8, delay: index * .1, ease: 'power3.out',
          clearProps: 'transform,filter',
          onComplete: () => step.classList.add('is-visible'),
          scrollTrigger: { trigger: step, start: 'top 90%', once: true }
        });
    });

    /* ── Scroll-parallax elements ─────────────────────────────────── */
    document.querySelectorAll('[data-scroll-parallax]').forEach((item) => {
      const strength = Number(item.dataset.scrollParallax) || .025;
      gsap.to(item, {
        yPercent: -strength * 110,
        ease: 'none',
        scrollTrigger: { trigger: item, start: 'top bottom', end: 'bottom top', scrub: .8 }
      });
    });

    /* ── Clip-path gallery/media reveals ──────────────────────────── */
    document.querySelectorAll('.case-visual-item, .gallery-item').forEach((item) => {
      gsap.fromTo(item,
        { clipPath: 'inset(14% 6% 14% 6%)', autoAlpha: 0 },
        {
          clipPath: 'inset(0% 0% 0% 0%)', autoAlpha: 1,
          duration: 1.1, ease: 'power3.out',
          scrollTrigger: { trigger: item, start: 'top 88%', once: true, invalidateOnRefresh: true },
          onComplete: () => item.classList.add('is-visible', 'is-revealed')
        });

      /* Subtle vertical parallax on the image inside */
      const img = item.querySelector('.case-visual-image, .gallery-image');
      if (img) {
        gsap.fromTo(img,
          { yPercent: -3, scale: 1.06 },
          {
            yPercent: 3, scale: 1,
            ease: 'none',
            scrollTrigger: { trigger: item, start: 'top bottom', end: 'bottom top', scrub: .6 }
          });
      }
    });

    /* ── Visual block headings (case studies) ─────────────────────── */
    document.querySelectorAll('.visual-block-heading').forEach((heading) => {
      gsap.fromTo(heading,
        { y: 20, autoAlpha: 0 },
        {
          y: 0, autoAlpha: 1, duration: .7, ease: 'power3.out',
          onComplete: () => heading.classList.add('is-visible'),
          scrollTrigger: { trigger: heading, start: 'top 92%', once: true }
        });
    });

    /* ── Next project teaser section ──────────────────────────────── */
    const nextSection = document.querySelector('.next-case');
    if (nextSection) {
      const nextCopy = nextSection.querySelector('.next-case-copy');
      const nextPreview = nextSection.querySelector('.next-project-preview');

      if (nextCopy) {
        gsap.from(nextCopy, {
          y: 40, autoAlpha: 0, duration: .9, ease: 'power3.out',
          scrollTrigger: { trigger: nextSection, start: 'top 75%', once: true }
        });
      }
      if (nextPreview) {
        gsap.from(nextPreview, {
          y: 50, autoAlpha: 0, rotation: 3, scale: .95,
          duration: 1, ease: 'power3.out',
          scrollTrigger: { trigger: nextSection, start: 'top 70%', once: true }
        });

        /* Subtle float on scroll */
        gsap.to(nextPreview, {
          yPercent: -6, rotation: -0.5,
          ease: 'none',
          scrollTrigger: { trigger: nextSection, start: 'top bottom', end: 'bottom top', scrub: 1 }
        });
      }
    }

    /* ── Scope / services pills ───────────────────────────────────── */
    document.querySelectorAll('.case-services li').forEach((li, index) => {
      gsap.from(li, {
        y: 12, autoAlpha: 0, duration: .5, delay: index * .04, ease: 'power3.out',
        scrollTrigger: { trigger: li.closest('.scope-row') || li, start: 'top 92%', once: true }
      });
    });

    /* ── Stats reveal ─────────────────────────────────────────────── */
    document.querySelectorAll('.st').forEach((stat, index) => {
      gsap.from(stat, {
        y: 20, autoAlpha: 0, duration: .65, delay: index * .08, ease: 'power3.out',
        scrollTrigger: { trigger: stat, start: 'top 92%', once: true }
      });
    });

    /* ── CTA section ──────────────────────────────────────────────── */
    const ctaSection = document.querySelector('#contact');
    if (ctaSection) {
      gsap.from(ctaSection.querySelector('.c'), {
        y: 30, autoAlpha: 0, duration: .9, ease: 'power3.out',
        scrollTrigger: { trigger: ctaSection, start: 'top 80%', once: true }
      });
    }

    /* ── Font + images ready → refresh triggers ──────────────────── */
    document.fonts?.ready?.then(() => ScrollTrigger.refresh());
    window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });

  } else if (!motionOff && 'IntersectionObserver' in window) {
    /* ── Fallback: IntersectionObserver reveals ───────────────────── */
    document.documentElement.classList.add('motion-ready');
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          currentObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
    document.querySelectorAll('.rv').forEach((item, index) => {
      item.style.setProperty('--reveal-delay', `${(index % 4) * 70}ms`);
      observer.observe(item);
    });
  }

  /* ── Wordmark scramble animation ───────────────────────────────── */
  const wordmarkGlyphs = 'CREATIVESPARX0123456789';
  const wordmarkLines = [...document.querySelectorAll('[data-wordmark]')];
  const wordmarkLinks = new Set();
  const animateWordmark = (line) => {
    if (motionOff || line.dataset.scrambling === 'true') return;
    const letters = [...line.querySelectorAll('.brand-letter')];
    if (!letters.length) return;
    line.dataset.scrambling = 'true';
    letters.forEach((letter, index) => {
      window.setTimeout(() => {
        if (letter.classList.contains('brand-spark-wrap')) {
          letter.classList.add('is-morphing');
          const svg = letter.querySelector('.brand-spark-a');
          if (window.gsap && svg) {
            gsap.fromTo(svg, { rotation: -90, scale: .72 }, { rotation: 0, scale: 1, duration: .36, ease: 'back.out(1.6)', overwrite: true });
          }
          window.setTimeout(() => {
            letter.classList.remove('is-morphing');
            if (index === letters.length - 1) line.dataset.scrambling = 'false';
          }, 180);
          return;
        }
        let tick = 0;
        const cycle = () => {
          letter.classList.add('is-morphing');
          if (tick < 2) {
            const targetIndex = wordmarkGlyphs.indexOf(letter.dataset.final.toUpperCase());
            letter.textContent = wordmarkGlyphs[(targetIndex + index + tick + 5) % wordmarkGlyphs.length];
            tick += 1;
            window.setTimeout(() => {
              letter.classList.remove('is-morphing');
              window.setTimeout(cycle, 18);
            }, 38);
            return;
          }
          letter.textContent = letter.dataset.final;
          if (window.gsap) gsap.fromTo(letter, { rotationX: -70, autoAlpha: .45 }, { rotationX: 0, autoAlpha: 1, duration: .2, ease: 'power3.out', overwrite: true });
          window.setTimeout(() => letter.classList.remove('is-morphing'), 40);
          if (index === letters.length - 1) line.dataset.scrambling = 'false';
        };
        cycle();
      }, index * 20);
    });
  };
  if (!motionOff) {
    wordmarkLines.forEach((line, lineIndex) => {
      const rebuilt = [];
      [...line.childNodes].forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          [...node.textContent.trim()].forEach((character) => {
            const letter = document.createElement('span');
            letter.className = 'brand-letter';
            letter.dataset.final = character;
            letter.textContent = character;
            rebuilt.push(letter);
          });
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          const wrap = document.createElement('span');
          wrap.className = 'brand-letter brand-spark-wrap';
          wrap.dataset.final = 'a';
          wrap.append(node);
          rebuilt.push(wrap);
        }
      });
      line.replaceChildren(...rebuilt);
      const link = line.closest('a');
      if (link && !wordmarkLinks.has(link)) {
        wordmarkLinks.add(link);
        const animateLink = () => wordmarkLines.filter((item) => item.closest('a') === link).forEach(animateWordmark);
        link.addEventListener('pointerenter', animateLink);
        link.addEventListener('focus', animateLink);
        link.closest('.nav')?.addEventListener('creative-nav-state', animateLink);
      }
      window.setTimeout(() => animateWordmark(line), 160 + lineIndex * 75);
    });
  }

  /* ── Big bold footer wordmark (per-letter 2nd → 2nd-to-last: hero signs, doodles, design components & type) ─ */
  const svgGlobe = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43" fill="none" stroke="currentColor" stroke-width="7.5"/><ellipse cx="50" cy="50" rx="21" ry="43" fill="none" stroke="currentColor" stroke-width="6.5"/><line x1="7" y1="50" x2="93" y2="50" stroke="currentColor" stroke-width="6.5"/><path d="M50 22 C52 40 60 48 78 50 C60 52 52 60 50 78 C48 60 40 52 22 50 C40 48 48 40 50 22 Z" fill="currentColor"/></svg>';
  const svgSparx = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4 C54 38 62 46 96 50 C62 54 54 62 50 96 C46 62 38 54 4 50 C38 46 46 38 50 4 Z" fill="currentColor"/></svg>';

  // R: Speed-Wing Hero R, Bezier Pen R, Peeking Character R
  const svgRHero = '<svg viewBox="0 0 96 100" aria-hidden="true"><path fill-rule="evenodd" d="M10 10 H62 L88 32 L66 56 L88 90 H58 L40 62 H32 V90 H10 Z M32 26 V44 H56 L64 35 L56 26 Z" fill="currentColor"/></svg>';
  const svgRBezier = '<svg viewBox="0 0 92 100" aria-hidden="true"><path d="M20 88 V14 H52 C74 14 76 50 52 50 H20 M46 50 L74 88" fill="none" stroke="currentColor" stroke-width="14" stroke-linecap="square" stroke-linejoin="round"/><line x1="54" y1="14" x2="82" y2="14" stroke="currentColor" stroke-width="3.5"/><circle cx="82" cy="14" r="4.5" fill="currentColor"/><rect x="13" y="7" width="14" height="14" fill="currentColor"/><rect x="67" y="81" width="14" height="14" fill="currentColor"/></svg>';
  const svgRDoodle = '<svg viewBox="0 0 92 100" aria-hidden="true"><path fill-rule="evenodd" d="M12 10 H54 C78 10 82 54 54 54 H36 L78 90 H48 L22 56 V90 H12 Z M34 23 A8 8 0 1 0 34 39 A8 8 0 1 0 34 23 Z M56 23 A8 8 0 1 0 56 39 A8 8 0 1 0 56 23 Z" fill="currentColor"/></svg>';

  // E: Winged Hero Emblem E, UI Slider E, Brush Doodle E
  const svgEHero = '<svg viewBox="0 0 96 100" aria-hidden="true"><path d="M10 10 H90 L76 30 H34 V41 H72 L62 59 H34 V70 H76 L90 90 H10 Z" fill="currentColor"/><polygon points="2,24 14,24 8,36" fill="currentColor"/><polygon points="2,64 14,64 8,76" fill="currentColor"/></svg>';
  const svgESliders = '<svg viewBox="0 0 88 100" aria-hidden="true"><rect x="10" y="12" width="68" height="18" rx="9" fill="none" stroke="currentColor" stroke-width="6"/><circle cx="62" cy="21" r="7" fill="currentColor"/><rect x="10" y="41" width="54" height="18" rx="9" fill="none" stroke="currentColor" stroke-width="6"/><circle cx="24" cy="50" r="7" fill="currentColor"/><rect x="10" y="70" width="68" height="18" rx="9" fill="none" stroke="currentColor" stroke-width="6"/><circle cx="52" cy="79" r="7" fill="currentColor"/></svg>';
  const svgEDoodle = '<svg viewBox="0 0 88 100" aria-hidden="true"><path d="M72 16 C44 12 22 14 20 26 C18 38 18 68 20 82 C22 90 52 88 74 84 M20 50 C38 48 54 48 64 50" fill="none" stroke="currentColor" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // A: Rocket / Apex Hero A, Fountain Pen Nib A, Star-Peak Doodle A
  const svgAHero = '<svg viewBox="0 0 96 100" aria-hidden="true"><path fill-rule="evenodd" d="M48 4 L88 84 L68 92 L58 72 H38 L28 92 L8 84 Z M48 32 L38 56 H58 Z" fill="currentColor"/></svg>';
  const svgANib = '<svg viewBox="0 0 96 100" aria-hidden="true"><path fill-rule="evenodd" d="M48 6 L88 88 H62 L48 56 L34 88 H8 Z M48 34 A7 7 0 1 0 48 48 A7 7 0 1 0 48 34 Z" fill="currentColor"/><line x1="48" y1="6" x2="48" y2="36" stroke="currentColor" stroke-width="4"/></svg>';
  const svgADoodle = '<svg viewBox="0 0 96 100" aria-hidden="true"><path d="M14 88 L48 12 L82 88" fill="none" stroke="currentColor" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><path d="M48 46 C50 56 54 60 64 62 C54 64 50 68 48 78 C46 68 42 64 32 62 C42 60 46 56 48 46 Z" fill="currentColor"/></svg>';

  // T: Hero Sword/Shield T, Drafting T-Square, Umbrella Doodle T
  const svgTHero = '<svg viewBox="0 0 96 100" aria-hidden="true"><polygon points="6,12 90,12 76,34 60,34 60,76 48,94 36,76 36,34 20,34" fill="currentColor"/></svg>';
  const svgTRuler = '<svg viewBox="0 0 92 100" aria-hidden="true"><rect x="8" y="10" width="76" height="22" rx="3" fill="currentColor"/><rect x="36" y="32" width="20" height="58" rx="3" fill="currentColor"/><line x1="20" y1="10" x2="20" y2="20" stroke="currentColor" stroke-width="3"/><line x1="72" y1="10" x2="72" y2="20" stroke="currentColor" stroke-width="3"/></svg>';
  const svgTDoodle = '<svg viewBox="0 0 92 100" aria-hidden="true"><path d="M10 38 C10 14 82 14 82 38 Z" fill="currentColor"/><path d="M46 38 V78 C46 88 32 90 28 80" fill="none" stroke="currentColor" stroke-width="11" stroke-linecap="round"/></svg>';

  // I: Lightning-Blade Hero I, Sparx Exclamation I, Stylus Pencil I
  const svgIHero = '<svg viewBox="0 0 54 100" aria-hidden="true"><polygon points="27,4 42,24 34,24 38,94 27,82 16,94 20,24 12,24" fill="currentColor"/></svg>';
  const svgIPencil = '<svg viewBox="0 0 48 100" aria-hidden="true"><rect x="14" y="10" width="20" height="14" rx="4" fill="currentColor"/><rect x="14" y="28" width="20" height="44" fill="currentColor"/><polygon points="14,74 34,74 24,92" fill="currentColor"/></svg>';
  const svgISparx = '<svg viewBox="0 0 56 100" aria-hidden="true"><path d="M28 4 C30 16 34 20 46 22 C34 24 30 28 28 40 C26 28 22 24 10 22 C22 20 26 16 28 4 Z" fill="currentColor"/><rect x="18" y="44" width="20" height="46" rx="10" fill="currentColor"/></svg>';

  // V: Winged Hero Emblem V, Vector Chevron V, Winged Doodle V
  const svgVHero = '<svg viewBox="0 0 96 100" aria-hidden="true"><polygon points="6,14 32,14 48,54 64,14 90,14 56,92 40,92" fill="currentColor"/><polygon points="22,30 48,74 74,30 62,30 48,54 34,30" fill="currentColor"/></svg>';
  const svgVVector = '<svg viewBox="0 0 96 100" aria-hidden="true"><polyline points="14,16 48,84 82,16" fill="none" stroke="currentColor" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><rect x="7" y="9" width="14" height="14" fill="currentColor"/><rect x="75" y="9" width="14" height="14" fill="currentColor"/><circle cx="48" cy="84" r="9" fill="currentColor"/></svg>';
  const svgVDoodle = '<svg viewBox="0 0 96 100" aria-hidden="true"><path d="M12 18 C28 18 42 48 48 86 C54 48 68 18 84 18" fill="none" stroke="currentColor" stroke-width="13" stroke-linecap="round"/><circle cx="48" cy="24" r="9" fill="currentColor"/></svg>';

  // S: Superhero Shield Crest S, Cubic Bezier S, Playful Snake Doodle S
  const svgSHero = '<svg viewBox="0 0 100 100" aria-hidden="true"><path fill-rule="evenodd" d="M22 12 H78 L94 34 L50 92 L6 34 Z M30 22 L18 36 L50 78 L82 36 L70 22 Z" fill="currentColor"/><path d="M64 32 C40 28 32 42 50 47 C68 52 62 66 36 62" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round"/></svg>';
  const svgSBezier = '<svg viewBox="0 0 90 100" aria-hidden="true"><path d="M70 20 C24 8 14 44 46 50 C78 56 68 92 20 80" fill="none" stroke="currentColor" stroke-width="13" stroke-linecap="round"/><circle cx="70" cy="20" r="7" fill="currentColor"/><circle cx="20" cy="80" r="7" fill="currentColor"/><rect x="40" y="44" width="12" height="12" fill="currentColor"/></svg>';
  const svgSDoodle = '<svg viewBox="0 0 90 100" aria-hidden="true"><path d="M68 22 C32 10 18 40 46 50 C74 60 62 90 22 78" fill="none" stroke="currentColor" stroke-width="15" stroke-linecap="round"/><circle cx="64" cy="21" r="3.5" fill="#111"/><path d="M75 20 L86 15 M75 22 L86 27" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/></svg>';

  // P: Hero Cape/Flag Emblem P, Viewfinder Pin P, Winking Profile P
  const svgPHero = '<svg viewBox="0 0 90 100" aria-hidden="true"><path fill-rule="evenodd" d="M12 10 H62 L84 34 L62 58 H34 V90 L12 80 Z M34 26 V42 H56 L64 34 L56 26 Z" fill="currentColor"/></svg>';
  const svgPPin = '<svg viewBox="0 0 88 100" aria-hidden="true"><path fill-rule="evenodd" d="M14 10 H52 C74 10 78 58 52 58 H34 V90 H14 Z M48 24 A10 10 0 1 0 48 44 A10 10 0 1 0 48 24 Z" fill="currentColor"/></svg>';
  const svgPDoodle = '<svg viewBox="0 0 88 100" aria-hidden="true"><path d="M22 88 V16 H52 C76 16 76 56 52 56 H22" fill="none" stroke="currentColor" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><circle cx="52" cy="36" r="6" fill="currentColor"/><path d="M58 26 L66 20" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>';

  // N: Bold Naira Mark
  const svgNaira = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M20 88 V12 H35 L67 62 V12 H81 V88 H66 L34 38 V88 Z" fill="currentColor"/><rect x="10" y="39" width="80" height="7" fill="currentColor"/><rect x="10" y="54" width="80" height="7" fill="currentColor"/></svg>';

  // Belonwus-inspired bold solid geometric emblems
  const svgCircleSpark = '<svg viewBox="0 0 100 100" aria-hidden="true"><path fill-rule="evenodd" d="M50 6 A44 44 0 1 0 50 94 A44 44 0 1 0 50 6 Z M50 23 C53 41 59 47 77 50 C59 53 53 59 50 77 C47 59 41 53 23 50 C41 47 47 41 50 23 Z" fill="currentColor"/></svg>';
  const svgSealStar = '<svg viewBox="0 0 100 100" aria-hidden="true"><path fill-rule="evenodd" d="M50 6 C58 6 63 12 69 10 C75 8 83 14 83 22 C83 28 91 31 92 39 C93 46 88 52 91 59 C94 66 88 75 81 77 C75 79 74 88 66 90 C59 92 54 87 50 92 C46 87 41 92 34 90 C26 88 25 79 19 77 C12 75 6 66 9 59 C12 52 7 46 8 39 C9 31 17 28 17 22 C17 14 25 8 31 10 C37 12 42 6 50 6 Z M50 31 L55 43 L68 44 L58 53 L61 66 L50 59 L39 66 L42 53 L32 44 L45 43 Z" fill="currentColor"/></svg>';
  const svgWaveRibbon = '<svg viewBox="0 0 90 100" aria-hidden="true"><path d="M22 10 H68 C78 10 80 28 64 31 L34 36 C24 38 24 46 36 47 L66 50 C78 52 78 68 62 71 L34 75 C22 77 24 88 42 90 H72 C82 90 80 94 64 94 H28 C8 94 6 66 24 62 L52 57 C62 55 62 49 50 48 L24 44 C8 42 8 10 22 10 Z" fill="currentColor"/></svg>';
  const svgFluidL = '<svg viewBox="0 0 90 100" aria-hidden="true"><path d="M36 10 C50 10 56 22 46 34 C38 44 38 56 46 66 C52 56 64 52 74 60 C84 68 82 88 64 92 C44 96 18 86 18 58 C18 38 20 10 36 10 Z" fill="currentColor"/></svg>';
  const svgDaisy = '<svg viewBox="0 0 100 100" aria-hidden="true"><path fill-rule="evenodd" d="M50 8 C59 8 64 16 66 20 C71 17 80 17 85 24 C90 31 86 40 82 44 C88 47 94 54 91 63 C88 72 79 74 74 73 C77 79 76 88 67 92 C58 95 52 89 50 84 C48 89 42 95 33 92 C24 88 23 79 26 73 C21 74 12 72 9 63 C6 54 12 47 18 44 C14 40 10 31 15 24 C20 17 29 17 34 20 C36 16 41 8 50 8 Z M50 38 A12 12 0 1 0 50 62 A12 12 0 1 0 50 38 Z" fill="currentColor"/></svg>';
  const svgArchBlock = '<svg viewBox="0 0 104 100" aria-hidden="true"><path d="M10 12 H44 V36 C44 46 60 46 60 36 V12 H94 V44 C94 50 82 52 82 58 C82 64 94 66 94 72 V88 H62 V66 C62 56 42 56 42 66 V88 H10 V72 C10 66 22 64 22 58 C22 52 10 50 10 44 Z" fill="currentColor"/></svg>';

  const styleClasses = ['font-serif', 'font-script', 'font-syne', 'font-mono'];
  const letterGlyphMap = {
    A: [{ svg: svgAHero }, { svg: svgArchBlock }, { svg: svgSealStar }, { svg: svgANib }, { svg: svgADoodle }],
    B: [{ svg: svgRDoodle }, { svg: svgWaveRibbon }, { text: 'B', cls: 'font-serif' }],
    C: [{ svg: svgCircleSpark }, { svg: svgFluidL }, { svg: svgDaisy }],
    D: [{ svg: svgPPin }, { svg: svgSealStar }, { text: 'D', cls: 'font-serif' }],
    E: [{ svg: svgEHero }, { svg: svgWaveRibbon }, { svg: svgESliders }, { svg: svgEDoodle }],
    F: [{ svg: svgTRuler }, { svg: svgFluidL }, { text: 'F', cls: 'font-serif' }],
    G: [{ svg: svgCircleSpark }, { svg: svgGlobe }, { text: 'G', cls: 'font-serif' }],
    H: [{ svg: svgArchBlock }, { svg: svgRBezier }, { text: 'H', cls: 'font-serif' }],
    I: [{ svg: svgIHero }, { svg: svgISparx }, { svg: svgIPencil }, { text: 'i', cls: 'font-script' }],
    J: [{ svg: svgFluidL }, { svg: svgIPencil }, { text: 'J', cls: 'font-script' }],
    K: [{ svg: svgSparx }, { svg: svgArchBlock }, { text: 'K', cls: 'font-serif' }],
    L: [{ svg: svgFluidL }, { svg: svgRDoodle }, { text: 'L', cls: 'font-script' }],
    M: [{ svg: svgArchBlock }, { svg: svgANib }, { text: 'M', cls: 'font-serif' }],
    N: [{ svg: svgNaira }, { svg: svgArchBlock }, { text: 'N', cls: 'font-serif' }],
    O: [{ svg: svgCircleSpark }, { svg: svgSealStar }, { svg: svgDaisy }, { svg: svgGlobe }],
    P: [{ svg: svgPHero }, { svg: svgSealStar }, { svg: svgPDoodle }, { svg: svgPPin }],
    Q: [{ svg: svgCircleSpark }, { svg: svgDaisy }, { svg: svgGlobe }],
    R: [{ svg: svgRHero }, { svg: svgFluidL }, { svg: svgRBezier }, { svg: svgRDoodle }],
    S: [{ svg: svgSHero }, { svg: svgWaveRibbon }, { svg: svgSBezier }, { svg: svgSDoodle }],
    T: [{ svg: svgTHero }, { svg: svgDaisy }, { svg: svgTRuler }, { svg: svgTDoodle }],
    U: [{ svg: svgArchBlock }, { svg: svgVDoodle }, { text: 'U', cls: 'font-serif' }],
    V: [{ svg: svgVHero }, { svg: svgCircleSpark }, { svg: svgVVector }, { svg: svgVDoodle }],
    W: [{ svg: svgArchBlock }, { svg: svgVVector }, { text: 'W', cls: 'font-serif' }],
    X: [{ svg: svgCircleSpark }, { svg: svgSparx }, { svg: svgArchBlock }],
    Y: [{ svg: svgVDoodle }, { svg: svgDaisy }, { text: 'Y', cls: 'font-serif' }],
    Z: [{ svg: svgWaveRibbon }, { svg: svgSBezier }, { text: 'Z', cls: 'font-serif' }]
  };

  const setSpanGlyph = (span, item, isAlt) => {
    span.classList.remove(...styleClasses);
    if (typeof item === 'string') {
      span.textContent = item;
    } else if (item.svg) {
      span.innerHTML = item.svg;
    } else {
      span.textContent = item.text;
      if (item.cls) span.classList.add(item.cls);
    }
    span.classList.toggle('is-alt', isAlt);
  };

  const morphLetterOnEnter = (span) => {
    if (motionOff) return;
    if (span._restoreTimer) {
      clearTimeout(span._restoreTimer);
      span._restoreTimer = null;
    }
    const base = (span.dataset.final || '').toUpperCase();
    const glyphs = letterGlyphMap[base] || [{ text: base, cls: 'font-serif' }, { text: base, cls: 'font-script' }, { svg: svgSparx }];
    const currentIndex = Number(span.dataset.hoverCycle || 0);
    const nextGlyph = glyphs[currentIndex % glyphs.length];
    span.dataset.hoverCycle = String((currentIndex + 1) % glyphs.length);

    if (!span.dataset.lockedWidth) {
      const w = span.getBoundingClientRect().width;
      if (w > 0) {
        span.style.minWidth = `${Math.ceil(w)}px`;
        span.dataset.lockedWidth = 'true';
      }
    }

    setSpanGlyph(span, nextGlyph, true);
  };

  const restoreLetterOnLeave = (span, delay = 320) => {
    if (motionOff) return;
    if (span._restoreTimer) clearTimeout(span._restoreTimer);
    span._restoreTimer = setTimeout(() => {
      setSpanGlyph(span, span.dataset.final || '', false);
      span._restoreTimer = null;
    }, delay);
  };

  window.addEventListener('resize', () => {
    document.querySelectorAll('.footer-letter[data-locked-width]').forEach((span) => {
      span.style.minWidth = '';
      delete span.dataset.lockedWidth;
    });
  }, { passive: true });

  document.querySelectorAll('[data-footer-wordmark]').forEach((wordmark) => {
    const rawText = wordmark.textContent.trim().toUpperCase();
    wordmark.setAttribute('aria-label', rawText);

    const fragment = document.createDocumentFragment();
    const interactiveLetters = [];
    [...rawText].forEach((ch) => {
      if (ch === ' ') {
        const space = document.createElement('span');
        space.className = 'footer-letter-space';
        space.setAttribute('aria-hidden', 'true');
        space.textContent = ' ';
        fragment.append(space);
        return;
      }
      const span = document.createElement('span');
      span.className = 'footer-letter is-interactive';
      span.dataset.final = ch;
      span.dataset.hoverCycle = '0';
      span.textContent = ch;
      if (!motionOff) {
        span.addEventListener('pointerenter', () => morphLetterOnEnter(span));
        span.addEventListener('pointerleave', () => restoreLetterOnLeave(span, 320));
        span.addEventListener('click', () => {
          morphLetterOnEnter(span);
          restoreLetterOnLeave(span, 900);
        });
      }
      interactiveLetters.push(span);
      fragment.append(span);
    });

    wordmark.replaceChildren(fragment);

    const playWordmarkRipple = () => {
      if (motionOff || !interactiveLetters.length) return;
      interactiveLetters.forEach((span, idx) => {
        setTimeout(() => {
          morphLetterOnEnter(span);
          restoreLetterOnLeave(span, 420);
        }, idx * 55);
      });
    };

    if (!motionOff && window.gsap && window.ScrollTrigger) {
      gsap.fromTo(wordmark,
        { y: 24 },
        {
          y: 0,
          duration: .75,
          ease: 'power3.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: wordmark,
            start: 'top bottom',
            once: true,
            onEnter: playWordmarkRipple
          }
        }
      );
    } else if (!motionOff && 'IntersectionObserver' in window) {
      const obs = new IntersectionObserver((entries) => {
        if (entries[0]?.isIntersecting) {
          playWordmarkRipple();
          obs.disconnect();
        }
      }, { threshold: 0.25 });
      obs.observe(wordmark);
    }
  });

  /* ── Vanilla parallax fallback (no GSAP) ───────────────────────── */
  const parallaxItems = [...document.querySelectorAll('[data-scroll-parallax]')];
  if (!motionOff && !hasGsap && parallaxItems.length) {
    let parallaxFrame = 0;
    const updateParallax = () => {
      parallaxFrame = 0;
      const viewportMidpoint = window.innerHeight / 2;
      parallaxItems.forEach((item) => {
        const bounds = item.getBoundingClientRect();
        if (bounds.bottom < -120 || bounds.top > window.innerHeight + 120) return;
        const speed = Number(item.dataset.scrollParallax) || 0;
        const offset = (viewportMidpoint - (bounds.top + bounds.height / 2)) * speed;
        item.style.setProperty('--scroll-parallax', `${offset.toFixed(1)}px`);
      });
    };
    const scheduleParallax = () => {
      if (!parallaxFrame) parallaxFrame = window.requestAnimationFrame(updateParallax);
    };
    window.addEventListener('scroll', scheduleParallax, { passive: true });
    window.addEventListener('resize', scheduleParallax, { passive: true });
    scheduleParallax();
  }

  /* ── Fine pointer check & GSAP hero entrance choreography (subtle blur focus-in) */
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  if (!motionOff && hasGsap && document.querySelector('.hero-opening')) {
    const heroTl = gsap.timeline({ delay: 0.14 });
    heroTl
      .fromTo('.hero-badge',
        { y: 8, filter: 'blur(4px)', autoAlpha: 0 },
        { y: 0, filter: 'blur(0px)', autoAlpha: 1, duration: 0.72, ease: 'power2.out', clearProps: 'transform,opacity,visibility,filter' })
      .fromTo('.hero-word',
        { y: 14, filter: 'blur(6px)', autoAlpha: 0 },
        { y: 0, filter: 'blur(0px)', autoAlpha: 1, stagger: 0.09, duration: 1.02, ease: 'power2.out', clearProps: 'transform,opacity,visibility,filter' }, '-=0.45')
      .fromTo('.hero-inline-shot',
        { scale: 0.84, rotation: -3, filter: 'blur(5px)', autoAlpha: 0 },
        { scale: 1, rotation: 0, filter: 'blur(0px)', autoAlpha: 1, stagger: 0.16, duration: 0.9, ease: 'power2.out', clearProps: 'transform,opacity,visibility,filter' }, '-=0.76')
      .fromTo('.hero-descriptor, .hero-cta-row',
        { y: 14, filter: 'blur(5px)', autoAlpha: 0 },
        { y: 0, filter: 'blur(0px)', autoAlpha: 1, stagger: 0.1, duration: 0.85, ease: 'power2.out', clearProps: 'transform,opacity,visibility,filter' }, '-=0.56')
      .fromTo('.hero-bottom-bar',
        { y: 8, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.75, ease: 'power2.out', clearProps: 'transform,opacity,visibility' }, '-=0.45');
  }

  /* ── Magnetic buttons (site-wide) ──────────────────────────────── */
  if (!motionOff && finePointer.matches) {
    document.querySelectorAll('[data-magnetic], .btn, .footer-pill').forEach((button) => {
      if (button.dataset.magneticBound) return;
      button.dataset.magneticBound = 'true';
      button.addEventListener('pointermove', (event) => {
        const bounds = button.getBoundingClientRect();
        const strength = Number(button.dataset.magneticStrength || 12);
        button.style.setProperty('--magnetic-x', `${((event.clientX - bounds.left) / bounds.width - 0.5) * strength}px`);
        button.style.setProperty('--magnetic-y', `${((event.clientY - bounds.top) / bounds.height - 0.5) * strength}px`);
      });
      button.addEventListener('pointerleave', () => {
        button.style.setProperty('--magnetic-x', '0px');
        button.style.setProperty('--magnetic-y', '0px');
      });
    });
  }

  /* ── Form handler (WhatsApp-first, optional prospect details) ───── */
  document.querySelectorAll('.f').forEach((form) => {
    let activeChannel = 'whatsapp';
    form.querySelectorAll('[data-submit-channel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeChannel = btn.dataset.submitChannel || 'whatsapp';
      });
    });

    const messageBox = form.querySelector('textarea[name="message"]');
    form.querySelectorAll('[data-prompt-chip]').forEach((chip) => {
      chip.addEventListener('click', () => {
        if (!messageBox) return;
        const starter = chip.dataset.promptChip || '';
        if (!messageBox.value.trim()) {
          messageBox.value = starter;
        } else if (!messageBox.value.includes(starter)) {
          messageBox.value = `${messageBox.value.trim()}\n${starter}`;
        }
        messageBox.focus();
        messageBox.setSelectionRange(messageBox.value.length, messageBox.value.length);
      });
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const channel = event.submitter?.dataset?.submitChannel || activeChannel || 'whatsapp';
      const values = new FormData(form);
      const services = values.getAll('service').filter(Boolean);
      const name = String(values.get('name') || '').trim();
      const email = String(values.get('email') || '').trim();
      const whatsapp = String(values.get('whatsapp') || '').trim();
      const company = String(values.get('company') || '').trim();
      const budget = String(values.get('budget') || '').trim();
      const message = String(values.get('message') || '').trim();

      const metaLines = [
        name ? `Name: ${name}` : null,
        email ? `Email: ${email}` : null,
        whatsapp ? `WhatsApp: ${whatsapp}` : null,
        company ? `Brand / Company: ${company}` : null,
        services.length ? `Services: ${services.join(', ')}` : null,
        budget ? `Estimated budget: ${budget}` : null
      ].filter(Boolean);

      const fullText = metaLines.length
        ? `${message}\n\n—\n${metaLines.join('\n')}`
        : message;

      window.CREATIVE_SPARX_SUPABASE?.logLead({
        source: 'contact_form',
        channel,
        name,
        email,
        whatsapp,
        company,
        services,
        budget,
        message
      });

      const statusEl = form.querySelector('[data-form-status]');
      if (channel === 'whatsapp') {
        const greeting = name ? `Hi Creative Sparx Studio, I'm ${name}.` : 'Hi Creative Sparx Studio,';
        const waText = encodeURIComponent(`${greeting}\n\n${fullText}`);
        if (statusEl) {
          statusEl.textContent = 'Opening WhatsApp with your message ready to send...';
          statusEl.classList.add('is-visible');
        }
        window.open(`https://wa.me/2349161826203?text=${waText}`, '_blank', 'noopener');
        return;
      }

      const subject = encodeURIComponent(`Creative Sparx enquiry — ${services[0] || name || 'New project'}`);
      const body = encodeURIComponent(fullText);
      if (statusEl) {
        statusEl.textContent = 'Opening your email app with your message ready to send...';
        statusEl.classList.add('is-visible');
      }
      window.location.href = `mailto:johnotolotrin@gmail.com?subject=${subject}&body=${body}`;
    });
  });

  /* ── Work filter (home page) ───────────────────────────────────── */
  document.querySelectorAll('[data-work-filter]').forEach((button) => {
    button.addEventListener('click', () => {
      const group = button.closest('.c');
      const filter = button.dataset.workFilter;
      group.querySelectorAll('[data-work-filter]').forEach((item) => {
        const active = item === button;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      });

      /* Animate filter with GSAP Flip if available */
      const cards = group.querySelectorAll('.project-card[data-category]');
      if (window.gsap && window.Flip) {
        const state = Flip.getState(cards);
        cards.forEach((card) => {
          card.hidden = filter !== 'all' && card.dataset.category !== filter;
        });
        Flip.from(state, {
          duration: .55,
          ease: 'power3.out',
          stagger: .03,
          scale: false,
          onEnter: (elements) => gsap.fromTo(elements, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: .45 }),
          onLeave: (elements) => gsap.to(elements, { autoAlpha: 0, y: -10, duration: .3 }),
          absolute: true
        });
      } else {
        cards.forEach((card) => {
          card.hidden = filter !== 'all' && card.dataset.category !== filter;
        });
      }
    });
  });

  /* ── Custom cursor on project cards (subtle lerped pill, no native cursor) ── */
  const bindProjectCursor = (card) => {
    if (motionOff || !finePointer.matches || !card || card.dataset.cursorBound === '1') return;
    card.dataset.cursorBound = '1';
    let currentX = 0;
    let currentY = 0;
    let targetX = 0;
    let targetY = 0;
    let rafId = null;
    let isHovered = false;

    const tick = () => {
      const dx = targetX - currentX;
      const dy = targetY - currentY;
      currentX += dx * 0.28;
      currentY += dy * 0.28;
      card.style.setProperty('--cursor-x', `${currentX.toFixed(1)}px`);
      card.style.setProperty('--cursor-y', `${currentY.toFixed(1)}px`);

      if (isHovered || Math.abs(dx) > 0.2 || Math.abs(dy) > 0.2) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    card.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'touch') return;
      const bounds = card.getBoundingClientRect();
      targetX = currentX = event.clientX - bounds.left;
      targetY = currentY = event.clientY - bounds.top;
      card.style.setProperty('--cursor-x', `${currentX.toFixed(1)}px`);
      card.style.setProperty('--cursor-y', `${currentY.toFixed(1)}px`);
      isHovered = true;
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    });

    card.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return;
      const bounds = card.getBoundingClientRect();
      targetX = event.clientX - bounds.left;
      targetY = event.clientY - bounds.top;
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    });

    card.addEventListener('pointerleave', () => {
      isHovered = false;
    });
  };
  document.querySelectorAll('.project-card').forEach(bindProjectCursor);

  /* ── index2.html Expanding Case Study Overlay (.project-card) ──── */
  (() => {
    const workCards = [...document.querySelectorAll('.project-card[data-project-key]')];
    if (!workCards.length) return;

    const SVG_LEFT = '<svg class="cs-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>';
    const SVG_RIGHT = '<svg class="cs-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';
    const SVG_UP_RIGHT = '<svg class="cs-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>';

    const CASES = [
      {
        id: 'misrahville',
        t: 'Misrahville',
        client: 'Misrahville',
        year: '2025',
        tag: 'Brand identity',
        bg: '#000000',
        fg: '#ffffff',
        accent: '#D44001',
        accentInk: '#ffffff',
        svcList: ['Brand Identity', 'Monogram System', 'Tone of Voice', 'Campaign Design', 'Stationery & Merch'],
        headline: 'A confident, modern identity built to connect creative, writing, and admin talent.',
        hero: './work/misrahville/Artboard%201345678.jpg',
        rows: [
          { layout: 'split', items: [
            { src: './work/misrahville/Artboard%2027345678WE.jpg', cap: 'Brand brief' },
            { src: './work/misrahville/Artboard%2028345678WE.jpg', cap: 'Logo rationale' }
          ] },
          { layout: 'offset-right', items: [
            { src: './work/misrahville/Artboard%207-1001.jpg', cap: 'Stationery system' }
          ] },
          { layout: 'triptych', items: [
            { src: './work/misrahville/Artboard%206345678WE.jpg', cap: 'Writing talent' },
            { src: './work/misrahville/Artboard%2012-1001.jpg', cap: 'Built on talent' },
            { src: './work/misrahville/Artboard%2013-1001.jpg', cap: 'Talent, found' }
          ] },
          { layout: 'split', items: [
            { src: './work/misrahville/Artboard%2023345678WE.jpg', cap: 'Digital touchpoint' },
            { src: './work/misrahville/Artboard%2022345678WE.jpg', cap: 'Branded merchandise' }
          ] },
          { layout: 'offset-left', items: [
            { src: './work/misrahville/Artboard%2014-1001.jpg', cap: 'Campaign direction' }
          ] },
          { layout: 'triptych', items: [
            { src: './work/misrahville/Artboard%2015-1001.jpg', cap: 'Editorial application' },
            { src: './work/misrahville/Artboard%2016-1001.jpg', cap: 'Brand presentation' },
            { src: './work/misrahville/Artboard%2010345678WE.jpg', cap: 'Visual system' }
          ] }
        ],
        story: [
          'Misrahville set out to build a trusted platform connecting creative, writing, and administrative professionals with teams that value excellence.',
          'At the heart of the identity is a sculptural M monogram combining two figures, a central pillar, and a diamond — symbolizing collaboration, structure, and standout talent.',
          'We paired deep burgundy and warm cream with disciplined editorial typography so the brand moves effortlessly across stationery, digital touchpoints, outdoor campaigns, and merchandise.'
        ],
        credits: [
          ['Studio', 'Creative Sparx Studio'],
          ['Creative Direction', 'John Otolorin'],
          ['Brand Identity & Monogram', 'Creative Sparx'],
          ['Campaign & Stationery', 'Creative Sparx']
        ]
      },
      {
        id: 'kova',
        t: 'Kova',
        client: 'Kova (Concept)',
        year: '2026',
        tag: 'Fintech · Brand identity',
        bg: '#000000',
        fg: '#ffffff',
        accent: '#D44001',
        accentInk: '#ffffff',
        svcList: ['Brand Strategy', 'Visual Identity', 'Card Design', 'Product UI Direction', 'Merchandise'],
        headline: 'A borderless fintech identity engineered around speed, trust, and clarity.',
        hero: './work/Kova/file_0000000086bc71f495c496a4165d1aa9.png',
        rows: [
          { layout: 'full', items: [
            { src: './work/Kova/file_000000007a7481f4863327b92f88d99e.png', cap: 'Digital & brand identity' }
          ] },
          { layout: 'offset-right', items: [
            { src: './work/Kova/20260713_104920.jpg', cap: 'Brand strategy & mark' }
          ] },
          { layout: 'split', items: [
            { src: './work/Kova/20260713_124741.jpg', cap: 'Brand & product system' },
            { src: './work/Kova/20260713_130304.jpg', cap: 'Colour specifications' }
          ] },
          { layout: 'split', items: [
            { src: './work/Kova/file_00000000492871f4b4548b2ae78fd31a.png', cap: 'Visual identity' },
            { src: './work/Kova/file_00000000aac471f4836b6c9fe04ce6a5.png', cap: 'Visa Infinite card tiers' }
          ] },
          { layout: 'triptych', items: [
            { src: './work/Kova/file_0000000066207243b27e3ccb1683f26f.png', cap: 'Digital interface' },
            { src: './work/Kova/file_00000000fda881f481da6f9c2e5209d9.png', cap: 'Icon & emblem' },
            { src: './work/Kova/file_0000000018cc71f494c9f28570ac2464.png', cap: 'Brand touchpoint' }
          ] },
          { layout: 'offset-left', items: [
            { src: './work/Kova/file_0000000066c071f4bffed33adaa6ab91.png', cap: 'Branded tote' }
          ] },
          { layout: 'full', items: [
            { src: './work/Kova/file_000000008e6071f49f4f4a82718b3d52.png', cap: 'Apparel application' }
          ] }
        ],
        story: [
          'Kova was conceived to simplify cross-border finance for modern businesses and individuals — combining technology, trust, and speed to help people move money forward.',
          'Anchored by a sharp directional mark and a high-contrast palette of Kova Midnight, Cobalt Blue, and Electric Teal, the system bridges physical Visa Infinite debit cards, mobile banking, and web dashboards.',
          'Every touchpoint — from glassmorphic card holders to apparel and multi-tier payment cards — shares the same forward-leaning diagonal geometry.'
        ],
        credits: [
          ['Studio', 'Creative Sparx Studio'],
          ['Brand Strategy & Direction', 'John Otolorin'],
          ['Visual Identity & Card System', 'Creative Sparx'],
          ['UI/UX Direction', 'Creative Sparx']
        ]
      },
      {
        id: 'learnflow',
        t: 'LearnFlow',
        client: 'LearnFlow',
        year: '2025',
        tag: 'Edtech · Web app',
        bg: '#000000',
        fg: '#ffffff',
        accent: '#D44001',
        accentInk: '#ffffff',
        svcList: ['Product UI/UX', 'Web App Architecture', 'Learner Dashboard', 'Instructor Portal', 'Admin System'],
        headline: 'A Nigeria-first e-learning marketplace uniting learners, instructors, and admins.',
        hero: '',
        rows: [],
        story: [
          'LearnFlow needed a unified digital product tailored to Nigerian learners and creators — making course discovery, enrolment, and teaching intuitive on both mobile and desktop.',
          'We designed three distinct yet cohesive workspaces: a distraction-free Learner dashboard, a course-publishing and analytics portal for Instructors, and an oversight Admin system.'
        ],
        credits: [
          ['Studio', 'Creative Sparx Studio'],
          ['Product Design & UX', 'John Otolorin'],
          ['Interface System', 'Creative Sparx']
        ]
      },
      {
        id: 'dsociopay',
        t: 'DSocioPay',
        client: 'DSocioPay',
        year: '2026',
        tag: 'Fintech · Product design',
        bg: '#000000',
        fg: '#ffffff',
        accent: '#D44001',
        accentInk: '#ffffff',
        svcList: ['Product Design', 'Frontend Development', 'Landing Page', 'Marketing Design', 'Visual Identity'],
        live: 'https://dsociopay.com',
        headline: 'Full product design, frontend engineering, and marketing for a modern payment platform.',
        hero: './work/DSOCIOPAY/file_0000000015a0720c9edcc80cbbf116c8.png',
        rows: [
          { layout: 'full', items: [
            { src: './work/DSOCIOPAY/file_00000000a844720c8547ee1affc72987.png', cap: 'Brand identity & palette' }
          ] },
          { layout: 'triptych', items: [
            { src: './work/DSOCIOPAY/20260710_111128.jpg', cap: 'Landing page section' },
            { src: './work/DSOCIOPAY/20260710_111502.jpg', cap: 'Marketing collateral' },
            { src: './work/DSOCIOPAY/20260522_070202.jpg', cap: 'Marketing application' }
          ] }
        ],
        story: [
          'DSocioPay needed an end-to-end digital presence — from core product UI/UX and marketing collateral to a fast, conversion-focused landing page shipped at dsociopay.com.',
          'By designing and engineering the product interface and public marketing site under one roof, every visual cue, interaction, and value proposition stays consistent from first click to checkout.'
        ],
        credits: [
          ['Studio', 'Creative Sparx Studio'],
          ['Product Design & Frontend', 'John Otolorin'],
          ['Marketing & Landing Page', 'Creative Sparx']
        ]
      },
      {
        id: 'dcmt',
        t: 'DCMT',
        client: 'DCMT Polytechnic',
        year: '2026',
        tag: 'Institution · Website & Brand',
        bg: '#000000',
        fg: '#ffffff',
        accent: '#D44001',
        accentInk: '#ffffff',
        svcList: ['Institutional Website', 'Crest Refresh', 'Admissions Campaign', 'Domain & Hosting', 'WordPress Maintenance'],
        live: 'https://dcmt.edu.ng',
        headline: 'An institutional web presence, sharpened crest, and admissions system for DCMT Polytechnic.',
        hero: './work/DCMT/IMG-20260713-WA0025.jpg',
        rows: [
          { layout: 'triptych', items: [
            { src: './work/DCMT/20260829_091927.jpg', cap: 'Crest before & after' },
            { src: './work/DCMT/20260602_225440.jpg', cap: 'Skill Training Center mark' },
            { src: './work/DCMT/20260602_234510.jpg', cap: 'STC crest emblem' }
          ] },
          { layout: 'triptych', items: [
            { src: './work/DCMT/IMG-20260713-WA0024.jpg', cap: 'How to Apply campaign' },
            { src: './work/DCMT/IMG-20260713-WA0026.jpg', cap: 'Step 3 application guide' },
            { src: './work/DCMT/IMG-20260713-WA0027.jpg', cap: 'Admissions series' }
          ] }
        ],
        story: [
          'Dalewares College of Management & Technology (DCMT Polytechnic) needed a modern digital front door for prospective students alongside a sharper institutional crest.',
          'We refreshed the legacy crest into a crisp geometric shield, built and deployed the institutional website at dcmt.edu.ng, and created a step-by-step admissions campaign.',
          'Ongoing WordPress maintenance and domain management keep the platform reliable year-round.'
        ],
        credits: [
          ['Studio', 'Creative Sparx Studio'],
          ['Web Design & Maintenance', 'John Otolorin'],
          ['Crest Refresh & Campaign', 'Creative Sparx']
        ]
      }
    ];

    const cs = document.createElement('div');
    cs.id = 'cs';
    cs.hidden = true;
    cs.setAttribute('role', 'dialog');
    cs.setAttribute('aria-modal', 'true');
    cs.setAttribute('aria-label', 'Case study');
    cs.setAttribute('data-lenis-prevent', '');
    cs.setAttribute('data-lenis-prevent-wheel', '');
    cs.setAttribute('data-lenis-prevent-touch', '');
    cs.innerHTML = '<div id="csb"></div><div class="ci" id="ci" data-lenis-prevent data-lenis-prevent-wheel data-lenis-prevent-touch></div>';
    document.body.append(cs);

    const lb = document.createElement('div');
    lb.id = 'cs-lightbox';
    lb.hidden = true;
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Image viewer');
    lb.innerHTML = `
      <button class="cs-lb-btn cs-lb-close" type="button" aria-label="Close image viewer">Close ×</button>
      <img class="cs-lb-img" alt="">
      <div class="cs-lb-bar">
        <button class="cs-lb-btn" data-lb-prev type="button" aria-label="Previous image">${SVG_LEFT} Prev</button>
        <span class="cs-lb-meta" style="font:600 13px Inter,sans-serif;opacity:.8"></span>
        <button class="cs-lb-btn" data-lb-next type="button" aria-label="Next image">Next ${SVG_RIGHT}</button>
      </div>`;
    document.body.append(lb);

    let lbShots = [];
    let lbIndex = 0;
    const lbImg = lb.querySelector('.cs-lb-img');
    const lbMeta = lb.querySelector('.cs-lb-meta');

    const showLb = (idx) => {
      if (!lbShots.length) return;
      lbIndex = (idx + lbShots.length) % lbShots.length;
      const item = lbShots[lbIndex];
      lbImg.src = item.src;
      lbImg.alt = item.cap || '';
      lbMeta.textContent = `${lbIndex + 1} / ${lbShots.length}${item.cap ? ' — ' + item.cap : ''}`;
      lb.hidden = false;
    };
    const closeLb = () => { lb.hidden = true; };
    lb.querySelector('.cs-lb-close').onclick = closeLb;
    lb.querySelector('[data-lb-prev]').onclick = () => showLb(lbIndex - 1);
    lb.querySelector('[data-lb-next]').onclick = () => showLb(lbIndex + 1);
    lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });

    /* Touch swipe support in lightbox */
    let lbTouchX = 0;
    lb.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) lbTouchX = e.touches[0].clientX;
    }, { passive: true });
    lb.addEventListener('touchend', (e) => {
      if (!lbTouchX || e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - lbTouchX;
      lbTouchX = 0;
      if (Math.abs(dx) > 45) showLb(lbIndex + (dx < 0 ? 1 : -1));
    }, { passive: true });

    const csb = cs.querySelector('#csb');
    const ci = cs.querySelector('#ci');
    const full = { top: '0px', left: '0px', width: '100%', height: '100%', borderRadius: '0px' };
    const cardOf = (id) => document.querySelector(`.project-card[data-project-key="${id}"]`);
    window.CREATIVE_SPARX_CASES = CASES;
    let curId = null;

    const renderCase = (p, i) => {
      const n = CASES[(i + 1) % CASES.length];
      let shotIdx = 0;
      const rowsHtml = (p.rows || []).map((row) => {
        const shots = row.items.map((item) => {
          const idx = shotIdx++;
          return `<button class="cs-shot" type="button" data-shot-idx="${idx}" aria-label="View ${item.cap || p.t} full screen">
            <img src="${item.src}" alt="${item.cap || p.t}" loading="lazy" decoding="async">
            ${item.cap ? `<span class="cs-shot-cap">${item.cap}</span>` : ''}
          </button>`;
        }).join('');
        return `<div class="cs-row cs-row--${row.layout}">${shots}</div>`;
      }).join('');

      const heroHtml = p.hero
        ? `<div class="cs-hero-media-top"><img src="${p.hero}" alt="${p.t} flagship visual" decoding="async"></div>`
        : '';
      const liveBtn = p.live
        ? `<a class="btn" style="border:1.5px solid currentColor" href="${p.live}" target="_blank" rel="noopener">Visit live site ${SVG_UP_RIGHT}</a>`
        : '';

      return `
        <div class="cx">
          <button class="cs-back" id="cb" type="button">${SVG_LEFT} Back</button>
          <span class="cs-pill-title">${p.t}: Case Study</span>
          <span style="font-size:13px;opacity:.72">${String(i + 1).padStart(2, '0')} / ${String(CASES.length).padStart(2, '0')}</span>
        </div>
        ${heroHtml}
        <div class="cw">
          <div class="cs-intro-block">
            <div class="cs-intro-year">${p.year || ''} · ${p.tag || ''}</div>
            <h2 class="cs-intro-lead">${p.headline || p.t || ''}</h2>
            <div class="cs-meta-stack">
              <div><small>Client</small><span>${p.client || p.t || ''}</span></div>
              <div><small>Year</small><span>${p.year || ''}</span></div>
              <div><small>Services</small><span>${(p.svcList || []).join('<br>')}</span></div>
            </div>
          </div>
          ${rowsHtml ? `<div class="cs-gallery-stack">${rowsHtml}</div>` : ''}
          <div class="cs-info-end">
            <div class="cs-info-body">
              <h3>Project information</h3>
              ${(p.story || []).map((para) => `<p>${para}</p>`).join('')}
            </div>
            <div>
              <h3>Credits</h3>
              <ul class="cs-credits-list">
                ${(p.credits || []).map(([role, name]) => `<li><b>${role}:</b> ${name}</li>`).join('')}
              </ul>
            </div>
          </div>
          <div class="cs-actions">
            <a class="btn o" href="./Contact.dc.html">Start something similar ${SVG_RIGHT}</a>
            ${liveBtn}
          </div>
          <button class="cs-next-card nx" type="button" data-n="${n.id}" aria-label="Open next case study: ${n.t}">
            <div>
              <span class="cs-next-eyebrow">Next project · ${String(((i + 1) % CASES.length) + 1).padStart(2, '0')} / ${String(CASES.length).padStart(2, '0')}</span>
              <h3 class="cs-next-title">${n.t}</h3>
              <p class="cs-next-desc">${n.headline || ''}</p>
              <span class="cs-next-cta">View project ${SVG_RIGHT}</span>
            </div>
            <div class="cs-next-thumb">
              ${n.hero
                ? `<img src="${n.hero}" alt="${n.t} preview" loading="lazy" decoding="async">`
                : `<div class="cs-next-type"><b>${n.t}</b></div>`}
            </div>
          </button>
        </div>`;
    };

    const fill = (p) => {
      const i = CASES.indexOf(p);
      csb.style.background = p.bg;
      cs.style.color = p.fg;
      cs.style.setProperty('--cs-accent', p.accent || '#D44001');
      cs.style.setProperty('--cs-accent-ink', p.accentInk || '#ffffff');
      cs.dataset.light = p.light ? 'true' : 'false';
      ci.innerHTML = renderCase(p, i);
      ci.scrollTop = 0;
      lbShots = (p.rows || []).flatMap((r) => r.items);
      ci.querySelectorAll('.cs-shot').forEach((btn) => {
        btn.onclick = () => showLb(Number(btn.dataset.shotIdx));
      });
      ci.querySelector('#cb').onclick = () => closeCase();
      ci.querySelector('.nx').onclick = (e) => swap(e.currentTarget.dataset.n);
    };

    function openCase(id, fromHash) {
      const p = CASES.find((x) => x.id === id);
      const el = cardOf(id);
      if (!p || !el || curId) return;
      curId = id;
      if (fromHash) el.scrollIntoView({ block: 'center', behavior: 'instant' });
      const r = el.getBoundingClientRect();
      cs.hidden = false;
      fill(p);
      document.body.classList.add('menu-open');
      window.creativeSparxLenis?.stop();

      const from = {
        top: `${r.top}px`,
        left: `${r.left}px`,
        width: `${r.width}px`,
        height: `${r.height}px`,
        borderRadius: '26px',
        backgroundColor: '#1b1b1b'
      };
      Object.assign(csb.style, {
        top: from.top,
        left: from.left,
        width: from.width,
        height: from.height,
        borderRadius: from.borderRadius
      });
      el.style.visibility = 'hidden';

      if (motionOff) {
        Object.assign(csb.style, full);
        cs.classList.add('on');
        ci.querySelector('#cb')?.focus({ preventScroll: true });
      } else {
        cs.classList.add('on');
        const anim = csb.animate([
          from,
          { top: '0px', left: '0px', width: `${window.innerWidth}px`, height: `${window.innerHeight}px`, borderRadius: '0px', backgroundColor: p.bg }
        ], { duration: 750, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' });
        anim.onfinish = () => {
          Object.assign(csb.style, full);
          anim.cancel();
          ci.querySelector('#cb')?.focus({ preventScroll: true });
        };
      }
      if (!fromHash) history.pushState(null, '', `#case-${id}`);
    }

    function closeCase(fromHash) {
      if (!curId) return;
      const id = curId;
      const p = CASES.find((x) => x.id === id);
      const el = cardOf(id);
      curId = null;
      cs.classList.remove('on');

      const finish = () => {
        cs.hidden = true;
        document.body.classList.remove('menu-open');
        window.creativeSparxLenis?.start();
        if (el) {
          el.style.visibility = '';
          el.focus({ preventScroll: true });
        }
      };

      if (motionOff || !el) {
        finish();
      } else {
        let r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) {
          el.scrollIntoView({ block: 'center', behavior: 'instant' });
          r = el.getBoundingClientRect();
        }
        window.setTimeout(() => {
          const anim = csb.animate([
            { top: '0px', left: '0px', width: `${window.innerWidth}px`, height: `${window.innerHeight}px`, borderRadius: '0px', backgroundColor: p.bg },
            { top: `${r.top}px`, left: `${r.left}px`, width: `${r.width}px`, height: `${r.height}px`, borderRadius: '26px', backgroundColor: '#1b1b1b' }
          ], { duration: 650, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' });
          anim.onfinish = () => {
            finish();
            anim.cancel();
          };
        }, 250);
      }
      if (!fromHash) history.pushState(null, '', '#work');
    }

    function swap(id) {
      const p = CASES.find((x) => x.id === id);
      if (!p) return;
      const prevEl = cardOf(curId);
      if (prevEl) prevEl.style.visibility = '';
      cs.classList.remove('on');
      window.setTimeout(() => {
        curId = id;
        const nextEl = cardOf(id);
        if (nextEl) nextEl.style.visibility = 'hidden';
        fill(p);
        cs.classList.add('on');
        history.replaceState(null, '', `#case-${id}`);
      }, 320);
    }

    const workGridEl = document.querySelector('.work-grid');
    if (workGridEl) {
      workGridEl.addEventListener('click', (event) => {
        const card = event.target.closest('.project-card[data-project-key]');
        if (!card || !workGridEl.contains(card)) return;
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        openCase(card.dataset.projectKey);
      });
    } else {
      workCards.forEach((card) => {
        card.addEventListener('click', (event) => {
          if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          openCase(card.dataset.projectKey);
        });
      });
    }

    /* Allow showreel link (#case-*) to open the case study overlay directly */
    document.querySelectorAll('[data-showreel-link]').forEach((reelLink) => {
      reelLink.addEventListener('click', (event) => {
        const match = (reelLink.getAttribute('href') || '').match(/^#case-([a-z0-9-]+)$/);
        if (match) {
          event.preventDefault();
          openCase(match[1]);
        }
      });
    });

    document.addEventListener('keydown', (e) => {
      if (!lb.hidden) {
        if (e.key === 'Escape') { closeLb(); return; }
        if (e.key === 'ArrowLeft') { showLb(lbIndex - 1); return; }
        if (e.key === 'ArrowRight') { showLb(lbIndex + 1); return; }
      }
      if (!curId) return;
      if (e.key === 'Escape') closeCase();
      if (e.key === 'Tab') {
        const focusables = [...ci.querySelectorAll('button, a')];
        if (!focusables.length) return;
        const active = document.activeElement;
        if (e.shiftKey && active === focusables[0]) {
          e.preventDefault();
          focusables[focusables.length - 1].focus();
        } else if (!e.shiftKey && active === focusables[focusables.length - 1]) {
          e.preventDefault();
          focusables[0].focus();
        }
      }
    });

    const route = () => {
      const m = window.location.hash.match(/^#case-([a-z0-9-]+)$/);
      if (m && !curId) openCase(m[1], true);
      else if (!m && curId) closeCase(true);
    };
    window.addEventListener('hashchange', route);
    window.addEventListener('load', () => window.setTimeout(route, 300));
  })();

  /* ── FLIP page transition (next-project preview → case study) ──── */
  document.querySelectorAll('.next-project-preview[data-project-transition][href]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (motionOff || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = new URL(link.href, window.location.href);
      if (target.origin !== window.location.origin || target.href === window.location.href) return;
      const artwork = link.querySelector('[data-transition-art]') || link.querySelector('.project-art,.next-preview-art');
      if (!artwork) return;

      const image = artwork.querySelector('img');
      const projectState = {
        key: link.dataset.projectKey,
        title: link.dataset.projectKey,
        category: link.querySelector('.tag,.next-preview-caption>span')?.textContent?.trim() || '',
        image: image ? (image.currentSrc || image.src) : '',
        color: window.getComputedStyle(artwork).backgroundColor,
        ink: window.getComputedStyle(artwork).color,
        created: Date.now()
      };

      const createTransitionStage = () => {
        const themeCard = link.matches('.project-card') ? link : link.closest('.project-card');
        const themeSource = themeCard || artwork;
        const themeClasses = [...themeSource.classList].filter((name) => !['rv', 'is-visible', 'next-project-preview', 'is-revealed'].includes(name));
        const stage = document.createElement('div');
        stage.className = `project-flip-stage project-card ${themeClasses.join(' ')}`;
        stage.setAttribute('aria-hidden', 'true');
        stage.style.setProperty('--card-bg', window.getComputedStyle(themeSource).getPropertyValue('--card-bg') || projectState.color);
        stage.style.setProperty('--card-ink', window.getComputedStyle(themeSource).getPropertyValue('--card-ink') || projectState.ink);
        stage.style.background = stage.style.getPropertyValue('--card-bg');
        document.body.append(stage);
        stage.append(artwork);
        artwork.removeAttribute('data-scroll-parallax');
        // Note: viewTransitionName is set later (after Flip.from, in onComplete prep)
        return stage;
      };

      if (!window.gsap || !window.Flip) return;

      const sourceBounds = artwork.getBoundingClientRect();
      if (!sourceBounds.width || !sourceBounds.height) return;
      try { sessionStorage.setItem('creative-sparx:project-transition', JSON.stringify(projectState)); } catch (error) { /* Continue with the visual transition. */ }
      event.preventDefault();
      window.creativeSparxLenis?.stop();

      /* Create a dark curtain behind the transition */
      const curtain = document.createElement('div');
      curtain.className = 'page-transition-curtain';
      document.body.append(curtain);

      const stage = createTransitionStage();
      const state = Flip.getState(artwork, { props: 'borderRadius' });
      gsap.set(artwork, { position: 'absolute', inset: 0, width: '100vw', height: '100vh', margin: 0, x: 0, y: 0, translate: 'none' });

      /* Fade/scale the current page behind */
      gsap.to(document.querySelector('.w, .case-page'), { scale: .988, autoAlpha: .4, duration: .8, ease: 'power2.out' });
      /* Fade in curtain */
      gsap.to(curtain, { opacity: .6, duration: .6, ease: 'power2.out' });

      // Set view-transition-name on the artwork before navigation
      // so the browser tracks it as a shared element across pages
      artwork.style.viewTransitionName = 'creative-project';

      Flip.from(state, {
        absolute: true,
        scale: false,
        duration: .82,
        ease: 'power3.inOut',
        onComplete: () => {
          // Use View Transitions API for the cross-document shared element
          // Falls back to plain navigation for browsers without support
          if (document.startViewTransition) {
            document.startViewTransition(() => window.location.assign(target.href));
          } else {
            window.location.assign(target.href);
          }
        }
      });
    });
  });

  /* ── 100svh Continuous Showreel + Parallax Overlap ─────────────── */
  document.querySelectorAll('[data-showreel]').forEach((reel) => {
    const frames = [...reel.querySelectorAll('.showreel-frame')];
    const stage = reel.querySelector('[data-showreel-stage]');
    const titleEl = reel.querySelector('[data-showreel-title]');
    const categoryEl = reel.querySelector('[data-showreel-category]');
    const counterEl = reel.querySelector('[data-showreel-counter]');
    const linkEl = reel.querySelector('[data-showreel-link]');
    if (!frames.length) return;

    let activeIndex = 0;
    let isInView = true;
    let timerId = null;

    const showFrame = (nextIndex) => {
      frames[activeIndex].classList.remove('is-active');
      activeIndex = (nextIndex + frames.length) % frames.length;
      const frame = frames[activeIndex];
      frame.classList.add('is-active');
      if (titleEl && frame.dataset.project) titleEl.textContent = frame.dataset.project;
      if (categoryEl && frame.dataset.category) categoryEl.textContent = frame.dataset.category;
      if (linkEl && frame.dataset.href) linkEl.href = frame.dataset.href;
      if (counterEl) {
        counterEl.textContent = `${String(activeIndex + 1).padStart(2, '0')} / ${String(frames.length).padStart(2, '0')}`;
      }
    };

    const stopLoop = () => {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
    };

    const startLoop = () => {
      stopLoop();
      if (motionOff || !isInView || frames.length < 2) return;
      timerId = setInterval(() => showFrame(activeIndex + 1), 2800);
    };

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        isInView = entries[0]?.isIntersecting ?? true;
        if (isInView) startLoop();
        else stopLoop();
      }, { threshold: 0.1 });
      observer.observe(reel);
    }

    startLoop();

    if (!motionOff && window.gsap && window.ScrollTrigger && stage) {
      ScrollTrigger.config({ ignoreMobileResize: true });
      const heroOpening = document.querySelector('.hero-opening');
      const heroSection = heroOpening?.closest('section.g');
      const heroMain = heroOpening?.querySelector('.hero-main');
      if (heroSection && heroMain) {
        gsap.to(heroMain, {
          yPercent: 10,
          opacity: 0.45,
          ease: 'none',
          scrollTrigger: {
            trigger: heroSection,
            start: 'top top',
            end: 'bottom top',
            scrub: true
          }
        });
      }

      gsap.fromTo(stage,
        { yPercent: -10, scale: 1.12 },
        {
          yPercent: 26,
          scale: 1.02,
          ease: 'none',
          scrollTrigger: {
            trigger: reel,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true
          }
        }
      );

      ScrollTrigger.create({
        trigger: reel,
        start: 'top top',
        end: 'bottom top',
        pin: true,
        pinSpacing: false,
        anticipatePin: 1
      });

      ScrollTrigger.refresh();
    }
  });

  /* ── Page-switching wipe curtain (creative-sparx-site-v2.html) ─── */
  const PAGE_WIPE_KEY = 'creative-sparx:page-wipe';
  let incomingPageWipe = null;
  try {
    const savedWipe = JSON.parse(sessionStorage.getItem(PAGE_WIPE_KEY) || 'null');
    if (savedWipe && Date.now() - savedWipe.ts < 8000) {
      incomingPageWipe = savedWipe;
    }
    sessionStorage.removeItem(PAGE_WIPE_KEY);
  } catch (e) {
    incomingPageWipe = null;
  }

  (() => {
    if (motionOff) return;

    const createWipeEl = (label) => {
      const wipe = document.createElement('div');
      wipe.className = 'cs-page-wipe';
      wipe.setAttribute('aria-hidden', 'true');
      wipe.innerHTML = `<span class="cs-page-wipe-title">${label}</span>`;
      document.body.append(wipe);
      return wipe;
    };

    if (incomingPageWipe) {
      const wipe = createWipeEl(incomingPageWipe.title || 'Creative Sparx');
      wipe.style.transform = 'scaleY(1)';
      wipe.classList.add('show-title');
      window.setTimeout(() => {
        wipe.classList.remove('show-title');
        wipe.style.transformOrigin = 'top';
        const anim = wipe.animate(
          [{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }],
          { duration: 540, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' }
        );
        anim.onfinish = () => wipe.remove();
      }, 220);
    }

    const pageTitleFor = (url, link) => {
      const path = url.pathname.split('/').pop().toLowerCase();
      if (!path || path === 'index.html') return 'Home';
      if (path.startsWith('work')) return 'Work';
      if (path.startsWith('web')) return 'Web Design';
      if (path.startsWith('branding')) return 'Branding';
      if (path.startsWith('about')) return 'About';
      if (path.startsWith('pricing')) return 'Pricing';
      if (path.startsWith('contact')) return 'Contact';
      return link.textContent.trim() || 'Creative Sparx';
    };

    let wipeBusy = false;
    document.addEventListener('click', (event) => {
      if (wipeBusy || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest('a[href]');
      if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
      if (link.matches('.project-card[data-project-key], [data-showreel-link]')) return;

      const rawHref = link.getAttribute('href') || '';
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) return;

      const target = new URL(link.href, window.location.href);
      if (target.origin !== window.location.origin) return;
      if (target.pathname === window.location.pathname && target.hash) return;

      event.preventDefault();
      wipeBusy = true;
      window.creativeSparxLenis?.stop();

      const label = pageTitleFor(target, link);
      try {
        sessionStorage.setItem(PAGE_WIPE_KEY, JSON.stringify({ title: label, ts: Date.now() }));
      } catch (e) { /* Continue transition */ }

      const wipe = createWipeEl(label);
      wipe.style.transformOrigin = 'bottom';
      const anim = wipe.animate(
        [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }],
        { duration: 520, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' }
      );
      window.setTimeout(() => wipe.classList.add('show-title'), 180);
      anim.onfinish = () => {
        window.setTimeout(() => window.location.assign(target.href), 140);
      };
    });
  })();

  /* ── Wordmark Intro Sequence (Homepage) ────────────────────────── */
  const runWordmarkIntro = () => {
    const intro = document.querySelector('[data-site-intro]');
    if (!intro) return;

    const cleanup = () => {
      const headerLogo = document.querySelector('.nav > a[aria-label*="home"]');
      if (headerLogo) gsap?.set(headerLogo, { clearProps: 'opacity,visibility' });
      intro.remove();
      window.creativeSparxLenis?.start();
    };

    if (motionOff || !hasGsap || incomingPageWipe) {
      intro.remove();
      return;
    }

    const introMark = intro.querySelector('[data-site-intro-mark]');
    const introSub = intro.querySelector('.site-intro-sub');
    const words = [...intro.querySelectorAll('[data-intro-word]')];
    const headerLogo = document.querySelector('.nav > a[aria-label*="home"]');
    if (!introMark || !words.length || !headerLogo) {
      intro.remove();
      return;
    }

    window.creativeSparxLenis?.stop();
    gsap.set(headerLogo, { autoAlpha: 0 });

    const letters = [];
    words.forEach((word) => {
      const text = word.textContent.trim();
      word.textContent = '';
      [...text].forEach((ch) => {
        const span = document.createElement('span');
        span.className = 'intro-letter';
        span.dataset.final = ch;
        span.textContent = ch;
        word.append(span);
        letters.push(span);
      });
    });

    // Lock each letter width before morphing so the wordmark never jitters horizontally
    letters.forEach((span) => {
      const w = span.getBoundingClientRect().width;
      if (w > 0) span.style.minWidth = `${Math.ceil(w)}px`;
    });

    const safetyTimer = window.setTimeout(cleanup, 2800);

    const tl = gsap.timeline({
      onComplete: () => {
        window.clearTimeout(safetyTimer);
        cleanup();
      }
    });

    // Phase 1: masked vertical entrance
    tl.from(letters, {
      yPercent: 110,
      duration: 0.65,
      stagger: 0.025,
      ease: 'power3.out'
    });

    if (introSub) {
      tl.from(introSub, { autoAlpha: 0, y: 10, duration: 0.45, ease: 'power3.out' }, '<0.2');
    }

    // Phase 1b: crisp character glyph morphing before settling on creative sparx
    tl.add(() => {
      letters.forEach((span, idx) => {
        const finalChar = span.dataset.final || '';
        const base = finalChar.toUpperCase();
        const glyphs = letterGlyphMap[base] || [{ text: base, cls: 'font-serif' }, { svg: svgSparx }];
        const startDelay = idx * 35;
        window.setTimeout(() => setSpanGlyph(span, glyphs[0], true), startDelay);
        window.setTimeout(() => setSpanGlyph(span, glyphs[1 % glyphs.length], true), startDelay + 130);
        window.setTimeout(() => setSpanGlyph(span, finalChar, false), startDelay + 280);
      });
    }, '-=0.25');

    // Phase 2: hold briefly settled, then glide & scale smoothly into the header logo
    tl.to({}, { duration: 0.36 });

    tl.add(() => {
      const markRect = introMark.getBoundingClientRect();
      const logoRect = headerLogo.getBoundingClientRect();
      const dx = logoRect.left - markRect.left;
      const dy = logoRect.top - markRect.top;
      const scale = logoRect.width / Math.max(1, markRect.width);

      gsap.to(introMark, {
        x: dx,
        y: dy,
        scale,
        duration: 0.85,
        ease: 'power3.inOut'
      });

      gsap.to(intro, {
        backgroundColor: 'rgba(17,17,17,0)',
        duration: 0.65,
        delay: 0.15,
        ease: 'power2.inOut'
      });
    });

    tl.to({}, { duration: 0.88 });
  };

  runWordmarkIntro();

  /* ── Floating Black WhatsApp Quick-Chat Widget ─────────────────── */
  if (!document.querySelector('.wa-widget')) {
    const waWidget = document.createElement('div');
    waWidget.className = 'wa-widget';
    waWidget.innerHTML = `
      <div class="wa-panel" id="wa-quick-panel" role="dialog" aria-label="Quick WhatsApp chat">
        <div class="wa-panel-head">
          <div class="wa-panel-title">
            <span class="wa-panel-dot" aria-hidden="true"></span>
            <div>
              <b>Creative Sparx Studio</b>
              <span>Usually replies within an hour</span>
            </div>
          </div>
          <button class="wa-close" type="button" data-wa-close aria-label="Close WhatsApp chat">&times;</button>
        </div>
        <div class="wa-chips" role="group" aria-label="Quick topics">
          <button class="wa-chip" type="button" data-wa-topic="Brand Identity">Brand Identity</button>
          <button class="wa-chip" type="button" data-wa-topic="New Website">Website</button>
          <button class="wa-chip" type="button" data-wa-topic="UI/UX Design">UI/UX</button>
          <button class="wa-chip" type="button" data-wa-topic="Pricing &amp; Timeline">Pricing</button>
        </div>
        <textarea class="wa-input" data-wa-input placeholder="Type a quick message..." rows="3"></textarea>
        <button class="wa-send" type="button" data-wa-send>
          <span>Chat on WhatsApp</span>
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
        </button>
      </div>
      <button class="wa-trigger" type="button" data-wa-trigger aria-expanded="false" aria-controls="wa-quick-panel">
        <span class="wa-trigger-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.81 14.08c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.8-4.17-4.95-4.36-.14-.19-1.18-1.57-1.18-3s.75-2.12 1.02-2.41c.27-.29.59-.36.79-.36.2 0 .4 0 .57.01.18.01.43-.07.67.51.24.58.83 2.02.9 2.17.07.15.12.32.02.51-.1.19-.15.32-.29.49-.14.17-.3.38-.43.51-.14.14-.29.3-.13.59.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.42.29.14.46.12.63-.07.17-.19.73-.85.92-1.14.19-.29.39-.24.66-.14.27.1 1.71.81 2 .95.29.14.49.22.56.34.07.12.07.7-.17 1.38z"/></svg>
        </span>
        <span>WhatsApp</span>
      </button>
    `;
    document.body.append(waWidget);

    const trigger = waWidget.querySelector('[data-wa-trigger]');
    const closeBtn = waWidget.querySelector('[data-wa-close]');
    const input = waWidget.querySelector('[data-wa-input]');
    const sendBtn = waWidget.querySelector('[data-wa-send]');
    const chips = [...waWidget.querySelectorAll('[data-wa-topic]')];

    const setWaOpen = (open) => {
      waWidget.classList.toggle('is-open', open);
      trigger.setAttribute('aria-expanded', String(open));
      if (open) window.setTimeout(() => input.focus(), 140);
    };

    trigger.addEventListener('click', () => setWaOpen(!waWidget.classList.contains('is-open')));
    closeBtn.addEventListener('click', () => setWaOpen(false));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && waWidget.classList.contains('is-open')) setWaOpen(false);
    });

    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const topic = chip.dataset.waTopic || '';
        chips.forEach((item) => item.classList.toggle('is-selected', item === chip));
        if (!input.value.trim()) {
          input.value = `Hi Creative Sparx Studio, I'd like to talk about ${topic}.`;
        }
        input.focus();
      });
    });

    let activePlanMeta = null;

    const openWhatsApp = () => {
      const msg = input.value.trim() || "Hi Creative Sparx Studio, I'd like to start a project.";
      const selectedChip = waWidget.querySelector('.wa-chip.is-selected');
      const services = activePlanMeta?.plan
        ? [activePlanMeta.plan]
        : (selectedChip ? [selectedChip.dataset.waTopic] : []);
      window.CREATIVE_SPARX_SUPABASE?.logLead({
        source: 'whatsapp_widget',
        channel: 'whatsapp',
        services,
        budget: activePlanMeta?.price || null,
        message: msg
      });
      window.open(`https://wa.me/2349161826203?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    };

    window.CREATIVE_SPARX_WA = {
      openWithPlan: (plan, price, billing = '') => {
        activePlanMeta = { plan, price };
        chips.forEach((item) => item.classList.remove('is-selected'));
        const pricePart = price ? ` (${price}${billing ? ' ' + billing : ''})` : '';
        input.value = `Hi Creative Sparx! I'd like to go with the ${plan} package${pricePart}. Here's a quick note about my project: `;
        setWaOpen(true);
        try {
          input.setSelectionRange(input.value.length, input.value.length);
        } catch { /* ignore */ }
      }
    };

    sendBtn.addEventListener('click', openWhatsApp);
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        openWhatsApp();
      }
    });
  }

  /* ── Live Supabase hydration (Pricing & Testimonials) ──────────── */
  const sbApi = window.CREATIVE_SPARX_SUPABASE;
  if (sbApi?.isConfigured && sbApi.fetchPublicTable) {
    /* Sync NGN/USD prices & active state on Pricing.dc.html from public.packages */
    const priceCards = [...document.querySelectorAll('.pc')];
    if (priceCards.length) {
      sbApi.fetchPublicTable('packages', 'select=name,price_ngn,price_usd,compare_ngn,compare_usd,is_active')
        .then((rows) => {
          if (!rows.length) return;
          const byName = new Map(rows.map((r) => [String(r.name || '').trim().toLowerCase(), r]));
          priceCards.forEach((card) => {
            const title = card.querySelector('h3')?.textContent?.trim().toLowerCase();
            const row = title ? byName.get(title) : null;
            if (!row) return;
            if (row.is_active === false) {
              card.hidden = true;
              return;
            }
            card.hidden = false;
            const nEl = card.querySelector('.pv .n');
            const uEl = card.querySelector('.pv .u');
            if (nEl && row.price_ngn != null) {
              const strike = row.compare_ngn ? `<s>₦${Number(row.compare_ngn).toLocaleString()}</s> ` : '';
              nEl.innerHTML = `${strike}₦${Number(row.price_ngn).toLocaleString()}`;
            }
            if (uEl && row.price_usd != null) {
              const strike = row.compare_usd ? `<s>$${Number(row.compare_usd).toLocaleString()}</s> ` : '';
              uEl.innerHTML = `${strike}$${Number(row.price_usd).toLocaleString()}`;
            }
          });
        });

      /* Pre-fill Contact form link with selected plan + live price */
      priceCards.forEach((card) => {
        const cta = card.querySelector('a.btn');
        if (!cta) return;
        cta.addEventListener('click', (event) => {
          const baseHref = cta.getAttribute('href') || './Contact.dc.html';
          if (!/Contact\.dc\.html/i.test(baseHref)) return;
          event.preventDefault();
          const url = new URL(baseHref, window.location.href);
          const plan = card.querySelector('h3')?.textContent?.trim() || '';
          const isUsd = Boolean(document.getElementById('cu')?.checked);
          const priceSpan = card.querySelector(isUsd ? '.pv .u' : '.pv .n');
          let priceText = '';
          if (priceSpan) {
            const clone = priceSpan.cloneNode(true);
            clone.querySelectorAll('s').forEach((s) => s.remove());
            priceText = clone.textContent.replace(/\s+/g, ' ').trim();
          }
          const billing = card.querySelector('.pv small')?.textContent?.trim() || '';
          if (plan) url.searchParams.set('plan', plan);
          if (priceText) url.searchParams.set('price', priceText);
          if (billing) url.searchParams.set('billing', billing);
          window.location.href = url.toString();
        });
      });
    }

    /* Sync project covers, copy, visibility & case study galleries from Supabase */
    const projCards = [...document.querySelectorAll('.project-card[data-project-key]')];
    if (projCards.length) {
      Promise.all([
        sbApi.fetchPublicTable('projects', 'select=id,slug,title,category,tag_label,summary,client_name,year,services,cover_url,story_md,sort_order,is_published&order=sort_order.asc'),
        sbApi.fetchPublicTable('project_media', 'select=project_id,media_url,alt_text,caption,layout_hint,sort_order&order=sort_order.asc')
      ]).then(([projects, media]) => {
        if (!projects.length) return;
        const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
        const bySlug = new Map(projects.map((p) => [String(p.slug || '').trim().toLowerCase(), p]));
        const mediaByPid = new Map();
        (media || []).forEach((m) => {
          if (!mediaByPid.has(m.project_id)) mediaByPid.set(m.project_id, []);
          mediaByPid.get(m.project_id).push(m);
        });

        const buildMediaRows = (extraMedia) => {
          if (!extraMedia || !extraMedia.length) return [];
          const layoutMap = { full: 'full', half: 'split', triptych: 'triptych', mosaic: 'mosaic' };
          const maxPerRow = { full: 1, split: 2, triptych: 3, mosaic: 2 };
          const appended = [];
          extraMedia.forEach((m) => {
            const layout = layoutMap[m.layout_hint] || 'full';
            const item = { src: m.media_url, cap: m.caption || m.alt_text || '' };
            const prev = appended[appended.length - 1];
            if (prev && prev.layout === layout && prev.items.length < (maxPerRow[layout] || 1)) {
              prev.items.push(item);
            } else {
              appended.push({ layout, items: [item] });
            }
          });
          return appended;
        };

        /* Update existing cards */
        const existingSlugs = new Set();
        const deletedLayoutClasses = [];
        projCards.forEach((card) => {
          const slug = String(card.dataset.projectKey || '').trim().toLowerCase();
          existingSlugs.add(slug);
          const p = bySlug.get(slug);
          if (!p || p.is_published === false) {
            const layoutCls = ['project-featured', 'project-wide', 'project-full', 'project-compact'].find((cls) => card.classList.contains(cls)) || 'project-compact';
            deletedLayoutClasses.push(layoutCls);
            card.hidden = true;
            card.style.display = 'none';
            return;
          }
          card.hidden = false;
          card.style.display = '';

          if (p.category) card.dataset.category = p.category;
          const tagEl = card.querySelector('.project-card-top .tag');
          if (tagEl && p.tag_label) tagEl.textContent = p.tag_label;

          const h3 = card.querySelector('.project-card-copy h3');
          if (h3 && p.title) {
            const arrow = h3.querySelector('svg');
            h3.textContent = `${p.title} `;
            if (arrow) h3.append(arrow);
          }

          const descEl = card.querySelector('.project-card-copy p');
          if (descEl && p.summary) descEl.textContent = p.summary;

          if (p.cover_url) {
            const art = card.querySelector('.project-art');
            if (art) {
              const existingImg = art.querySelector('img');
              if (existingImg) {
                existingImg.src = p.cover_url;
                existingImg.alt = `${p.title || slug} showcase`;
              } else {
                art.className = 'project-art';
                art.innerHTML = `<img src="${esc(p.cover_url)}" alt="${esc(p.title || slug)} showcase" loading="lazy" decoding="async">`;
              }
            }
          }
        });

        /* Sync existing Case Study overlay data (CASES) & prune deleted ones */
        const cases = window.CREATIVE_SPARX_CASES;
        if (Array.isArray(cases)) {
          for (let i = cases.length - 1; i >= 0; i -= 1) {
            const c = cases[i];
            const p = bySlug.get(String(c.id || '').toLowerCase());
            if (!p || p.is_published === false) {
              cases.splice(i, 1);
              continue;
            }
            if (p.title) c.t = p.title;
            if (p.client_name) c.client = p.client_name;
            if (p.year) c.year = p.year;
            if (p.tag_label) c.tag = p.tag_label;
            if (p.summary) c.headline = p.summary;
            if (Array.isArray(p.services) && p.services.length) c.svcList = p.services;
            if (p.cover_url) c.hero = p.cover_url;
            if (p.story_md && p.story_md.trim()) {
              c.story = p.story_md.split(/\n{2,}/).map((para) => para.trim()).filter(Boolean);
            }
            const appended = buildMediaRows(mediaByPid.get(p.id));
            if (appended.length) c.rows = [...(c.rows || []), ...appended];
          }
        }

        /* Append NEW published projects added via Studio OS Admin */
        const workGrid = document.querySelector('.work-grid');
        if (workGrid) {
          const ARROW_SVG = '<svg class="cs-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>';
          projects.forEach((p) => {
            const slug = String(p.slug || '').trim().toLowerCase();
            if (!slug || existingSlugs.has(slug) || p.is_published === false) return;
            const cat = p.category === 'brand' ? 'brand' : 'web';
            const artHtml = p.cover_url
              ? `<div class="project-art" data-transition-art data-scroll-parallax="0.035" aria-hidden="true"><img src="${esc(p.cover_url)}" alt="${esc(p.title)} showcase" loading="lazy" decoding="async"></div>`
              : `<div class="project-art art-learnflow" data-transition-art data-scroll-parallax="0.035" aria-hidden="true"><b>${esc(String(p.title || '').toUpperCase().slice(0, 12))}</b><i></i><i></i><i></i><span>${esc(p.tag_label || 'CASE STUDY')}</span></div>`;

            // Inherit deleted slot's layout class; always mark is-visible so late-loaded cards never stay opacity:0
            const slotLayout = deletedLayoutClasses.shift() || 'project-compact';
            const card = document.createElement('a');
            card.className = `rv in is-visible project-card ${slotLayout}`;
            card.style.opacity = '1';
            card.style.transform = 'none';
            card.style.clipPath = 'inset(0)';
            card.dataset.category = cat;
            card.dataset.projectTransition = '';
            card.dataset.projectKey = slug;
            card.href = `#case-${slug}`;
            card.setAttribute('aria-label', `View the ${p.title} case study`);
            card.innerHTML = `
              <div class="project-card-top"><span class="tag">${esc(p.tag_label || 'Case study')}</span><span class="project-index"></span></div>
              ${artHtml}
              <div class="project-card-copy">
                <h3 class="d">${esc(p.title)} ${ARROW_SVG}</h3>
                <p>${esc(p.summary || '')}</p>
                <span class="project-cta">View case study ${ARROW_SVG}</span>
              </div>
              <span class="project-cursor" aria-hidden="true"><span>View now ${ARROW_SVG}</span></span>`;
            workGrid.append(card);
            bindProjectCursor(card);

            if (Array.isArray(cases) && !cases.some((c) => c.id === slug)) {
              const storyParas = p.story_md && p.story_md.trim()
                ? p.story_md.split(/\n{2,}/).map((para) => para.trim()).filter(Boolean)
                : (p.summary ? [p.summary] : ['Case study details coming soon.']);
              const svcItems = Array.isArray(p.services) && p.services.length
                ? p.services
                : (p.tag_label ? p.tag_label.split('·').map((s) => s.trim()).filter(Boolean) : ['Design & Development']);
              cases.push({
                id: slug,
                t: p.title || slug,
                client: p.client_name || p.title || slug,
                year: p.year || '2027',
                tag: p.tag_label || 'Case study',
                bg: '#111111',
                fg: '#ffffff',
                accent: '#D44001',
                accentInk: '#ffffff',
                svcList: svcItems,
                headline: p.summary || p.title || '',
                hero: p.cover_url || '',
                rows: buildMediaRows(mediaByPid.get(p.id)),
                story: storyParas,
                credits: [
                  ['Studio', 'Creative Sparx Studio'],
                  ['Creative Direction', 'John Otolorin']
                ]
              });
            }
          });

          /* On landing page, cap to 5 visible projects.
             On BOTH landing page & Work page, arrange cards cleanly so odd counts end with a full-width banner. */
          const isHomeCapped = Boolean(document.querySelector('[data-work-cap="5"]'));
          const activeCards = [...workGrid.querySelectorAll('.project-card')].filter((el) => !el.hidden);
          if (isHomeCapped && activeCards.length > 5) {
            activeCards.slice(5).forEach((el) => {
              el.hidden = true;
              el.style.display = 'none';
            });
          }

          const visibleCards = [...workGrid.querySelectorAll('.project-card')].filter((el) => !el.hidden);
          visibleCards.forEach((el, idx) => {
            el.classList.remove('project-featured', 'project-wide', 'project-full', 'project-compact');
            if (visibleCards.length % 2 === 1 && idx === visibleCards.length - 1) {
              el.classList.add('project-full');
            } else {
              el.classList.add('project-compact');
            }
          });

          /* Refresh visible project index numbers (01 / 05, ...) */
          const totalPad = String(visibleCards.length).padStart(2, '0');
          visibleCards.forEach((el, idx) => {
            const idxEl = el.querySelector('.project-index');
            if (idxEl) idxEl.textContent = `${String(idx + 1).padStart(2, '0')} / ${totalPad}`;
          });
          if (window.ScrollTrigger) window.ScrollTrigger.refresh();
        }
      });
    }

    /* Render published testimonials from public.testimonials (hidden until real entries exist) */
    const tSection = document.getElementById('testimonials');
    const tGrid = document.querySelector('.testimonials-grid');
    if (tGrid) {
      sbApi.fetchPublicTable('testimonials', 'is_published=eq.true&order=sort_order.asc&select=tag_label,quote,author_name,author_role,avatar_initials,country_flag,is_dark')
        .then((rows) => {
          if (!rows.length) {
            if (tSection) tSection.hidden = true;
            return;
          }
          if (tSection) tSection.hidden = false;
          const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
          tGrid.innerHTML = rows.map((t, i) => {
            const dark = Boolean(t.is_dark);
            const flagHtml = t.country_flag
              ? `<span class="t-country">${esc(t.country_flag)}</span>`
              : '';
            return `
              <article class="t-card${dark ? ' is-dark' : ''}" style="--t-delay:${i * 90}ms">
                <div class="t-card-top">
                  <span class="t-pill">${esc(t.tag_label)}</span>
                  ${flagHtml}
                </div>
                <div class="t-quote-wrap">
                  <span class="t-quote-mark" aria-hidden="true">“</span>
                  <p class="t-quote">${esc(t.quote)}</p>
                </div>
                <div class="t-author">
                  <span class="t-avatar"${dark ? '' : ' style="background:#111111"'} aria-hidden="true">${esc(t.avatar_initials)}</span>
                  <div><b>${esc(t.author_name)}</b><span>${esc(t.author_role)}</span></div>
                </div>
              </article>`;
          }).join('');
        });
    }
  }

  /* ── Service & Plan param pre-fill on Contact form ─────────────── */
  const params = new URLSearchParams(window.location.search);
  const service = params.get('service');
  const plan = params.get('plan');
  const price = params.get('price');
  const billing = params.get('billing');

  const select = document.querySelector('#sv');
  if (service && select) {
    const option = [...select.options].find((item) => item.value === service || item.text === service);
    if (option) select.value = option.value;
  }

  const contactForm = document.querySelector('[data-contact-form]');
  if (contactForm && (service || plan)) {
    if (service) {
      const svcNorm = service.toLowerCase();
      contactForm.querySelectorAll('input[name="service"]').forEach((box) => {
        const valNorm = box.value.toLowerCase();
        if (valNorm === svcNorm || svcNorm.includes(valNorm) || valNorm.includes(svcNorm) || (svcNorm.includes('web') && valNorm.includes('web'))) {
          box.checked = true;
        }
      });
    }
    const msgEl = contactForm.querySelector('#ms');
    if (plan && msgEl && !msgEl.value.trim()) {
      const pricePart = price ? ` (${price}${billing ? ' ' + billing : ''})` : '';
      msgEl.value = `Hi Creative Sparx! I'd like to go with the ${plan} package${pricePart}.\n`;
      const nameEl = contactForm.querySelector('#nm');
      if (nameEl) window.setTimeout(() => nameEl.focus(), 200);
    }
  }
})();
