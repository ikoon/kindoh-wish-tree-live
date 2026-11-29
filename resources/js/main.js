const dialog = document.querySelector("#wish-dialog");
const form = document.querySelector("#wish-form");
const sharePanel = document.querySelector("#wish-share-panel");
const loadingPanel = document.querySelector("#wish-loading-panel");
const loadingSnow = document.querySelector("#wish-loading-snow");
const completePanel = document.querySelector("#wish-complete-panel");
const formPanel = document.querySelector("#wish-form-panel");
const nameInput = document.querySelector("#wish-name");
const titleInput = document.querySelector("#wish-title");
const wishMessage = document.querySelector("#wish-message");
const wishCount = document.querySelector("#wish-count");
const downloadStatus = document.querySelector("#download-status");
const galleryScroll = document.querySelector("#ornament-gallery-scroll");
const galleryList = document.querySelector("#ornament-gallery-list");
const carousel = createOrnamentCarousel(galleryScroll, galleryList, dialog);
const ornamentPanel = document.querySelector("#ornament-preview-panel");
const ornamentImage = document.querySelector("#ornament-preview-image");
const ornamentHeading = document.querySelector("#ornament-preview-heading");
const ornamentMessage = document.querySelector("#ornament-preview-message");
const ornamentSaveLink = document.querySelector("#ornament-preview-save");
const ornamentStatus = document.querySelector("#ornament-preview-status");

const wishStoragePrefix = "kindoh-wish-tree:";
const sessionWishes = [];

let activePanel = formPanel;
let submittedTitle = "";
let previewRequest = 0;
let previewDownloadUrl = "";

function showPanel(panel) {
  cancelCompletionIntro();
  resetVideoExport();
  stopSnow();
  const heading = panel.querySelector("h2");
  activePanel.hidden = true;
  panel.hidden = false;
  activePanel = panel;
  dialog.setAttribute("aria-labelledby", heading.id);
  dialog.scrollTop = 0;
  heading.focus({ preventScroll: true });
}

// 서버 연동 · 목록 조회
// 로컬 저장소를 읽는 부분을 목록 API 호출로 교체합니다(예: GET /api/wishes).
// 응답을 { id, createdAt, kind, title, message } 배열로 변환해 최신순으로 반환하세요.
// id는 문자열, createdAt은 밀리초 단위 숫자, kind는 globe·soldier·stocking·cookie·gold 중 하나입니다.
function readWishes() {
  const wishes = [...sessionWishes];
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(wishStoragePrefix)) continue;

      try {
        const wish = JSON.parse(localStorage.getItem(key));
        if (wish?.id && typeof wish.title === "string" && typeof wish.message === "string" &&
            Number.isFinite(wish.createdAt) && Object.hasOwn(ornamentArtwork, wish.kind)) {
          wishes.push(wish);
        }
      } catch {
        // A malformed record does not hide the other wishes.
      }
    }
  } catch {
    // Session wishes still work when this browser blocks local storage.
  }

  return wishes.sort((first, second) => second.createdAt - first.createdAt);
}

function refreshOrnamentGallery(resetScroll = false) {
  const focusedId = galleryList.contains(document.activeElement) ? document.activeElement.dataset.wishId : null;
  const items = [];
  let focusedButton;

  // 서버 연동 · 조회 결과 표시
  // 조회가 비동기가 되면 이 함수를 async로 바꾸고 여기서 await readWishes()로 결과를 받으세요.
  // 조회 실패 시 기존 화면을 유지하세요. 조회 성공 후 아래 코드가 빈 자리를 샘플로 채우고 트리와 갤러리를 갱신합니다.
  const saved = readWishes();
  const openCards = Math.max(0, sampleWishes.length - saved.length);
  const registered = [...saved, ...sampleWishes.slice(0, openCards)];
  window.kindohTreeWishes = registered.map(({id, title, kind}) => ({id, title, kind}));
  drawPosterTitles();
  window.dispatchEvent(new CustomEvent("kindoh-tree-wishes", {detail: window.kindohTreeWishes}));

  for (const wish of registered) {
    const item = document.createElement("li");
    item.className = "ornament-gallery-item";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "ornament-gallery-button";
    if (wish.id) button.dataset.wishId = wish.id;
    button.setAttribute("aria-label", wish.title || "소원 작성하기");
    button.setAttribute("aria-haspopup", "dialog");
    button.addEventListener("click", () => wish.id ? openOrnamentPreview(wish) : document.querySelector("#open-wish-form").click());

    const image = document.createElement("img");
    image.src = "resources/images/wish-" + wish.kind + ".webp";
    image.alt = "";
    image.draggable = false;
    image.decoding = "async";
    const title = document.createElement("span");
    title.className = "ornament-gallery-title";
    title.setAttribute("aria-hidden", "true");
    title.textContent = wish.title;
    button.append(image, title);
    item.append(button);
    items.push(item);

    if (wish.id === focusedId) focusedButton = button;
  }

  carousel.replace(items, resetScroll);
  focusedButton?.focus({ preventScroll: true });
}

// 서버 연동 · 소원 등록
// 로컬 저장 부분을 등록 API 호출로 교체합니다(예: POST /api/wishes, 전송값 { title, message, kind }).
// 서버가 id와 createdAt을 정합니다. 저장 성공 후 목록을 갱신하고, 저장 실패는 제출 처리부로 전달하세요.
function addWish(title, message) {
  const wish = {
    id: crypto.randomUUID(),
    createdAt: performance.timeOrigin + performance.now(),
    kind: "globe",
    title,
    message
  };

  try {
    localStorage.setItem(wishStoragePrefix + wish.id, JSON.stringify(wish));
  } catch {
    sessionWishes.push(wish);
  }
  refreshOrnamentGallery(true);
}

// 현재 다른 탭의 로컬 변경을 감지하는 곳입니다. 다른 방문자의 서버 등록까지 즉시 표시하려면
// 서버 변경 알림이나 주기적인 재조회에서 refreshOrnamentGallery()를 호출하세요.
window.addEventListener("storage", ({ key }) => {
  if (key === null || key.startsWith(wishStoragePrefix)) refreshOrnamentGallery();
});

document.querySelector("#open-wish-form").addEventListener("click", () => {
  dialog.showModal();
  showPanel(formPanel);
});

document.querySelector("#close-wish-dialog").addEventListener("click", () => dialog.close());

dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

dialog.addEventListener("close", () => {
  if (!dialog.open) {
    cancelCompletionIntro();
    resetVideoExport();
    stopSnow();
    setPreviewDownload("");
  }
});

function updateCount() {
  wishCount.value = wishMessage.value.length + "/99자";
}

wishMessage.addEventListener("input", updateCount);

form.querySelectorAll("input[type=tel]").forEach((input) => {
  input.addEventListener("input", () => {
    const digits = input.value.replace(/\D/g, "");
    if (digits !== input.value) input.value = digits;
  });
});

form.addEventListener("input", (event) => {
  event.target.setCustomValidity("");
});

form.addEventListener("submit", (event) => {
  event.preventDefault();

  for (const field of [nameInput, titleInput, wishMessage]) {
    if (!field.value.trim()) {
      field.setCustomValidity("내용을 입력해 주세요.");
      field.reportValidity();
      return;
    }
  }

  submittedTitle = titleInput.value.trim();
  // 서버 연동 · 제출 완료 처리
  // submit 콜백을 async로 바꾸고 등록 결과를 기다리세요. 저장에 성공한 뒤에만 아래 폼 초기화와 화면 전환을 실행합니다.
  // 저장 실패 시 입력값을 유지해 재시도할 수 있게 하고, 요청 중에는 중복 제출을 막으세요.
  addWish(submittedTitle, wishMessage.value.trim());
  for (const label of dialog.querySelectorAll("[data-wish-title]")) {
    label.textContent = submittedTitle;
  }

  form.reset();
  updateCount();
  downloadStatus.classList.add("sr-only");
  downloadStatus.textContent = "";
  completePanel.querySelector(".artwork").loading = "eager";
  showPanel(sharePanel);
  playSnow(document.querySelector("#share-snow"));
});

// 등록한 소원의 완료 이미지를 열기 전에 눈꽃 영상을 한 번 재생합니다.
let completionIntro;
function cancelCompletionIntro() {
  if (!completionIntro) return;
  completionIntro.abort();
  completionIntro = null;
  loadingSnow.pause();
}

function openWishComplete() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    showPanel(completePanel);
    return;
  }

  // 공유 화면에서 누른 위치를 보존한 채 눈꽃 레이어를 그 위에 겹칩니다.
  const shareOffset = sharePanel.getBoundingClientRect().top - dialog.getBoundingClientRect().top;
  const shareHeight = dialog.clientHeight;
  showPanel(loadingPanel);
  const intro = new AbortController();
  completionIntro = intro;
  const options = {once: true, signal: intro.signal};
  dialog.classList.add("wish-intro-open");
  sharePanel.inert = true;
  sharePanel.hidden = false;
  sharePanel.style.setProperty("--intro-share-top", shareOffset + "px");
  const entry = loadingPanel.animate([{opacity: 0}, {opacity: 1}], {
    duration: 560, easing: "ease-in-out"
  });
  const targetHeight = loadingPanel.getBoundingClientRect().height;
  const resize = loadingPanel.animate([{height: shareHeight + "px"}, {height: targetHeight + "px"}], {
    duration: 560, easing: "ease-in-out"
  });

  const artwork = completePanel.querySelector(".artwork");
  const imageReady = artwork.decode().catch(() => {});
  // 트리를 먼저 드러내고, 남은 눈꽃 사이로 카드 제목이 뒤따라 나타납니다.
  const revealDurationMs = 3200;
  let reveal;
  function revealComplete() {
    if (reveal) return reveal;
    reveal = imageReady.then(async () => {
      if (intro.signal.aborted) return;
      sharePanel.hidden = true;
      completePanel.inert = true;
      completePanel.hidden = false;
      loadingPanel.classList.add("is-revealing");
      const fade = loadingPanel.animate([{opacity: 1}, {opacity: 0}], {
        duration: revealDurationMs, easing: "cubic-bezier(.34,.08,.53,1)", fill: "forwards"
      });
      const settle = completePanel.animate([{transform: "scale(1.014)"}, {transform: "scale(1)"}], {
        duration: revealDurationMs, easing: "cubic-bezier(.22,.68,.22,1)"
      });
      const title = completePanel.querySelector("[data-wish-title]");
      const lettering = title.animate([{opacity: 0}, {opacity: 1}], {
        delay: 1250, duration: 1100, easing: "ease-in-out", fill: "backwards"
      });
      intro.signal.addEventListener("abort", () => {
        fade.cancel();
        settle.cancel();
        lettering.cancel();
      }, {once: true});
      await fade.finished.catch(() => {});
    });
    return reveal;
  }

  function finish() {
    if (!intro.signal.aborted && dialog.open && activePanel === loadingPanel) showPanel(completePanel);
  }
  loadingSnow.addEventListener("timeupdate", () => {
    if ((loadingSnow.duration - loadingSnow.currentTime) * 1000 <= revealDurationMs) revealComplete();
  }, {signal: intro.signal});
  loadingSnow.addEventListener("ended", () => revealComplete().then(finish), options);
  loadingSnow.addEventListener("error", finish, options);
  let timeout = setTimeout(finish, 10000);
  loadingSnow.addEventListener("playing", () => {
    clearTimeout(timeout);
    timeout = setTimeout(finish, (loadingSnow.duration + 2.5) * 1000);
  }, options);
  intro.signal.addEventListener("abort", () => {
    clearTimeout(timeout);
    entry.cancel();
    resize.cancel();
    sharePanel.hidden = true;
    sharePanel.inert = false;
    sharePanel.style.removeProperty("--intro-share-top");
    completePanel.hidden = true;
    completePanel.inert = false;
    loadingPanel.classList.remove("is-revealing");
    dialog.classList.remove("wish-intro-open");
  }, {once: true});
  loadingSnow.currentTime = 0;
  loadingSnow.play().catch(finish);
}

document.querySelector("#skip-wish-loading").addEventListener("click", () => showPanel(completePanel));
document.querySelector("#show-wish-complete").addEventListener("click", openWishComplete);

for (const button of dialog.querySelectorAll("[data-scroll-target]")) {
  button.addEventListener("click", () => {
    const section = document.getElementById(button.dataset.scrollTarget);
    dialog.close();
    if (section.id === "wish-tree") {
      document.querySelector("#tree-home").click();
      document.querySelector("#wish-tree-canvas").focus({preventScroll: true});
      document.querySelector("#rotating-tree").scrollIntoView({block: "center"});
      return;
    }
    section.focus({ preventScroll: true });
    section.scrollIntoView({ block: "start" });
  });
}

const decodedArt = new Map();
function loadArt(src) {
  if (!decodedArt.has(src)) {
    const image = new Image();
    image.src = src;
    decodedArt.set(src, image.decode().then(() => image).catch(error => {
      decodedArt.delete(src);
      throw error;
    }));
  }
  return decodedArt.get(src);
}

let snowSession = 0;
let snowFrame = 0;
function stopSnow() {
  ++snowSession;
  cancelAnimationFrame(snowFrame);
}

function drawSnow(context, sprite, frame) {
  const {width, height, top, stripHeight, cols} = wishSnowArt;
  const canvas = context.canvas;
  const scale = canvas.width / width;
  const y = canvas.height * .34 + (top - height / 2) * scale;
  context.drawImage(sprite, (frame % cols) * width, Math.floor(frame / cols) * stripHeight,
    width, stripHeight, 0, y, canvas.width, stripHeight * scale);
}

function drawComposition(canvas, ornament, title, sprite, frame) {
  const context = canvas.getContext("2d");
  context.clearRect(0, 0, canvas.width, canvas.height);
  if (ornament) context.drawImage(ornament, 0, 0);
  if (sprite) drawSnow(context, sprite, frame);
  if (title) {
    context.save();
    context.scale(canvas.width / 535, canvas.height / 865);
    drawGlobeTitle(context, title);
    context.restore();
  }
}

async function playSnow(canvas, ornament, title = "") {
  const session = ++snowSession;
  drawComposition(canvas, ornament, title);
  const sprite = await loadArt(wishSnowArt.src).catch(() => null);
  if (!sprite || session !== snowSession || !dialog.open) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const start = performance.now();
  let previous = -1;
  function draw(now) {
    if (session !== snowSession || !dialog.open) return;
    const frame = still ? wishSnowArt.still : Math.min(wishSnowArt.frames - 1,
      Math.floor((now - start) * wishSnowArt.fps / 1000));
    if (frame !== previous) drawComposition(canvas, ornament, title, sprite, frame);
    previous = frame;
    if (!still && frame < wishSnowArt.frames - 1) snowFrame = requestAnimationFrame(draw);
  }
  draw(start);
}

let previewWish;
let videoExport;

function resetVideoExport() {
  if (!videoExport) return;
  const {controller, link, url} = videoExport;
  videoExport = null;
  controller.abort();
  if (url) URL.revokeObjectURL(url);
  link.removeAttribute("href");
  link.removeAttribute("download");
  link.removeAttribute("aria-disabled");
  link.setAttribute("role", "button");
  link.textContent = "눈송이 영상 저장";
}

async function recordOrnament(kind, title, signal) {
  const [original, sprite] = await Promise.all([loadArt(ornamentArtwork[kind]), loadArt(wishSnowArt.src)]);
  if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
  const canvas = document.createElement("canvas");
  // Even dimensions also work with H.264 encoders that require 4:2:0 chroma.
  canvas.width = original.naturalWidth + original.naturalWidth % 2;
  canvas.height = original.naturalHeight + original.naturalHeight % 2;
  const context = canvas.getContext("2d", {alpha: false});
  const composition = document.createElement("canvas");
  composition.width = original.naturalWidth;
  composition.height = original.naturalHeight;
  function paint(frame) {
    drawComposition(composition, original, title, sprite, frame);
    context.fillStyle = "#15263d";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(composition, 0, 0);
  }

  const manual = typeof window.CanvasCaptureMediaStreamTrack?.prototype.requestFrame === "function";
  const stream = canvas.captureStream(manual ? 0 : wishSnowArt.fps);
  const [track] = stream.getVideoTracks();
  try {
    const candidates = ["video/mp4;codecs=avc1.42E028", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
    let recorder;
    for (const mimeType of candidates) {
      if (!MediaRecorder.isTypeSupported(mimeType)) continue;
      try {
        recorder = new MediaRecorder(stream, {mimeType, videoBitsPerSecond: 4000000});
        recorder.start();
        break;
      } catch { recorder = null; }
    }
    if (!recorder) throw new Error("No video encoder");
    return await new Promise((resolve, reject) => {
      const chunks = [];
      let timer = 0;
      const stop = () => {
        clearTimeout(timer);
        if (recorder.state !== "inactive") recorder.stop();
      };
      recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      recorder.onerror = () => { stop(); reject(new Error("Video encoding failed")); };
      recorder.onstop = () => {
        clearTimeout(timer);
        signal.removeEventListener("abort", stop);
        if (signal.aborted) reject(new DOMException("Cancelled", "AbortError"));
        else if (!chunks.length) reject(new Error("Empty video"));
        else resolve(new Blob(chunks, {type: recorder.mimeType.split(";")[0]}));
      };
      signal.addEventListener("abort", stop, {once: true});
      const start = performance.now();
      function tick() {
        const elapsed = performance.now() - start;
        const frame = Math.floor(elapsed * wishSnowArt.fps / 1000);
        if (frame >= wishSnowArt.frames) { stop(); return; }
        paint(frame);
        if (manual) track.requestFrame();
        timer = setTimeout(tick, Math.max(1, (frame + 1) * 1000 / wishSnowArt.fps - (performance.now() - start)));
      }
      tick();
    });
  } finally {
    stream.getTracks().forEach(track => track.stop());
  }
}

for (const link of document.querySelectorAll("[data-save-video]")) {
  link.addEventListener("keydown", e => {
    if (e.key === " " || (e.key === "Enter" && !link.hasAttribute("href"))) {
      e.preventDefault();
      link.click();
    }
  });
  link.addEventListener("click", async e => {
    if (link.hasAttribute("href")) return;
    e.preventDefault();
    if (videoExport) return;
    const wish = activePanel === sharePanel ? {kind: "globe", title: submittedTitle} : previewWish;
    if (!wish?.title) return;
    const controller = new AbortController();
    const job = videoExport = {link, controller};
    link.setAttribute("aria-disabled", "true");
    link.textContent = "영상 만드는 중…";
    const status = activePanel === sharePanel ? downloadStatus : ornamentStatus;
    status.classList.add("sr-only");
    status.textContent = "눈송이 영상을 만들고 있어요.";
    try {
      const file = await recordOrnament(wish.kind, wish.title, controller.signal);
      if (videoExport !== job) return;
      job.url = URL.createObjectURL(file);
      link.href = job.url;
      link.download = "킨도_소원_오너먼트." + (file.type === "video/mp4" ? "mp4" : "webm");
      link.removeAttribute("role");
      link.removeAttribute("aria-disabled");
      link.textContent = "영상 다시 받기";
      status.textContent = "영상이 준비됐어요. 다시 받기를 눌러 저장할 수 있어요.";
      link.click();
    } catch {
      if (videoExport !== job) return;
      resetVideoExport();
      status.classList.remove("sr-only");
      status.textContent = "영상을 만들지 못했어요. Chrome 또는 Safari에서 다시 시도해 주세요.";
    }
  });
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden || !videoExport || videoExport.url) return;
  resetVideoExport();
});


async function createOrnamentPng(kind, title = "") {
  const [ornament, sprite] = await Promise.all([loadArt(ornamentArtwork[kind]), loadArt(wishSnowArt.src)]);
  const canvas = document.createElement("canvas");
  canvas.width = ornament.naturalWidth;
  canvas.height = ornament.naturalHeight;
  drawComposition(canvas, ornament, title, sprite, wishSnowArt.still);
  const file = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
  if (!file) throw new Error("Unable to create the ornament image.");
  return file;
}

function drawGlobeTitle(context, title) {
  context.font = '600 46px "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  context.fillStyle = "#3a291c";
  context.textAlign = "center";
  context.textBaseline = "middle";

  const lines = [];
  let line = "";
  for (const word of title.split(/\s+/)) {
    const nextLine = line ? line + " " + word : word;
    if (context.measureText(nextLine).width <= 254) {
      line = nextLine;
      continue;
    }

    if (line) lines.push(line);
    line = "";
    for (const character of word) {
      if (context.measureText(line + character).width > 254) {
        lines.push(line);
        line = "";
      }
      line += character;
    }
  }
  if (line) lines.push(line);

  const firstLineY = 673 - (lines.length - 1) * 27;
  for (const [index, titleLine] of lines.entries()) {
    context.fillText(titleLine, 266, firstLineY + index * 54);
  }
}

function setPreviewDownload(url) {
  if (previewDownloadUrl) URL.revokeObjectURL(previewDownloadUrl);
  previewDownloadUrl = url;
  if (url) {
    ornamentSaveLink.href = url;
    ornamentSaveLink.removeAttribute("aria-disabled");
  } else {
    ornamentSaveLink.removeAttribute("href");
    ornamentSaveLink.setAttribute("aria-disabled", "true");
  }
}

async function openOrnamentPreview(wish) {
  previewWish = wish;
  const request = ++previewRequest;
  setPreviewDownload("");
  ornamentStatus.classList.add("sr-only");
  ornamentStatus.textContent = "";
  ornamentImage.width = 1;
  ornamentImage.height = 1;
  ornamentHeading.textContent = wish.title;
  document.querySelector("#sample-wish-label").hidden = !sampleWishes.includes(wish);
  ornamentMessage.textContent = wish.message;
  dialog.showModal();
  showPanel(ornamentPanel);

  try {
    const original = await loadArt(ornamentArtwork[wish.kind]);
    if (request !== previewRequest || !dialog.open || activePanel !== ornamentPanel) return;
    ornamentImage.width = original.naturalWidth;
    ornamentImage.height = original.naturalHeight;
    playSnow(ornamentImage, original, wish.title);
    const file = await createOrnamentPng(wish.kind, wish.title);
    if (request === previewRequest && dialog.open && activePanel === ornamentPanel) {
      setPreviewDownload(URL.createObjectURL(file));
    }
  } catch {
    if (request === previewRequest && dialog.open && activePanel === ornamentPanel) {
      ornamentStatus.classList.remove("sr-only");
      ornamentStatus.textContent = "이미지를 준비하지 못했습니다. 팝업을 다시 열어 주세요.";
    }
  }
}

document.querySelector("#save-ornament").addEventListener("click", async () => {
  const title = submittedTitle;
  if (!title) return;
  downloadStatus.classList.add("sr-only");
  downloadStatus.textContent = "";

  try {
    const file = await createOrnamentPng("globe", title);
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = "kindoh-wish-ornament.png";
    dialog.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    downloadStatus.textContent = "위시 오너먼트 이미지를 저장했습니다.";
  } catch {
    downloadStatus.classList.remove("sr-only");
    downloadStatus.textContent = "이미지를 저장하지 못했습니다. 다시 시도해 주세요.";
  }
});

const posterLabelMask = new Image();
posterLabelMask.addEventListener("load", drawPosterTitles, {once: true});
posterLabelMask.src = "resources/images/tree-start-labels.webp";

function drawPosterTitles() {
  const canvas = document.querySelector("#tree-front-ink");
  if (canvas.hidden) return;
  const context = canvas.getContext("2d");
  context.clearRect(0, 0, canvas.width, canvas.height);
  for (const [slot, wish] of wishCards.assign(treePosterCards, window.kindohTreeWishes)) {
    if (!slot.matrix) continue;
    context.save();
    context.setTransform(...slot.matrix);
    wishCards.write(context, wish.title, 0, 0, slot.width);
    context.restore();
  }
  if (posterLabelMask.naturalWidth) {
    context.save();
    context.globalCompositeOperation = "destination-in";
    context.drawImage(posterLabelMask, 0, 0);
    context.restore();
  }
}
refreshOrnamentGallery();
