/* =========================================================
 * 수 도배장판전문매장 — 사이트 동작 스크립트
 * 내용 수정은 assets/js/config.js 에서 하세요. (이 파일은 보통 수정할 필요 없음)
 * ========================================================= */
(function () {
  'use strict';

  var C = window.SITE_CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var UA = navigator.userAgent || '';
  var IS_IOS = /iPhone|iPad|iPod/i.test(UA);
  var IS_MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test(UA);
  var DAY_KO = ['일', '월', '화', '수', '목', '금', '토'];
  document.documentElement.classList.remove('no-js');

  /* ---------- 유틸 ---------- */
  function digits(s) { return String(s || '').replace(/[^0-9+]/g, ''); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function smsHref(num, body) {
    var sep = IS_IOS ? '&' : '?';
    return 'sms:' + digits(num) + (body ? sep + 'body=' + encodeURIComponent(body) : '');
  }
  function toast(msg) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.hidden = true; }, 2600);
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
  function store(key, val) {
    try {
      if (val === undefined) return window.sessionStorage.getItem(key);
      window.sessionStorage.setItem(key, val);
    } catch (e) { return null; }
  }

  /* ---------- 1. 연락처·링크 적용 ---------- */
  var naverMapLink = (C.naverPlaceUrl && /naver\.(me|com)/.test(C.naverPlaceUrl))
    ? C.naverPlaceUrl
    : 'https://map.naver.com/p/search/' + encodeURIComponent(C.address || '경기도 이천시 증신로 137');
  var kakaoMapLink = C.kakaoPlaceId
    ? 'https://map.kakao.com/link/to/' + C.kakaoPlaceId
    : 'https://map.kakao.com/link/to/' + encodeURIComponent(C.shortName || '수 도배장판') + ',' + C.lat + ',' + C.lng;

  var LINKS = {
    tel: C.phone ? 'tel:' + digits(C.phone) : '',
    sms: C.mobile ? smsHref(C.mobile, '[수 도배장판 문의]\n') : '',
    kakao: C.kakaoChannelUrl || '',
    talk: C.naverTalkUrl || '',
    place: C.naverPlaceUrl || '',
    blog: C.naverBlogUrl || '',
    insta: C.instagramUrl || '',
    navermap: naverMapLink,
    kakaomap: kakaoMapLink
  };

  $$('[data-link]').forEach(function (el) {
    var href = LINKS[el.getAttribute('data-link')];
    if (href) { el.setAttribute('href', href); el.hidden = false; }
    else { el.hidden = true; }
  });
  $$('[data-link-wrap]').forEach(function (el) {
    el.hidden = !LINKS[el.getAttribute('data-link-wrap')];
  });
  // 첫 화면 상담 버튼은 하나만: 카카오톡이 있으면 톡톡 버튼은 숨김
  if (LINKS.kakao) $$('[data-hero-talk]').forEach(function (el) { el.hidden = true; });
  $$('[data-text]').forEach(function (el) {
    var v = C[el.getAttribute('data-text')];
    if (v) el.textContent = v;
  });

  // 모바일 하단 바 가운데 버튼: 카카오톡 > 톡톡 > 문자 > 상담창구
  var mbarChat = $('#mbarChat');
  if (mbarChat) {
    var label = mbarChat.querySelector('span');
    if (LINKS.kakao) { mbarChat.href = LINKS.kakao; mbarChat.target = '_blank'; mbarChat.rel = 'noopener'; mbarChat.classList.add('is-kakao'); label.textContent = '카카오톡'; }
    else if (LINKS.talk) { mbarChat.href = LINKS.talk; mbarChat.target = '_blank'; mbarChat.rel = 'noopener'; mbarChat.classList.add('is-naver'); label.textContent = '네이버 톡톡'; }
    else if (LINKS.sms) { mbarChat.href = LINKS.sms; label.textContent = '문자'; }
    else { mbarChat.addEventListener('click', function (e) { e.preventDefault(); openFab(); }); }
  }

  // 푸터 사업자 정보
  var foot = { ceo: '대표 · ', bizNo: '사업자등록번호 · ' };
  Object.keys(foot).forEach(function (k) {
    var el = $('[data-foot="' + k + '"]');
    if (el && C[k]) { el.textContent = foot[k] + C[k]; el.hidden = false; }
  });
  var yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- 2. 영업시간 · 상담 가능 상태 ---------- */
  function seoulNow() {
    try {
      var parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Seoul', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
      }).formatToParts(new Date());
      var o = {};
      parts.forEach(function (p) { o[p.type] = p.value; });
      var day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday);
      var h = parseInt(o.hour, 10) % 24;
      return { day: day, min: h * 60 + parseInt(o.minute, 10) };
    } catch (e) {
      var d = new Date();
      return { day: d.getDay(), min: d.getHours() * 60 + d.getMinutes() };
    }
  }
  function toMin(t) { var p = String(t).split(':'); return parseInt(p[0], 10) * 60 + parseInt(p[1] || 0, 10); }
  var hours = C.hours || {};
  var now = seoulNow();

  function isOpenAt(day, min) {
    var h = hours[day];
    return !!(h && min >= toMin(h[0]) && min < toMin(h[1]));
  }
  function nextOpen() {
    for (var i = 0; i < 8; i++) {
      var d = (now.day + i) % 7;
      var h = hours[d];
      if (!h) continue;
      if (i === 0 && now.min >= toMin(h[0])) continue;
      return (i === 0 ? '오늘' : i === 1 ? '내일' : DAY_KO[d] + '요일') + ' ' + h[0];
    }
    return '';
  }

  var open = isOpenAt(now.day, now.min);
  var nxt = nextOpen();
  var title = open ? '지금 상담 가능합니다' : '지금은 영업시간이 아니에요';
  var msg = open
    ? '전화 주시면 바로 상담해 드려요. 시공 현장에 나가 있어 통화가 어려우면 메시지를 남겨주세요 — 확인 즉시 연락드립니다.'
    : '메시지나 견적 문의서를 남겨주시면 ' + (nxt ? nxt + ' 영업 시작 후 ' : '다음 영업시간에 ') + '가장 먼저 연락드립니다.';

  $$('[data-status-title]').forEach(function (el) { el.textContent = title; });
  $$('[data-status-msg]').forEach(function (el) { el.textContent = msg; });
  $$('[data-status-dot]').forEach(function (el) { el.classList.add(open ? 'is-open' : 'is-closed'); });

  var hoursList = $('#hoursList');
  if (hoursList) {
    [1, 2, 3, 4, 5, 6, 0].forEach(function (d) {
      var h = hours[d];
      var li = document.createElement('li');
      if (d === now.day) li.classList.add('is-today');
      if (!h) li.classList.add('is-off');
      li.innerHTML = '<span>' + DAY_KO[d] + '요일' + (d === now.day ? ' (오늘)' : '') + '</span><span>' + (h ? esc(h[0]) + ' – ' + esc(h[1]) : '휴무') + '</span>';
      hoursList.appendChild(li);
    });
  }

  /* ---------- 3. 브랜드 · 시공 지역 ---------- */
  function fillList(sel, arr) {
    var el = $(sel);
    if (!el || !arr || !arr.length) { if (el) el.closest('.brands, .area') && (el.closest('.brands, .area').hidden = true); return; }
    el.innerHTML = arr.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
  }
  fillList('#brandsList', C.brands);
  fillList('#areaList', C.serviceArea);

  /* ---------- 3-1. 샘플북 미리보기 (책처럼 넘겨보기) ----------
   * 책 넘김 효과: page-flip 2.0.7 (MIT) — 샘플북이 있을 때만, 화면에 가까워지면 불러옴.
   * 불러오기에 실패하면 옆으로 넘겨보는 목록으로 대신 보여줌. */
  var PF_SRC = 'https://cdn.jsdelivr.net/npm/page-flip@2.0.7/dist/js/page-flip.browser.min.js';
  var PF_SRI = 'sha384-cyIiCZ+fqkDRUItBWrieJOpBC8HFlPyZIqOA/Bd7TU5ypCjLgHm1ty8jJMw/UkaH';
  var pfLoading = null;
  function loadPageFlip() {
    if (window.St && window.St.PageFlip) return Promise.resolve(true);
    if (!pfLoading) pfLoading = new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = PF_SRC; s.integrity = PF_SRI; s.crossOrigin = 'anonymous'; s.async = true;
      s.onload = function () { resolve(!!(window.St && window.St.PageFlip)); };
      s.onerror = function () { resolve(false); };
      document.head.appendChild(s);
    });
    return pfLoading;
  }

  function initBooks(list) {
    var box = $('#books');
    if (!box || box.getAttribute('data-ready')) return;
    var books = (Array.isArray(list) ? list : []).filter(function (b) {
      return b && ((b.pages && b.pages.length) || b.catalogUrl);
    });
    if (!books.length) { box.hidden = true; return; }
    box.setAttribute('data-ready', '1');
    box.hidden = false;

    var tabs = $('#bookTabs'), stage = $('#bookStage'), count = $('#bookCount'), note = $('#bookNote'),
        prev = $('#bookPrev'), next = $('#bookNext'), ctrl = box.querySelector('.books__ctrl');
    var flip = null, cur = -1;

    tabs.innerHTML = books.map(function (b, i) {
      return '<button type="button" role="tab" class="books__tab" data-i="' + i + '">' +
        esc(b.brand || '샘플북') + (b.title ? ' <span>' + esc(b.title) + '</span>' : '') + '</button>';
    }).join('');
    tabs.hidden = books.length < 2;

    function name(b) { return [b.brand, b.title].filter(Boolean).join(' '); }
    function cover(b) {
      if (b.cover) return '<div class="bk-page bk-page--hard" data-density="hard"><img src="' + esc(b.cover) + '" alt="' + esc(name(b)) + ' 샘플북 표지"></div>';
      return '<div class="bk-page bk-page--hard bk-cover" data-density="hard"><div class="bk-cover__in">' +
        '<p class="bk-cover__type">' + esc(b.type || 'Sample Book') + '</p>' +
        '<p class="bk-cover__brand">' + esc(b.brand || '') + '</p>' +
        (b.title ? '<p class="bk-cover__title">' + esc(b.title) + '</p>' : '') +
        '<p class="bk-cover__by">수 도배장판 샘플북</p></div></div>';
    }
    function backCover() {
      return '<div class="bk-page bk-page--hard bk-cover bk-cover--back" data-density="hard"><div class="bk-cover__in">' +
        '<p class="bk-cover__title">실물 샘플은 매장에서<br>직접 보고 고르세요</p>' +
        '<p class="bk-cover__by">이천 증신로 137 · 수 도배장판</p></div></div>';
    }
    function page(p, n, b) {
      p = typeof p === 'string' ? { src: p } : (p || {});
      return '<div class="bk-page"><img src="' + esc(p.src) + '" alt="' + esc(name(b) + ' 샘플 ' + n + '쪽' + (p.caption ? ' · ' + p.caption : '')) + '" loading="lazy" draggable="false">' +
        (p.caption ? '<span class="bk-page__cap">' + esc(p.caption) + '</span>' : '') + '</div>';
    }
    function updateCount() {
      if (!flip) return;
      var total = flip.getPageCount(), i = flip.getCurrentPageIndex();
      var last = flip.getOrientation() === 'landscape' && i > 0 ? Math.min(i + 1, total - 1) : i;
      count.textContent = (last > i ? (i + 1) + '–' + (last + 1) : (i + 1)) + ' / ' + total + '쪽';
      prev.disabled = i <= 0;
      next.disabled = last >= total - 1;
    }
    function show(i) {
      if (i === cur) return;
      cur = i;
      var b = books[i];
      [].forEach.call(tabs.children, function (t, k) {
        t.classList.toggle('is-active', k === i);
        t.setAttribute('aria-selected', k === i ? 'true' : 'false');
      });
      if (flip) { try { flip.destroy(); } catch (e) {} flip = null; }
      stage.innerHTML = '';
      note.innerHTML = (b.source ? '<span>자료 제공 · ' + esc(b.source) + '</span>' : '') +
        (b.catalogUrl ? '<a class="books__link" href="' + esc(b.catalogUrl) + '" target="_blank" rel="noopener">' +
          esc(b.brand || '') + ' 공식 전자 카탈로그 전체 보기 ↗</a>' : '');
      note.hidden = !note.innerHTML;

      if (!b.pages || !b.pages.length) {            // 페이지 자료 없이 공식 카탈로그 링크만
        stage.innerHTML = '<div class="bk-single">' + cover(b) + '</div>';
        ctrl.hidden = true;
        return;
      }
      ctrl.hidden = false;
      count.textContent = '';
      loadPageFlip().then(function (ok) {
        if (cur !== i) return;
        var inner = cover(b) + b.pages.map(function (p, n) { return page(p, n + 1, b); }).join('') + backCover();
        if (!ok) {                                   // 라이브러리 실패 → 옆으로 넘겨보는 목록
          stage.innerHTML = '<div class="bk-plain">' + inner + '</div>';
          ctrl.hidden = true;
          return;
        }
        var el = document.createElement('div');
        el.className = 'bk';
        el.innerHTML = inner;
        stage.appendChild(el);
        // 한 쪽 크기: 화면 높이의 60% 안에서 (책 전체와 화살표가 한 화면에 보이게)
        var r = b.ratio || 0.75;
        var maxH = Math.max(280, Math.min(560, Math.round(window.innerHeight * 0.6)));
        var maxW = Math.round(maxH * r);
        flip = new window.St.PageFlip(el, {
          width: maxW, height: maxH, size: 'stretch',
          minWidth: 180, maxWidth: maxW, minHeight: Math.round(180 / r), maxHeight: maxH,
          showCover: true, usePortrait: true, maxShadowOpacity: 0.35, flippingTime: 800, mobileScrollSupport: false
        });
        // 넘기는 순간 빈 쪽이 보이지 않게, 지금 쪽부터 6쪽 앞까지 미리 불러옴
        var imgs = el.querySelectorAll('.bk-page img');
        function preload(from) {
          for (var k = Math.max(0, from); k < Math.min(imgs.length, from + 6); k++) imgs[k].loading = 'eager';
        }
        preload(0);
        flip.on('init', updateCount);
        flip.on('flip', function (e) { preload(e.data); updateCount(); });
        flip.on('changeOrientation', updateCount);
        flip.loadFromHTML(el.querySelectorAll('.bk-page'));
        updateCount();
      });
    }

    tabs.addEventListener('click', function (e) {
      var t = e.target.closest('.books__tab');
      if (t) show(+t.getAttribute('data-i'));
    });
    prev.addEventListener('click', function () { if (flip) flip.flipPrev(); });
    next.addEventListener('click', function () { if (flip) flip.flipNext(); });

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { io.disconnect(); show(0); }
      }, { rootMargin: '600px 0px' });
      io.observe(box);
    } else show(0);
  }
  initBooks(C.sampleBooks);
  window.SOO = window.SOO || {};
  window.SOO.initBooks = initBooks;   // 미리보기 확인용

  /* ---------- 4. 시공 사례 ---------- */
  var grid = $('#worksGrid');
  var items = Array.isArray(C.portfolio) ? C.portfolio : [];
  if (grid && items.length) {
    grid.innerHTML = items.map(function (p, i) {
      var imgs = (p.images || []).filter(Boolean);
      var cover = imgs[0] || p.before || '';
      var tags = (p.tags || []).map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('');
      return '<article class="work" data-cat="' + esc(p.category || '') + '">' +
        '<div class="work__img' + (cover ? '' : ' sw--linen') + '">' +
          (cover ? '<button type="button" data-lightbox="' + i + '" aria-label="' + esc(p.title) + ' 사진 크게 보기"><img src="' + esc(cover) + '" alt="' + esc(p.title) + '" loading="lazy" decoding="async"></button>' : '') +
          (p.before ? '<span class="work__ba">시공 전·후</span>' : '') +
          ((imgs.length + (p.before ? 1 : 0)) > 1 ? '<span class="work__count">' + (imgs.length + (p.before ? 1 : 0)) + '장</span>' : '') +
        '</div>' +
        '<div class="work__body">' +
          '<p class="work__cat">' + esc(p.category || '') + (p.date ? ' · ' + esc(p.date) : '') + '</p>' +
          '<h3>' + esc(p.title || '') + '</h3>' +
          (p.desc ? '<p class="work__desc">' + esc(p.desc) + '</p>' : '') +
          (tags ? '<div class="work__tags">' + tags + '</div>' : '') +
        '</div></article>';
    }).join('');
  }
  var more = $('#worksMore');
  if (more && (LINKS.place || LINKS.blog)) {
    more.hidden = false;
    if (!LINKS.place) { var pl = more.querySelector('[data-link="place"]'); if (pl) pl.outerHTML = ''; }
  }

  // 분류 필터
  $$('.filter').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = btn.getAttribute('data-filter');
      $$('.filter').forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      $$('.work', grid).forEach(function (card) {
        var cat = card.getAttribute('data-cat') || '';
        card.hidden = !(f === 'all' || cat.indexOf(f) > -1);
      });
    });
  });

  // 라이트박스
  var lb = $('#lightbox'), lbImg = $('#lightboxImg'), lbCap = $('#lightboxCap');
  var lbSet = [], lbIdx = 0, lbTitle = '';
  function lbShow() {
    var cur = lbSet[lbIdx];
    lbImg.src = cur.src;
    lbImg.alt = lbTitle;
    lbCap.textContent = lbTitle + (cur.label ? ' · ' + cur.label : '') + (lbSet.length > 1 ? '  (' + (lbIdx + 1) + '/' + lbSet.length + ') — 사진을 누르면 다음' : '');
  }
  function lbClose() { lb.hidden = true; lbImg.removeAttribute('src'); document.body.style.overflow = ''; }
  if (grid) {
    grid.addEventListener('click', function (e) {
      var b = e.target.closest('[data-lightbox]');
      if (!b) return;
      var p = items[+b.getAttribute('data-lightbox')];
      lbSet = [];
      if (p.before) lbSet.push({ src: p.before, label: '시공 전' });
      (p.images || []).forEach(function (s, i) { lbSet.push({ src: s, label: p.before ? '시공 후' : '' }); });
      lbIdx = p.before && p.images && p.images.length ? 1 : 0;
      lbTitle = p.title || '';
      lbShow();
      lb.hidden = false;
      document.body.style.overflow = 'hidden';
    });
  }
  if (lb) {
    lbImg.addEventListener('click', function () { if (lbSet.length > 1) { lbIdx = (lbIdx + 1) % lbSet.length; lbShow(); } });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.closest('.lightbox__close')) lbClose(); });
  }

  /* ---------- 5. 고객 후기 ---------- */
  var reviews = Array.isArray(C.reviews) ? C.reviews : [];
  var rBlock = $('#reviewsBlock'), rGrid = $('#reviewsGrid'), rCta = $('#reviewsCta');
  if (rBlock) {
    if (reviews.length) {
      rGrid.innerHTML = reviews.map(function (r) {
        var n = Math.max(0, Math.min(5, r.rating || 5));
        return '<article class="review reveal"><div class="review__stars" aria-label="별점 ' + n + '점">' +
          '★★★★★'.slice(0, n) + '<span style="opacity:.25">' + '★★★★★'.slice(0, 5 - n) + '</span></div>' +
          '<p class="review__text">' + esc(r.text) + '</p>' +
          '<p class="review__meta">' + esc(r.name || '') + (r.source ? ' · ' + esc(r.source) : '') + '</p></article>';
      }).join('');
      rBlock.hidden = false;
      if (LINKS.place) rCta.hidden = false, rCta.style.marginTop = '24px';
    } else if (LINKS.place) {
      rGrid.hidden = true;
      rCta.hidden = false;
      rBlock.hidden = false;
    }
    // 후기도 브랜드도 없으면 빈 칸이 남지 않게 구역 전체를 숨김
    var rSec = $('#reviews'), bBox = $('.brands');
    if (rSec && rBlock.hidden && (!bBox || bBox.hidden)) rSec.hidden = true;
  }

  /* ---------- 6. 헤더 · 메뉴 ---------- */
  var header = $('.header'), nav = $('#nav'), menuBtn = $('.menu-btn'), toTop = $('#toTop');
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    header.classList.toggle('is-scrolled', y > 10);
    if (toTop) toTop.classList.toggle('is-visible', y > 700);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { setMenu(!nav.classList.contains('is-open')); });
  $$('#nav a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  if (toTop) toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

  // 현재 섹션 메뉴 표시 + 등장 애니메이션
  if ('IntersectionObserver' in window) {
    var navLinks = $$('#nav a[href^="#"]');
    var secIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        navLinks.forEach(function (a) { a.classList.toggle('is-current', a.getAttribute('href') === '#' + en.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(function (s) { secIO.observe(s); });

    var revIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); revIO.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    $$('.reveal').forEach(function (el, i) {
      el.style.transitionDelay = (i % 4) * 70 + 'ms';
      revIO.observe(el);
    });
  } else {
    $$('.reveal').forEach(function (el) { el.classList.add('is-in'); });
  }

  // 주소 복사
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      copyText(b.getAttribute('data-copy')).then(function (ok) { toast(ok ? '주소가 복사되었습니다' : '복사에 실패했어요. 길게 눌러 복사해 주세요'); });
    });
  });

  /* ---------- 7. 상담 창구 (플로팅) ---------- */
  var fabPanel = $('#fabPanel'), fabToggle = $('#fabToggle'), teaser = $('#fabTeaser');
  function openFab() {
    if (!fabPanel) return;
    fabPanel.hidden = false;
    if (fabToggle) fabToggle.setAttribute('aria-expanded', 'true');
    if (teaser) teaser.hidden = true;
    store('soo_teaser', '1');
  }
  function closeFab() {
    if (!fabPanel) return;
    fabPanel.hidden = true;
    if (fabToggle) fabToggle.setAttribute('aria-expanded', 'false');
  }
  if (fabToggle) fabToggle.addEventListener('click', function () { fabPanel.hidden ? openFab() : closeFab(); });
  $$('.fab__close, [data-fab-close]').forEach(function (el) { el.addEventListener('click', closeFab); });
  document.addEventListener('click', function (e) {
    if (!fabPanel || fabPanel.hidden) return;
    if (!e.target.closest('#fab') && !e.target.closest('#mbarChat')) closeFab();
  });
  if (teaser) {
    teaser.addEventListener('click', function (e) {
      if (e.target.closest('.fab__teaser-close')) { teaser.hidden = true; store('soo_teaser', '1'); return; }
      openFab();
    });
    if (!store('soo_teaser')) {
      setTimeout(function () { if (fabPanel.hidden) teaser.hidden = false; }, 7000);
    }
  }

  /* ---------- 8. 견적 문의 폼 ---------- */
  var form = $('#estimateForm'), errBox = $('#formError');
  var modal = $('#sendModal');

  function fieldVal(name) {
    var el = form.elements[name];
    return el && el.value ? String(el.value).trim() : '';
  }
  function showError(msg, el) {
    errBox.textContent = msg;
    errBox.hidden = false;
    if (el) {
      var f = el.closest('.field');
      if (f) f.classList.add('is-invalid');
      if (el.focus) el.focus({ preventScroll: true });
      (f || el).scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }
  function buildMessage(d) {
    var lines = [
      '[수 도배장판 견적 문의]',
      '성함: ' + d.name,
      '연락처: ' + d.phone,
      '주소: ' + d.address
    ];
    if (d.type || d.size) lines.push('주거형태/평형: ' + [d.type, d.size].filter(Boolean).join(' / '));
    lines.push('시공 항목: ' + d.items);
    if (d.wall) lines.push('벽지: ' + d.wall);
    if (d.state) lines.push('현재 상태: ' + d.state);
    if (d.date) lines.push('희망 시기: ' + d.date);
    if (d.message) lines.push('문의 내용: ' + d.message);
    return lines.join('\n');
  }
  function openModal() { modal.hidden = false; document.body.style.overflow = 'hidden'; }
  function closeModal() { modal.hidden = true; document.body.style.overflow = ''; }
  if (modal) {
    $$('[data-modal-close]', modal).forEach(function (el) { el.addEventListener('click', closeModal); });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (modal && !modal.hidden) closeModal();
    else if (lb && !lb.hidden) lbClose();
    else if (fabPanel && !fabPanel.hidden) closeFab();
    else if (nav && nav.classList.contains('is-open')) setMenu(false);
  });

  function showSendOptions(text, d) {
    $('#sendTitle').textContent = '어떻게 보내드릴까요?';
    $('#sendPreview').textContent = text;
    $('#sendPreview').hidden = false;
    var hint = $('#sendHint');
    hint.hidden = true;
    var acts = $('#sendActions');
    acts.innerHTML = '';

    function addBtn(label, cls, onClick, href) {
      var a = document.createElement('a');
      a.className = 'btn btn--lg ' + cls;
      a.textContent = label;
      a.href = href || '#';
      if (href && /^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
      a.addEventListener('click', function (e) { if (onClick) onClick(e, a); });
      acts.appendChild(a);
    }
    function copyThenOpen(name) {
      return function () {
        // 링크는 그대로 새 창으로 열리고, 동시에 내용을 복사합니다
        copyText(text);
        hint.textContent = '내용이 복사되었어요. ' + name + ' 채팅창에 붙여넣기 후 전송해 주세요. 현장 사진도 함께 보내주시면 좋아요!';
        hint.hidden = false;
      };
    }

    if (LINKS.kakao) addBtn('카카오톡으로 보내기', 'btn--kakao', copyThenOpen('카카오톡'), LINKS.kakao);
    if (LINKS.talk) addBtn('네이버 톡톡으로 보내기', 'btn--naver', copyThenOpen('네이버 톡톡'), LINKS.talk);
    if (C.mobile && IS_MOBILE) addBtn('문자로 보내기', 'btn--primary', null, smsHref(C.mobile, text));
    if (C.email) addBtn('이메일로 보내기', 'btn--line', null, 'mailto:' + C.email + '?subject=' + encodeURIComponent('[견적 문의] ' + d.name + ' / ' + d.address) + '&body=' + encodeURIComponent(text));
    addBtn('내용 복사하기', 'btn--line', function (e) {
      e.preventDefault();
      copyText(text).then(function (ok) { toast(ok ? '문의 내용이 복사되었습니다' : '복사에 실패했어요'); });
    });
    if (LINKS.tel) addBtn('전화로 바로 상담하기 (' + C.phone + ')', 'btn--line', null, LINKS.tel);

    if (!LINKS.kakao && !LINKS.talk && !(C.mobile && IS_MOBILE) && !C.email) {
      hint.textContent = '전화 주시면 바로 상담해 드립니다. 통화가 어려우면 조금 뒤 다시 걸어주세요.';
      hint.hidden = false;
    }
    openModal();
  }

  function showSent() {
    $('#sendTitle').textContent = '문의가 접수되었습니다';
    $('#sendPreview').hidden = true;
    $('#sendActions').innerHTML = '';
    var hint = $('#sendHint');
    hint.textContent = '확인하는 대로 남겨주신 연락처로 연락드리겠습니다. 감사합니다!';
    hint.hidden = false;
    openModal();
  }

  if (form) {
    form.addEventListener('input', function (e) {
      var f = e.target.closest('.field');
      if (f) f.classList.remove('is-invalid');
      errBox.hidden = true;
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      $$('.is-invalid', form).forEach(function (f) { f.classList.remove('is-invalid'); });

      var d = {
        name: fieldVal('name'),
        phone: fieldVal('phone'),
        address: fieldVal('address'),
        type: fieldVal('type'),
        size: fieldVal('size'),
        items: $$('input[name="items"]:checked', form).map(function (x) { return x.value; }).join(', '),
        wall: ($('input[name="wall"]:checked', form) || {}).value || '',
        state: ($('input[name="state"]:checked', form) || {}).value || '',
        date: fieldVal('date'),
        message: fieldVal('message')
      };

      if (!d.name) return showError('성함을 입력해 주세요.', form.elements.name);
      if (digits(d.phone).length < 9) return showError('연락 가능한 전화번호를 정확히 입력해 주세요.', form.elements.phone);
      if (!d.address) return showError('시공하실 곳의 주소(동·아파트명)를 입력해 주세요.', form.elements.address);
      if (!d.items) return showError('시공 항목을 하나 이상 선택해 주세요.', $('input[name="items"]', form));
      if (!form.elements.agree.checked) return showError('개인정보 수집·이용에 동의해 주세요.', form.elements.agree);

      var text = buildMessage(d);
      var btn = form.querySelector('[type="submit"]');

      if (C.formEndpoint) {
        btn.disabled = true;
        fetch(C.formEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({
            _subject: '[홈페이지 견적 문의] ' + d.name + ' / ' + d.address,
            '성함': d.name, '연락처': d.phone, '주소': d.address, '주거형태': d.type, '평형': d.size,
            '시공항목': d.items, '벽지': d.wall, '현재상태': d.state, '희망시기': d.date, '문의내용': d.message,
            message: text
          })
        }).then(function (r) {
          if (!r.ok) throw new Error('send failed');
          form.reset();
          showSent();
        }).catch(function () {
          showSendOptions(text, d);
        }).then(function () { btn.disabled = false; });
      } else {
        showSendOptions(text, d);
      }
    });
  }

  /* ---------- 9. 네이버 지도 (Client ID가 있을 때) ---------- */
  function renderKakaoFallback() {
    var nm = $('#naverMap'), km = $('#kakaoMap');
    if (nm) nm.hidden = true;
    if (km) km.hidden = false;
    if (window.daum && daum.roughmap && C.kakaoRoughmap && km && !km.querySelector('iframe, .wrap_map')) {
      try {
        var w = Math.max(300, Math.round(km.clientWidth || 640));
        new daum.roughmap.Lander({ timestamp: C.kakaoRoughmap.timestamp, key: C.kakaoRoughmap.key, mapWidth: String(w), mapHeight: w < 600 ? '320' : '460' }).render();
      } catch (e) {}
    }
  }
  if (C.naverMapClientId) {
    var nm = $('#naverMap'), km = $('#kakaoMap');
    nm.hidden = false;
    km.hidden = true;
    window.navermap_authFailure = renderKakaoFallback;
    var s = document.createElement('script');
    s.src = 'https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=' + encodeURIComponent(C.naverMapClientId);
    s.onload = function () {
      try {
        var pos = new naver.maps.LatLng(C.lat, C.lng);
        var map = new naver.maps.Map(nm, { center: pos, zoom: 17, scaleControl: false, mapDataControl: false, zoomControl: true,
          zoomControlOptions: { position: naver.maps.Position.TOP_RIGHT, style: naver.maps.ZoomControlStyle.SMALL } });
        var marker = new naver.maps.Marker({ position: pos, map: map, title: C.name });
        var info = new naver.maps.InfoWindow({
          content: '<div style="padding:10px 14px;font:600 14px/1.4 sans-serif">' + esc(C.name) + '<div style="font-weight:400;font-size:12px;color:#777">' + esc(C.address) + '</div></div>',
          borderColor: '#E7E0D3', anchorColor: '#fff', borderWidth: 1
        });
        info.open(map, marker);
        naver.maps.Event.addListener(marker, 'click', function () { info.getMap() ? info.close() : info.open(map, marker); });
      } catch (e) { renderKakaoFallback(); }
    };
    s.onerror = renderKakaoFallback;
    document.head.appendChild(s);
  }
})();
