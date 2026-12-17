(() => {
  'use strict';

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

  /* ------------------------------------------------------------
   * 1. メインビジュアル: スクロール量 → --mv-progress (0〜1)
   *    画像が画面全体へ広がる。CSS側は clip-path と文字色がこの値を参照
   * ---------------------------------------------------------- */
  const mv = document.querySelector('.js-mv');

  const updateMv = () => {
    if (!mv) return;
    const rect = mv.getBoundingClientRect();
    const scrollable = mv.offsetHeight - window.innerHeight;
    // 固定区間の 85% で広がりきるようにして、少し「余韻」を残す
    const raw = clamp(-rect.top / (scrollable * 0.85), 0, 1);
    const eased = raw * raw * (3 - 2 * raw); // smoothstep
    mv.style.setProperty('--mv-progress', eased.toFixed(4));
  };

  /* ------------------------------------------------------------
   * 1.5 パララックス: 画像が枠の中で動く(--parallax: 0 → 1)
   * ---------------------------------------------------------- */
  const parallaxTargets = document.querySelectorAll('.js-parallax');

  const updateParallax = () => {
    const vh = window.innerHeight;
    parallaxTargets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > vh) return;
      const p = clamp((vh - rect.top) / (vh + rect.height), 0, 1);
      el.style.setProperty('--parallax', p.toFixed(4));
    });
  };

  /* ------------------------------------------------------------
   * 2. 歯車: 普段はゆっくり、スクロール中だけちょっと速く回る(遊び心)
   *    不要なら gearBoost() の呼び出しを消すだけで、一定速度に戻ります
   * ---------------------------------------------------------- */
  const gear = document.querySelector('.js-gear');
  let gearAnimation = null;
  let gearRate = 1;
  let lastY = window.scrollY;

  const gearBoost = () => {
    if (!gear || prefersReduced) return;
    if (!gearAnimation) {
      gearAnimation = gear.getAnimations()[0] || null;
      if (!gearAnimation) return;
    }
    const y = window.scrollY;
    const velocity = Math.abs(y - lastY);
    lastY = y;
    // スクロール速度に応じて最大 6 倍、徐々に 1 倍へ戻る
    gearRate += (clamp(1 + velocity * 0.12, 1, 6) - gearRate) * 0.15;
    gearRate = Math.max(1, gearRate * 0.985);
    gearAnimation.playbackRate = gearRate;
  };

  /* ------------------------------------------------------------
   * scroll を rAF でまとめる
   * ---------------------------------------------------------- */
  let ticking = false;

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      updateMv();
      updateParallax();
      gearBoost();
      ticking = false;
    });
  };

  if (!prefersReduced) {
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    updateMv();
    updateParallax();

    // スクロールが止まったら歯車の速度をなめらかに戻す
    if (gear) {
      const settle = () => {
        if (gearAnimation && gearRate > 1.01) {
          gearRate = Math.max(1, gearRate * 0.96);
          gearAnimation.playbackRate = gearRate;
        }
        requestAnimationFrame(settle);
      };
      requestAnimationFrame(settle);
    }
  }

  /* ------------------------------------------------------------
   * 3. スクロールに合わせて要素をふわっと表示(.c-reveal)
   * ---------------------------------------------------------- */
  const revealTargets = document.querySelectorAll('.c-reveal');

  if ('IntersectionObserver' in window && !prefersReduced) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.08 }
    );
    revealTargets.forEach((el) => io.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add('is-visible'));
  }

  /* ------------------------------------------------------------
   * 3.5 こだわり: point が切り替わるタイミングで画像をじんわり切り替え
   *     各カードの上端が画面の 65% より上に来たら、そのカードを「現在の point」とする
   * ---------------------------------------------------------- */
  const commitItems = document.querySelectorAll('.p-commitment__item');
  const commitImgs = document.querySelectorAll('.p-commitment__img');

  if (commitItems.length && commitImgs.length) {
    let current = -1;
    let commitTicking = false;

    const updateCommitment = () => {
      const line = window.innerHeight * 0.65;
      let index = 0;
      commitItems.forEach((item, i) => {
        const target = item.querySelector('.p-commitment__content') || item;
        if (target.getBoundingClientRect().top < line) index = i;
      });
      if (index === current) return;
      current = index;
      commitImgs.forEach((img, i) => img.classList.toggle('is-active', i === index));
    };

    window.addEventListener(
      'scroll',
      () => {
        if (commitTicking) return;
        commitTicking = true;
        requestAnimationFrame(() => {
          updateCommitment();
          commitTicking = false;
        });
      },
      { passive: true }
    );
    window.addEventListener('resize', updateCommitment);
    updateCommitment();
  }

  /* ------------------------------------------------------------
   * 3.6 FAQ: 開閉アニメーション(0.3s)
   *     <details> の高さと不透明度を Web Animations で動かす
   * ---------------------------------------------------------- */
  document.querySelectorAll('.p-faq__item').forEach((item) => {
    const summary = item.querySelector('.p-faq__q');
    const answer = item.querySelector('.p-faq__a');
    if (!summary || !answer) return;

    const DURATION = 300;
    let animation = null;

    const run = (opening) => {
      if (animation) animation.cancel();
      const style = getComputedStyle(answer);
      const padding = style.paddingBottom;
      const full = answer.scrollHeight;
      const closed = { height: '0px', paddingBottom: '0px', opacity: 0 };
      const opened = { height: `${full}px`, paddingBottom: padding, opacity: 1 };

      animation = answer.animate(opening ? [closed, opened] : [opened, closed], {
        duration: DURATION,
        easing: 'ease',
      });
      animation.onfinish = () => {
        if (!opening) item.open = false;
        animation = null;
      };
      animation.oncancel = () => {
        animation = null;
      };
    };

    summary.addEventListener('click', (e) => {
      e.preventDefault();
      const willOpen = !item.classList.contains('is-open');
      item.classList.toggle('is-open', willOpen);

      if (prefersReduced) {
        item.open = willOpen;
        return;
      }
      if (willOpen) item.open = true;
      run(willOpen);
    });
  });

  /* ------------------------------------------------------------
   * 4. SP ヘッダーメニュー
   * ---------------------------------------------------------- */
  const header = document.querySelector('.js-header');
  const toggle = document.querySelector('.js-header-toggle');

  if (header && toggle) {
    const setOpen = (open) => {
      header.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
    };
    toggle.addEventListener('click', () => setOpen(!header.classList.contains('is-open')));
    header.querySelectorAll('.l-header__link, .l-header__sub-link').forEach((link) => {
      link.addEventListener('click', () => setOpen(false));
    });
  }
})();
