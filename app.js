(function () {
  var KEY = 'fadfada.v1';
  var MOODS = ['تعبان', 'مضايق', 'مخنوق', 'عادي', 'كويس'];
  var OPENING = {
    'تعبان': 'طيب، إنت قلت إنك تعبان. مش هطلب منك تشرح كل حاجة مرة واحدة. إيه اللي خلاك تعبان النهارده؟',
    'مضايق': 'مضايق. طيب. إيه اللي حصل؟',
    'مخنوق': 'مخنوق إحساس صعب. خد وقتك. إيه اللي خانقك؟',
    'عادي': 'عادي. ساعات «عادي» دي بتخبّي حاجات. إيه اللي في دماغك؟',
    'كويس': 'كويس إنك كويس. إيه اللي مفرحك؟',
    '': 'أنا هنا. احكي اللي إنت عايزه، وأنا هسمع.'
  };

  var TOPICS = [
    { id: 'work', label: 'الشغل', words: ['شغل', 'مدير', 'مديري', 'شركة', 'مكتب', 'شغلانة', 'زمايلي', 'كلاينت', 'باكدج', 'كود', 'انترفيو'] },
    { id: 'family', label: 'البيت والأهل', words: ['أهل', 'اهل', 'أهلي', 'امي', 'أمي', 'بابا', 'ابويا', 'أبويا', 'بيت', 'عيلة', 'أخويا', 'اخويا', 'أختي', 'اخت'] },
    { id: 'love', label: 'الحب والجواز', words: ['حب', 'حبيبة', 'حبيبي', 'خطوبة', 'خطيبة', 'ارتباط', 'جواز', 'اتجوز', 'جوزي', 'مراتي'] },
    { id: 'friends', label: 'الصحاب', words: ['صحاب', 'صاحبي', 'أصحاب', 'اصحاب', 'صحابي'] },
    { id: 'money', label: 'الفلوس', words: ['فلوس', 'قرش', 'مصاريف', 'مرتب', 'دين', 'قسط'] },
    { id: 'study', label: 'الدراسة', words: ['دراسة', 'جامعة', 'امتحان', 'امتحانات', 'مذاكرة', 'كلية', 'مشروع التخرج'] },
    { id: 'body', label: 'جسمك ونومك', words: ['نوم', 'أنام', 'انام', 'صداع', 'أكل', 'اكل', 'جسمي', 'تعبان جسمي', 'سهران'] },
    { id: 'self', label: 'إحساسك', words: ['مخنوق', 'مضايق', 'وحيد', 'لوحدي', 'زهقت', 'زهقان', 'قلقان', 'خايف'] }
  ];
  function wordsOf(text) {
    var parts = String(text || '').split(/[^\u0621-\u064A\u0660-\u0669]+/);
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var w = parts[i];
      if (!w) continue;
      out.push(w);
      if (w.indexOf('ال') === 0 && w.length > 3) out.push(w.slice(2));
    }
    return out;
  }
  function topicOf(text) {
    var toks = wordsOf(text);
    if (!toks.length) return null;
    for (var i = 0; i < TOPICS.length; i++) {
      var w = TOPICS[i].words;
      for (var j = 0; j < w.length; j++) {
        var key = w[j];
        for (var k = 0; k < toks.length; k++) {
          var tok = toks[k];
          if (tok === key) return TOPICS[i];
          if (key.length >= 4 && tok.indexOf(key) === 0) return TOPICS[i];
        }
      }
    }
    return null;
  }
  function topicCounts(except) {
    var counts = {};
    data.sessions.forEach(function (x) {
      if (x === except) return;
      var seen = {};
      (x.turns || []).forEach(function (tr) {
        if (tr.who !== 'me') return;
        var tp = topicOf(tr.text);
        if (tp && !seen[tp.id]) { seen[tp.id] = 1; counts[tp.id] = (counts[tp.id] || 0) + 1; }
      });
    });
    return counts;
  }
  function memoryLine(text, s) {
    if (s && s.linked) return null;
    var tp = topicOf(text);
    if (!tp) return null;
    var counts = topicCounts(s);
    var n = counts[tp.id] || 0;
    if (n < 2) return null;
    if (s) s.linked = true;
    var lines = [
      'الحكاية مع ' + tp.label + ' مش جديدة عليّا، وهي لسه واخدة منك.',
      'إحنا كنا قربنا من ' + tp.label + ' قبل كده، ولسه في حاجة هناك مخلصتش.'
    ];
    return lines[n % lines.length];
  }

  var data = load();
  var mood = null;
  var currentId = null;
  var pending = null;
  var typing = false;

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return { v: 1, sessions: [] };
      var d = JSON.parse(raw);
      if (!d || !Array.isArray(d.sessions)) return { v: 1, sessions: [] };
      return d;
    } catch (e) { return { v: 1, sessions: [] }; }
  }
  function save() {
    try {
      data.sessions = data.sessions.slice(0, 12);
      for (var i = 0; i < data.sessions.length; i++) {
        if (data.sessions[i].turns.length > 80) data.sessions[i].turns = data.sessions[i].turns.slice(-80);
      }
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {}
  }
  function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
  function current() {
    for (var i = 0; i < data.sessions.length; i++) if (data.sessions[i].id === currentId) return data.sessions[i];
    return data.sessions[0] || null;
  }
  function $(id) { return document.getElementById(id); }
  function show(view) {
    ['start', 'chat', 'journal', 'crisis'].forEach(function (v) { $('v-' + v).hidden = v !== view; });
    if (view !== 'chat') $('v-chat').hidden = true;
    window.scrollTo(0, 0);
  }

  function when(ts) {
    var d = new Date(ts), now = new Date();
    var same = function (a, b) { return a.toDateString() === b.toDateString(); };
    var t = d.toLocaleTimeString('ar-EG-u-nu-arab', { hour: 'numeric', minute: '2-digit' });
    if (same(d, now)) return 'النهارده ' + t;
    if (same(d, new Date(now.getTime() - 864e5))) return 'امبارح ' + t;
    var days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    return days[d.getDay()] + ' ' + d.toLocaleDateString('ar-EG-u-nu-arab', { day: 'numeric', month: 'long' }) + '، ' + t;
  }

  /* ---------- البداية ---------- */
  var chips = $('moods');
  MOODS.forEach(function (m) {
    var b = document.createElement('button');
    b.className = 'chip';
    b.type = 'button';
    b.textContent = m;
    b.setAttribute('aria-pressed', 'false');
    b.onclick = function () {
      mood = m;
      [].forEach.call(chips.children, function (c) { c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); });
    };
    chips.appendChild(b);
  });

  $('go').onclick = function () { begin(mood); };
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-go]') : null;
    if (t) show(t.getAttribute('data-go'));
  });

  function begin(m) {
    var s = { id: uid(), started: Date.now(), mood: m, turns: [{ who: 'you', text: OPENING[m || ''] || OPENING[''], ts: Date.now() }] };
    data.sessions.unshift(s);
    currentId = s.id;
    pending = null;
    save();
    renderChat();
    show('chat');
  }

  /* ---------- المحادثة ---------- */
  function renderChat() {
    var s = current();
    var log = $('log');
    log.innerHTML = '';
    if (!s) { show('start'); return; }
    s.turns.forEach(function (t) {
      var row = document.createElement('div');
      row.className = 'row ' + (t.who === 'me' ? 'me' : 'you');
      var b = document.createElement('div');
      b.className = 'b ' + (t.who === 'me' ? 'me' : 'you') + (t.tag === 'crisis' ? ' crisis' : '');
      b.textContent = t.text;
      row.appendChild(b);
      log.appendChild(row);
    });
    if (typing) {
      var row2 = document.createElement('div');
      row2.className = 'row you';
      row2.innerHTML = '<div class="b you typing" aria-label="بيكتب"><i></i><i></i><i></i></div>';
      log.appendChild(row2);
    }
    log.scrollTop = log.scrollHeight;
  }

  function addTurn(t) {
    var s = current();
    if (!s) return;
    s.turns.push(t);
    save();
    renderChat();
  }


  var BAD = /(دي المرة|المرة\s*[0-9٠-٩]+|نفس الحكاية بتتكرر|بتتكرر مع)/;
  function fixLatin(text) {
    var t = String(text || '');
    var prev;
    do {
      prev = t;
      t = t.replace(/([\u0621-\u064A])[A-Za-z]+(?=[\u0621-\u064A])/g, '$1');
    } while (t !== prev);
    t = t.replace(/[\u0621-\u064A][A-Za-z](?=$|[\s،.!؟])/g, function (m) { return m.charAt(0); });
    return t.replace(/(^|[\s،.!؟])[A-Za-z](?=$|[\s،.!؟])/g, '$1').replace(/[ \t]{2,}/g, ' ').trim();
  }
  function cleanReply(text) {
    if (!text) return text;
    text = fixLatin(text);
    if (!BAD.test(text)) return text;
    var parts = String(text).split(/(?<=[.!؟\n])/);
    var keep = parts.filter(function (s) { return !BAD.test(s); });
    var out = keep.join('').trim();
    return out || '';
  }

  function offerCalm(ans) {
    if (!window.FadGames || ans.mode !== 'talk') return;
    var s = current(); if (!s) return;
    if (s.calmOffered) return;
    var tense = ['تاعب', 'مضايق', 'مخنوق'].indexOf(s.mood) > -1;
    if (!tense || s.turns.length < 4) return;
    s.calmOffered = true;
    try { save(); } catch (e) {}
    var q = $('quick');
    var b = document.createElement('button');
    b.className = 'chip'; b.type = 'button'; b.textContent = 'نحاول نهدّي شوية؟';
    b.style.gridColumn = '1 / -1';
    b.onclick = function () { window.FadGames.open(); };
    q.appendChild(b);
  }

  function quickReplies(list) {
    var q = $('quick');
    q.innerHTML = '';
    (list || []).forEach(function (text) {
      var b = document.createElement('button');
      b.className = 'chip';
      b.type = 'button';
      b.textContent = text;
      b.onclick = function () { send(text); };
      q.appendChild(b);
    });
  }

  function send(raw) {
    var text = (raw || '').trim();
    if (!text || typing) return;
    var s = current();
    if (!s) return;
    var turn = { who: 'me', text: text, ts: Date.now() };
    var ectx = { turns: s.turns.concat([turn]), mood: s.mood, pending: pending, sessionId: s.id };
    var risk = (window.FadEngine && FadEngine.riskLevel) ? FadEngine.riskLevel(text) : 'none';
    var answer = (risk === 'none' && window.FadMind && FadMind.reply) ? FadMind.reply(text, ectx, FadEngine) : FadEngine.replyTo(text, ectx);
    // لو الحالة عادية (مش خطر ولا سؤال أمان)، نجرب الموديل الحقيقي، ولو وقع نرجع للمحرك المحلي
    var localAnswer = answer;
    var useAI = answer.mode === 'talk';
    var link = null;
    try { if (window.FadMind && FadMind.picture) s.picture = FadMind.picture(s.id); } catch (e) {}
    addTurn(turn);
    $('input').value = '';
    $('send').disabled = true;
    quickReplies([]);
    typing = true;
    renderChat();
    function finish(finalAnswer) {
      typing = false;
      pending = finalAnswer.mode === 'check' ? 'check' : finalAnswer.mode === 'offer' ? 'offer' : finalAnswer.mode === 'step' ? 'step' : null;
      if (link) addTurn({ who: 'you', text: link, ts: Date.now(), tag: 'memory' });
      var safeText = cleanReply(finalAnswer.text) || (localAnswer && cleanReply(localAnswer.text)) || 'أنا معاك. كمل اللي كنت بتقوله.';
      addTurn({ who: 'you', text: safeText, ts: Date.now(), tag: finalAnswer.mode === 'talk' ? undefined : finalAnswer.mode });
      quickReplies(finalAnswer.quick);
      offerCalm(finalAnswer);
    }
    if (!useAI || !window.FAD_SUPA) {
      setTimeout(function () { finish(localAnswer); }, 900);
      return;
    }
    var msgs = s.turns.concat([turn]).map(function (t) { return { who: t.who, text: t.text }; });
    var pic = null;
    try { pic = window.FadMind && FadMind.picture ? FadMind.picture(s.id) : null; } catch (e) { pic = null; }
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 9000);
    fetch(window.FAD_SUPA.url + '/functions/v1/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: window.FAD_SUPA.key, Authorization: 'Bearer ' + window.FAD_SUPA.key },
      body: JSON.stringify({ messages: msgs, picture: pic }),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      clearTimeout(timer);
      if (j && j.text) {
        var out = { text: j.text, mode: 'talk' };
        var qs = (j.text.match(/[؟?]/g) || []).length;
        if (qs > 1) { var i = j.text.indexOf('؟'); out.text = j.text.slice(0, i + 1) + j.text.slice(i + 1).replace(/[؟?]/g, '،'); }
        setTimeout(function () { finish(out); }, 500);
      } else {
        setTimeout(function () { finish(localAnswer); }, 500);
      }
    }).catch(function () {
      clearTimeout(timer);
      setTimeout(function () { finish(localAnswer); }, 500);
    });
  }

  var input = $('input');
  input.addEventListener('input', function () { $('send').disabled = !input.value.trim() || typing; });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input.value); }
  });
  $('send').onclick = function () { send(input.value); };
  $('to-journal').onclick = function () { renderJournal(); show('journal'); };
  $('to-crisis').onclick = function () { show('crisis'); };
  $('back-chat').onclick = function () { renderChat(); show('chat'); };
  $('back-crisis').onclick = function () { show(current() ? 'chat' : 'start'); };

  /* ---------- حكاياتي ---------- */
  function renderJournal() {
    var body = $('journal-body');
    body.innerHTML = '';
    if (!data.sessions.length) {
      var p = document.createElement('p');
      p.className = 'muted';
      p.textContent = 'لسه مفيش حكايات. أول ما تبدأ تتكلم، كل حكاية بتتحفظ هنا على جهازك.';
      body.appendChild(p);
      return;
    }
    var counts = topicCounts(null);
    var best = null;
    Object.keys(counts).forEach(function (id) {
      if (counts[id] >= 2 && (!best || counts[id] > counts[best.id])) {
        for (var i = 0; i < TOPICS.length; i++) if (TOPICS[i].id === id) best = { id: id, label: TOPICS[i].label, n: counts[id] };
      }
    });
    if (best) {
      var pl = document.createElement('p');
      pl.className = 'pattern';
      pl.textContent = 'أكتر حاجة بتتكرر عندك: ' + best.label + ' — ' + best.n + ' حكايات.';
      body.appendChild(pl);
    }
    var recent = data.sessions.slice(0, 7);
    var strip = document.createElement('div');
    strip.className = 'moods';
    recent.forEach(function (s) {
      var cell = document.createElement('div');
      cell.className = 'mcell';
      cell.innerHTML = '<span class="dot d-' + (s.mood || 'none') + '"></span><span class="small">' +
        (s.mood || '—') + '</span><span class="small">' +
        new Date(s.started).toLocaleDateString('ar-EG-u-nu-arab', { day: 'numeric', month: 'numeric' }) + '</span>';
      strip.appendChild(cell);
    });
    body.appendChild(strip);
    data.sessions.forEach(function (s) {
      var row = document.createElement('div');
      row.className = 'entry';
      var btn = document.createElement('button');
      btn.className = 'open';
      btn.type = 'button';
      var mine = s.turns.filter(function (t) { return t.who === 'me'; })[0];
      btn.innerHTML = '<span class="when">' + when(s.started) + (s.mood ? ' · ' + s.mood : '') + '</span>' +
        '<span class="first"></span><span class="n">' + s.turns.length + ' سطر</span>';
      btn.querySelector('.first').textContent = mine ? mine.text : 'حكاية مفتوحة';
      btn.onclick = function () { currentId = s.id; pending = null; renderChat(); show('chat'); };
      var del = document.createElement('button');
      del.className = 'link del';
      del.type = 'button';
      del.textContent = 'امسح';
      del.onclick = function () {
        if (del.getAttribute('data-sure') !== '1') { del.setAttribute('data-sure', '1'); del.textContent = 'متأكد؟'; del.className = 'link del danger'; return; }
        data.sessions = data.sessions.filter(function (x) { return x.id !== s.id; });
        if (currentId === s.id) currentId = null;
        save();
        renderJournal();
      };
      row.appendChild(btn);
      row.appendChild(del);
      body.appendChild(row);
    });
  }

  show('start');
})();
