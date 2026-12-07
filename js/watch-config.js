/* =========================================================
   watch-config.js — 页面内容配置（改这里换内容，不用碰 HTML）
   图片默认按 images\ 下的命名约定读取，把同名文件丢进去就自动显示；
   想换名字 / 换顺序，改下面的路径即可。
   路径为空或文件不存在时，自动显示灰色占位块，不会出现破图。
   ========================================================= */

window.PAGE_CONFIG = {

  /* ---------- 顶部轮播：几张图就几屏 ---------- */
  hero: {
    clickable: true,      // 点击是否打开大图
    autoplay: true,       // 是否自动轮播
    interval: 4000,       // 自动切换间隔（毫秒）
    slides: [
      { src: "./images/hero-1.jpg", alt: "首屏主图 1" },
      { src: "./images/hero-2.jpg", alt: "首屏主图 2" },
      { src: "./images/hero-3.jpg", alt: "首屏主图 3" }
    ]
  },

  /* ---------- 公告跑马灯（纯文字，不需要图） ---------- */
  notice: {
    items: [
      { text: "皇冠体育 · 五大联赛赛事资讯持续更新 · 24小时官方客服在线答疑", url: "" }
      // 需要多条就再加一行，会首尾相接循环滚动
    ]
  },

  /* ---------- 红单横滑区：3:4 竖图，点开看大图 ----------
     只放一张：把 items 删到只剩下面第一条即可，
     页面会自动改成整行大图（宽度 100%、比例 4:3），不再左右滑动。
     卡片大小在 css\index.css 顶部的 --hongdan-col / --hongdan-ratio 调。
  -------------------------------------------------- */
  hongdan: {
    title: "",
    items: [
      { src: "./images/hongdan-1.jpg", title: "" },
      
    ]
  },

  /* ---------- 产品推荐：双列卡片 ---------- */
  products: {
    title: "",
    moreText: "",          // 标题右侧小字，留空则不显示
    items: [
      { img: "./images/product-1.jpg", title: "", sub: "", price: "",  origPrice: "", badge: "",     url: "" },
      { img: "./images/product-2.jpg", title: "", sub: "", price: "", origPrice: "",      badge: "", url: "" },
      { img: "./images/product-3.jpg", title: "", sub: "", price: "", origPrice: "", badge: "",     url: "" },
      { img: "./images/product-4.jpg", title: "", sub: "", price: "", origPrice: "",      badge: "",     url: "" }
    ]
  }
};
