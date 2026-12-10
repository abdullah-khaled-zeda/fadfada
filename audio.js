/* أصوات فضفضة: صوت خلفية متولّد في المتصفح + قراءة الرد بصوت + تفاعلات خفيفة. كله مقفول افتراضيًا. */
(function () {
  var KEY = 'fad_audio_v1';
  var S = { rain: false, sea: false, piano: false, tts: false, blips: false, vibrate: true };
  try { var raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
  S.tts = false; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  var ctx = null, nodes = {}, pianoTimer = null, speaking = false;

  function audio() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function noiseBuffer(c) {
    var len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    var last = 0;
    for (var i = 0; i < len; i++) {
      var w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    }
    return buf;
  }
  function startRain() {
    var c = audio(); if (!c || nodes.rain) return;
    var src = c.createBufferSource(); src.buffer = noiseBuffer(c); src.loop = true;
    var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
    var hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 350;
    var g = c.createGain(); g.gain.value = 0.12;
    src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(c.destination); src.start();
    nodes.rain = { src: src, gain: g };
  }
  function stopRain() { if (nodes.rain) { try { nodes.rain.src.stop(); } catch (e) {} nodes.rain = null; } }
  function startSea() {
    var c = audio(); if (!c || nodes.sea) return;
    var src = c.createBufferSource(); src.buffer = noiseBuffer(c); src.loop = true;
    var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
    var g = c.createGain(); g.gain.value = 0.10;
    var lfo = c.createOscillator(); lfo.frequency.value = 0.09;
    var lg = c.createGain(); lg.gain.value = 0.06;
    lfo.connect(lg); lg.connect(g.gain); lfo.start();
    src.connect(lp); lp.connect(g); g.connect(c.destination); src.start();
    nodes.sea = { src: src, gain: g, lfo: lfo };
  }
  function stopSea() { if (nodes.sea) { try { nodes.sea.src.stop(); nodes.sea.lfo.stop(); } catch (e) {} nodes.sea = null; } }
  function startPiano() {
    var c = audio(); if (!c || nodes.piano) return;
    var g = c.createGain(); g.gain.value = 0.12; g.connect(c.destination);
    nodes.piano = { gain: g };
    var scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    function note() {
      if (!nodes.piano) return;
      var f = scale[Math.floor(Math.random() * scale.length)];
      var o = c.createOscillator(), eg = c.createGain();
      o.type = 'sine'; o.frequency.value = f;
      eg.gain.setValueAtTime(0.0001, c.currentTime);
      eg.gain.exponentialRampToValueAtTime(0.9, c.currentTime + 0.05);
      eg.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 3.2);
      o.connect(eg); eg.connect(g); o.start(); o.stop(c.currentTime + 3.4);
      pianoTimer = setTimeout(note, 1500 + Math.random() * 2600);
    }
    note();
  }
  function stopPiano() { if (pianoTimer) { clearTimeout(pianoTimer); pianoTimer = null; } if (nodes.piano) { try { nodes.piano.gain.disconnect(); } catch (e) {} nodes.piano = null; } }
  function blip(freq) {
    if (!S.blips) return;
    var c = audio(); if (!c) return;
    var o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.value = freq || 660;
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.18, c.currentTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.18);
    o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + 0.2);
  }
  function duck(on) {
    ['rain', 'sea', 'piano'].forEach(function (k) {
      if (nodes[k] && nodes[k].gain) nodes[k].gain.gain.value = on ? 0.02 : (k === 'piano' ? 0.12 : (k === 'rain' ? 0.12 : 0.10));
    });
  }

  /* ---------- قراءة الرد بصوت ---------- */
  var voice = null;
  function pickVoice() {
    if (!window.speechSynthesis) return null;
    var vs = speechSynthesis.getVoices() || [];
    var ar = vs.filter(function (v) { return /ar/i.test(v.lang); });
    var eg = ar.filter(function (v) { return /EG|eg/i.test(v.lang); });
    return (eg[0] || ar[0] || null);
  }
  function speak(text) {
    if (!S.tts || !window.speechSynthesis || !text) return;
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(text).replace(/[«»]/g, ''));
      voice = voice || pickVoice();
      if (voice) u.voice = voice;
      u.lang = (voice && voice.lang) || 'ar-EG';
      u.rate = 0.95; u.pitch = 1.0;
      u.onstart = function () { speaking = true; duck(true); };
      u.onend = function () { speaking = false; duck(false); };
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  if (window.speechSynthesis) { try { speechSynthesis.onvoiceschanged = function () { voice = pickVoice(); }; } catch (e) {} }

  /* ---------- واجهة الإعدادات ---------- */
  var css = document.createElement('style');
  css.textContent = '.b{animation:fadIn .25s ease both}@keyframes fadIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}' +
    '#fad-audio-btn{' + 'flex:0 0 auto;width:36px;height:36px;border-radius:999px;border:1px solid #eae9ea;background:#f4efec;color:#251f21;font-size:15px;line-height:1;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0' + '}' +
    '#fad-audio-btn.old{' +
    'background:#2f6b5f;color:#fff;font-size:20px;box-shadow:0 2px 8px rgba(0,0,0,.2);cursor:pointer}' +
    '#fad-audio-panel{position:fixed;left:0;right:0;bottom:0;z-index:61;background:#fff;border-top:1px solid #e3ded5;' +
    'border-radius:18px 18px 0 0;padding:16px 18px 22px;box-shadow:0 -6px 22px rgba(0,0,0,.14);font-family:inherit;display:none;' +
    'max-height:70vh;overflow:auto}' +
    '#fad-audio-panel.on{display:block}' +
    '#fad-audio-panel .grab{width:44px;height:4px;border-radius:2px;background:#ddd6c9;margin:0 auto 10px}' +
    '#fad-audio-panel h4{margin:0 0 8px;font-size:14px;color:#2f6b5f}' +
    '#fad-audio-panel label{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:13px;margin:7px 0;color:#333}' +
    '#fad-audio-panel input{width:18px;height:18px}' +
    '#fad-music{position:fixed;left:0;right:0;bottom:0;z-index:59;display:flex;align-items:center;gap:8px;padding:8px 12px;' +
    'background:#f6f2ea;border-top:1px solid #e3ded5;font-family:inherit;font-size:12px;color:#333}' +
    '#fad-music #fad-yt{position:absolute;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none}' +
    '#fad-music button{border:1px solid #cfc7b8;background:#fff;border-radius:10px;padding:6px 10px;font-size:13px;cursor:pointer}' +
    '#fad-music #fad-m-title{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    'body{padding-bottom:56px}';
  document.head.appendChild(css);

  function row(key, label) {
    var l = document.createElement('label');
    var t = document.createElement('span'); t.textContent = label;
    var i = document.createElement('input'); i.type = 'checkbox'; i.checked = !!S[key];
    i.onchange = function () {
      S[key] = i.checked; save();
      if (key === 'rain') { i.checked ? startRain() : stopRain(); }
      if (key === 'sea') { i.checked ? startSea() : stopSea(); }
      if (key === 'piano') { i.checked ? startPiano() : stopPiano(); }
      if (key === 'tts' && !i.checked && window.speechSynthesis) speechSynthesis.cancel();
    };
    l.appendChild(t); l.appendChild(i);
    return l;
  }

  function mount() {
    if (document.getElementById('fad-audio-btn')) return;
    var btn = document.createElement('button');
    btn.id = 'fad-audio-btn'; btn.type = 'button'; btn.textContent = '♪'; btn.setAttribute('aria-label', 'الأصوات');
    var panel = document.createElement('div');
    panel.id = 'fad-audio-panel';
    var grab = document.createElement('div'); grab.className = 'grab'; panel.appendChild(grab);
    var h = document.createElement('h4'); h.textContent = 'الأصوات'; panel.appendChild(h);
    panel.appendChild(row('rain', 'مطر'));
    panel.appendChild(row('sea', 'بحر'));
    panel.appendChild(row('piano', 'بيانو هادي'));

    panel.appendChild(row('blips', 'أصوات خفيفة'));
    panel.appendChild(row('vibrate', 'اهتزاز خفيف'));
    btn.onclick = function () { panel.classList.toggle('on'); };
    var host = document.querySelector('#v-chat .head span:last-child') || document.querySelector('#v-chat .head') || document.body;
  host.appendChild(btn); document.body.appendChild(panel);

    // تشغيل المفضل المحفوظ بعد أول لمسة
    if (S.rain) startRain();
    if (S.sea) startSea();
    if (S.piano) startPiano();

    // قراءة ردود التطبيق الجديدة + صوت خفيف عند الاستقبال
    var log = document.getElementById('log');
    if (log && window.MutationObserver) {
      new MutationObserver(function (muts) {
        muts.forEach(function (m) {
          Array.prototype.forEach.call(m.addedNodes || [], function (n) {
            if (n.nodeType !== 1) return;
            var b = n.querySelector ? n.querySelector('.b.you') : null;
            if (b && !b.classList.contains('typing')) { blip(520); }
          });
        });
      }).observe(log, { childList: true });
    }
    // اهتزاز خفيف عند الإرسال
    var sendBtn = document.getElementById('send');
    if (sendBtn) sendBtn.addEventListener('click', function () {
      blip(760);
      if (S.vibrate && navigator.vibrate) { try { navigator.vibrate(12); } catch (e) {} }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();

  window.FadAudio = { state: S, speak: speak, stopAmbient: function () { stopRain(); stopSea(); stopPiano(); } };
})();
