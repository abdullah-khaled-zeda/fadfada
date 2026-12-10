/* مزامنة الحكايات مع حساب المستخدم + دخول بسيط */
(function () {
  var C = window.FAD_SUPA;
  if (!C) return;
  var KEY = 'fadfada.v1';
  var AK = 'fadfada.auth';
  var auth = readAuth();
  var seenStories = {}, seenTurns = {}, pulled = false;

  function readAuth() { try { return JSON.parse(localStorage.getItem(AK) || 'null'); } catch (e) { return null; } }
  function saveAuth(a) { if (a) localStorage.setItem(AK, JSON.stringify(a)); else localStorage.removeItem(AK); auth = a; }
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 3 | 0x8); return v.toString(16);
    });
  }
  function hdrs() {
    var h = { apikey: C.key, 'Content-Type': 'application/json' };
    if (auth && auth.access_token) h.Authorization = 'Bearer ' + auth.access_token;
    return h;
  }
  function rest(path, opts) {
    opts = opts || {};
    return fetch(C.url + '/rest/v1/' + path, {
      method: opts.method || 'GET',
      headers: Object.assign(hdrs(), opts.headers || {}),
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (r) {
      if (r.status === 401) { saveAuth(null); paintBar(); }
      return r.text().then(function (t) { try { return JSON.parse(t); } catch (e) { return t; } });
    });
  }

  /* ---------- سحب من السيرفر عند الفتح ---------- */
  function pull() {
    if (!auth || pulled) return Promise.resolve(false);
    pulled = true;
    return Promise.all([
      rest('stories?select=id,mood,started_at&order=started_at.asc'),
      rest('turns?select=id,story_id,who,body,risk,ts&order=ts.asc')
    ]).then(function (res) {
      var stories = Array.isArray(res[0]) ? res[0] : [];
      var turns = Array.isArray(res[1]) ? res[1] : [];
      var d = { v: 1, sessions: [] };
      try { d = JSON.parse(localStorage.getItem(KEY) || '{"v":1,"sessions":[]}'); } catch (e) {}
      if (!Array.isArray(d.sessions)) d.sessions = [];
      var byId = {};
      d.sessions.forEach(function (s) { if (s.sid) byId[s.sid] = s; });
      var added = false;
      stories.forEach(function (s) {
        seenStories[s.id] = 1;
        var local = byId[s.id];
        if (!local) {
          local = { id: s.id, sid: s.id, started: new Date(s.started_at).getTime(), mood: s.mood || null, turns: [] };
          d.sessions.push(local); byId[s.id] = local; added = true;
        }
        local.turns = local.turns || [];
      });
      turns.forEach(function (t) {
        seenTurns[t.id] = 1;
        var s = byId[t.story_id];
        if (!s) return;
        var has = s.turns.some(function (x) { return x.tid === t.id; });
        if (!has) { s.turns.push({ tid: t.id, who: t.who === 'user' ? 'me' : 'you', text: t.body, ts: new Date(t.ts).getTime(), tag: t.risk ? 'crisis' : undefined }); added = true; }
      });
      d.sessions.forEach(function (s) { s.turns.sort(function (a, b) { return a.ts - b.ts; }); });
      d.sessions.sort(function (a, b) { return b.started - a.started; });
      localStorage.setItem(KEY, JSON.stringify(d));
      return added;
    }).catch(function () { return false; });
  }

  /* ---------- دفع للسيرفر مع كل حفظ ---------- */
  var origSet = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    if (k === KEY && auth && auth.user) {
      try { v = pushDiffs(v); } catch (e) {}
    }
    return origSet.call(this, k, v);
  };

  function pushDiffs(raw) {
    var d;
    try { d = JSON.parse(raw); } catch (e) { return raw; }
    if (!d || !Array.isArray(d.sessions)) return raw;
    var uid = auth.user.id;
    var nowSeen = {};
    d.sessions.forEach(function (s) {
      if (!s.sid) s.sid = uuid();
      nowSeen[s.sid] = 1;
      if (!seenStories[s.sid]) {
        seenStories[s.sid] = 1;
        rest('stories', { method: 'POST', body: { id: s.sid, user_id: uid, mood: s.mood || null, started_at: new Date(s.started).toISOString(), updated_at: new Date().toISOString() } });
      }
      if (s.picture && s.pictureJson !== JSON.stringify(s.picture)) {
        s.pictureJson = JSON.stringify(s.picture);
        rest('stories?id=eq.' + s.sid, { method: 'PATCH', body: { picture: s.picture, updated_at: new Date().toISOString() } });
      }
      (s.turns || []).forEach(function (t) {
        if (!t.tid) t.tid = uuid();
        if (!seenTurns[t.tid]) {
          seenTurns[t.tid] = 1;
          rest('turns', { method: 'POST', body: { id: t.tid, story_id: s.sid, user_id: uid, who: t.who === 'me' ? 'user' : 'app', body: t.text, risk: t.tag === 'crisis', ts: new Date(t.ts).toISOString() } });
        }
      });
    });
    Object.keys(seenStories).forEach(function (sid) {
      if (!nowSeen[sid]) { rest('stories?id=eq.' + sid, { method: 'DELETE' }); delete seenStories[sid]; }
    });
    return JSON.stringify(d);
  }

  /* ---------- شريط الدخول ---------- */
  var bar = document.getElementById('authbar');
  function paintBar() {
    if (!bar) return;
    bar.innerHTML = '';
    if (auth && auth.user) {
      var b = document.createElement('span');
      b.innerHTML = 'حكاياتك بتتحفظ على حسابك: <b></b>';
      b.querySelector('b').textContent = auth.user.email || '';
      var out = document.createElement('button');
      out.textContent = 'خروج';
      out.onclick = function () { saveAuth(null); location.reload(); };
      bar.appendChild(b); bar.appendChild(out);
    } else {
      var t = document.createElement('span');
      t.textContent = 'عايز حكاياتك تفضل معاك على أي موبايل؟';
      var inb = document.createElement('button');
      inb.className = 'primary';
      inb.textContent = 'دخول';
      inb.onclick = openModal;
      bar.appendChild(t); bar.appendChild(inb);
    }
  }

  function openModal() {
    var wrap = document.createElement('div');
    wrap.className = 'modal';
    wrap.innerHTML = '<div class="box"><h3>حكاياتك على حسابك</h3>' +
      '<p>بإيميل وباسورد بس. بعد كده حكاياتك بتفضل موجودة على أي موبايل تفتح منه.</p>' +
      '<input id="au-mail" type="email" placeholder="الإيميل" autocomplete="email">' +
      '<input id="au-pass" type="password" placeholder="الباسورد" autocomplete="current-password">' +
      '<div class="err" id="au-err"></div>' +
      '<div class="row"><button class="primary" id="au-in">دخول</button><button id="au-up">حساب جديد</button></div>' +
      '<div class="row"><button id="au-x">بعدين</button></div></div>';
    document.body.appendChild(wrap);
    var mail = wrap.querySelector('#au-mail'), pass = wrap.querySelector('#au-pass'), err = wrap.querySelector('#au-err');
    wrap.querySelector('#au-x').onclick = function () { wrap.remove(); };
    function go(mode) {
      var e = mail.value.trim(), p = pass.value;
      if (!e || !p) { err.textContent = 'اكتب الإيميل والباسورد.'; return; }
      err.textContent = 'لحظة…';
      var url = C.url + '/auth/v1/' + (mode === 'up' ? 'signup' : 'token?grant_type=password');
      fetch(url, { method: 'POST', headers: { apikey: C.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: e, password: p }) })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (!res.ok) { err.textContent = (res.j && (res.j.msg || res.j.error_description || res.j.message)) || 'مش عارف أدخلك. جرب تاني.'; return; }
          var s = res.j.session || res.j;
          if (!s || !s.access_token) { err.textContent = 'الحساب اتعمل. جرب تدخل بنفس البيانات.'; return; }
          saveAuth({ access_token: s.access_token, refresh_token: s.refresh_token, user: s.user });
          location.reload();
        })
        .catch(function () { err.textContent = 'النت قطع. جرب تاني.'; });
    }
    wrap.querySelector('#au-in').onclick = function () { go('in'); };
    wrap.querySelector('#au-up').onclick = function () { go('up'); };
    pass.addEventListener('keydown', function (e) { if (e.key === 'Enter') go('in'); });
  }

  paintBar();
  pull().then(function (added) { if (added) location.reload(); });
})();
