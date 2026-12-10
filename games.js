/* ألعاب تهدّي: تنفس، بالونات، ذاكرة، تلوين — كلها أوفلاين ومن غير مكتبات */
(function () {
  var css = document.createElement('style');
  css.textContent =
    '#fad-games-btn{' + 'flex:0 0 auto;width:36px;height:36px;border-radius:999px;border:1px solid #eae9ea;background:#f4efec;color:#251f21;font-size:15px;line-height:1;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0' + '}' +
    '#fad-games{position:fixed;inset:0;z-index:80;background:#fbf8f2;display:none;flex-direction:column;font-family:inherit}' +
    '#fad-games.on{display:flex}' +
    '#fad-games header{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid #e8e2d6}' +
    '#fad-games header b{font-size:16px;color:#2f6b5f}' +
    '#fad-games header button{border:none;background:#eee7da;border-radius:10px;padding:8px 12px;font-size:14px}' +
    '#fad-games .body{flex:1;overflow:auto;padding:16px;display:flex;flex-direction:column;align-items:center;gap:12px}' +
    '#fad-games .pick{display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%;max-width:420px}' +
    '#fad-games .pick button{padding:16px 10px;border-radius:14px;border:1px solid #e0d8c8;background:#fff;font-size:15px;color:#333}' +
    '.fad-breath{width:180px;height:180px;border-radius:50%;background:radial-gradient(circle,#bfe3d6,#7fb8a6);display:flex;align-items:center;justify-content:center;color:#123;font-size:16px;transition:transform 4s ease-in-out}' +
    '.fad-balloon{position:absolute;width:52px;height:62px;border-radius:50% 50% 46% 46%;cursor:pointer;transition:transform .15s}' +
    '.fad-balloon.pop{transform:scale(1.4);opacity:0}' +
    '.fad-card{width:64px;height:64px;border-radius:12px;background:#fff;border:1px solid #e0d8c8;display:flex;align-items:center;justify-content:center;font-size:26px;color:#2f6b5f}' +
    '.fad-card.done{background:#eaf5f0}';
  document.head.appendChild(css);

  var overlay, body, cur = null, timers = [];

  function clearTimers() { timers.forEach(function (t) { clearTimeout(t); clearInterval(t); }); timers = []; }
  function setBody(html) { body.innerHTML = html; }

  function picker() {
    cur = null; clearTimers();
    setBody('<div class="pick">' +
      '<button data-g="breath">تنفس هادي</button>' +
      '<button data-g="balloon">فقاعات تتفرقع</button>' +
      '<button data-g="memory">لعبة ذاكرة</button>' +
      '<button data-g="color">تلوين</button></div>' +
      '<p style="font-size:13px;color:#777;text-align:center;max-width:340px">مفيش وقت ومفيش خسارة. اقفل لما تحب، والمحادثة زي ما هي.</p>');
    body.querySelectorAll('[data-g]').forEach(function (b) {
      b.onclick = function () { start(b.getAttribute('data-g')); };
    });
  }

  /* ---------- تنفس ٤-٤-٦ ---------- */
  function breath() {
    cur = 'breath'; clearTimers();
    setBody('<div class="fad-breath" id="fad-circle">شهيق</div>' +
      '<p id="fad-cycles" style="color:#666;font-size:14px">دورات: ٠</p>');
    var circle = body.querySelector('#fad-circle'), cyc = body.querySelector('#fad-cycles');
    var n = 0, phase = 0;
    var seq = [['شهيق', 4000, 1.35], ['احبس', 4000, 1.35], ['زفير', 6000, 0.85]];
    function step() {
      var s = seq[phase % 3];
      circle.textContent = s[0];
      circle.style.transitionDuration = (s[1] / 1000) + 's';
      circle.style.transform = 'scale(' + s[2] + ')';
      if (phase % 3 === 2) { n++; cyc.textContent = 'دورات: ' + n; }
      phase++;
      timers.push(setTimeout(step, s[1]));
    }
    step();
  }

  /* ---------- بالونات ---------- */
  function balloons() {
    cur = 'balloon'; clearTimers();
    setBody('<div id="fad-field" style="position:relative;width:100%;max-width:420px;height:60vh;overflow:hidden;background:#f4f9f7;border-radius:16px"></div>' +
      '<p id="fad-pops" style="color:#666;font-size:14px">فرقعت: ٠</p>');
    var field = body.querySelector('#fad-field'), pops = body.querySelector('#fad-pops'), count = 0;
    var colors = ['#e8a3a3', '#a3c9e8', '#c3a3e8', '#a3e8c0', '#e8d5a3'];
    function spawn() {
      var b = document.createElement('div');
      b.className = 'fad-balloon';
      b.style.background = colors[Math.floor(Math.random() * colors.length)];
      b.style.left = (8 + Math.random() * 78) + '%';
      b.style.bottom = '-70px';
      b.style.transition = 'transform 6s linear';
      b.onclick = function () {
        b.classList.add('pop');
        count++; pops.textContent = 'فرقعت: ' + count;
        setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 200);
      };
      field.appendChild(b);
      requestAnimationFrame(function () { b.style.transform = 'translateY(-' + (field.clientHeight + 80) + 'px)'; });
      timers.push(setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 6200));
    }
    timers.push(setInterval(spawn, 900));
    spawn(); spawn();
  }

  /* ---------- ذاكرة ٤×٤ ---------- */
  function memory() {
    cur = 'memory'; clearTimers();
    var syms = ['●', '▲', '■', '★', '◆', '✚', '❖', '✿'];
    var deck = syms.concat(syms).sort(function () { return Math.random() - 0.5; });
    var open = [], moves = 0, done = 0;
    setBody('<div id="fad-grid" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;width:100%;max-width:340px"></div>' +
      '<p id="fad-moves" style="color:#666;font-size:14px">حركات: ٠</p>');
    var grid = body.querySelector('#fad-grid'), mv = body.querySelector('#fad-moves');
    deck.forEach(function (sym) {
      var c = document.createElement('button');
      c.className = 'fad-card'; c.type = 'button'; c.textContent = ''; c.dataset.sym = sym;
      c.onclick = function () {
        if (c.textContent || open.length === 2) return;
        c.textContent = sym; open.push(c);
        if (open.length === 2) {
          moves++; mv.textContent = 'حركات: ' + moves;
          if (open[0].dataset.sym === open[1].dataset.sym) {
            open.forEach(function (x) { x.classList.add('done'); x.disabled = true; });
            open = []; done++;
            if (done === 8) mv.textContent = 'خلصت في ' + moves + ' حركة. براحتك تكمل أو تقفل.';
          } else {
            var pair = open.slice(); open = [];
            timers.push(setTimeout(function () {
              pair.forEach(function (x) { x.textContent = ''; });
            }, 700));
          }
        }
      };
      grid.appendChild(c);
    });
  }

  /* ---------- تلوين ---------- */
  function coloring() {
    cur = 'color'; clearTimers();
    var palette = ['#e8a3a3', '#a3c9e8', '#c3a3e8', '#a3e8c0', '#e8d5a3', '#ffffff'];
    setBody('<svg id="fad-art" viewBox="0 0 200 200" width="280" height="280" style="background:#fff;border-radius:16px;border:1px solid #e8e2d6">' +
      '<circle cx="100" cy="100" r="90" fill="#f4f9f7" stroke="#cfc7b8"/>' +
      '<circle cx="100" cy="100" r="60" fill="#fff" stroke="#cfc7b8"/>' +
      '<circle cx="100" cy="100" r="30" fill="#fff" stroke="#cfc7b8"/>' +
      '<path d="M100 10 A90 90 0 0 1 190 100 L100 100 Z" fill="#fff" stroke="#cfc7b8"/>' +
      '<path d="M190 100 A90 90 0 0 1 100 190 L100 100 Z" fill="#fff" stroke="#cfc7b8"/>' +
      '<path d="M100 190 A90 90 0 0 1 10 100 L100 100 Z" fill="#fff" stroke="#cfc7b8"/>' +
      '<path d="M10 100 A90 90 0 0 1 100 10 L100 100 Z" fill="#fff" stroke="#cfc7b8"/>' +
      '</svg><div id="fad-pal" style="display:flex;gap:10px"></div><button id="fad-save" style="margin-top:6px;border:1px solid #cfc7b8;background:#fff;border-radius:10px;padding:8px 14px">احفظ الصورة</button>');
    var svg = body.querySelector('#fad-art'), pal = body.querySelector('#fad-pal'), color = palette[0];
    palette.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.style.cssText = 'width:34px;height:34px;border-radius:50%;border:2px solid #cfc7b8;background:' + c;
      b.onclick = function () { color = c; };
      pal.appendChild(b);
    });
    svg.querySelectorAll('circle,path').forEach(function (el) {
      el.style.cursor = 'pointer';
      el.onclick = function () { el.setAttribute('fill', color); };
    });
    body.querySelector('#fad-save').onclick = function () {
      var xml = new XMLSerializer().serializeToString(svg);
      var img = new Image();
      var blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      img.onload = function () {
        var cv = document.createElement('canvas'); cv.width = 560; cv.height = 560;
        cv.getContext('2d').drawImage(img, 0, 0, 560, 560);
        URL.revokeObjectURL(url);
        var a = document.createElement('a');
        a.download = 'fadfada-coloring.png';
        a.href = cv.toDataURL('image/png');
        a.click();
      };
      img.src = url;
    };
  }

  function start(g) {
    clearTimers();
    if (g === 'breath') breath();
    else if (g === 'balloon') balloons();
    else if (g === 'memory') memory();
    else if (g === 'color') coloring();
  }

  function open() {
    overlay.classList.add('on');
    picker();
  }
  function close() {
    clearTimers();
    overlay.classList.remove('on');
    body.innerHTML = '';
  }

  function mount() {
    if (document.getElementById('fad-games')) return;
    var btn = document.createElement('button');
    btn.id = 'fad-games-btn'; btn.type = 'button'; btn.textContent = '☺'; btn.setAttribute('aria-label', 'ألعاب');
    btn.onclick = open;
    overlay = document.createElement('div');
    overlay.id = 'fad-games';
    overlay.innerHTML = '<header><b>حاجة تهدّي</b><button type="button" id="fad-games-close">اقفل</button></header><div class="body"></div>';
    body = overlay.querySelector('.body');
    overlay.querySelector('#fad-games-close').onclick = close;
    var host = document.querySelector('#v-chat .head span:last-child') || document.querySelector('#v-chat .head') || document.body;
    host.appendChild(btn);
    document.body.appendChild(overlay);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();

  window.FadGames = { open: open, close: close, start: start };
})();
