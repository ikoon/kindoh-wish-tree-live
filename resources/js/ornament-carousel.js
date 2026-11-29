function createOrnamentCarousel(view, track, dialog) {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const interval = 4200;
  let cards = [];
  let position = 0;
  let target = 0;
  let frame = 0;
  let timer = 0;
  let visible = false;
  let hovered = false;
  let gesture;
  let suppressClick = false;
  let lastWheel = -Infinity;

  const wrap = (index) => ((index % cards.length) + cards.length) % cards.length;

  function draw() {
    if (!cards.length) return;
    const current = wrap(Math.round(position));
    for (const [index, card] of cards.entries()) {
      const offset = wrap(index - position + cards.length / 2) - cards.length / 2;
      const distance = Math.abs(offset);
      const onScreen = distance < 1.65;
      card.style.visibility = onScreen ? "visible" : "hidden";
      card.setAttribute("aria-hidden", String(!onScreen));
      card.dataset.current = String(index === current);
      card.firstElementChild.tabIndex = index === current ? 0 : -1;
      if (!onScreen) continue;

      const blur = Math.min(1, distance);
      card.style.setProperty("--offset", offset);
      card.style.setProperty("--side-blur", blur);
      card.style.setProperty("--card-scale", 1 - blur * 0.20);
      card.style.opacity = String(Math.max(0, 1 - blur * 0.20 - Math.max(0, distance - 1)));
      card.style.zIndex = String(Math.round(100 - distance * 10));
    }
  }

  function schedule() {
    clearTimeout(timer);
    if (cards.length < 2 || !visible || hovered || gesture || document.hidden ||
        dialog.open || motion.matches || view.contains(document.activeElement)) return;
    timer = setTimeout(() => goTo(target + 1), interval);
  }

  function goTo(index, focusCard = false) {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    target = Math.round(index);
    const start = position;
    const distance = target - start;
    const begun = performance.now();
    const duration = Math.min(560, 340 + Math.abs(distance) * 85);

    function finish() {
      position = target = wrap(target);
      draw();
      if (focusCard) cards[target].firstElementChild.focus({ preventScroll: true });
      schedule();
    }

    if (motion.matches || Math.abs(distance) < 0.001) {
      finish();
      return;
    }

    function animate(now) {
      const progress = Math.min(1, (now - begun) / duration);
      position = start + distance * (1 - (1 - progress) ** 3);
      draw();
      if (progress < 1) frame = requestAnimationFrame(animate);
      else finish();
    }
    frame = requestAnimationFrame(animate);
  }

  view.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0 || gesture) return;
    suppressClick = false;
    clearTimeout(timer);
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, origin: position, axis: "" };
  });

  window.addEventListener("pointermove", (event) => {
    if (!gesture || event.pointerId !== gesture.id) return;
    const horizontal = event.clientX - gesture.x;
    const vertical = event.clientY - gesture.y;
    if (!gesture.axis) {
      if (Math.max(Math.abs(horizontal), Math.abs(vertical)) < 6) return;
      gesture.axis = Math.abs(horizontal) > Math.abs(vertical) ? "x" : "y";
      if (gesture.axis === "x") {
        cancelAnimationFrame(frame);
        gesture.origin = position;
        view.setPointerCapture(event.pointerId);
        view.classList.add("is-dragging");
      }
    }
    if (gesture.axis !== "x") return;
    position = gesture.origin - horizontal / (view.clientWidth * 710 / 1440);
    draw();
  });

  function finishGesture(event) {
    if (!gesture || event.pointerId !== gesture.id) return;
    const { axis, origin } = gesture;
    gesture = null;
    if (axis !== "x") {
      schedule();
      return;
    }
    suppressClick = true;
    view.classList.remove("is-dragging");
    const travel = position - origin;
    const nearest = Math.round(position);
    const next = Math.abs(travel) > 0.18 && nearest === Math.round(origin) && event.type === "pointerup"
      ? Math.round(origin) + Math.sign(travel)
      : nearest;
    goTo(next);
  }

  window.addEventListener("pointerup", finishGesture);
  window.addEventListener("pointercancel", finishGesture);

  view.addEventListener("click", (event) => {
    if (!suppressClick || event.detail === 0) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);

  view.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    goTo(target + (event.key === "ArrowRight" ? 1 : -1), event.target !== view);
  });

  view.addEventListener("wheel", (event) => {
    const delta = event.shiftKey ? event.deltaY || event.deltaX
      : Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : 0;
    if (Math.abs(delta) < 4) return;
    event.preventDefault();
    const now = performance.now();
    if (now - lastWheel > 160) goTo(target + Math.sign(delta));
    lastWheel = now;
  }, { passive: false });

  view.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "mouse") return;
    hovered = true;
    schedule();
  });
  view.addEventListener("pointerleave", (event) => {
    if (event.pointerType !== "mouse") return;
    hovered = false;
    schedule();
  });
  view.addEventListener("focusin", schedule);
  view.addEventListener("focusout", () => setTimeout(schedule, 0));
  document.addEventListener("visibilitychange", schedule);
  motion.addEventListener("change", schedule);
  new MutationObserver(schedule).observe(dialog, { attributes: true, attributeFilter: ["open"] });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }, { threshold: 0.25 }).observe(view);

  return {
    replace(items, reset) {
      cancelAnimationFrame(frame);
      const selected = cards[wrap(Math.round(position))]?.firstElementChild.dataset.wishId;
      cards = items;
      track.replaceChildren(...items);
      const selectedIndex = cards.findIndex((item) => item.firstElementChild.dataset.wishId === selected);
      position = target = reset ? 0 : Math.max(0, selectedIndex);
      draw();
      schedule();
    }
  };
}
