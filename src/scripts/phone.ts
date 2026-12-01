import gsap from 'gsap';

// 2πr for the ring's r = 26. Matches the dasharray in PhoneDemo.astro.
const RING = 163.36;
const ringOffset = (pct: number) => RING * (1 - pct / 100);

// Replays a short MyDay session on the hero phone: check a task off, open
// the progress card into its detail page, watch a release land in the
// Dynamic Island, go back, swipe the finished task away.
export function phoneTimeline(root: HTMLElement): gsap.core.Timeline | null {
  const one = (s: string) => root.querySelector<HTMLElement>(s);
  const all = (s: string) => [...root.querySelectorAll<HTMLElement>(s)];

  const screen = one('[data-screen]');
  const app = one('[data-app]');
  const home = one('[data-home]');
  const card = one('[data-card]');
  const detail = one('[data-detail]');
  const task = one('[data-task]');
  const taskFg = one('[data-task-fg]');
  const check = one('[data-check]');
  const strike = one('[data-strike]');
  const touch = one('[data-touch]');
  const island = one('[data-island]');
  const islandBody = one('[data-island-body]');
  const pct = one('[data-pct]');
  const done = one('[data-done]');
  const big = one('[data-big]');
  const ring = root.querySelector<SVGCircleElement>('[data-ring]');
  const checkPath = root.querySelector<SVGPathElement>('[data-check-path]');
  const line = root.querySelector<SVGPathElement>('[data-line]');
  if (
    !screen || !app || !home || !card || !detail || !task || !taskFg || !check || !strike ||
    !touch || !island || !islandBody || !pct || !done || !big || !ring || !checkPath || !line
  ) {
    return null;
  }

  const name = task.querySelector<HTMLElement>('.task__name')!;
  const back = detail.querySelector<HTMLElement>('.round')!;
  const islandIcon = islandBody.querySelector<HTMLElement>('.island__icon')!;
  const detailIn = all('[data-detail-in]');
  const bars = all('[data-bar]');
  const counts = all('[data-count]');
  const bits = all('[data-burst] i');
  const dots = all('[data-dot]');

  // offsetLeft/Top instead of getBoundingClientRect: the phone tilts in 3D
  // with the pointer, and client rects would include that tilt.
  const pos = (el: HTMLElement, to: HTMLElement = screen) => {
    let x = 0;
    let y = 0;
    let n: HTMLElement | null = el;
    while (n && n !== to) {
      x += n.offsetLeft;
      y += n.offsetTop;
      n = n.offsetParent as HTMLElement | null;
    }
    return { x, y };
  };

  // The detail page is clipped down to the card's rect, then opened up to
  // the full screen: a hero transition without cloning anything. We tween
  // plain numbers because the browser shortens inset(a b c b) to three
  // values, and GSAP would then pair up the wrong numbers.
  const clip = { t: 0, r: 0, b: 0, l: 0, round: 42 };
  const drawClip = () => {
    detail.style.clipPath = `inset(${clip.t}px ${clip.r}px ${clip.b}px ${clip.l}px round ${clip.round}px)`;
  };
  const cardRect = () => {
    const { x, y } = pos(card);
    return {
      t: y,
      r: screen.offsetWidth - x - card.offsetWidth,
      b: screen.offsetHeight - y - card.offsetHeight,
      l: x,
      round: 22,
    };
  };
  const full = { t: 0, r: 0, b: 0, l: 0, round: 42 };

  const progress = { p: 71 };
  const drawRing = () => {
    pct.textContent = `${Math.round(progress.p)}%`;
    ring.style.strokeDashoffset = String(ringOffset(progress.p));
  };

  const tap = (el: HTMLElement, fx = 0.5, fy = 0.5, press = true) => {
    const at = () => pos(el);
    const t = gsap.timeline();
    t.set(touch, {
      x: () => at().x + el.offsetWidth * fx - 19,
      y: () => at().y + el.offsetHeight * fy - 19,
      scale: 0.5,
      opacity: 0,
    }).to(touch, { scale: 1, opacity: 1, duration: 0.18, ease: 'power2.out' });
    if (press) t.to(el, { scale: 0.96, duration: 0.1, yoyo: true, repeat: 1, ease: 'power1.inOut' }, '<0.06');
    t.to(touch, { scale: 1.7, opacity: 0, duration: 0.45, ease: 'power2.out' }, '>-0.05');
    return t;
  };

  const burst = () => {
    const centre = () => {
      const p = pos(check, home);
      return { x: p.x + check.offsetWidth / 2 - 3, y: p.y + check.offsetHeight / 2 - 4 };
    };
    // Fixed spread with a little jitter, so it reads as confetti and not a
    // perfect starburst.
    const spread = bits.map((_, i) => {
      const a = (i / bits.length) * Math.PI * 2 + Math.random() * 0.4;
      const d = 24 + Math.random() * 26;
      return { dx: Math.cos(a) * d, dy: Math.sin(a) * d + 8, r: Math.random() * 360 };
    });
    const t = gsap.timeline();
    t.set(bits, { x: () => centre().x, y: () => centre().y, opacity: 1, scale: 1, rotation: 0 })
      .to(bits, {
        x: (i: number) => centre().x + spread[i].dx,
        y: (i: number) => centre().y + spread[i].dy,
        rotation: (i: number) => spread[i].r,
        duration: 0.8,
        ease: 'power3.out',
      })
      .to(bits, { opacity: 0, scale: 0.4, duration: 0.35, ease: 'power1.in' }, '-=0.45');
    return t;
  };

  const countUp = (els: HTMLElement[], from: number) => {
    const t = gsap.timeline();
    els.forEach((el) => {
      const to = Number(el.dataset.count ?? el.textContent);
      const v = { n: from };
      t.to(v, { n: to, duration: 1, ease: 'power3.out', onUpdate: () => (el.textContent = String(Math.round(v.n))) }, 0);
    });
    return t;
  };

  const resetDetail = () => {
    gsap.set(bars, { scaleY: 0 });
    gsap.set(dots, { scale: 0 });
    gsap.set(line, { strokeDashoffset: 1 });
    gsap.set(detailIn, { opacity: 0, y: 16 });
  };

  big.dataset.count = big.textContent ?? '86';
  resetDetail();
  drawRing();

  const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.3, delay: 0.9 });

  // Check off "Ship keyboard_dock".
  tl.add(tap(check, 0.5, 0.5, false), '+=0.3')
    .call(() => check.classList.add('is-on'), undefined, '<0.12')
    .to(check, { scale: 1.28, duration: 0.14, yoyo: true, repeat: 1, ease: 'power2.out' }, '<')
    .to(checkPath, { strokeDashoffset: 0, duration: 0.3, ease: 'power2.out' }, '<0.06')
    .to(strike, { scaleX: 1, duration: 0.4, ease: 'power2.inOut' }, '<0.08')
    .to(name, { color: '#566176', duration: 0.3 }, '<')
    .add(burst(), '<-0.2')
    .call(() => (done.textContent = '6'), undefined, '<')
    .to(progress, { p: 86, duration: 1.1, ease: 'power3.out', onUpdate: drawRing }, '<');

  // Open the card into weekly insights.
  tl.add(tap(card, 0.72, 0.45), '+=0.6')
    .call(() => {
      Object.assign(clip, cardRect());
      drawClip();
      detail.style.visibility = 'visible';
    }, undefined, '-=0.25')
    .to(clip, { ...full, duration: 0.75, ease: 'expo.inOut', onUpdate: drawClip })
    .to(home, { scale: 0.92, opacity: 0.35, duration: 0.75, ease: 'expo.inOut' }, '<')
    .to(detailIn, { opacity: 1, y: 0, duration: 0.55, stagger: 0.06, ease: 'power3.out' }, '-=0.3')
    .add(countUp([big, ...counts], 0), '<')
    .to(bars, { scaleY: 1, duration: 0.9, stagger: 0.06, ease: 'elastic.out(1, 0.55)' }, '-=0.5')
    .to(line, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut' }, '-=0.7')
    .to(dots, { scale: 1, duration: 0.4, stagger: 0.03, ease: 'back.out(3)' }, '-=0.9');

  // A release lands while we're looking.
  tl.to(island, { width: 252, height: 62, marginLeft: -126, borderRadius: 31, duration: 0.6, ease: 'back.out(1.5)' }, '+=0.2')
    .to(islandBody, { opacity: 1, duration: 0.25 }, '-=0.3')
    .fromTo(islandIcon, { scale: 0, rotation: -90 }, { scale: 1, rotation: 0, duration: 0.55, ease: 'back.out(2.2)' }, '<')
    .to(islandBody, { opacity: 0, duration: 0.2 }, '+=1.7')
    .to(island, { width: 92, height: 26, marginLeft: -46, borderRadius: 20, duration: 0.5, ease: 'power3.inOut' }, '<0.05');

  // Back to home: the page folds into the card it came from.
  tl.add(tap(back), '+=0.2')
    .to(detailIn, { opacity: 0, duration: 0.2 }, '<0.15')
    .to(clip, {
      t: () => cardRect().t,
      r: () => cardRect().r,
      b: () => cardRect().b,
      l: () => cardRect().l,
      round: 22,
      duration: 0.65, ease: 'expo.inOut', onUpdate: drawClip }, '<0.05')
    .to(home, { scale: 1, opacity: 1, duration: 0.65, ease: 'expo.inOut' }, '<')
    .call(() => {
      detail.style.visibility = 'hidden';
      resetDetail();
    });

  // Swipe the finished task away.
  tl.set(touch, {
    x: () => pos(task).x + task.offsetWidth - 46,
    y: () => pos(task).y + task.offsetHeight / 2 - 19,
    scale: 1,
    opacity: 0,
  }, '+=0.4')
    .to(touch, { opacity: 1, duration: 0.15 })
    .to(taskFg, { xPercent: -104, duration: 0.55, ease: 'power3.in' }, '+=0.05')
    .to(touch, { x: () => pos(task).x + 10, duration: 0.5, ease: 'power3.in' }, '<')
    .to(touch, { opacity: 0, duration: 0.15 }, '-=0.1')
    .to(task, { height: 0, marginBottom: 0, duration: 0.4, ease: 'power3.inOut' }, '+=0.15');

  // Quiet reset so the loop starts from the same home screen.
  tl.to(app, { opacity: 0, duration: 0.35, ease: 'power1.in' }, '+=1')
    .call(() => {
      check.classList.remove('is-on');
      done.textContent = '5';
      progress.p = 71;
      drawRing();
    })
    .set(checkPath, { strokeDashoffset: 20 })
    .set(strike, { scaleX: 0 })
    .set([name, taskFg, task, check], { clearProps: 'all' })
    .to(app, { opacity: 1, duration: 0.45, ease: 'power1.out' });

  return tl;
}
