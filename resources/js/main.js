const dialog = document.querySelector("#wish-dialog");
const form = document.querySelector("#wish-form");
const composePanel = document.querySelector("#wish-compose-panel");
const sharePanel = document.querySelector("#wish-share-panel");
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
let draftKind;
let latestCreatedWishId;
let showTreeAfterClose = false;
try { latestCreatedWishId = sessionStorage.getItem("kindoh-latest-wish-id"); } catch { /* 현재 페이지에서만 표시 */ }
let previewRequest = 0;
let previewDownloadUrl = "";

let panelVersion = 0;
const shareDownloads = {tree: "", ornament: ""};
function releaseShareDownload() {
  for (const kind of Object.keys(shareDownloads)) {
    if (shareDownloads[kind]) URL.revokeObjectURL(shareDownloads[kind]);
    shareDownloads[kind] = "";
  }
  pngDownload.removeAttribute("href");
}

function showPanel(panel) {
  panelVersion++;
  if (activePanel === sharePanel) releaseShareDownload();
  stopCompletionSnow();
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
  window.kindohTreeWishes = registered.map(({id, title, kind}) => ({id, title, kind, highlight: Boolean(id && id === latestCreatedWishId)}));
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

// 개발 시연용 중복 확인. 원본 전화번호와 이름은 브라우저에 저장하지 않습니다.
async function participationKey(phone) {
  const data = new TextEncoder().encode("kindoh-winter-2026:" + phone);
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  return wishStoragePrefix + "entry-" + Array.from(hash, byte => byte.toString(16).padStart(2, "0")).join("");
}

function hasParticipated(key) {
  if (sessionWishes.some(wish => wish.localKey === key)) return true;
  try { return localStorage.getItem(key) !== null; } catch { return false; }
}

// 서버 연동 · 실제 등록 API에서 정규화된 번호의 중복 확인과 저장을 한 번에 처리하세요.
// 제출부에서 이름과 번호를 API로 전달하고, 중복 응답(예: HTTP 409)은 false로,
// 등록 성공은 true로 반환하세요. 공개 소원 목록에는 연락처를 포함하지 않습니다.
function addWish(key, title, message, kind) {
  if (hasParticipated(key)) return false;
  const wish = {
    id: crypto.randomUUID(),
    createdAt: performance.timeOrigin + performance.now(),
    kind,
    title,
    message
  };

  try {
    localStorage.setItem(key, JSON.stringify(wish));
  } catch {
    sessionWishes.push({...wish, localKey: key});
  }
  latestCreatedWishId = wish.id;
  try { sessionStorage.setItem("kindoh-latest-wish-id", wish.id); } catch { /* 현재 페이지에서만 표시 */ }
  refreshOrnamentGallery(true);
  return true;
}

// 현재 다른 탭의 로컬 변경을 감지하는 곳입니다. 다른 방문자의 서버 등록까지 즉시 표시하려면
// 서버 변경 알림이나 주기적인 재조회에서 refreshOrnamentGallery()를 호출하세요.
window.addEventListener("storage", ({ key }) => {
  if (key === null || key.startsWith(wishStoragePrefix)) refreshOrnamentGallery();
});

// 다섯 모양을 중복 없이 한 번씩 보여 주고, 다음 묶음의 첫 모양도 직전과 다르게 고릅니다.
const ornamentKinds = Object.keys(ornamentArtwork);
let remainingKinds = [];
try {
  const history = JSON.parse(sessionStorage.getItem("kindoh-ornament-draw"));
  if (history && ornamentKinds.includes(history.last) && Array.isArray(history.remaining) &&
      history.remaining.every(kind => ornamentKinds.includes(kind) && kind !== history.last) &&
      new Set(history.remaining).size === history.remaining.length) {
    draftKind = history.last;
    remainingKinds = history.remaining;
  }
} catch { /* 저장소를 사용할 수 없으면 현재 페이지에서 순서를 유지합니다. */ }

function drawOrnamentKind() {
  if (!remainingKinds.length) remainingKinds = [...ornamentKinds];
  const choices = remainingKinds.filter(kind => kind !== draftKind);
  const next = choices[Math.floor(Math.random() * choices.length)];
  remainingKinds.splice(remainingKinds.indexOf(next), 1);
  try {
    sessionStorage.setItem("kindoh-ornament-draw", JSON.stringify({last: next, remaining: remainingKinds}));
  } catch { /* 현재 페이지의 남은 모양은 그대로 사용합니다. */ }
  return next;
}

document.querySelector("#open-wish-form").addEventListener("click", () => {
  draftKind = drawOrnamentKind();
  for (const image of dialog.querySelectorAll("[data-draft-art]")) {
    image.src = "resources/images/wish-" + draftKind + ".webp";
  }
  updateCount();
  dialog.showModal();
  showPanel(formPanel);
});

document.querySelector("#close-wish-dialog").addEventListener("click", () => dialog.close());

dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

dialog.addEventListener("close", () => {
  if (!dialog.open) {
    panelVersion++;
    if (notice.open) notice.close();
    releaseShareDownload();
    stopCompletionSnow();
    resetVideoExport();
    stopSnow();
    setPreviewDownload("");
    if (showTreeAfterClose) {
      showTreeAfterClose = false;
      revealRegisteredWish();
    }
  }
});

function updateCount() {
  document.querySelector("#wish-title-count").value = titleInput.value.length + "/15자";
  wishCount.value = wishMessage.value.length + "/99자";
}

titleInput.addEventListener("input", updateCount);
wishMessage.addEventListener("input", updateCount);

const phoneFields = Array.from(form.querySelectorAll("input[type=tel]"));
phoneFields.forEach((field, index) => {
  field.addEventListener("input", (event) => {
    const digits = field.value.replace(/\D/g, "");
    if (field.value !== digits) field.value = digits;
    if (event.isComposing || event.inputType?.startsWith("delete")) return;
    if (digits.length === field.maxLength && field.selectionStart === digits.length) {
      const next = phoneFields[index + 1] || titleInput;
      next.focus();
      if (next !== titleInput) next.select();
    }
  });

  // 하이픈이 있는 전체 번호도 maxlength에 잘리기 전에 세 칸으로 나눕니다.
  field.addEventListener("paste", (event) => {
    const number = event.clipboardData?.getData("text").replace(/[\s()-]/g, "");
    if (!/^\d{11}$/.test(number)) return;
    event.preventDefault();
    let start = 0;
    for (const part of phoneFields) {
      part.value = number.slice(start, start + part.maxLength);
      start += part.maxLength;
    }
    titleInput.focus();
  });
});

const notice = document.querySelector("#wish-notice");
const noticeText = document.querySelector("#wish-notice-text");
const noticeClose = document.querySelector("#wish-notice-close");
const pngDownload = document.querySelector("#wish-png-download");
let returnFocus;

function showNotice(message, field, download = false) {
  returnFocus = field;
  noticeText.textContent = message;
  pngDownload.hidden = !download;
  noticeClose.textContent = download ? "닫기" : "확인";
  notice.showModal();
  (download ? pngDownload : noticeClose).focus();
}

noticeClose.addEventListener("click", () => notice.close());
pngDownload.addEventListener("click", () => notice.close());
notice.addEventListener("close", () => {
  if (dialog.open) returnFocus?.focus();
});

function validateWishForm() {
  for (const [field, label] of [[nameInput, "이름"], ...phoneFields.map(f => [f, "연락처"]),
    [titleInput, "소원 타이틀"], [wishMessage, "소원 내용"]]) {
    let message;
    if (field.type === "tel" && !field.validity.valid) {
      message = "연락처를 3자리, 4자리, 4자리로 입력해 주세요.";
    } else if (!field.value.trim()) {
      message = label + "을 입력해 주세요.";
    } else if (field.value.length > field.maxLength) {
      message = label + "은 " + field.maxLength + "자까지 입력할 수 있어요.";
    }
    if (message) {
      showNotice(message, field);
      return false;
    }
  }
  return true;
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (activePanel !== formPanel || notice.open || !validateWishForm()) return;
  const kind = draftKind;
  const phone = phoneFields.map(field => field.value).join("");
  const title = titleInput.value.trim();
  const message = wishMessage.value.trim();
  showPanel(composePanel);
  const id = panelVersion;
  const stillOpen = () => dialog.open && activePanel === composePanel && panelVersion === id;
  function restoreForm(text, field) {
    showPanel(formPanel);
    showNotice(text, field);
  }

  try {
    const key = await participationKey(phone);
    if (!stillOpen()) return;
    if (hasParticipated(key)) {
      restoreForm("이미 참여했습니다.", phoneFields[0]);
      return;
    }
    // 먼저 합성한 PNG를 공유 화면에서 그대로 내려받습니다.
    const [file, treeFile] = await Promise.all([createOrnamentPng(kind, title), createTreeWishPng(kind, title),
      new Promise(resolve => setTimeout(resolve, 750))]);
    if (!stillOpen()) return;
    const register = () => stillOpen() && addWish(key, title, message, kind);
    const saved = navigator.locks ? await navigator.locks.request(key, register) : register();
    if (!stillOpen()) return;
    if (!saved) {
      restoreForm("이미 참여했습니다.", phoneFields[0]);
      return;
    }
    showTreeAfterClose = true;
    releaseShareDownload();
    shareDownloads.tree = URL.createObjectURL(treeFile);
    shareDownloads.ornament = URL.createObjectURL(file);
    submittedTitle = title;
    const titleLayout = wishCards.layout(document.createElement("canvas").getContext("2d"), title, 370, 196);
    for (const label of dialog.querySelectorAll("[data-wish-title]")) {
      label.textContent = titleLayout.lines.join("\n");
      label.style.setProperty("--title-ratio", titleLayout.size / 370);
    }
    form.reset();
    updateCount();
    for (const image of completePanel.querySelectorAll("img[loading=lazy]")) image.loading = "eager";
    showPanel(sharePanel);
    const shareCanvas = document.querySelector("#share-snow");
    const original = await loadArt(ornamentArtwork[kind]);
    if (dialog.open && activePanel === sharePanel) {
      shareCanvas.width = original.naturalWidth;
      shareCanvas.height = original.naturalHeight;
      playSnow(shareCanvas, original);
    }
  } catch {
    if (stillOpen()) restoreForm("소원을 등록하지 못했어요. 다시 시도해 주세요.", document.querySelector("#submit-wish"));
  }
});

// 완료 팝업은 바로 열고, 눈꽃 영상만 트리 그림 위에서 한 번 재생합니다.
function stopCompletionSnow() {
  loadingSnow.pause();
  loadingSnow.hidden = true;
}

loadingSnow.addEventListener("playing", () => {
  if (!loadingSnow.paused && dialog.open && activePanel === completePanel) loadingSnow.hidden = false;
});
loadingSnow.addEventListener("ended", stopCompletionSnow);
loadingSnow.addEventListener("error", stopCompletionSnow);

function openWishComplete() {
  showPanel(completePanel);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  loadingSnow.currentTime = 0;
  loadingSnow.playbackRate = 0.8;
  // 재생이 차단돼도 이미지와 버튼은 바로 사용할 수 있습니다.
  loadingSnow.play().catch(() => {});
}

document.querySelector("#show-wish-complete").addEventListener("click", openWishComplete);

for (const button of dialog.querySelectorAll("[data-scroll-target]")) {
  button.addEventListener("click", () => {
    const section = document.getElementById(button.dataset.scrollTarget);
    showTreeAfterClose = section.id === "wish-tree";
    dialog.close();
    if (showTreeAfterClose) return;
    section.focus({ preventScroll: true });
    section.scrollIntoView({ block: "start" });
  });
}

// 등록 완료 화면을 닫으면 방금 저장한 카드가 보이는 위치로 돌아갑니다.
function revealRegisteredWish() {
  const tree = document.querySelector("#rotating-tree");
  const wishes = window.kindohTreeWishes;
  const wish = wishes.find(item => item.highlight);
  if (!wish) return;
  const assignment = wishCards.assign(treePosterCards, wishes);
  const slot = treePosterCards.find(card => card.matrix && assignment.get(card)?.id === wish.id);
  window.dispatchEvent(new Event("kindoh-focus-own-wish"));
  document.querySelector("#wish-tree-canvas").focus({preventScroll: true});
  const bounds = tree.getBoundingClientRect();
  const cardY = slot ? slot.matrix[5] / 1668 : 0.5;
  const anchor = bounds.top + bounds.height * (bounds.height <= innerHeight ? 0.5 : cardY);
  window.scrollBy({top: anchor - innerHeight / 2, behavior: "instant"});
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
    wishCards.write(context, title, 267.5, 699, 370, 196);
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
  const {controller, button, url} = videoExport;
  videoExport = null;
  controller.abort();
  if (url) URL.revokeObjectURL(url);
  button.disabled = false;
  button.hidden = false;
  button.removeAttribute("aria-busy");
  button.textContent = "눈송이 영상 저장";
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

for (const button of document.querySelectorAll("[data-save-video]:not([hidden])")) {
  button.addEventListener("click", async () => {
    if (videoExport) return;
    const wish = activePanel === sharePanel ? {kind: draftKind, title: submittedTitle} : previewWish;
    if (!wish?.title) return;
    const controller = new AbortController();
    const job = videoExport = {button, controller};
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    button.textContent = "영상 만드는 중…";
    const status = activePanel === sharePanel ? downloadStatus : ornamentStatus;
    status.classList.add("sr-only");
    status.textContent = "눈송이 영상을 만들고 있어요.";
    try {
      const file = await recordOrnament(wish.kind, wish.title, controller.signal);
      if (videoExport !== job) return;
      job.url = URL.createObjectURL(file);
      const downloadLink = document.createElement("a");
      downloadLink.href = job.url;
      downloadLink.download = "킨도_소원_오너먼트." + (file.type === "video/mp4" ? "mp4" : "webm");
      dialog.append(downloadLink);
      downloadLink.click();
      downloadLink.remove();
      button.removeAttribute("aria-busy");
      button.hidden = true;
      status.textContent = "눈송이 영상 다운로드를 시작했어요.";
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


async function createTreeWishPng(kind, title) {
  const [background, ornament] = await Promise.all([
    loadArt(wishTreeBackground), loadArt(ornamentArtwork[kind]), wishCards.fontReady
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = background.naturalWidth;
  canvas.height = background.naturalHeight;
  const context = canvas.getContext("2d");
  context.drawImage(background, 0, 0);
  // 공유 팝업 오른쪽 전체 트리에서 보이는 위치에 내 장식과 제목을 합성합니다.
  context.translate(355, 777);
  context.drawImage(ornament, 0, 0, 173, 280);
  context.scale(173 / 535, 280 / 865);
  wishCards.write(context, title, 267.5, 699, 370, 196);
  const file = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
  if (!file) throw new Error("트리 이미지 저장 실패");
  return file;
}

async function createOrnamentPng(kind, title = "") {
  const [ornament] = await Promise.all([loadArt(ornamentArtwork[kind]), wishCards.fontReady]);
  const canvas = document.createElement("canvas");
  canvas.width = ornament.naturalWidth;
  canvas.height = ornament.naturalHeight;
  drawComposition(canvas, ornament, title);
  const file = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
  if (!file) throw new Error("Unable to create the ornament image.");
  return file;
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

// 트리의 오너먼트/명패 클릭: ID로 원래 소원을 찾아 목록과 같은 상세 팝업에 표시합니다.
window.addEventListener("kindoh-open-wish", event => {
  const wish = [...readWishes(), ...sampleWishes].find(item => item.id === event.detail?.id);
  if (wish && !dialog.open) openOrnamentPreview(wish);
});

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
    const [original] = await Promise.all([loadArt(ornamentArtwork[wish.kind]), wishCards.fontReady]);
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

function confirmImageDownload(event, kind, filename, message) {
  if (!shareDownloads[kind]) return;
  pngDownload.href = shareDownloads[kind];
  pngDownload.download = filename;
  showNotice(message, event.currentTarget, true);
}

document.querySelector("#save-tree-wish").addEventListener("click", event => {
  confirmImageDownload(event, "tree", "꿈꾸는_소원트리.png", "소원 트리 이미지를 저장할까요?");
});
document.querySelector("#save-ornament").addEventListener("click", event => {
  confirmImageDownload(event, "ornament", "kindoh-wish-ornament.png", "위시 오너먼트 이미지를 저장할까요?");
});

const posterLabelMask = new Image();
posterLabelMask.addEventListener("load", drawPosterTitles, {once: true});
posterLabelMask.src = "resources/images/tree-start-labels.webp?v=e11e7a17c8";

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
wishCards.fontReady.then(drawPosterTitles);

// 탭으로 팝업이 열리거나 다음 연락처 칸으로 이동해도 터치 포커스를 유지합니다.
document.addEventListener("pointerdown", () => {
  document.documentElement.classList.add("pointer-focus");
}, true);
document.addEventListener("keydown", event => {
  if (event.key === "Tab" || event.key.startsWith("Arrow")) {
    document.documentElement.classList.remove("pointer-focus");
  }
}, true);

// ==================== 에티켓 키트 슬라이더 : srt ====================
(() => {
  const slider = document.querySelector('.kit-slider');
  const track = slider.querySelector('.kit-track');
  const dots = [...slider.querySelectorAll('.kit-pages button')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const count = dots.length;
  const first = track.firstElementChild.cloneNode();
  const last = track.lastElementChild.cloneNode();
  first.inert = last.inert = true;
  track.prepend(last);
  track.append(first);

  let current = 0, selected = 0, visible = false, dragging = false;
  let autoTimer, scrollTimer, frame, moving = false;
  const queue = [];
  const wrap = index => (index + count) % count;
  const step = () => track.children[1].getBoundingClientRect().left - track.children[0].getBoundingClientRect().left;
  const position = () => track.scrollLeft / step();
  function select(index) {
    selected = wrap(index);
    dots.forEach((dot, i) => dot.setAttribute('aria-current', String(i === selected)));
  }
  function autoplay() {
    clearTimeout(autoTimer);
    if (visible && !moving && !dragging && !document.hidden && !motion.matches) {
      autoTimer = setTimeout(() => navigate(1), 3000);
    }
  }
  // 버튼 입력을 순서대로 처리하고, 복제 사진에 도착하면 같은 원본에서 다음 이동을 시작합니다.
  function advance() {
    if (!queue.length) { moving = false; autoplay(); return; }
    moving = true;
    const slot = current + 1 + queue.shift();
    track.scrollTo({left: slot * step(), behavior: motion.matches ? 'instant' : 'smooth'});
    function arrived() {
      if (Math.abs(track.scrollLeft - slot * step()) > 1) {
        frame = requestAnimationFrame(arrived);
        return;
      }
      current = wrap(slot - 1);
      if (slot !== current + 1) track.scrollTo({left: (current + 1) * step(), behavior: 'instant'});
      frame = requestAnimationFrame(advance);
    }
    frame = requestAnimationFrame(arrived);
  }
  function navigate(direction) {
    clearTimeout(autoTimer);
    clearTimeout(scrollTimer);
    queue.push(direction);
    select(selected + direction);
    if (!moving) advance();
  }
  function syncSwipe() {
    if (moving) return;
    const slot = Math.round(position());
    current = wrap(slot - 1);
    select(current);
    if (!dragging && slot !== current + 1) track.scrollTo({left: (current + 1) * step(), behavior: 'instant'});
    autoplay();
  }
  track.onscroll = () => {
    if (moving) return;
    select(Math.round(position()) - 1);
    clearTimeout(autoTimer);
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(syncSwipe, 120);
  };
  slider.querySelector('.kit-prev').onclick = () => navigate(-1);
  slider.querySelector('.kit-next').onclick = () => navigate(1);
  dots.forEach((dot, i) => dot.onclick = () => {
    const distance = wrap(i - selected);
    if (distance) navigate(distance === 1 ? 1 : -1);
  });
  slider.onkeydown = event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    navigate(event.key === 'ArrowLeft' ? -1 : 1);
  };
  function interrupt() {
    cancelAnimationFrame(frame);
    queue.length = 0;
    moving = false;
    track.scrollTo({left: track.scrollLeft, behavior: 'instant'});
    syncSwipe();
  }
  track.onpointerdown = () => { dragging = true; interrupt(); };
  track.addEventListener('wheel', () => { if (moving) interrupt(); }, {passive: true});
  function release() { if (dragging) { dragging = false; autoplay(); } }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  window.addEventListener('resize', () => { if (moving) interrupt(); });
  document.addEventListener('visibilitychange', autoplay);
  motion.addEventListener('change', autoplay);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; autoplay(); }).observe(slider);
  track.scrollTo({left: step(), behavior: 'instant'});
})();
// ==================== 에티켓 키트 슬라이더 : end ====================
