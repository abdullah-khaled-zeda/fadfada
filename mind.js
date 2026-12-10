/* محرّك فضفضة: يقرا الإحساس، يعكسه بكلام الشخص، ويسأل سؤال واحد. بيمشي استكشاف منظم وبيبني صورة متجددة عنه. */
(function () {
  function N(s) {
    return String(s || '')
      .replace(/[\u064B-\u0652\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ').trim().toLowerCase();
  }
  var STATE = {};
  function digits(t) {
    var map = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };
    return String(t || '').replace(/[٠-٩]/g, function (d) { return map[d]; });
  }
  function trim(s, n) {
    var w = String(s).replace(/\s+/g, ' ').trim().split(' ');
    return w.length > n ? w.slice(0, n).join(' ') + '…' : w.join(' ');
  }

  /* ================= الإحساس ================= */
  var EMO = [
    { k: 'زهق', w: ['زهقان', 'زهقت', 'زهق', 'مليت', 'ممل', 'مش طايق', 'طقيت'] },
    { k: 'خوف', w: ['خايف', 'خوف', 'رعب', 'مخضوض', 'قلقان', 'قلق', 'متوتر', 'مش مطمن'] },
    { k: 'ذنب', w: ['ذنب', 'غلطان', 'ندمان', 'ندم', 'انا السبب', 'قصرت'] },
    { k: 'حزن', w: ['حزين', 'زعلان', 'زعل', 'مكتئب', 'مخنوق', 'بكيت', 'بعيط', 'دمعتي'] },
    { k: 'غضب', w: ['غضبان', 'عصبي', 'متنرفز', 'اتنرفزت', 'حرقان', 'مضايق من', 'متضايق منه'] },
    { k: 'كسوف', w: ['اتكسفت', 'كسوف', 'محرج', 'حرج', 'مهان', 'اهانه', 'بهدلني', 'قلل مني'] },
    { k: 'قهر', w: ['مقهور', 'قهر', 'مظلوم', 'ظلم', 'مش عادل', 'حرام'] },
    { k: 'وحدة', w: ['لوحدي', 'وحيد', 'محدش', 'مفيش حد', 'محدش فاهمني', 'محدش بيسال'] },
    { k: 'تعب', w: ['تعبان', 'تعب', 'مرهق', 'مهدود', 'مش قادر', 'تعبت'] },
    { k: 'انكسار', w: ['مكسور', 'مهزوز', 'اتكسرت', 'مبلم'] },
    { k: 'ارتياح', w: ['مبسوط', 'فرحان', 'مرتاح', 'اطمنت', 'ارتاحت'] },
    { k: 'حيرة', w: ['مش عارف', 'محتار', 'مش فاهم', 'تايه'] }
  ];
  var EMO_LINE = {
    'زهق': ['زهق', 'والزهق مش حاجة صغيرة'], 'خوف': ['خوف', 'والخوف بيلزق في الجسم مش في الكلام بس'],
    'ذنب': ['ذنب', 'والذنب بيوجع حتى لو إنت مش غلطان'], 'حزن': ['حزن', 'والحزن مش محتاج سبب كبير عشان يوجع'],
    'غضب': ['غضب', 'وتحت الغضب عادةً حاجة مظلومة'], 'كسوف': ['كسوف', 'والكسوف بيقعد جواك بعد ما الموقف يخلص'],
    'قهر': ['قهر', 'والقهر أصعب لما مفيش حد شايف'], 'وحدة': ['وحدة', 'والوحدة تقيلة حتى وسط ناس'],
    'تعب': ['تعب', 'والتعب ده مش كسل'], 'انكسار': ['انكسار', 'وده إحساس تقيل على القلب'],
    'ارتياح': ['ارتياح', 'والراحة محتاجة حد يحافظ عليها'], 'حيرة': ['حيرة', 'ولما مفيش طريق واضح كل حاجة بتبان تقيلة']
  };
  var HIDDEN = [
    { k: 'وحدة', re: /(قعدت لوحدي|قاعد لوحدي|لوحدي|محدش كلمني|محدش سال|كل واحد في حاله)/ },
    { k: 'زهق', re: /(يوم عادي|مفيش حاجة حصلت|مفيش حاجة جديده|نفس اليوم|مفيش حاجه بتتغير)/ },
    { k: 'تعب', re: /(مش نايم|مانمتش|سهرت|بصحى تعبان|صداع|جسمي وجعان)/ },
    { k: 'حزن', re: /(مش عارف ابسط|مش بحس بحاجه|مبلم)/ },
    { k: 'حيرة', re: /(مش عارف اعمل ايه|تايه)/ }
  ];
  function explicitEmos(text) {
    var t = N(text), out = [];
    EMO.forEach(function (e) {
      for (var j = 0; j < e.w.length; j++) if (t.indexOf(N(e.w[j])) >= 0) { out.push(e.k); return; }
    });
    return out;
  }
  function emotionsOf(text) {
    var out = explicitEmos(text);
    if (!out.length) {
      var t = N(text);
      HIDDEN.forEach(function (h) { if (h.re.test(t)) out.push(h.k); });
    }
    return out;
  }

  /* ================= التفاصيل ================= */
  var ROLES = ['مديري', 'مديرتي', 'صاحبي', 'صاحبتي', 'اخويا', 'اختي', 'امي', 'ابويا', 'بابا', 'ماما',
    'مراتي', 'جوزي', 'ابني', 'بنتي', 'خطيبتي', 'خطيبي', 'زميلي', 'زميلتي', 'جارنا', 'ابن خالتي', 'ابن عمي', 'شيخي', 'استاذي'];
  var NOTNAME = ['اسمه', 'اسمها', 'اسمو', 'باسم', 'الشغل', 'البيت', 'الجامعة', 'الناس', 'صحابي', 'اهلي', 'المدير', 'النهارده', 'امبارح', 'الموضوع',
    'الدنيا', 'حاجه', 'كده', 'بابا', 'ماما', 'فلوس', 'شغل', 'مش', 'انا', 'هو', 'هي', 'كل', 'حد', 'مره', 'اللي', 'علي', 'معاه', 'بشكل'];
  var VERBISH = /^(بي|بت|هي|هو|مش|قال|قول|راح|جيت|كان|بقى|بقيت|عمل|بيعمل|عايز|لسه|كمان|بردو|بعد|مفيش)/;
  function personOf(text) {
    var raw = String(text || ''), t = N(raw), role = null, name = null, m;
    for (var i = 0; i < ROLES.length; i++) if (t.indexOf(N(ROLES[i])) >= 0) { role = ROLES[i]; break; }
    var re = /(?:اسمه|اسمها|اسمو|باسم|مع|صاحبي|صاحبتي|مديري|اخويا|اختي|زميلي|ابني|بنتي|ابن عمي|ابن خالتي)\s+([\u0621-\u064A]{3,12})/g;
    while ((m = re.exec(raw))) {
      var c = m[1];
      if (NOTNAME.indexOf(N(c)) >= 0 || ROLES.indexOf(c) >= 0 || VERBISH.test(N(c))) { re.lastIndex = m.index + 1; continue; }
      name = c; break;
    }
    if (!name && !role) return null;
    return { role: role, name: name };
  }
  function plabel(p) { if (!p) return null; return p.name && p.role ? p.role + ' ' + p.name : (p.name || p.role); }
  function pkey(p) { return p ? N(p.name || p.role || '') : ''; }

  var SIT = /(خانق|اتخانق|زعق|شتم|ضرب|سبني|قالي كلام|بهدلني|اتكلم عني|سابني|مش بيسمعني|مش فاهمني|بيتجاهلني|قاطعني|اتريق|ضحك عليا|وعدني|كذب|بينرفزني|بيزن|بيضغط|مكلمنيش|اعتذر|سخر|قلل مني|رفض|فصلوني|مش لاقي شغل|امتحان|فلوس|مرض|مش نايم|قعدت|رحت|جيت|كلمت|قولت|بعت|سيبت|قافل|مش عايز اقعد|مش بثق|بيوزع|بيسال|بيتكلم|بينفذش|محصلش)/;
  var SPLIT_AND = /\s+و(?=(?:بقيت|رحت|قعدت|اتكلمت|اتخانقت|مش|بعد|كمان|قال|قولت|جربت|حاولت|كنت|انا|هو|هي|بقى|بقت|لسه|النهارده|امبارح|بعدين|دلوقتي|قافل|بقي|وات))/;
  function clauses(text) {
    var parts = [];
    String(text || '').split(/[.،!؟\n]+/).forEach(function (seg) {
      seg.split(SPLIT_AND).forEach(function (p) { p = p.trim(); if (p.length >= 4) parts.push(p); });
    });
    return parts;
  }
  function situationOf(text, known) {
    var best = null, bs = -1;
    clauses(text).forEach(function (p) {
      var s = 0, n = N(p);
      if (SIT.test(n)) s += 3;
      if (personOf(p)) s += 2;
      if (known && n.indexOf(N(known)) >= 0) s += 2;
      if (emotionsOf(p).length) s += 1;
      s += Math.min(2, p.split(' ').length / 7);
      if (s > bs) { bs = s; best = p; }
    });
    if (!best) return null;
    best = best.replace(/^(انا|أنا|هو|هي|بس|طيب|الصراحه|بصراحه|يعني)\s+/, '');
    return trim(best, 12);
  }
  var WHEN = ['امبارح', 'النهارده', 'من يومين', 'من اسبوع', 'من شهر', 'من سنه', 'الصبح', 'بالليل', 'الاسبوع اللي فات', 'من زمان'];
  function whenOf(text) {
    var t = N(text);
    for (var i = 0; i < WHEN.length; i++) if (t.indexOf(N(WHEN[i])) >= 0) return WHEN[i];
    return null;
  }
  var YES = /^(اه|أه|ايوه|ايوا|ايوة|اكيد|طبعا|بعتبر|فيه|كتير|جدا|صح|مظبوط)(\s|$)/;
  var NO = /^(لا|لأ|مفيش|مش|معرفش|مش عارف|ولا حاجه|خلاص)(\s|$)/;

  /* ================= استكشاف منظم ================= */
  var DOMAINS = [
    { id: 'onset', ask: function () { return ['الموضوع ده بدأ من امتى؟', 'الحكاية دي بدأت إمتى تقريبًا؟']; } },
    { id: 'pattern', ask: function () { return ['إمتى بيزيد عليك أكتر؟', 'فيه أوقات بيرتاح فيها شوية؟']; } },
    { id: 'intensity', ask: function () { return ['لو حطيت الإحساس ده على ١٠، هو كام دلوقتي؟', 'من ١٠، إحساسك ده قد إيه؟']; } },
    { id: 'sleep', ask: function () { return ['نومك اتأثر بالحكاية دي؟', 'بتنام إزاي اليومين دول؟']; } },
    { id: 'daily', ask: function () { return ['الشغل أو الدراسة اتأثروا؟', 'بتقدر تخلص اللي وراك زي الأول؟']; } },
    { id: 'out', ask: function () { return ['بتقدر تنزل وتخرج زي عادتك؟', 'بقيت بتقعد في البيت أكتر؟']; } },
    { id: 'people', ask: function () { return ['الموضوع ده مأثر في علاقتك بالناس؟', 'قربك من الناس اتغير؟']; } },
    { id: 'thoughts', ask: function () { return ['فيه فكرة بتتكرر في دماغك ومش عارف تبعدها؟', 'فيه كلام بيعدي في دماغك على طول؟']; } },
    { id: 'control', ask: function () { return ['فيه لحظات حسيت إنك مش مسيطر على نفسك؟', 'حصلت لحظة خفت فيها من نفسك؟']; } },
    { id: 'past', ask: function () { return ['حصل حاجة زي دي معاك قبل كده؟', 'دي أول مرة تحس كده؟']; } },
    { id: 'network', ask: function () { return ['فيه حد قريب منك يعرف بالحكاية دي؟', 'مين أقرب حد ليك دلوقتي؟']; } },
    { id: 'helps', ask: function () { return ['إيه اللي بيخفف عنك شوية دلوقتي؟', 'فيه حاجة بتريحك لو عملتها؟']; } },
    { id: 'tried', ask: function () { return ['جربت حاجة عشان الموضوع ده؟', 'عملت إيه من نفسك لحد دلوقتي؟']; } },
    { id: 'risk', ask: function () { return ['سؤال مباشر ومهم، ومش هلف حوله: فيه وقت حسيت إنك عايز تأذي نفسك؟']; } }
  ];

  function rot(list, used, key) {
    for (var i = 0; i < list.length; i++) if (!used[key + list[i]]) { used[key + list[i]] = 1; return list[i]; }
    return null;
  }
  var BANNED = /(أنا فاهم إن|انا فاهم ان|من المهم إننا|شكرا لمشاركتك|شكرًا|أنا هنا عشان|مشاعرك مهمة|أتفهم شعورك|اتفهم شعورك|حاسس بيك|إنت قوي|انت قوي|كل حاجة هتبقى تمام|هتبقى تمام|لا تقلق|متحملش هم)/g;
  function style(s) {
    var t = String(s || '')
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
      .replace(BANNED, '')
      .replace(/\s{2,}/g, ' ')
      .replace(/\s+([،.!؟])/g, '$1')
      .trim();
    // جملة واحدة للتعليق قبل السؤال
    var qi = t.search(/[؟?]/);
    if (qi > 0) {
      var head = t.slice(0, qi + 1), tail = t.slice(qi + 1);
      var sentences = head.split(/(?<=[.!؟])\s+/);
      if (sentences.length > 2) head = sentences.slice(-2).join(' ');
      t = (head + tail).replace(/\s{2,}/g, ' ').trim();
    }
    return t;
  }
  function oneQuestion(s) {
    var idx = s.search(/[؟?]/);
    if (idx < 0) return s;
    return s.slice(0, idx + 1) + s.slice(idx + 1).replace(/[؟?]/g, '،');
  }
  function newState() {
    return { facts: {}, emos: [], asked: {}, used: {}, turns: 0, summarized: false, offered: false,
      switched: false, key: '', sits: [], lastDomain: null, hiddenEmo: null, picture: {}, pendingRisk: false };
  }

  function absorb(st, text) {
    var p = personOf(text);
    if (p && !st.facts.who) st.facts.who = p;
    var s = situationOf(text, st.facts.who && st.facts.who.name);
    if (s && !st.facts.what) st.facts.what = s;
    if (s) st.sits.push(s);
    var w = whenOf(text);
    if (w && !st.facts.when) st.facts.when = w;
    if (/(مش نايم|مش قادر انام|مش مركز|مش قادر اشتغل|مش قادر اكل)/.test(N(text))) st.facts.impact = true;
    return p;
  }

  function reflect(st, text, emos, sit, prevEmo) {
    var used = st.used, newEmo = emos.length ? emos[0] : null;
    if (st.hiddenEmo && newEmo === st.hiddenEmo && sit) {
      var h = rot(['«' + sit + '» — كلمة «عادي» دي ساعات بتخبي تعب أكتر من أي كلام.',
        '«' + sit + '». اليوم اللي مفيش فيه حاجة بيكون ساعات أتقل من اللي فيه مشكلة.'], used, 'rh');
      if (h) return h;
    }
    if (newEmo && prevEmo && newEmo !== prevEmo) {
      var ch = rot(['قبل شوية كنت بتقول ' + prevEmo + '، ودلوقتي ' + newEmo + '.',
        'إحساسك اتغير من ' + prevEmo + ' لـ' + newEmo + '.'], used, 'rc');
      if (ch) return ch;
    }
    if (sit && newEmo && newEmo !== prevEmo) {
      var line = EMO_LINE[newEmo];
      var r = rot(['«' + sit + '» — ' + line[0] + '، وده باين في كلامك.',
        'يعني «' + sit + '». ' + line[1] + '.',
        '«' + sit + '» — و' + line[0] + ' حقيقي.'], used, 're');
      if (r) return r;
    }
    if (sit) {
      var q = rot(['«' + sit + '» — سامعك.', 'يعني «' + sit + '».', '«' + sit + '».',
        'سامع «' + sit + '».', '«' + sit + '» — الكلام ده واصلني.', '«' + sit + '» — وده مش كلام سهل تقوله.',
        '«' + sit + '».', 'فاهم. «' + sit + '».', '«' + sit + '» — ماشي، وصلني.',
        '«' + sit + '». خد وقتك، أنا معاك.'], used, 'rq');
      if (q) return q;
    }
    if (newEmo) {
      var e = rot(['واضح إن جواك ' + newEmo + ' دلوقتي.', 'سامع ' + newEmo + ' في كلامك.'], used, 're2');
      if (e) return e;
    }
    return null;
  }

  function nextDomain(st) {
    var a = st.asked, pic = st.picture;
    for (var i = 0; i < DOMAINS.length; i++) {
      var d = DOMAINS[i];
      if (a[d.id]) continue;
      if (d.id === 'risk' && st.turns < 4) continue;
      if (d.id === 'risk' && pic.risk) continue;
      if (d.id === 'onset' && pic.onset) continue;
      return d;
    }
    return null;
  }

  function recordAnswer(st, text) {
    var id = st.lastDomain;
    if (!id) return;
    var t = N(text);
    var val = trim(text, 14);
    if (N(text).split(' ').length > 16) { st.lastDomain = null; return; }
    if (id === 'intensity') {
      var m = /(\d{1,2})/.test(digits(t)) && !/(شهر|سنه|سنة|اسبوع|يوم|ساعه|ساعة|دقيقه)/.test(t) ? digits(t).match(/(\d{1,2})/) : null;
      if (m) st.picture.intensity = parseInt(m[1], 10);
      else if (/(كتير|جدا|اوي|شديد)/.test(t)) st.picture.intensity = 9;
      else if (/(متوسط|عادي|شويه)/.test(t)) st.picture.intensity = 5;
      else st.picture.intensity = st.picture.intensity || null;
    } else if (id === 'risk' || id === 'control') {
      if (YES.test(t)) st.picture[id] = val;
      else if (NO.test(t)) st.picture[id] = 'لأ';
    } else if (id === 'sleep' || id === 'daily' || id === 'out' || id === 'people') {
      if (YES.test(t)) st.picture[id] = val;
      else if (NO.test(t)) st.picture[id] = 'مش متأثر';
    } else {
      if (!st.picture[id]) st.picture[id] = val;
    }
    st.lastDomain = null;
  }

  function summarize(st) {
    var f = st.facts, p = st.picture, bits = [];
    if (f.what) bits.push('«' + trim(f.what, 8) + '»');
    if (f.who) bits.push('مع ' + plabel(f.who));
    if (st.emos.length) bits.push('وإن جواك ' + st.emos[st.emos.length - 1]);
    if (p.intensity) bits.push('وإن شدته ' + p.intensity + ' من ١٠');
    if (p.sleep && p.sleep !== 'مش متأثر') bits.push('ونومك متأثر');
    if (p.daily && p.daily !== 'مش متأثر') bits.push('وشغلك/دراستك متأثرين');
    var body = bits.join('، ');
    return rot(['خليني أقول اللي فهمته: ' + body + '. صح كده؟',
      'أفهم من كلامك: ' + body + '. قريب من اللي حاسس بيه؟'], st.used, 's') || ('اللي فهمته: ' + body + '. صح كده؟');
  }

  function needsDoctor(st) {
    var p = st.picture, impacts = 0;
    ['sleep', 'daily', 'out', 'people'].forEach(function (k) { if (p[k] && p[k] !== 'مش متأثر') impacts++; });
    return (p.intensity && p.intensity >= 8) || impacts >= 3 || !!p.control;
  }

  function build(text, ctx, base) {
    var sid = ctx.sessionId || 'default';
    var st = STATE[sid] || (STATE[sid] = newState());
    st.turns++;
    var emos = emotionsOf(text);
    var prevEmo = st.emos.length ? st.emos[st.emos.length - 1] : null;
    var p = absorb(st, text);
    var sit = situationOf(text, st.facts.who && st.facts.who.name);
    st.hiddenEmo = (!explicitEmos(text).length && emos.length) ? emos[0] : null;
    emos.forEach(function (e) { if (st.emos[st.emos.length - 1] !== e) st.emos.push(e); });
    if (st.pendingRisk) {
      st.pendingRisk = false;
      var ans = N(text);
      if (/^(اه|أه|ايوه|ايوا|اكيد|مره|فكرت|حاولت|بحس|ساعات)(\s|$)/.test(ans)) {
        st.picture.risk = trim(text, 14);
        return { text: ctx.crisis || 'اللي قلت لي ده مهم جدًا، ومش هسيبه يعدي. إنت مش لوحدك فيه. كلم ١٦٣٢٨ دلوقتي، مجاني وشغال ٢٤ ساعة، وممكن تحكي معاهم بنفس الطريقة اللي بتحكي معايا. وإنت قاعد هنا، إيه اللي بيخلي الفكرة دي تيجي؟', quick: ['هكلم', 'مش دلوقتي'], mode: 'check' };
      }
      if (/(مش عارف|مش متأكد|ممكن|خايف من نفسي)/.test(ans)) {
        st.picture.risk = 'مش متأكد';
        return { text: 'مش لازم تكون متأكد. بس لو فيه لحظة حسيت إنك مش ضامن نفسك، كلم ١٦٣٢٨ حالًا. دلوقتي: إيه أكتر حاجة بتقرّبك من الإحساس ده؟', quick: ['هكلم', 'مش دلوقتي'], mode: 'check' };
      }
      st.picture.risk = 'لأ';
    }
    recordAnswer(st, text);

    var key = pkey(p);
    if (st.key && key && key !== st.key && !st.summarized && !st.switched) {
      st.switched = true;
      return { text: 'سامع إن فيه حكاية تانية. نكمل الأولى الأول ولا نبدأ في دي؟', quick: ['نكمل الأولى', 'نبدأ في دي'], mode: 'talk' };
    }
    if (!st.key && key) st.key = key;

    if (st.summarized && !st.offered && N(text).split(' ').length <= 4 && /^(اه|أه|ايوه|صح|مظبوط|تقريبا|ماشي|قريب|اكيد|تمام)(\s|$)/.test(N(text))) {
      st.offered = true; st.offerUsed = true;
      var step = ctx.step || 'اكتب في ورقة ٣ سطور عن اللي حصل النهارده، من غير ترتيب.';
      var lead = needsDoctor(st)
        ? 'اللي إنت فيه ده كبير، ومش لازم تشيله لوحدك. دكتور نفسي حقيقي هيفرق معاك، وأنا مش بديل عنه. '
        : '';
      return { text: lead + 'ولو حابب، حاجة صغيرة واحدة: ' + step + ' تحب نجربها؟', quick: ['يلا', 'مش دلوقتي'], mode: 'offer' };
    }

    var r = reflect(st, text, emos, sit, prevEmo);

    if (!st.summarized && st.turns >= 6 && st.turns % 5 === 0 && st.facts.what) {
      st.summarized = true;
      return { text: (r ? r + ' ' : '') + summarize(st), quick: ['أه صح', 'لأ مش بالظبط'], mode: 'talk' };
    }

    var dom = nextDomain(st);
    var q = null;
    if (dom) {
      q = rot(dom.ask(), st.used, 'd:' + dom.id) || dom.ask()[0];
      st.asked[dom.id] = 1;
      st.lastDomain = dom.id;
      if (dom.id === 'risk') st.pendingRisk = true;
    } else {
      q = rot(['إيه اللي نفسك تقوله ومقولتوش لحد؟', 'إيه اللي مش قادر تقوله لحد دلوقتي؟',
        'لو الحكاية دي تتكرر، إيه اللي نفسك يتغير فيها؟'], st.used, 'deep') || 'إيه اللي في دماغك دلوقتي؟';
    }
    if (!r && !q) return base;
    var out = [r, q].filter(Boolean).join(' ');
    return { text: style(oneQuestion(out)), quick: null, mode: 'talk' };
  }

  function pictureOf(sid) {
    var st = STATE[sid || 'default'];
    if (!st) return null;
    var p = st.picture;
    return {
      main: st.facts.what || null, person: plabel(st.facts.who) || null,
      emotions: st.emos.slice(-5), intensity: p.intensity || null,
      impact: { sleep: p.sleep || null, daily: p.daily || null, out: p.out || null, people: p.people || null },
      thoughts: p.thoughts || null, control: p.control || null, past: p.past || null,
      network: p.network || null, helps: p.helps || null, tried: p.tried || null,
      risk: p.risk || null, onset: p.onset || null, pattern: p.pattern || null,
      unclear: DOMAINS.filter(function (d) { return !st.asked[d.id]; }).map(function (d) { return d.id; }),
      doctorSuggested: needsDoctor(st)
    };
  }

  window.FadMind = {
    reply: function (text, ctx, engine) {
      var base = engine.replyTo(text, ctx);
      if (!base) return base;
      var sid = ctx.sessionId || 'default';
      if (base.mode === 'offer' || base.mode === 'step') {
        var sx = STATE[sid];
        if (!sx || !sx.offered) base = { text: '', mode: 'talk' };
        else if (base.mode === 'offer' && sx.offerUsed) base = { text: '', mode: 'talk' };
      }
      if (base.mode !== 'talk') return base;
      var t = String(text || '').trim();
      if (!t) return base;
      var st0 = STATE[sid];
      var words = N(t).split(' ').filter(Boolean).length;
      if (words <= 2 && t.length < 14) {
        if (!st0 || !st0.turns) return base;
        if (/^(اه|أه|ايوه|صح|مظبوط|تمام|ماشي|اكيد|قريب|مش عارف|مش متاكد|لأ|لا)(\s|$)/.test(N(t))) {
          var dom0 = nextDomain(st0);
          st0.turns++;
          recordAnswer(st0, t);
          if (dom0) {
            st0.asked[dom0.id] = 1; st0.lastDomain = dom0.id;
            if (dom0.id === 'risk') st0.pendingRisk = true;
            return { text: dom0.ask()[0], mode: 'talk' };
          }
          var dq = rot(['إيه اللي نفسك تقوله ومقولتوش لحد؟', 'إيه اللي مش قادر تقوله لحد دلوقتي؟'], st0.used, 'deep2') || 'إيه اللي في دماغك دلوقتي؟';
          return { text: dq, mode: 'talk' };
        }
        return base;
      }
      return build(t, ctx, base) || base;
    },
    picture: pictureOf,
    emotionsOf: emotionsOf,
    reset: function (sid) { delete STATE[sid || 'default']; }
  };
})();
