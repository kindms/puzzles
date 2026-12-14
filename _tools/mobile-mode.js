/* 手機模式（基督生平拼圖共用）
 * 由 _tools/add_mobile.py 內嵌到各拼圖頁面，不要直接改頁面裡的副本。
 * 需要頁面原本就有：PIECES、IMGS、CW、CH、st、COL_LABELS、check()、reset()、scaleBoard()
 * 玩法：一進去選「手機」或「平板、電腦」；手機版改成「點卡片 → 點格子」。
 */
(function () {
  if (typeof PIECES === 'undefined' || typeof IMGS === 'undefined') return;
  var KEY = 'christlifePuzzleDevice';
  var h1 = document.querySelector('h1');
  var TITLE = h1 ? h1.textContent : document.title;
  var LABELS = (typeof COL_LABELS !== 'undefined') ? COL_LABELS : [];
  var NC = Math.max.apply(null, PIECES.map(function (p) { return p.c; })) + 1;
  var NR = Math.max.apply(null, PIECES.map(function (p) { return p.r; })) + 1;
  var RATIO = (CH / CW).toFixed(4);

  // ---------- 樣式 ----------
  var css = document.createElement('style');
  css.textContent = [
    '#dev-pick{position:fixed;inset:0;z-index:3000;background:#1a1a2e;display:flex;align-items:center;justify-content:center;padding:24px}',
    '#dev-pick .box{max-width:420px;width:100%;text-align:center}',
    '#dev-pick h2{color:#f0c060;font-size:22px;margin-bottom:6px;line-height:1.4}',
    '#dev-pick p{color:#bbb;font-size:15px;margin-bottom:22px}',
    '#dev-pick button{display:block;width:100%;margin:0 0 14px;padding:20px 16px;font-size:20px;border-radius:14px;color:#fff;box-shadow:0 4px 12px rgba(0,0,0,.45)}',
    '#dev-pick .b-m{background:#e07b00}#dev-pick .b-d{background:#2f5fa8}',
    '#dev-pick small{display:block;color:#888;font-size:13px;margin-top:6px}',
    '#btn-to-m{background:#7a4fb3;color:#fff}',
    'body.m-mode{padding:0;display:block}',
    'body.m-mode>h1,body.m-mode>.btn-bar,body.m-mode #scale-container{display:none!important}',
    '#m-app{display:none}body.m-mode #m-app{display:block}',
    '#m-top{position:sticky;top:0;z-index:50;background:#1a1a2e;padding:10px 10px 6px;box-shadow:0 2px 8px rgba(0,0,0,.5)}',
    '#m-top .t{color:#f0c060;font-size:17px;font-weight:bold;text-align:center;margin-bottom:6px}',
    '#m-top .row{display:flex;gap:6px;align-items:center;justify-content:space-between}',
    '#m-top .prog{color:#ddd;font-size:14px;white-space:nowrap}',
    '#m-top .prog b{color:#7be08f}',
    '#m-top button{padding:7px 10px;font-size:13px;border-radius:7px}',
    '#m-shuffle{background:#e07b00;color:#fff}#m-reset{background:#555;color:#eee}#m-to-d{background:#2f5fa8;color:#fff}',
    '#m-grid{display:grid;grid-template-columns:repeat(' + NC + ',minmax(0,1fr));gap:5px;padding:8px 8px 0}',
    '#m-grid .hd{color:#f0c060;font-size:12px;font-weight:bold;text-align:center;padding:4px 2px;white-space:pre-line;line-height:1.25;display:flex;align-items:flex-end;justify-content:center}',
    '#m-grid .cell{position:relative;aspect-ratio:' + CW + '/' + CH + ';border:2px dashed rgba(255,200,50,.5);border-radius:5px;background:rgba(255,220,80,.05);display:flex;align-items:center;justify-content:center;touch-action:manipulation}',
    '#m-grid .cell span{font-size:10px;color:rgba(255,220,80,.45);text-align:center;white-space:pre-line;line-height:1.2;pointer-events:none}',
    '#m-grid .cell.done{border:2px solid rgba(60,220,80,.9);background:none}',
    '#m-grid .cell img{width:100%;height:100%;display:block;border-radius:3px;pointer-events:none}',
    'body.m-sel #m-grid .cell:not(.done){border-color:rgba(255,215,90,.95);background:rgba(255,220,80,.12)}',
    '#m-grid .cell.bad{animation:mShake .4s;border-color:#ff5a5a!important;background:rgba(255,80,80,.2)!important}',
    '#m-grid .cell.pop{animation:mPop .35s}',
    '#m-tray{position:fixed;left:0;right:0;bottom:0;z-index:60;background:rgba(18,18,40,.97);border-top:2px solid rgba(240,192,96,.5);padding:6px 0 calc(8px + env(safe-area-inset-bottom))}',
    '#m-tray .tip{color:#ccc;font-size:13px;text-align:center;margin-bottom:6px}',
    '#m-cards{display:flex;gap:10px;overflow-x:auto;padding:6px 12px 4px;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch}',
    '#m-cards .mc{flex:0 0 auto;width:min(44vw,190px);aspect-ratio:' + CW + '/' + CH + ';border-radius:5px;box-shadow:2px 3px 8px rgba(0,0,0,.5);scroll-snap-align:start;transition:transform .15s,box-shadow .15s;touch-action:manipulation}',
    '#m-cards .mc img{width:100%;height:100%;display:block;border-radius:5px;pointer-events:none}',
    '#m-cards .mc.on{transform:translateY(-6px);box-shadow:0 0 0 3px #ffd75a,0 8px 18px rgba(0,0,0,.6)}',
    '#m-cards .mc.bad{animation:mShake .4s}',
    '#m-space{height:calc(min(44vw,190px)*' + RATIO + ' + 70px)}',
    '#m-toast{position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);background:rgba(0,0,0,.82);color:#fff;font-size:16px;padding:12px 20px;border-radius:10px;z-index:700;pointer-events:none;opacity:0;transition:opacity .2s}',
    '#m-toast.show{opacity:1}',
    '#m-zoom{position:fixed;inset:0;z-index:800;background:rgba(0,0,0,.75);display:none;align-items:center;justify-content:center;padding:20px}',
    '#m-zoom.show{display:flex}#m-zoom img{width:min(90vw,520px);border-radius:8px;box-shadow:0 8px 30px rgba(0,0,0,.6)}',
    '@keyframes mShake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}',
    '@keyframes mPop{0%{transform:scale(.85)}60%{transform:scale(1.06)}100%{transform:scale(1)}}'
  ].join('\n');
  document.head.appendChild(css);

  // ---------- 畫面 ----------
  var app = document.createElement('div');
  app.id = 'm-app';
  app.innerHTML =
    '<div id="m-top"><div class="t"></div><div class="row">' +
    '<span class="prog">完成 <b id="m-done">0</b>/' + PIECES.length + '</span>' +
    '<span><button id="m-shuffle">洗牌</button> <button id="m-reset">重置</button> <button id="m-to-d">💻 電腦版</button></span>' +
    '</div></div><div id="m-grid"></div><div id="m-space"></div>' +
    '<div id="m-tray"><div class="tip" id="m-tip"></div><div id="m-cards"></div></div>' +
    '<div id="m-toast"></div><div id="m-zoom"><img alt=""></div>';
  document.body.appendChild(app);
  app.querySelector('.t').textContent = TITLE;

  var bar = document.querySelector('.btn-bar');
  if (bar) {
    var b = document.createElement('button');
    b.id = 'btn-to-m'; b.textContent = '📱 手機版';
    b.addEventListener('click', function () { setMode('m'); });
    bar.appendChild(b);
  }

  var grid = document.getElementById('m-grid');
  var cards = document.getElementById('m-cards');
  var tray = [];      // 還在抽屜裡的卡片（piece id），順序就是顯示順序
  var sel = null;     // 目前選中的 piece id
  var built = false;

  function byId(id) { for (var i = 0; i < PIECES.length; i++) if (PIECES[i].id === id) return PIECES[i]; }
  function shuffled(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function locked(p) { return st[p.id] && st[p.id].locked; }

  function toast(msg) {
    var t = document.getElementById('m-toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 1100);
  }

  // 放進格子：跟電腦版共用 st，切換版面進度不會不見
  function placeAt(p) {
    var el = document.getElementById('pc' + p.id);
    if (typeof lock === 'function') { lock(p, el); return; }
    st[p.id].x = p.ax; st[p.id].y = p.ay; st[p.id].locked = true;
    if (el) { el.style.left = p.ax + 'px'; el.style.top = p.ay + 'px'; el.classList.add('locked'); }
  }

  function buildGrid() {
    grid.innerHTML = '';
    for (var c = 0; c < NC; c++) {
      var hd = document.createElement('div');
      hd.className = 'hd'; hd.textContent = LABELS[c] || '';
      grid.appendChild(hd);
    }
    var at = {};
    PIECES.forEach(function (p) { at[p.r + ',' + p.c] = p; });
    for (var r = 0; r < NR; r++) for (var c2 = 0; c2 < NC; c2++) {
      var p = at[r + ',' + c2];
      var cell = document.createElement('div');
      if (p) {
        cell.className = 'cell'; cell.id = 'mc-cell' + p.id;
        cell.addEventListener('click', onCell.bind(null, p));
      }
      grid.appendChild(cell);
    }
    built = true;
  }

  function render() {
    if (!built) buildGrid();
    var done = 0;
    PIECES.forEach(function (p) {
      var cell = document.getElementById('mc-cell' + p.id);
      if (locked(p)) {
        done++;
        if (!cell.classList.contains('done')) {
          cell.className = 'cell done';
          cell.innerHTML = '<img alt="">';
          cell.firstChild.src = IMGS[p.n];
        }
      } else if (cell.classList.contains('done') || !cell.firstChild) {
        cell.className = 'cell';
        cell.innerHTML = '<span></span>';
        cell.firstChild.textContent = LABELS[p.c] || '';
      }
    });
    tray = tray.filter(function (id) { return !locked(byId(id)); });
    PIECES.forEach(function (p) { if (!locked(p) && tray.indexOf(p.id) < 0) tray.push(p.id); });
    if (sel !== null && tray.indexOf(sel) < 0) sel = null;
    cards.innerHTML = '';
    tray.forEach(function (id) {
      var d = document.createElement('div');
      d.className = 'mc'; d.id = 'mc-card' + id;
      d.innerHTML = '<img alt="">';
      d.firstChild.src = IMGS[byId(id).n];
      d.addEventListener('click', function () { sel = (sel === id) ? null : id; mark(); });
      cards.appendChild(d);
    });
    document.getElementById('m-done').textContent = done;
    mark();
  }

  function mark() {
    document.body.classList.toggle('m-sel', sel !== null);
    Array.prototype.forEach.call(cards.children, function (d) { d.classList.toggle('on', d.id === 'mc-card' + sel); });
    var left = tray.length;
    document.getElementById('m-tip').textContent = left === 0 ? '全部完成！🎉'
      : (sel === null ? '① 點一張卡片（左右滑看更多，剩 ' + left + ' 張）' : '② 再點上面它該去的格子');
  }

  function zoom(p) {
    var z = document.getElementById('m-zoom');
    z.firstChild.src = IMGS[p.n]; z.classList.add('show');
  }
  function flash(el) {
    if (!el) return;
    el.classList.remove('bad'); void el.offsetWidth; el.classList.add('bad');
    setTimeout(function () { el.classList.remove('bad'); }, 450);
  }

  function onCell(p) {
    if (locked(p)) { zoom(p); return; }
    if (sel === null) { toast('先點下面的一張卡片'); return; }
    var q = byId(sel);
    // 內容一樣的卡片（同一張圖）放哪一格都算對
    if (q.id === p.id || IMGS[q.n] === IMGS[p.n]) {
      var keep = cards.scrollLeft;
      placeAt(p);
      // 拿掉點的那張；若是同圖的另一張，p 被鎖住後 render 會把 q 留在抽屜
      var idx = tray.indexOf(q.id);
      tray = tray.filter(function (id) { return id !== q.id && id !== p.id; });
      if (q.id !== p.id) tray.splice(Math.min(idx, tray.length), 0, q.id);
      sel = null;
      render();
      cards.scrollLeft = keep;
      document.getElementById('mc-cell' + p.id).classList.add('pop');
      if (PIECES.every(locked)) setTimeout(function () { if (typeof check === 'function') check(); }, 450);
    } else {
      flash(document.getElementById('mc-cell' + p.id));
      flash(document.getElementById('mc-card' + q.id));
      toast('不是這格，再想想');
    }
  }

  document.getElementById('m-shuffle').addEventListener('click', function () { tray = shuffled(tray); sel = null; render(); cards.scrollLeft = 0; });
  document.getElementById('m-reset').addEventListener('click', function () {
    if (typeof reset === 'function') reset();
    tray = shuffled(PIECES.map(function (p) { return p.id; })); sel = null; render(); window.scrollTo(0, 0);
  });
  document.getElementById('m-zoom').addEventListener('click', function () { this.classList.remove('show'); });
  document.getElementById('m-to-d').addEventListener('click', function () { setMode('d'); });

  function setMode(m) {
    try { localStorage.setItem(KEY, m); } catch (e) {}
    var pk = document.getElementById('dev-pick'); if (pk) pk.remove();
    if (m === 'm') {
      document.body.classList.add('m-mode');
      if (!tray.length) tray = shuffled(PIECES.map(function (p) { return p.id; }));
      render(); window.scrollTo(0, 0);
    } else {
      document.body.classList.remove('m-mode', 'm-sel');
      if (typeof scaleBoard === 'function') scaleBoard();
    }
  }
  window.__setPuzzleMode = setMode;

  // ---------- 一進來先選 ----------
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  if (saved === 'm' || saved === 'd') { setMode(saved); return; }
  var small = Math.min(window.innerWidth, window.innerHeight) < 600;
  var pick = document.createElement('div');
  pick.id = 'dev-pick';
  pick.innerHTML = '<div class="box"><h2></h2><p>你用什麼裝置玩？</p>' +
    '<button class="b-m">📱 我用手機' + (small ? '（建議）' : '') + '</button>' +
    '<button class="b-d">💻 我用平板、電腦' + (!small ? '（建議）' : '') + '</button>' +
    '<small>之後可以隨時切換</small></div>';
  pick.querySelector('h2').textContent = TITLE;
  pick.querySelector('.b-m').addEventListener('click', function () { setMode('m'); });
  pick.querySelector('.b-d').addEventListener('click', function () { setMode('d'); });
  document.body.appendChild(pick);
})();
