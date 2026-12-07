/* =========================================================
   home.js — 页面渲染骨架
   数据来自 watch-config.js（window.PAGE_CONFIG）
   只负责把数据渲染成 DOM，不改内容；图片缺失时自动降级为占位块
   ========================================================= */

(function () {
  'use strict';

  var CFG = window.PAGE_CONFIG || {};
  var hasOwn = Object.prototype.hasOwnProperty;

  function $(id) { return document.getElementById(id); }

  function cfg(path, fallback) {
    var cur = CFG;
    var keys = path.split('.');
    for (var i = 0; i < keys.length; i++) {
      if (!cur || !hasOwn.call(cur, keys[i])) return fallback;
      cur = cur[keys[i]];
    }
    return cur === undefined ? fallback : cur;
  }

  /* ---------- 基础构件 ---------- */

  // 占位块（没有图片时显示）
  function placeholder(label) {
    var d = document.createElement('div');
    d.className = 'ph';
    d.textContent = label || '图片位';
    return d;
  }

  // 图片：有 src 就渲染 <img>，加载失败自动换成占位块
  function media(src, alt, label) {
    if (!src) return placeholder(label);
    var img = document.createElement('img');
    img.src = src;
    img.alt = alt || '';
    img.decoding = 'async';
    img.draggable = false;
    img.addEventListener('error', function () {
      if (img.parentNode) img.parentNode.replaceChild(placeholder(label), img);
    });
    return img;
  }

  // 简易标题
  function sectionHead(title, moreText) {
    var head = document.createElement('div');
    head.className = 'section-head';
    var h = document.createElement('h2');
    h.className = 'section-title';
    h.textContent = title || '';
    head.appendChild(h);
    if (moreText) {
      var more = document.createElement('span');
      more.className = 'section-more';
      more.textContent = moreText;
      head.appendChild(more);
    }
    return head;
  }

  // 打开大图：优先交给 lightbox-zoom.js，未加载时退化为新窗口打开
  function openViewer(items, index) {
    var list = items || [];
    var cur = list[index];
    if (!cur || !cur.src) return;   // 占位图不弹大图，避免空白层
    if (window.LightBox && typeof window.LightBox.open === 'function') {
      window.LightBox.open(list, index || 0);
      return;
    }
    window.open(cur.src, '_blank');
  }

  /* ---------- 1. 首屏轮播 ---------- */

  function initHero() {
    var root = $('hero');
    var viewport = $('heroViewport');
    var track = $('heroTrack');
    var dots = $('heroDots');
    if (!root || !viewport || !track || !dots) return;

    var list = cfg('hero.slides', []);
    if (!list.length) return;

    var clickable = cfg('hero.clickable', true);
    var wantAuto = cfg('hero.autoplay', true);
    var interval = Math.max(1500, Number(cfg('hero.interval', 4000)) || 4000);
    var index = 0;
    var timer = null;
    var auto = wantAuto && list.length > 1;

    var slides = [];
    var pics = list.map(function (it, i) {
      return { src: (it && it.src) || '', alt: (it && it.alt) || ('轮播图 ' + (i + 1)) };
    });

    root.hidden = false;
    track.innerHTML = '';
    dots.innerHTML = '';

    list.forEach(function (item, i) {
      var slide = document.createElement('div');
      slide.className = 'hero-slide';

      var m = media((item && item.src) || '', (item && item.alt) || '', '轮播图 ' + (i + 1));
      if (m.tagName === 'IMG') m.loading = i === 0 ? 'eager' : 'lazy';
      slide.appendChild(m);

      if (clickable) {
        slide.addEventListener('click', function () { openViewer(pics, i); });
      }

      track.appendChild(slide);
      slides.push(slide);

      var dot = document.createElement('i');
      dot.setAttribute('role', 'button');
      dot.setAttribute('tabindex', '0');
      dot.setAttribute('aria-label', '切换到第 ' + (i + 1) + ' 张轮播图');
      dot.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          go(i);
          restart();
        }
      });
      dot.addEventListener('click', function () { go(i); restart(); });
      dots.appendChild(dot);
    });

    function go(next) {
      index = (next + list.length) % list.length;
      track.style.transform = 'translateX(' + (-index * 100) + '%)';
      Array.prototype.forEach.call(dots.children, function (d, i) {
        d.className = i === index ? 'on' : '';
      });
    }

    function start() {
      if (!auto || timer) return;
      timer = setInterval(function () { go(index + 1); }, interval);
    }

    function stop() {
      if (!timer) return;
      clearInterval(timer);
      timer = null;
    }

    function restart() { stop(); start(); }

    // 手指滑动
    var startX = 0, startY = 0, deltaX = 0, dragging = false, locked = '';

    viewport.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      dragging = true;
      locked = '';
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      deltaX = 0;
      track.style.transition = 'none';
      stop();
    }, { passive: true });

    viewport.addEventListener('touchmove', function (e) {
      if (!dragging || e.touches.length !== 1) return;
      var dx = e.touches[0].clientX - startX;
      var dy = e.touches[0].clientY - startY;

      if (!locked) {
        locked = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      }
      if (locked !== 'x') return;

      deltaX = dx;
      track.style.transform = 'translateX(calc(' + (-index * 100) + '% + ' + dx + 'px))';
    }, { passive: true });

    viewport.addEventListener('touchend', function () {
      if (!dragging) return;
      dragging = false;
      track.style.transition = '';
      if (locked === 'x' && Math.abs(deltaX) > 40) {
        go(index + (deltaX < 0 ? 1 : -1));
      } else {
        go(index);
      }
      restart();
    }, { passive: true });

    viewport.addEventListener('touchcancel', function () {
      dragging = false;
      track.style.transition = '';
      go(index);
      restart();
    }, { passive: true });

    // 页面不可见时暂停
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop();
      else start();
    });

    go(0);
    start();
  }

  /* ---------- 2. 公告跑马灯 ---------- */

  function initNotice() {
    var root = $('notice');
    var inner = $('noticeInner');
    if (!root || !inner) return;

    var items = cfg('notice.items', []);
    if (!items.length) return;

    var filled = false;
    inner.innerHTML = '';

    items.forEach(function (it) {
      var item = typeof it === 'string' ? { text: it } : (it || {});
      var text = item.text || '';
      if (!text) return;

      var span = document.createElement('span');
      if (item.url) {
        var a = document.createElement('a');
        a.href = item.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = text;
        span.appendChild(a);
      } else {
        span.textContent = text;
      }
      inner.appendChild(span);
      filled = true;
    });

    if (!filled) return;

    root.hidden = false;

    // 单份内容不足一屏时静止显示，避免"两段重复文字"并排出现
    var marquee = inner.parentNode;
    var boxWidth = marquee ? marquee.clientWidth : 0;
    var onceWidth = inner.scrollWidth;

    if (!boxWidth || onceWidth <= boxWidth - 10) {
      inner.classList.add('is-static');
      if (marquee) marquee.classList.add('is-static');
      return;
    }

    // 内容超宽：复制一份实现无缝滚动，位移 -50% 正好接上
    var once = inner.innerHTML;
    inner.innerHTML = once + once;

    var speed = 30;                                   // 每秒滚动像素
    var dur = Math.min(45, Math.max(10, onceWidth / speed));
    inner.style.setProperty('--dur', dur.toFixed(1) + 's');
  }

  /* ---------- 3. 红单横滑区 ---------- */

  function initHongdan() {
    var panel = $('hongdanPanel');
    var box = $('hongdanBox');
    if (!panel || !box) return;

    var items = cfg('hongdan.items', []);
    if (!items.length) return;

    var title = cfg('hongdan.title', '');
    if (title && panel.querySelector('.section-head') === null) {
      panel.insertBefore(sectionHead(title), box);
    }

    var pics = items.map(function (it, i) {
      return { src: (it && it.src) || '', alt: (it && it.title) || ('红单图 ' + (i + 1)) };
    });

    box.innerHTML = '';
    box.classList.toggle('is-single', items.length === 1);

    items.forEach(function (item, i) {
      var card = document.createElement('div');
      card.className = 'hongdan-item';
      card.appendChild(media((item && item.src) || '', (item && item.title) || '', '红单图 ' + (i + 1)));

      if (item && item.title) {
        var label = document.createElement('div');
        label.className = 'hongdan-label';
        label.textContent = item.title;
        card.appendChild(label);
      }

      card.addEventListener('click', function () { openViewer(pics, i); });
      box.appendChild(card);
    });
  }

  /* ---------- 4. 产品双列卡 ---------- */

  function initProducts() {
    var box = $('products');
    if (!box) return;

    var items = cfg('products.items', []);
    if (!items.length) return;

    var title = cfg('products.title', '产品推荐');
    var moreText = cfg('products.moreText', '');
    if (title || moreText) {
      var head = sectionHead(title, moreText);
      box.parentNode.insertBefore(head, box);
    }

    box.innerHTML = '';

    var pics = items.map(function (it, i) {
      return { src: (it && it.img) || '', alt: (it && it.title) || ('产品图 ' + (i + 1)) };
    });

    items.forEach(function (item, i) {
      var it = item || {};

      var card = it.url ? document.createElement('a') : document.createElement('div');
      card.className = 'product-card';
      if (it.url) {
        card.href = it.url;
        card.target = '_blank';
        card.rel = 'noopener noreferrer';
      } else {
        card.addEventListener('click', function () { openViewer(pics, i); });
      }

      // 图
      var mediaBox = document.createElement('div');
      mediaBox.className = 'product-media';
      mediaBox.appendChild(media(it.img || '', it.title || '', '产品图 ' + (i + 1)));
      if (it.badge) {
        var badge = document.createElement('span');
        badge.className = 'product-badge';
        badge.textContent = it.badge;
        mediaBox.appendChild(badge);
      }
      card.appendChild(mediaBox);

      // 文
      var body = document.createElement('div');
      body.className = 'product-body';

      var h = document.createElement('h3');
      h.className = 'product-title';
      h.textContent = it.title || '产品名称';
      body.appendChild(h);

      if (it.sub) {
        var sub = document.createElement('p');
        sub.className = 'product-sub';
        sub.textContent = it.sub;
        body.appendChild(sub);
      }

      if (it.price !== undefined && it.price !== '') {
        var price = document.createElement('div');
        price.className = 'product-price';

        var b = document.createElement('b');
        var unit = document.createElement('span');
        unit.className = 'unit';
        unit.textContent = '¥';
        b.appendChild(unit);
        b.appendChild(document.createTextNode(String(it.price)));
        price.appendChild(b);

        if (it.origPrice) {
          var del = document.createElement('del');
          del.textContent = '¥' + it.origPrice;
          price.appendChild(del);
        }
        body.appendChild(price);
      }

      card.appendChild(body);
      box.appendChild(card);
    });
  }

  /* ---------- 启动 ---------- */

  function boot() {
    try { initHero(); } catch (e) { console.warn('[hero]', e); }
    try { initNotice(); } catch (e) { console.warn('[notice]', e); }
    try { initHongdan(); } catch (e) { console.warn('[hongdan]', e); }
    try { initProducts(); } catch (e) { console.warn('[products]', e); }
    document.documentElement.classList.add('ready');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
