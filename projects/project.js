/* =========================================================
   制作物の詳細ページ（projects/*.html）の共通スクリプト
   - スクロールで軽くふわっと表示
   - スクリーンショットのスライダー（矢印・スワイプ・キーボード）
   - 画像の拡大表示（元の比率のまま画面に収める）
   ========================================================= */

// ---- スクロール表示 ----
(() => {
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.08 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("in"));
  }
})();

// ---- スライダー（1ページに複数あっても、それぞれ独立して動く） ----
document.querySelectorAll(".slider").forEach((slider) => {
  const track = slider.querySelector(".slider__track");
  const slides = [...track.querySelectorAll(".slide")];
  const texts = [...slider.querySelectorAll(".slide-text")];
  const prevBtn = slider.querySelector('[data-slider="prev"]');
  const nextBtn = slider.querySelector('[data-slider="next"]');
  const count = slider.querySelector(".slider__count b");
  const status = slider.parentElement.querySelector("[aria-live]");   // 読み上げ用（画面には出さない）
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  let current = 0;

  const setActive = (i, announce) => {
    if (i === current && announce !== "init") return;
    current = i;
    texts.forEach((t, k) => { t.classList.toggle("is-active", k === i); t.setAttribute("aria-hidden", k === i ? "false" : "true"); });
    slides.forEach((s, k) => {
      s.setAttribute("aria-hidden", k === i ? "false" : "true");
      s.querySelector("button").tabIndex = k === i ? 0 : -1;   // 見えていない画像にはフォーカスを移さない
    });
    count.textContent = i + 1;
    // 端に着いて押したボタンが無効になる場合は、フォーカスを反対側のボタンへ
    if (i === 0 && document.activeElement === prevBtn) nextBtn.focus();
    if (i === slides.length - 1 && document.activeElement === nextBtn) prevBtn.focus();
    prevBtn.disabled = i === 0;
    nextBtn.disabled = i === slides.length - 1;
    if (announce !== "init" && status) status.textContent = `${i + 1} / ${slides.length}：${texts[i].querySelector(".slide-text__title").textContent}`;
  };
  const goTo = (i) => {
    i = Math.max(0, Math.min(slides.length - 1, i));
    track.scrollTo({ left: i * track.clientWidth, behavior: reduce.matches ? "auto" : "smooth" });
    setActive(i);
  };

  prevBtn.addEventListener("click", () => goTo(current - 1));
  nextBtn.addEventListener("click", () => goTo(current + 1));
  // キーボード: スライダー内にフォーカスがあるとき ← → で切り替え
  slider.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); goTo(current - 1); }
    if (e.key === "ArrowRight") { e.preventDefault(); goTo(current + 1); }
  });
  // スワイプ・トラックパッドで動かしたときは、表示中の画像に説明を合わせる
  let timer;
  track.addEventListener("scroll", () => {
    clearTimeout(timer);
    timer = setTimeout(() => setActive(Math.round(track.scrollLeft / track.clientWidth)), 60);
  }, { passive: true });
  // 画面幅が変わったら、表示中の画像の位置に合わせ直す
  window.addEventListener("resize", () => { track.scrollLeft = current * track.clientWidth; });
  setActive(0, "init");
});

// ---- 画像の拡大表示 ----
// 対象: .shot__zoom（スライダー内）・.figure__frame（図）・.doc__frame（資料）。data-full があれば高解像度版を表示
(() => {
  const box = document.querySelector(".lightbox");
  if (!box) return;
  const boxImg = box.querySelector(".lightbox__img");
  const boxCap = box.querySelector(".lightbox__caption");
  let opener = null;
  // 見出し（キャプション）: スライダー内なら対応する説明のタイトル、それ以外は data-caption
  const captionOf = (btn) => {
    if (btn.dataset.caption) return btn.dataset.caption;
    const slider = btn.closest(".slider");
    if (slider) {
      const i = [...slider.querySelectorAll(".shot__zoom")].indexOf(btn);
      const title = slider.querySelectorAll(".slide-text__title")[i];
      if (title) return title.textContent;
    }
    return "";
  };
  document.querySelectorAll(".shot__zoom, .figure__frame, .doc__frame").forEach((btn) => {
    btn.addEventListener("click", () => {
      const img = btn.querySelector("img");
      opener = btn;
      boxImg.src = btn.dataset.full || img.currentSrc || img.src;
      boxImg.alt = img.alt;
      boxCap.textContent = captionOf(btn);
      box.showModal();
    });
  });
  box.querySelector(".lightbox__close").addEventListener("click", () => box.close());
  // 画像以外（暗い背景）をクリックしたら閉じる
  box.addEventListener("click", (e) => { if (e.target === box || e.target.classList.contains("lightbox__figure")) box.close(); });
  box.addEventListener("close", () => { boxImg.removeAttribute("src"); if (opener) opener.focus(); });
})();
