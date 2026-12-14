/* 手機模式（基督生平拼圖共用）
 * 由 _tools/add_mobile.py 內嵌到各拼圖頁面，不要直接改頁面裡的副本；改這支再重跑 add_mobile.py。
 * 玩法：一進去選「手機」或「平板、電腦」；手機版改成「點卡片 → 點格子」，放錯會抖、放對變綠框。
 * 結構：下面的「轉接器」把各頁原本的資料翻成同一種格式，畫面與操作共用。
 *   std        —— 2-1、2-6、3-1、3-3、3-6、4-1、6-1（PIECES＋IMGS＋COL_LABELS）
 *   positional —— 1-4 基督生平分期（答案是座標，自動排成表格）
 *   othistory  —— 6-7 舊約歷史（6×6 表格，部分卡片可放多格）
 *   lastweek   —— 5-1 最後一週（同一天那一列放哪格都算對）
 *   map        —— 5-1 會幕物品（平面圖，點圖上的位置）
 */
(function () {
  'use strict';
  var KEY = 'christlifePuzzleDevice';
  function has(name) { try { return typeof eval(name) !== 'undefined'; } catch (e) { return false; } }
  function g(name) { return eval(name); } // 讀頁面上的全域變數（含 const / let）
  function $(id) { return document.getElementById(id); }

  // ======================= 轉接器 =======================
  function adapterStd() {
    var P = g('PIECES'), I = g('IMGS'), L = has('COL_LABELS') ? g('COL_LABELS') : [];
    var slotMode = has('lockAt') && has('occupied');
    var byId = {}; P.forEach(function (p) { byId[p.id] = p; });
    var st = g('st');
    return {
      view: 'grid', ratio: g('CW') + '/' + g('CH'),
      cols: L.slice(0, Math.max.apply(null, P.map(function (p) { return p.c; })) + 1),
      slots: P.map(function (p) { return { key: p.id, r: p.r, c: p.c, hint: L[p.c] || '', y: p.ay }; }),
      cards: P.map(function (p) { return { key: p.id, img: I[p.n] }; }),
      sections: findSections(L),
      used: function (k) { return !!(st[k] && st[k].locked); },
      filled: function (k) {
        if (slotMode) { var o = g('occupied')[k]; return o === undefined ? null : o; }
        return st[k] && st[k].locked ? k : null;
      },
      img: function (k) { return I[byId[k].n]; },
      match: function (c, s) { return I[byId[c].n] === I[byId[s].n]; },
      place: function (c, s) {
        if (slotMode) { g('lockAt')(byId[c], $('pc' + c), { id: s, ax: byId[s].ax, ay: byId[s].ay }); return c; }
        var p = byId[s], el = $('pc' + s);
        if (has('lock')) g('lock')(p, el);
        else { st[s].x = p.ax; st[s].y = p.ay; st[s].locked = true; if (el) { el.style.left = p.ax + 'px'; el.style.top = p.ay + 'px'; el.classList.add('locked'); } }
        return s; // 同圖不同張時，實際用掉的是格子本身那張
      },
      reset: function () { if (has('closeResult')) g('closeResult')(); if (has('reset')) g('reset')(); },
      toDesktop: function () { if (has('scaleBoard')) g('scaleBoard')(); }
    };
  }

  // 盤面上橫跨整列的標題（例如 4-1 的「第一次旅行」）
  function findSections(labels) {
    var gx = has('GRID_X') ? g('GRID_X') : 0, cw = has('CW') ? g('CW') : 100, out = [];
    Array.prototype.forEach.call(document.querySelectorAll('#board > div'), function (d) {
      if (d.id || d.className) return;
      var w = parseFloat(d.style.width) || 0, l = parseFloat(d.style.left) || 0, t = parseFloat(d.style.top), txt = d.textContent.trim();
      if (txt && w >= cw * 2 && l >= gx - 10 && !isNaN(t) && labels.indexOf(txt) < 0) out.push({ y: t, text: txt });
    });
    return out;
  }

  // 把座標分群成第幾欄／第幾列
  function cluster(vals, gap) {
    var u = vals.slice().sort(function (a, b) { return a - b; }), groups = [];
    u.forEach(function (v) { var last = groups[groups.length - 1]; if (last && v - last[last.length - 1] <= gap) last.push(v); else groups.push([v]); });
    return function (v) { for (var i = 0; i < groups.length; i++) if (v >= groups[i][0] - gap && v <= groups[i][groups[i].length - 1] + gap) return i; return 0; };
  }

  function adapterPositional() { // 1-4 基督生平分期
    var P = g('PIECES'), byId = {}; P.forEach(function (p) { byId[p.id] = p; });
    var cx = cluster(P.map(function (p) { return p.ansX; }), 40), cy = cluster(P.map(function (p) { return p.ansY; }), 40);
    var cols = [];
    P.forEach(function (p) { cols[cx(p.ansX)] = p.colLabel || ''; });
    function lockIt(id) {
      var p = byId[id], pos = g('positions'), lk = g('locked');
      pos[id] = { x: p.ansX, y: p.ansY }; lk[id] = true;
      g('applyPosition')(id);
      $(id).classList.add('locked');
      var h = $('hint-' + id); if (h) h.classList.add('correct');
    }
    return {
      view: 'grid', ratio: P[0].w + '/' + P[0].h, cols: cols,
      slots: P.map(function (p) { return { key: p.id, r: cy(p.ansY), c: cx(p.ansX), hint: p.colLabel || '' }; }),
      cards: P.map(function (p) { return { key: p.id, img: p.src }; }),
      used: function (k) { return !!g('locked')[k]; },
      filled: function (k) { return g('locked')[k] ? k : null; },
      img: function (k) { return byId[k].src; },
      match: function (c, s) { return c === s || byId[c].src === byId[s].src; },
      place: function (c, s) { lockIt(s); return s; },
      reset: function () { if (has('closeResult')) g('closeResult')(); g('placeDefault')(false); },
      toDesktop: function () { if (has('applyScale')) g('applyScale')(); }
    };
  }

  function adapterOtHistory() { // 6-7 舊約歷史
    var P = g('PIECES'), pst = g('pst'), byId = {}; P.forEach(function (p) { byId[p.id] = p; });
    var cols = Array.prototype.map.call(document.querySelectorAll('.chdr'), function (d) { return d.innerText.trim(); }).filter(Boolean);
    var slots = Array.prototype.map.call(document.querySelectorAll('.dhint'), function (d) {
      var r = +d.dataset.r, c = +d.dataset.c; return { key: r + '-' + c, r: r - 1, c: c - 1, hint: '' };
    });
    function rc(k) { var a = k.split('-'); return { r: +a[0], c: +a[1] }; }
    var nr = Math.max.apply(null, slots.map(function (s) { return s.r; })) + 1, rows = [];
    for (var i = 0; i < nr; i++) rows.push({ text: '第' + (i + 1) + '行' });
    return {
      view: 'grid', ratio: g('CARD_W') + '/' + g('CARD_H'), cols: cols, rowHeads: rows,
      slots: slots,
      cards: P.map(function (p) { return { key: p.id, img: p.src }; }),
      used: function (k) { return pst[k] && pst[k].type === 'cell'; },
      filled: function (k) { var a = rc(k); return g('getCellPiece')(a.r, a.c) || null; },
      img: function (k) { var id = this.filled(k); return id ? byId[id].src : ''; },
      match: function (c, s) { var a = rc(s); return byId[c].valid.some(function (v) { return v.r === a.r && v.c === a.c; }); },
      place: function (c, s) {
        var a = rc(s); pst[c] = { type: 'cell', r: a.r, c: a.c }; g('renderPiece')(c);
        var el = $('p-' + c); el.classList.add('locked'); el.style.pointerEvents = 'none';
        var h = document.querySelector('.dhint[data-r="' + a.r + '"][data-c="' + a.c + '"]'); if (h) h.classList.add('correct');
        return c;
      },
      reset: function () { if (has('closeResult')) g('closeResult')(); g('shuffleAll')(); },
      toDesktop: function () { if (has('updateScale')) g('updateScale')(); }
    };
  }

  function adapterLastWeek() { // 5-1 最後一週
    var ROWS = g('ROWS'), SRC = g('SRC'), placed = g('placed'), sets = g('ROW_CORRECT_SETS'), pm = g('pieceMap');
    var slots = [], rows = [];
    ROWS.forEach(function (row, r) {
      rows.push({ img: SRC[row.dayKey] });
      row.slots.forEach(function (cid, i) { if (cid !== null) slots.push({ key: 'slot_' + r + '_' + i, r: r, c: i, hint: '' }); });
    });
    return {
      view: 'grid', cols: ['事件 1', '事件 2', '事件 3', '事件 4'], rowHeads: rows, rowHeadLabel: '日期',
      slots: slots,
      cards: g('PIECES').map(function (p) { return { key: p.id, img: SRC[p.id] }; }),
      used: function (k) { for (var s in placed) if (placed[s] === k) return true; return false; },
      filled: function (k) { return placed[k] || null; },
      img: function (k) { return placed[k] ? SRC[placed[k]] : ''; },
      match: function (c, s) { return sets[+s.split('_')[1]].has(c); },
      place: function (c, s) {
        placed[s] = c;
        var zone = document.querySelector('.drop-zone[data-slot-id="' + s + '"]');
        if (zone) { zone.innerHTML = ''; zone.appendChild(g('makePieceEl')(pm[c])); zone.classList.add('correct-zone'); }
        var inPool = document.querySelector('#card-pool [data-piece-id="' + c + '"]'); if (inPool) inPool.remove();
        g('updateProgress')();
        return c;
      },
      reset: function () { $('btn-reset').click(); },
      toDesktop: function () {}
    };
  }

  function adapterMap() { // 5-1 會幕物品
    var P = g('PIECES'), byId = {}; P.forEach(function (p) { byId[p.id] = p; });
    function lockIt(id) {
      var p = byId[id]; g('positions')[id] = { x: p.ansX, y: p.ansY }; g('locked')[id] = true;
      g('applyPosition')(id); $(id).classList.add('locked');
      var h = $('hint-' + id); if (h) h.classList.add('correct');
    }
    return {
      view: 'map', crop: { x: 150, y: 28, w: 990, h: 660 }, svg: $('floorplan'),
      slots: P.map(function (p) { return { key: p.id, x: p.ansX, y: p.ansY, w: p.w, h: p.h, curtain: !!p.isCurtain }; }),
      cards: P.map(function (p) { return { key: p.id, img: p.img, label: p.label, curtain: !!p.isCurtain }; }),
      used: function (k) { return !!g('locked')[k]; },
      filled: function (k) { return g('locked')[k] ? k : null; },
      img: function (k) { return byId[k].img; },
      match: function (c, s) { return c === s; },
      place: function (c, s) { lockIt(s); return s; },
      reset: function () { if (has('closeResult')) g('closeResult')(); g('placeDefault')(false); },
      toDesktop: function () { if (has('applyScale')) g('applyScale')(); }
    };
  }

  var A;
  try {
    if (!has('PIECES')) return;
    if (has('IMGS') && has('st')) A = adapterStd();
    else if (has('pst') && has('getCellPiece')) A = adapterOtHistory();
    else if (has('ROWS') && has('placed')) A = adapterLastWeek();
    else if (has('DEFAULT_STARTS')) A = adapterMap();
    else if (has('positions') && g('PIECES')[0].ansX !== undefined) A = adapterPositional();
    else return;
  } catch (e) { if (window.console) console.warn('手機模式無法啟用', e); return; }

  var h1 = document.querySelector('h1');
  var TITLE = (h1 ? h1.textContent : document.title).trim();
  var cardOf = {}; A.cards.forEach(function (c) { cardOf[c.key] = c; });
  var NC = A.cols ? Math.max(A.cols.length, Math.max.apply(null, A.slots.map(function (s) { return (s.c || 0) + 1; }))) : 0;
  var NR = Math.max.apply(null, A.slots.map(function (s) { return (s.r || 0) + 1; }));
  var HEADCOL = !!A.rowHeads;
  var RATIO = A.ratio || null; // 卡片寬/高；沒給就用第一張圖的實際比例

  // ======================= 樣式 =======================
  var css = document.createElement('style');
  css.textContent = [
    '#dev-pick{position:fixed;inset:0;z-index:3000;background:#1a1a2e;display:flex;align-items:center;justify-content:center;padding:24px;font-family:"Microsoft JhengHei",Arial,sans-serif}',
    '#dev-pick .box{max-width:420px;width:100%;text-align:center}',
    '#dev-pick h2{color:#f0c060;font-size:22px;margin-bottom:6px;line-height:1.4}',
    '#dev-pick p{color:#bbb;font-size:15px;margin-bottom:22px}',
    '#dev-pick button{display:block;width:100%;margin:0 0 14px;padding:20px 16px;font-size:20px;font-weight:bold;border:none;border-radius:14px;color:#fff;box-shadow:0 4px 12px rgba(0,0,0,.45);cursor:pointer;font-family:inherit}',
    '#dev-pick .b-m{background:#e07b00}#dev-pick .b-d{background:#2f5fa8}',
    '#dev-pick small{display:block;color:#888;font-size:13px;margin-top:6px}',
    '#btn-to-m{background:#7a4fb3!important;color:#fff!important}',
    'body.m-mode{padding:0!important;margin:0!important;display:block!important;background:#1a1a2e!important;min-height:100vh}',
    'body.m-mode>*:not(#m-app):not(script):not(style){display:none!important}',
    '#m-app{display:none;font-family:"Microsoft JhengHei",Arial,sans-serif;-webkit-user-select:none;user-select:none}body.m-mode #m-app{display:block}',
    '#m-app *{box-sizing:border-box}',
    '#m-top{position:sticky;top:0;z-index:50;background:#1a1a2e;padding:10px 10px 6px;box-shadow:0 2px 8px rgba(0,0,0,.5)}',
    '#m-top .t{color:#f0c060;font-size:17px;font-weight:bold;text-align:center;margin-bottom:6px}',
    '#m-top .row{display:flex;gap:6px;align-items:center;justify-content:space-between}',
    '#m-top .prog{color:#ddd;font-size:14px;white-space:nowrap}#m-top .prog b{color:#7be08f}',
    '#m-top button{padding:7px 10px;font-size:13px;font-weight:bold;border:none;border-radius:7px;cursor:pointer;font-family:inherit}',
    '#m-shuffle{background:#e07b00;color:#fff}#m-reset{background:#555;color:#eee}#m-to-d{background:#2f5fa8;color:#fff}',
    '#m-grid{display:grid;gap:5px;padding:8px 8px 0}',
    '#m-grid .hd{color:#f0c060;font-size:12px;font-weight:bold;text-align:center;padding:4px 2px;white-space:pre-line;line-height:1.25;display:flex;align-items:flex-end;justify-content:center}',
    '#m-grid .rh{color:#f0c060;font-size:12px;font-weight:bold;display:flex;align-items:center;justify-content:center;text-align:center}',
    '#m-grid .rh img{width:100%;display:block;border-radius:4px}',
    '#m-grid .sec{grid-column:1/-1;margin-top:6px;padding:6px 10px;border-radius:5px;background:linear-gradient(90deg,#7a3a1e,#a05030);color:#ffe8b0;font-size:14px;font-weight:bold;letter-spacing:2px}',
    '#m-grid .cell,#m-map .slot{position:relative;border:2px dashed rgba(255,200,50,.5);border-radius:5px;background:rgba(255,220,80,.05);display:flex;align-items:center;justify-content:center;touch-action:manipulation;cursor:pointer;overflow:hidden}',
    '#m-grid .cell{min-height:36px}',
    '#m-grid .cell span{font-size:10px;color:rgba(255,220,80,.45);text-align:center;white-space:pre-line;line-height:1.2;pointer-events:none}',
    '#m-grid .cell.done,#m-map .slot.done{border:2px solid rgba(60,220,80,.9);background:none}',
    '#m-grid .cell img{width:100%;height:100%;object-fit:contain;display:block;border-radius:3px;pointer-events:none}',
    'body.m-sel #m-grid .cell:not(.done),body.m-sel #m-map .slot:not(.done){border-color:rgba(255,215,90,.95);background:rgba(255,220,80,.14)}',
    '#m-grid .cell.bad,#m-map .slot.bad{animation:mShake .4s;border-color:#ff5a5a!important;background:rgba(255,80,80,.25)!important}',
    '#m-grid .cell.pop,#m-map .slot.pop{animation:mPop .35s}',
    '#m-map{position:relative;margin:8px;border-radius:8px;overflow:hidden;background:#f6f1df}',
    '#m-map svg{position:absolute;left:0;top:0;width:100%;height:100%}',
    '#m-map .slot{position:absolute;border-width:2px;background:rgba(255,200,50,.18);border-color:rgba(200,140,0,.85)}',
    '#m-map .slot img{width:100%;height:100%;object-fit:contain;pointer-events:none}',
    '#m-map .slot.curtain.done{background:#c0392b}',
    '#m-map .hit{position:absolute;inset:0;z-index:5}',
    '#m-maptip{color:#bbb;font-size:12px;text-align:center;margin:2px 8px 0}',
    '#m-tray{position:fixed;left:0;right:0;bottom:0;z-index:60;background:rgba(18,18,40,.97);border-top:2px solid rgba(240,192,96,.5);padding:6px 0 calc(8px + env(safe-area-inset-bottom))}',
    '#m-tray .tip{color:#ccc;font-size:13px;text-align:center;margin-bottom:6px}',
    '#m-cards{display:flex;gap:10px;overflow-x:auto;padding:6px 12px 4px;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch}',
    '#m-cards .mc{position:relative;flex:0 0 auto;width:var(--cw);height:var(--ch);border-radius:5px;box-shadow:2px 3px 8px rgba(0,0,0,.5);scroll-snap-align:start;transition:transform .15s,box-shadow .15s;touch-action:manipulation;cursor:pointer;background:#2a2a4a;overflow:hidden}',
    '#m-cards .mc img{width:100%;height:100%;object-fit:contain;display:block;pointer-events:none}',
    '#m-cards .mc.lbl{background:#f6f1df}#m-cards .mc.lbl img{height:calc(100% - 22px)}',
    '#m-cards .mc .lb{position:absolute;left:0;right:0;bottom:0;height:22px;line-height:22px;text-align:center;font-size:13px;font-weight:bold;color:#fff;background:rgba(0,0,0,.6)}',
    '#m-cards .mc .curt{width:22%;height:calc(100% - 30px);margin:4px auto;background:#c0392b;border-radius:3px}',
    '#m-cards .mc.on{transform:translateY(-6px);box-shadow:0 0 0 3px #ffd75a,0 8px 18px rgba(0,0,0,.6)}',
    '#m-cards .mc.bad{animation:mShake .4s}',
    '#m-space{height:calc(var(--ch) + 70px)}',
    '#m-toast{position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);background:rgba(0,0,0,.82);color:#fff;font-size:16px;padding:12px 20px;border-radius:10px;z-index:700;pointer-events:none;opacity:0;transition:opacity .2s;white-space:nowrap}',
    '#m-toast.show{opacity:1}',
    '#m-zoom{position:fixed;inset:0;z-index:800;background:rgba(0,0,0,.75);display:none;align-items:center;justify-content:center;padding:20px}',
    '#m-zoom.show{display:flex}#m-zoom img{max-width:min(90vw,520px);max-height:70vh;border-radius:8px;background:#fff;box-shadow:0 8px 30px rgba(0,0,0,.6)}',
    '#m-done-box{position:fixed;inset:0;z-index:900;background:rgba(0,0,0,.6);display:none;align-items:center;justify-content:center;padding:24px}',
    '#m-done-box.show{display:flex}',
    '#m-done-box .in{background:#fff;border-radius:16px;padding:26px 24px;text-align:center;max-width:320px;width:100%}',
    '#m-done-box h3{font-size:24px;color:#1a5c30;margin:0 0 6px}#m-done-box p{color:#555;font-size:15px;margin:0 0 18px}',
    '#m-done-box button{display:block;width:100%;padding:12px;margin-top:10px;font-size:16px;font-weight:bold;border:none;border-radius:10px;cursor:pointer;font-family:inherit}',
    '#m-again{background:#1a8a3c;color:#fff}#m-close{background:#ddd;color:#333}',
    '@keyframes mShake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}',
    '@keyframes mPop{0%{transform:scale(.85)}60%{transform:scale(1.06)}100%{transform:scale(1)}}'
  ].join('\n');
  document.head.appendChild(css);

  // ======================= 畫面骨架 =======================
  var app = document.createElement('div');
  app.id = 'm-app';
  app.innerHTML =
    '<div id="m-top"><div class="t"></div><div class="row">' +
    '<span class="prog">完成 <b id="m-done">0</b>/' + A.slots.length + '</span>' +
    '<span><button id="m-shuffle">洗牌</button> <button id="m-reset">重置</button> <button id="m-to-d">💻 電腦版</button></span>' +
    '</div></div><div id="m-view"></div><div id="m-space"></div>' +
    '<div id="m-tray"><div class="tip" id="m-tip"></div><div id="m-cards"></div></div>' +
    '<div id="m-toast"></div><div id="m-zoom"><img alt=""></div>' +
    '<div id="m-done-box"><div class="in"><h3>🎉 全部正確！</h3><p>太棒了，全部都放對了！</p>' +
    '<button id="m-again">再玩一次</button><button id="m-close">看看完成的樣子</button></div></div>';
  document.body.appendChild(app);
  app.querySelector('.t').textContent = TITLE;

  var bar = document.querySelector('.btn-bar,.btn-row');
  if (bar) {
    var b = document.createElement('button');
    b.id = 'btn-to-m'; b.type = 'button'; b.textContent = '📱 手機版';
    b.addEventListener('click', function () { setMode('m'); });
    bar.appendChild(b);
  }

  var view = $('m-view'), cards = $('m-cards');
  var tray = [], sel = null, built = false;

  function shuffled(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function toast(msg) { var t = $('m-toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 1100); }
  function flash(el) { if (!el) return; el.classList.remove('bad'); void el.offsetWidth; el.classList.add('bad'); setTimeout(function () { el.classList.remove('bad'); }, 450); }
  function zoom(src) { if (!src) return; $('m-zoom').firstChild.src = src; $('m-zoom').classList.add('show'); }
  function cellEl(k) { return document.querySelector('[data-mslot="' + k + '"]'); }

  function sizeCards() {
    var ratio = RATIO;
    if (!ratio) { // 用第一張圖的實際比例
      var im = new Image(); im.src = A.cards[0].img || '';
      ratio = (im.naturalWidth && im.naturalHeight) ? im.naturalWidth + '/' + im.naturalHeight : '2/1';
    }
    var a = ratio.split('/'), r = (+a[1]) / (+a[0]);
    var w = Math.min(window.innerWidth * 0.44, 190);
    if (A.view === 'map') { w = Math.min(window.innerWidth * 0.34, 150); r = 0.75; }
    app.style.setProperty('--cw', w + 'px');
    app.style.setProperty('--ch', Math.round(w * r) + 'px');
    return ratio;
  }

  // ---------- 表格版 ----------
  function buildGrid(ratio) {
    var grid = document.createElement('div'); grid.id = 'm-grid';
    grid.style.gridTemplateColumns = (HEADCOL ? 'minmax(0,.8fr) ' : '') + 'repeat(' + NC + ',minmax(0,1fr))';
    if (HEADCOL) { var h0 = document.createElement('div'); h0.className = 'hd'; h0.textContent = A.rowHeadLabel || ''; grid.appendChild(h0); }
    for (var c = 0; c < NC; c++) { var hd = document.createElement('div'); hd.className = 'hd'; hd.textContent = (A.cols && A.cols[c]) || ''; grid.appendChild(hd); }
    var at = {}, rowY = {};
    A.slots.forEach(function (s) { at[s.r + ',' + s.c] = s; if (s.y !== undefined) rowY[s.r] = Math.min(rowY[s.r] === undefined ? 1e9 : rowY[s.r], s.y); });
    var secs = (A.sections || []).map(function (s) { return { y: s.y, text: s.text }; });
    for (var r = 0; r < NR; r++) {
      secs.forEach(function (s) {
        if (s.used || rowY[r] === undefined || s.y > rowY[r]) return;
        s.used = true; var sd = document.createElement('div'); sd.className = 'sec'; sd.textContent = s.text; grid.appendChild(sd);
      });
      if (HEADCOL) {
        var rh = document.createElement('div'), info = A.rowHeads[r] || {};
        rh.className = 'rh';
        if (info.img) { var im = document.createElement('img'); im.src = info.img; rh.appendChild(im); } else rh.textContent = info.text || '';
        grid.appendChild(rh);
      }
      for (var c2 = 0; c2 < NC; c2++) {
        var s = at[r + ',' + c2], cell = document.createElement('div');
        if (s) {
          cell.className = 'cell'; cell.setAttribute('data-mslot', s.key);
          cell.style.aspectRatio = ratio;
          cell.addEventListener('click', onSlot.bind(null, s.key));
        }
        grid.appendChild(cell);
      }
    }
    view.appendChild(grid);
  }

  // ---------- 平面圖版（會幕） ----------
  function buildMap() {
    var C = A.crop, box = document.createElement('div');
    box.id = 'm-map'; box.style.aspectRatio = C.w + '/' + C.h;
    if (A.svg) {
      var sv = A.svg.cloneNode(true); sv.removeAttribute('id');
      sv.setAttribute('viewBox', C.x + ' ' + C.y + ' ' + C.w + ' ' + C.h);
      sv.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      sv.removeAttribute('width'); sv.removeAttribute('height');
      box.appendChild(sv);
    }
    A.slots.forEach(function (s) {
      var d = document.createElement('div');
      d.className = 'slot' + (s.curtain ? ' curtain' : ''); d.setAttribute('data-mslot', s.key);
      d.style.left = ((s.x - C.x) / C.w * 100) + '%'; d.style.top = ((s.y - C.y) / C.h * 100) + '%';
      d.style.width = (s.w / C.w * 100) + '%'; d.style.height = (s.h / C.h * 100) + '%';
      box.appendChild(d);
    });
    // 點的位置找最近的格子（小格子、細長的幔子也點得到）
    var hit = document.createElement('div'); hit.className = 'hit';
    hit.addEventListener('click', function (e) {
      var r = box.getBoundingClientRect(), x = C.x + (e.clientX - r.left) / r.width * C.w, y = C.y + (e.clientY - r.top) / r.height * C.h;
      var best = null, bd = 1e9;
      A.slots.forEach(function (s) {
        var dx = Math.max(s.x - x, 0, x - (s.x + s.w)), dy = Math.max(s.y - y, 0, y - (s.y + s.h)), d = Math.sqrt(dx * dx + dy * dy);
        if (d === 0) d = -1 / (s.w * s.h); // 同時在好幾個方框裡時，選比較小的那個
        if (d < bd) { bd = d; best = s; }
      });
      if (best && bd < 45) onSlot(best.key); else if (sel !== null) toast('點圖上的方框');
    });
    box.appendChild(hit);
    view.appendChild(box);
    var tip = document.createElement('div'); tip.id = 'm-maptip'; tip.textContent = '提示：方框比較小，點在附近也可以';
    view.appendChild(tip);
  }

  function build() {
    var ratio = sizeCards();
    view.innerHTML = '';
    if (A.view === 'map') buildMap(); else buildGrid(ratio);
    built = true;
  }

  function render() {
    if (!built) build();
    var done = 0;
    A.slots.forEach(function (s) {
      var el = cellEl(s.key), f = A.filled(s.key);
      if (f !== null && f !== undefined) {
        done++;
        if (!el.classList.contains('done')) {
          el.classList.add('done'); el.innerHTML = '';
          if (cardOf[f] && cardOf[f].curtain) return;
          var im = document.createElement('img'); im.alt = ''; im.src = A.img(s.key); el.appendChild(im);
        }
      } else if (el.classList.contains('done') || !el.firstChild) {
        el.classList.remove('done'); el.innerHTML = '';
        if (A.view !== 'map') { var sp = document.createElement('span'); sp.textContent = s.hint || ''; el.appendChild(sp); }
      }
    });
    tray = tray.filter(function (k) { return !A.used(k); });
    A.cards.forEach(function (c) { if (!A.used(c.key) && tray.indexOf(c.key) < 0) tray.push(c.key); });
    if (sel !== null && tray.indexOf(sel) < 0) sel = null;
    cards.innerHTML = '';
    tray.forEach(function (k) {
      var c = cardOf[k], d = document.createElement('div');
      d.className = 'mc' + (c.label ? ' lbl' : ''); d.setAttribute('data-mcard', k);
      if (c.curtain) { var cu = document.createElement('div'); cu.className = 'curt'; d.appendChild(cu); }
      else { var im = document.createElement('img'); im.alt = ''; im.src = c.img; d.appendChild(im); }
      if (c.label) { var lb = document.createElement('div'); lb.className = 'lb'; lb.textContent = c.label; d.appendChild(lb); }
      d.addEventListener('click', function () { sel = (sel === k) ? null : k; mark(); });
      cards.appendChild(d);
    });
    $('m-done').textContent = done;
    mark();
    return done;
  }

  function mark() {
    document.body.classList.toggle('m-sel', sel !== null);
    Array.prototype.forEach.call(cards.children, function (d) { d.classList.toggle('on', d.getAttribute('data-mcard') === String(sel)); });
    var left = tray.length, where = A.view === 'map' ? '圖上它該放的位置' : '上面它該去的格子';
    $('m-tip').textContent = left === 0 ? '全部完成！🎉'
      : (sel === null ? '① 點一張卡片（左右滑看更多，剩 ' + left + ' 張）' : '② 再點' + where);
  }

  function onSlot(k) {
    var f = A.filled(k);
    if (f !== null && f !== undefined) { zoom(A.img(k)); return; }
    if (sel === null) { toast('先點下面的一張卡片'); return; }
    if (A.match(sel, k)) {
      var keep = cards.scrollLeft, used = A.place(sel, k);
      // 同圖不同張：把兩張在抽屜的位置對調，讓「點的那張」消失
      if (used !== sel) { var iu = tray.indexOf(used), is = tray.indexOf(sel); if (iu >= 0 && is >= 0) { tray[iu] = sel; tray[is] = used; } }
      sel = null;
      var done = render();
      cards.scrollLeft = keep;
      var el = cellEl(k); if (el) el.classList.add('pop');
      if (done === A.slots.length) setTimeout(function () { $('m-done-box').classList.add('show'); }, 450);
    } else {
      flash(cellEl(k));
      flash(cards.querySelector('[data-mcard="' + sel + '"]'));
      toast('不是這格，再想想');
    }
  }

  $('m-zoom').addEventListener('click', function () { this.classList.remove('show'); });
  $('m-shuffle').addEventListener('click', function () { tray = shuffled(tray); sel = null; render(); cards.scrollLeft = 0; });
  function doReset() {
    A.reset(); tray = shuffled(A.cards.map(function (c) { return c.key; })); sel = null; render(); window.scrollTo(0, 0); cards.scrollLeft = 0;
  }
  $('m-reset').addEventListener('click', doReset);
  $('m-again').addEventListener('click', function () { $('m-done-box').classList.remove('show'); doReset(); });
  $('m-close').addEventListener('click', function () { $('m-done-box').classList.remove('show'); });
  $('m-to-d').addEventListener('click', function () { setMode('d'); });

  function setMode(m) {
    try { localStorage.setItem(KEY, m); } catch (e) {}
    var pk = $('dev-pick'); if (pk) pk.remove();
    if (m === 'm') {
      document.body.classList.add('m-mode');
      if (!tray.length) tray = shuffled(A.cards.map(function (c) { return c.key; }));
      render(); window.scrollTo(0, 0);
    } else {
      document.body.classList.remove('m-mode', 'm-sel');
      A.toDesktop();
    }
  }
  window.__setPuzzleMode = setMode;
  window.__puzzleAdapter = A; // 測試用

  // ======================= 一進來先選 =======================
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  if (saved === 'm' || saved === 'd') { setMode(saved); return; }
  var small = Math.min(window.innerWidth, window.innerHeight) < 600;
  var pick = document.createElement('div');
  pick.id = 'dev-pick';
  pick.innerHTML = '<div class="box"><h2></h2><p>你用什麼裝置玩？</p>' +
    '<button type="button" class="b-m">📱 我用手機' + (small ? '（建議）' : '') + '</button>' +
    '<button type="button" class="b-d">💻 我用平板、電腦' + (!small ? '（建議）' : '') + '</button>' +
    '<small>之後可以隨時切換</small></div>';
  pick.querySelector('h2').textContent = TITLE;
  pick.querySelector('.b-m').addEventListener('click', function () { setMode('m'); });
  pick.querySelector('.b-d').addEventListener('click', function () { setMode('d'); });
  document.body.appendChild(pick);
})();
