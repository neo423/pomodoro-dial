/*
 * iPhone 滿版：讓畫面鋪到狀態列（時間、電量）和網址列後面。
 *
 * Safari 26 起，只有「頁面內容」會顯示在這兩條後面，position: fixed 的東西會被切在中間，
 * 外面只剩素色。所以在 Safari 分頁裡，頁面上方多留一段只有背景的空間（--above），平常就停在
 * 這段下面；一頁就放得下的畫面，下方也多留一段（--below），並且固定不動。
 *
 * 這裡只負責在 <html> 加上 in-tab（Safari 分頁）、from-home（主畫面圖示）、one-screen
 * （內容一頁放得下）和尺寸，樣式寫在各自的 CSS。其他瀏覽器什麼都不會變。
 *
 * <script src="full-bleed.js" data-page="screen">：以一個畫面為主的 App。
 * <script src="full-bleed.js" data-page="scroll">：一般往下捲的長頁面，底部不固定。
 * 要放在 <head>，第一次畫出來時位置才正確。
 */
(() => {
  const root = document.documentElement;
  const single = document.currentScript?.dataset.page === "screen";
  const ABOVE = 76;

  if (navigator.standalone === true) {
    root.classList.add("from-home");
    return;
  }

  const version = /Version\/(\d+)\S* .*Safari\//.exec(navigator.userAgent)?.[1];
  if (!/iPhone/.test(navigator.userAgent) || !(Number(version) >= 26) || window.self !== window.top) return;

  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  let below = 0;
  let touching = false;
  let last = 0;
  let timer = 0;

  const lowest = () => (single
    ? Math.max(ABOVE, root.scrollHeight - window.innerHeight - below)
    : Infinity);

  const settle = (behavior = "instant") => {
    if (!root.classList.contains("in-tab") || touching || (window.visualViewport?.scale ?? 1) > 1.01) return;
    const top = Math.min(Math.max(window.scrollY, ABOVE), lowest());
    if (Math.abs(top - window.scrollY) > 0.5) window.scrollTo({ top, behavior });
  };

  const update = () => {
    const upright = window.innerWidth < window.innerHeight;
    // 被遮住的高度扣掉狀態列，剩下的就是網址列；寧可多留一點。
    below = Math.max(0, window.screen.height - window.innerHeight - (window.screen.height < 740 ? 20 : 44));
    root.classList.toggle("in-tab", upright);
    root.style.setProperty("--above", upright ? `${ABOVE}px` : "0px");
    root.style.setProperty("--below", upright ? `${below}px` : "0px");
    root.style.setProperty("--screen", `${window.innerHeight}px`);
    root.classList.toggle("one-screen", upright && single && lowest() <= ABOVE + 1);
    settle();
  };

  const settleSoon = () => {
    clearTimeout(timer);
    timer = setTimeout(() => settle(calm.matches ? "instant" : "smooth"), 140);
  };

  if (single) history.scrollRestoration = "manual";
  update();
  document.addEventListener("DOMContentLoaded", () => {
    update();
    new ResizeObserver(update).observe(document.body);
  });
  for (const type of ["load", "pageshow", "resize"]) window.addEventListener(type, update);
  for (const type of ["touchstart", "touchend", "touchcancel"]) {
    window.addEventListener(type, (event) => {
      touching = event.touches.length > 0;
      if (!touching) settleSoon();
    }, { passive: true });
  }
  window.addEventListener("scroll", () => {
    // 換頁時會一口氣跳回 0，直接歸位；手指捲回頂端或點狀態列，則等停下來再慢慢回去。
    const jumped = window.scrollY < 1 && last - window.scrollY > 40;
    last = window.scrollY;
    if (jumped) settle();
    else settleSoon();
  }, { passive: true });
})();
