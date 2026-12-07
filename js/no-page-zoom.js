/* =========================================================
   no-page-zoom.js — 禁止整页缩放
   只拦整页手势，不影响大图查看器内部的缩放
   ========================================================= */

(function () {
  'use strict';

  function inLightbox(target) {
    return target instanceof Element && !!target.closest('.lightbox');
  }

  // iOS Safari 私有手势
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (type) {
    document.addEventListener(type, function (e) { e.preventDefault(); }, { passive: false });
  });

  // 多指拖动缩放
  document.addEventListener('touchmove', function (e) {
    if (e.touches.length > 1 && !inLightbox(e.target)) e.preventDefault();
  }, { passive: false });

  // 双击缩放（300ms 内同一点两下）
  var lastTouch = 0;
  document.addEventListener('touchend', function (e) {
    if (inLightbox(e.target)) { lastTouch = 0; return; }
    var now = Date.now();
    if (now - lastTouch <= 300) e.preventDefault();
    lastTouch = now;
  }, { passive: false });

  // 桌面 Ctrl + 滚轮缩放 & 双击缩放
  document.addEventListener('wheel', function (e) {
    if (e.ctrlKey) e.preventDefault();
  }, { passive: false });

  document.addEventListener('dblclick', function (e) {
    if (!inLightbox(e.target)) e.preventDefault();
  }, { passive: false });
})();
