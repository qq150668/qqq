/* =========================================================
   lightbox-zoom.js — 全屏大图查看器
   能力：打开 / 上一张 / 下一张 / 关闭、左右滑动切换、
        双击（或双指）缩放、滚轮缩放、放大后拖动
   对外接口：window.LightBox.open(items, index)
   items 形如 [{ src: "…", alt: "…" }]
   ========================================================= */

(function () {
  'use strict';

  var lb, stage, img, closeBtn, prevBtn, nextBtn, countEl, emptyEl;
  var items = [];
  var index = 0;

  var scale = 1;
  var tx = 0, ty = 0;

  var pointers = new Map();
  var pinchStartDist = 0, pinchStartScale = 1;
  var dragStart = null;
  var moved = false;
  var swipeDx = 0;
  var suppressClick = false;
  var lastTapTime = 0;

  var MIN = 1, MAX = 4;

  function $(id) { return document.getElementById(id); }

  function isOpen() { return lb && !lb.hidden; }

  function apply() {
    img.style.transform =
      'translate3d(' + tx.toFixed(2) + 'px, ' + ty.toFixed(2) + 'px, 0) scale(' + scale.toFixed(3) + ')';
  }

  function resetZoom() {
    scale = 1; tx = 0; ty = 0;
    img.style.transition = '';
    apply();
  }

  function clampPan() {
    var w = img.clientWidth || img.naturalWidth || 0;
    var h = img.clientHeight || img.naturalHeight || 0;
    var maxX = Math.max(0, (w * (scale - 1)) / 2);
    var maxY = Math.max(0, (h * (scale - 1)) / 2);
    tx = Math.min(maxX, Math.max(-maxX, tx));
    ty = Math.min(maxY, Math.max(-maxY, ty));
  }

  function setScale(value) {
    var next = Math.min(MAX, Math.max(MIN, value));
    if (next <= 1.02) {
      scale = 1; tx = 0; ty = 0;
    } else {
      scale = next;
      clampPan();
    }
    apply();
  }

  function distance(a, b) {
    var dx = a.x - b.x, dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /* ---------- 渲染 ---------- */

  function render(i) {
    index = Math.min(items.length - 1, Math.max(0, i));
    var it = items[index] || {};
    var src = it.src || '';

    resetZoom();

    if (src) {
      img.hidden = false;
      img.src = src;
      img.alt = it.alt || '';
      emptyEl.hidden = true;
    } else {
      img.hidden = true;
      img.removeAttribute('src');
      emptyEl.hidden = false;
      emptyEl.textContent = '这张图还没配置图片地址';
    }

    var multi = items.length > 1;
    prevBtn.hidden = !multi;
    nextBtn.hidden = !multi;
    countEl.hidden = !multi;
    countEl.textContent = (index + 1) + ' / ' + items.length;
  }

  function next() { if (items.length < 2) return; render(index + 1 >= items.length ? 0 : index + 1); }
  function prev() { if (items.length < 2) return; render(index - 1 < 0 ? items.length - 1 : index - 1); }

  function open(list, start) {
    if (!lb) return;
    items = (list || []).slice();
    if (!items.length) return;
    render(start || 0);
    lb.hidden = false;
    document.body.classList.add('lb-open');
  }

  function close() {
    if (!lb) return;
    lb.hidden = true;
    document.body.classList.remove('lb-open');
    img.removeAttribute('src');
    pointers.clear();
    scale = 1; tx = 0; ty = 0;
    apply();
  }

  /* ---------- 事件 ---------- */

  function bind() {
    lb = $('lightbox');
    stage = $('lightboxStage');
    img = $('lightboxImage');
    closeBtn = $('lightboxClose');
    prevBtn = $('lightboxPrev');
    nextBtn = $('lightboxNext');
    if (!lb || !stage || !img || !closeBtn || !prevBtn || !nextBtn) return;

    // 空图提示 + 页码
    emptyEl = document.createElement('div');
    emptyEl.className = 'lightbox-empty';
    emptyEl.hidden = true;
    lb.appendChild(emptyEl);

    countEl = document.createElement('div');
    countEl.className = 'lightbox-count';
    countEl.hidden = true;
    lb.appendChild(countEl);

    closeBtn.addEventListener('click', close);
    prevBtn.addEventListener('click', prev);
    nextBtn.addEventListener('click', next);

    // 点背景关闭
    stage.addEventListener('click', function (e) {
      if (suppressClick) { suppressClick = false; return; }
      if (e.target === stage) close();
    });

    // 滚轮缩放
    stage.addEventListener('wheel', function (e) {
      if (e.target !== img) return;
      e.preventDefault();
      setScale(scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15));
    }, { passive: false });

    // 双击缩放
    img.addEventListener('dblclick', function (e) {
      e.preventDefault();
      setScale(scale > 1 ? 1 : 2.2);
    });

    // 指针：拖动 / 双指缩放 / 单击滑动
    stage.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.target !== img && e.target !== stage) return;

      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }

      if (pointers.size === 1) {
        dragStart = { x: e.clientX, y: e.clientY, tx: tx, ty: ty };
        moved = false;
        swipeDx = 0;
        img.style.transition = 'none';
      } else if (pointers.size === 2) {
        var arr = Array.from(pointers.values());
        pinchStartDist = distance(arr[0], arr[1]);
        pinchStartScale = scale;
      }
    });

    stage.addEventListener('pointermove', function (e) {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size >= 2) {
        var arr = Array.from(pointers.values());
        if (pinchStartDist > 0) {
          setScale(pinchStartScale * (distance(arr[0], arr[1]) / pinchStartDist));
        }
        moved = true;
        return;
      }

      if (!dragStart) return;
      var dx = e.clientX - dragStart.x;
      var dy = e.clientY - dragStart.y;

      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) moved = true;

      if (scale > 1) {
        tx = dragStart.tx + dx;
        ty = dragStart.ty + dy;
        clampPan();
        apply();
        e.preventDefault();
      } else {
        swipeDx = dx;
      }
    });

    function endPointer(e) {
      if (!pointers.has(e.pointerId)) return;
      pointers.delete(e.pointerId);

      if (pointers.size === 0) {
        img.style.transition = '';

        if (pinchStartDist > 0) {
          pinchStartDist = 0;
          if (scale < 1.15) resetZoom();
          suppressClick = true;
          return;
        }

        if (scale > 1) {
          suppressClick = true;
          dragStart = null;
          return;
        }

        // 未放大：判断横滑切换 or 双击缩放
        if (Math.abs(swipeDx) > 55 && moved) {
          if (swipeDx < 0) next(); else prev();
          suppressClick = true;
        } else if (!moved) {
          var now = Date.now();
          if (now - lastTapTime < 320) {
            setScale(2.2);
            lastTapTime = 0;
            suppressClick = true;
          } else {
            lastTapTime = now;
          }
        }

        dragStart = null;
      }
    }

    stage.addEventListener('pointerup', endPointer);
    stage.addEventListener('pointercancel', function (e) {
      pointers.delete(e.pointerId);
      dragStart = null;
      pinchStartDist = 0;
      img.style.transition = '';
    });

    // 键盘
    document.addEventListener('keydown', function (e) {
      if (!isOpen()) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') prev();
      else if (e.key === 'ArrowRight') next();
      else if (e.key === '0') resetZoom();
    });

    // 横竖屏切换后归位
    window.addEventListener('orientationchange', resetZoom);
  }

  window.LightBox = { open: open, close: close, next: next, prev: prev };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bind);
  } else {
    bind();
  }
})();
