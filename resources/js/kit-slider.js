// 수정 시작: 에티켓 키트 슬라이더 (터치, 화살표, 페이지 표시, 자동 재생)
(() => {
  const slider = document.querySelector('.kit-slider');
  const track = slider.querySelector('.kit-track');
  const pages = [...slider.querySelectorAll('.kit-pages button')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let active = 0;
  let visible = false;
  let pressed = false;
  let hovering = false;
  let timer;

  function schedule() {
    clearTimeout(timer);
    if (visible && !pressed && !hovering && !slider.contains(document.activeElement) && !document.hidden && !motion.matches) {
      timer = setTimeout(() => go(active + 1), 4500);
    }
  }
  function go(index) {
    const next = (index + pages.length) % pages.length;
    track.scrollTo({left: next * track.getBoundingClientRect().width, behavior: motion.matches ? 'instant' : 'smooth'});
    schedule();
  }
  track.addEventListener('scroll', () => {
    active = Math.max(0, Math.min(pages.length - 1, Math.round(track.scrollLeft / track.getBoundingClientRect().width)));
    pages.forEach((page, index) => page.setAttribute('aria-current', String(index === active)));
    schedule();
  }, {passive: true});
  slider.querySelector('.kit-prev').onclick = () => go(active - 1);
  slider.querySelector('.kit-next').onclick = () => go(active + 1);
  pages.forEach((page, index) => page.onclick = () => go(index));
  slider.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    go(active + (event.key === 'ArrowLeft' ? -1 : 1));
  });
  slider.addEventListener('pointerdown', () => { pressed = true; schedule(); });
  for (const name of ['pointerup', 'pointercancel']) window.addEventListener(name, () => { pressed = false; schedule(); });
  slider.addEventListener('pointerenter', event => { hovering = event.pointerType === 'mouse'; schedule(); });
  slider.addEventListener('pointerleave', () => { hovering = false; schedule(); });
  slider.addEventListener('focusin', schedule);
  slider.addEventListener('focusout', () => queueMicrotask(schedule));
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', schedule);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }).observe(slider);
})();
// 수정 끝: 에티켓 키트 슬라이더
