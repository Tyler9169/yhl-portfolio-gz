/* img-guard.js — 图片缺失时给容器一个可读状态，不改变原有排版
 * 用捕获阶段监听，JS 渲染后插入的图片同样生效。 */
(function () {
  'use strict';
  var boxes = '.case-art,.cover,.case-panel,.portal-image,.study-visual,figure,.ga-case,.cp-shot,.cr-card';
  // 样式随脚本注入，首页/作品集/关于页也生效，不必再加载第二份全局 CSS。
  var CSS = '.img-missing{position:relative;background:#ddd7c8;box-shadow:inset 0 0 0 1px #0000001a}'
    + '.img-missing::after{content:"图片未加载";position:absolute;left:10px;bottom:8px;font-size:10px;'
    + 'letter-spacing:.08em;color:#5b5449;background:#ffffffcc;padding:2px 7px;border-radius:3px}'
    + 'img.img-failed{opacity:0}';
  function ensureStyle() {
    if (document.getElementById('img-guard-style')) return;
    var s = document.createElement('style');
    s.id = 'img-guard-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  function markMissing(img) {
    ensureStyle();
    if (!img || img.tagName !== 'IMG') return;
    var box = img.closest(boxes) || img.parentElement;
    if (box) box.classList.add('img-missing');
    img.classList.add('img-failed');
  }
  document.addEventListener('error', function (e) { markMissing(e.target); }, true);
  // Deferred scripts can start after a cached image failure has already fired.
  document.querySelectorAll('img').forEach(function (img) {
    if (img.getAttribute('src') && img.complete && !img.naturalWidth) markMissing(img);
  });
})();
