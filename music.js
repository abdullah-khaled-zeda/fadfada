/* موسيقى على المزاج: مشغل يوتيوب رسمي (مقاطع كاملة من المتجر نفسه، مفيش ملفات محمية عندنا) */
(function () {
  var KEY = 'fad_music_v1';
  var LISTS = {
    sad:   { name: 'هادي وحزين', ids: ['sMyr57Ei_7g', 'dPumD9UUdFk', 'wnDaaG8-Rss'] },
    calm:  { name: 'هادي عربي',  ids: ['YKMJXdNBvNQ', '9LZpg97-Mm8', 'PtY5863gINw'] },
    lofi:  { name: 'lo-fi هادي', ids: ['jfKfPfyJRdk', 'X4VbdwhkE10'] },
    piano: { name: 'بيانو هادي', ids: ['lCOF9LN_Zxs'] },
    light: { name: 'أخف شوية',   ids: ['E90AnovzVE8', 'TXv5ByGSsbA'] }
  };
  var ORDER = ['sad', 'calm', 'lofi', 'piano', 'light'];
  var TITLES = {
    'sMyr57Ei_7g': 'عمرو دياب — تملي معاك',
    'dPumD9UUdFk': 'بهاء سلطان — صاحبي يا صاحبي (Sad Version)',
    'wnDaaG8-Rss': 'صابر الرباعي — مجروح',
    'YKMJXdNBvNQ': 'عمرو دياب — تقدر تتكلم',
    '9LZpg97-Mm8': 'عمرو دياب — وهي عملت إيه',
    'PtY5863gINw': 'عمرو دياب — ولا على باله',
    'jfKfPfyJRdk': 'Lofi Girl — بث هادي',
    'X4VbdwhkE10': 'Lofi Girl — بث هادي ٢',
    'lCOF9LN_Zxs': 'بيانو هادي — Soothing Relaxation',
    'E90AnovzVE8': 'دوزي — خلصتها غالية',
    'TXv5ByGSsbA': 'EMEL — إنسان ضعيف'
  };
  var st = { on: false, list: 'calm', i: 0 };
  try { var raw = localStorage.getItem(KEY); if (raw) st = Object.assign(st, JSON.parse(raw)); } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }

  function moodList(mood) {
    var m = String(mood || '');
    if (/تعبان|مضايق|حزين|زعل/.test(m)) return 'sad';
    if (/مخنوق|قلق|متوتر/.test(m)) return 'lofi';
    if (/كويس|مبسوط|فرحان/.test(m)) return 'light';
    if (/عادي/.test(m)) return 'calm';
    return 'calm';
  }

  var player = null, ready = false, bar = null, label = null, playBtn = null, api = null;

  function currentId() { var l = LISTS[st.list] || LISTS.calm; return l.ids[st.i % l.ids.length]; }
  function currentTitle() { return TITLES[currentId()] || 'مقطوعة'; }

  function paint() {
    if (!label) return;
    label.textContent = currentTitle() + ' · ' + (LISTS[st.list] || LISTS.calm).name;
    if (playBtn) playBtn.textContent = st.on ? '⏸' : '▶';
    if (window.FadAudio && st.on) { try { FadAudio.stopAmbient(); } catch (e) {} }
  }

  function ensurePlayer() {
    if (player) return;
    api = window.YT;
    player = new api.Player('fad-yt', {
      height: '1', width: '1', videoId: currentId(),
      playerVars: { autoplay: 0, controls: 0, disablekb: 1, modestbranding: 1, playsinline: 1, rel: 0 },
      events: {
        onReady: function () { ready = true; if (st.on) player.playVideo(); },
        onStateChange: function (e) {
          if (e.data === api.PlayerState.ENDED) { next(); }
        },
        onError: function () { if (label) label.textContent = 'الأغاني مش متاحة دلوقتي، والمحادثة شغالة عادي'; }
      }
    });
  }

  function play() {
    st.on = true; save(); paint();
    if (!window.YT || !window.YT.Player) { loadApi(function () { ensurePlayer(); setTimeout(function () { if (ready) player.playVideo(); }, 600); }); return; }
    ensurePlayer();
    setTimeout(function () { if (ready) player.playVideo(); }, 400);
  }
  function pause() { st.on = false; save(); paint(); if (player && ready) player.pauseVideo(); }
  function next() {
    st.i = (st.i + 1) % (LISTS[st.list] || LISTS.calm).ids.length; save();
    if (player && ready) { player.loadVideoById(currentId()); if (!st.on) player.pauseVideo(); }
    paint();
  }
  function shuffleMood() {
    var i = ORDER.indexOf(st.list);
    st.list = ORDER[(i + 1) % ORDER.length]; st.i = 0; save();
    if (player && ready) { player.loadVideoById(currentId()); if (!st.on) player.pauseVideo(); }
    paint();
  }

  function loadApi(cb) {
    if (window.YT && window.YT.Player) return cb();
    var s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = function () { if (label) label.textContent = 'الأغاني مش متاحة دلوقتي، والمحادثة شغالة عادي'; };
    document.head.appendChild(s);
    var t = setInterval(function () { if (window.YT && window.YT.Player) { clearInterval(t); cb(); } }, 300);
    setTimeout(function () { clearInterval(t); }, 12000);
  }

  function mount() {
    if (document.getElementById('fad-music')) return;
    var wrap = document.createElement('div');
    wrap.id = 'fad-music';
    wrap.innerHTML =
      '<div id="fad-yt" aria-hidden="true"></div>' +
      '<button type="button" id="fad-m-play" aria-label="تشغيل">▶</button>' +
      '<span id="fad-m-title">اختر مزاج تاني</span>' +
      '<button type="button" id="fad-m-next" aria-label="التالي">⏭</button>' +
      '<button type="button" id="fad-m-mood" aria-label="مزاج تاني">مزاج تاني</button>';
    document.body.appendChild(wrap);
    playBtn = wrap.querySelector('#fad-m-play');
    label = wrap.querySelector('#fad-m-title');
    playBtn.onclick = function () { st.on ? pause() : play(); };
    wrap.querySelector('#fad-m-next').onclick = next;
    wrap.querySelector('#fad-m-mood').onclick = shuffleMood;
    // نوع الموسيقى يبدأ من مزاج الجلسة
    try {
      var d = JSON.parse(localStorage.getItem('fadfada_v1') || 'null');
      if (d && d.sessions && d.sessions[0]) st.list = moodList(d.sessions[0].mood);
    } catch (e) {}
    paint();
    if (st.on) play();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();

  window.FadMusic = { state: st, pause: pause, titles: TITLES };
})();
