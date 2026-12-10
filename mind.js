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
    // نفي الإحساس بيتقلب: «مش مبسوط» مش راحة
    if (/(مش|غير)\s+(مبسوط|مرتاح|فرحان|كويس)/.test(t)) out.push('حزن');
    if (/(مش|غير)\s+قادر\s+انام|مش\s+مرتاح\s+في\s+نومي/.test(t) && out.indexOf('تعب') < 0) out.push('تعب');
    if (out.length) return out;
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

  var TOPICS = [
    { id: 'شغل', re: /(شغل|مدير|شركه|زمايلي|مرتب|عميل|مشروع|اجتماع|شيفت)/, line: 'والشغل لما ياخد أكتر من اللي بيديه، بيتهد الواحد.', label: 'الشغل' },
    { id: 'أهل', re: /(بابا|ماما|ابويا|امي|اخويا|اختي|اهلي|البيت|ابن عمي|ابن خالتي)/, line: 'وكلام أهل البيت بيلزق في الواحد أكتر من أي حد.', label: 'أهل البيت' },
    { id: 'صحاب', re: /(صاحبي|صاحبتي|صحابي|اصحابي|زميلي)/, line: 'ولما الصاحب يخيب، بيوجع أكتر من الغريب.', label: 'الصحاب' },
    { id: 'حب', re: /(خطيبتي|خطيبي|مراتي|جوزي|حبيبي|حب)/, line: 'والحكاية مع حد قريب من القلب بتاخد أكتر من حقها.', label: 'الحب' },
    { id: 'فلوس', re: /(فلوس|مصاريف|قرض|مرتب|ايجار|قسط)/, line: 'والفلوس لما تبقى هي المشكلة، كل حاجة بتبان أتقل.', label: 'الفلوس' },
    { id: 'دراسه', re: /(دراسه|جامعه|امتحان|مذاكره|كليه|ثانويه)/, line: 'والدراسة لما تضغط، بتوكل اليوم كله.', label: 'الدراسة' },
    { id: 'جسم', re: /(نوم|اكل|جسمي|صداع|تعبان|مرض)/, line: 'والجسم بيقول كفايته قبل الدماغ ما تقول.', label: 'الجسم' }
  ];
  function topicOf(text) {
    var t = N(text);
    for (var i = 0; i < TOPICS.length; i++) if (TOPICS[i].re.test(t)) return TOPICS[i];
    return null;
  }
  var OBS = {
    'زهق': ['الزهق مش حاجة صغيرة، ده تعب من نفس الحكاية كل يوم.'],
    'خوف': ['الخوف بيلزق في الجسم، مش في الكلام بس.'],
    'ذنب': ['الذنب بيوجع حتى لو إنت مش غلطان.'],
    'حزن': ['الحزن مش محتاج سبب كبير عشان يوجع.'],
    'غضب': ['وتحت الغضب عادةً حاجة مظلومة.'],
    'كسوف': ['الكسوف بيقعد جواك بعد ما الموقف يخلص.'],
    'قهر': ['والقهر أصعب لما مفيش حد شايف.'],
    'وحدة': ['الوحدة اللي وسط الناس أصعب من الوحدة لوحدك.'],
    'تعب': ['اللي إنت فيه استنزاف، مش دلع ولا كسل.'],
    'انكسار': ['الانكسار تقيل على القلب، وبياخد وقت.'],
    'ارتياح': ['والراحة محتاجة حد يحافظ عليها.'],
    'حيرة': ['ولما مفيش طريق واضح، كل حاجة بتبان تقيلة.']
  };
  function wordsOf(t) { return N(t).split(' ').filter(Boolean); }
  function parrots(out, text) {
    var a = wordsOf(text), b = ' ' + N(out) + ' ';
    if (a.length < 5) return false;
    for (var i = 0; i + 5 <= a.length; i++) {
      if (b.indexOf(' ' + a.slice(i, i + 5).join(' ') + ' ') >= 0) return true;
    }
    return false;
  }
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
      switched: false, key: '', sits: [], lastDomain: null, hiddenEmo: null, picture: {}, pendingRisk: false,
      refusals: 0, quiet: false };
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
    var used = st.used;
    var emo = emos.length ? emos[0] : null;          // إحساس الرسالة دي بس، مش القديم
    var tp = topicOf(text);
    var pl = personOf(text) ? plabel(st.facts.who) : null;
    if (!emo && !tp && !pl) return null;             // مفيش حاجة جديدة: نسأل على طول

    if (emo && prevEmo && emo !== prevEmo) {
      var ch = rot(['الإحساس في كلامك اتغير من ' + prevEmo + ' لـ' + emo + '.',
        'لما بدأت كنت ' + prevEmo + '، ودلوقتي باين فيك ' + emo + '.'], used, 'rc');
      if (ch) return ch;
    }
    if (pl && emo && /(كسوف|قهر|غضب|حزن|ذنب)/.test(emo)) {
      var pw = rot(['ولما الحكاية تكون مع ' + pl + '، بتبان أتقل.',
        'وكونها من ' + pl + ' بالذات بتفرق كتير.'], used, 'rp');
      if (pw) return pw;
    }
    if (emo && OBS[emo]) {
      var o = rot([OBS[emo][0]], used, 'ro:' + emo);
      if (o) return o;
    }
    if (tp) {
      var t2 = rot([tp.line], used, 'rt:' + tp.id);
      if (t2) return t2;
    }
    if (emo) return rot(['واضح إن جواك ' + emo + ' دلوقتي.', 'فيه ' + emo + ' واضح في كلامك.'], used, 're3');
    if (pl) return rot(['الحكاية مع ' + pl + ' باينة إنها واخدة منك.'], used, 'rp2');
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
    var tp = st.topic;
    bits.push(tp ? ('الضغط اللي جاي من ' + tp.label + ' واخد منك كتير') : 'اللي إنت فيه واخد منك كتير');
    if (st.emos.length) bits.push('وإن جواك ' + st.emos[st.emos.length - 1]);
    if (p.intensity) bits.push('وإن شدته ' + p.intensity + ' من ١٠');
    if (p.sleep && p.sleep !== 'مش متأثر') bits.push('ونومك متأثر');
    if (p.daily && p.daily !== 'مش متأثر') bits.push('والشغل ماشي بالعافية');
    if (f.who) bits.push('وإن الحكاية كلها مع ' + plabel(f.who));
    var body = bits.join('، ');
    return rot(['خليني أقول اللي فهمته: ' + body + '. صح كده؟',
      'أفهم من كلامك: ' + body + '. قريب كده؟'], st.used, 's') || ('اللي فهمته: ' + body + '. صح كده؟');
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
      var lead = needsDoctor(st)
        ? 'اللي إنت فيه ده كبير، ومش لازم تشيله لوحدك. دكتور نفسي حقيقي هيفرق معاك، وأنا مش بديل عنه. '
        : '';
      return { text: lead + 'تحب نكمل في حاجة تانية ولا نوقف هنا؟', quick: ['نكمل', 'نوقف هنا'], mode: 'talk' };
    }

    var r = reflect(st, text, emos, sit, prevEmo);

    var answered = DOMAINS.filter(function (d) { return st.asked[d.id]; }).length;
    if (!st.summarized && st.turns >= 8 && answered >= 5 && st.turns % 4 === 0) {
      st.summarized = true;
      return { text: (r ? r + ' ' : '') + summarize(st), quick: ['أه صح', 'لأ مش بالظبط'], mode: 'talk' };
    }

    if (st.quiet) {
      var soft = reflect(st, text, emos, sit, prevEmo) || 'أنا سامعك.';
      return { text: style(soft), quick: null, mode: 'talk' };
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
        'لو الحكاية دي تتكرر، إيه اللي نفسك يتغير فيها؟', 'إيه اللي محتاج حد يسمعه منك دلوقتي؟',
        'إيه أصعب حاجة في اللي إنت فيه دلوقتي؟'], st.used, 'deep') || 'تحب نكمل في حاجة تانية؟';
    }
    if (!r && !q) return base;
    var out = [r, q].filter(Boolean).join(' ');
    out = style(oneQuestion(out));
    if (parrots(out, text)) {
      var fb = OBS[(emos[0] || st.emos[st.emos.length - 1] || '')] || ['فاهم اللي بتقوله.'];
      out = style(oneQuestion(fb[0] + ' ' + q));
    }
    return { text: out, quick: null, mode: 'talk' };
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
      if (base.mode === 'offer' || base.mode === 'step') base = { text: '', mode: 'talk' };
      if (base.mode !== 'talk') return base;
      var t = String(text || '').trim();
      if (!t) return base;
      var st0 = STATE[sid];
      if (st0 && st0.pendingRisk) {
        st0.pendingRisk = false;
        var a0 = N(t);
        if (/^(اه|أه|ايوه|ايوا|اكيد|مره|فكرت|حاولت|بحس|ساعات)(\s|$)/.test(a0)) {
          st0.picture.risk = trim(t, 14);
          return { text: 'ده مهم جدًا، ومش هسيبه يعدي. إنت مش لوحدك فيه. كلم ١٦٣٢٨ دلوقتي، مجاني وشغال ٢٤ ساعة. وإحنا هنا كمان: إيه اللي بيخلي الفكرة دي تيجي؟', quick: ['هكلم', 'مش دلوقتي'], mode: 'check' };
        }
        if (/(مش عارف|مش متأكد|ممكن|خايف من نفسي)/.test(a0)) {
          st0.picture.risk = 'مش متأكد';
          return { text: 'مش لازم تكون متأكد. بس لو فيه لحظة حسيت إنك مش ضامن نفسك، كلم ١٦٣٢٨ حالًا. إيه أكتر حاجة بتقرّبك من الإحساس ده؟', quick: ['هكلم', 'مش دلوقتي'], mode: 'check' };
        }
        st0.picture.risk = 'لأ';
      }
      var REFUSE = /^(مافيش|مفيش|ولا حاجه|مش عارف|معرفش|مش عارفه|سيبني|مش عايز اتكلم|مش عايزه اتكلم|خلاص|بطلي|مش هقول|لا|لأ)(\s|$)/;
      var words = N(t).split(' ').filter(Boolean).length;
      if (st0 && (REFUSE.test(N(t).trim()) && words <= 4)) {
        st0.refusals++;
        st0.asked.__refusal = (st0.asked.__refusal || 0) + 1;
        if (st0.refusals === 1) {
          return { text: rot(['خلاص، مفيش. مش لازم تفاصيل.', 'تمام، مفيش. مش هضغط عليك.'], st0.used, 'r1') +
            ' ' + rot(['إنت دلوقتي حاسس بإيه؟', 'ودلوقتي، إحساسك إيه؟'], st0.used, 'r2'), mode: 'talk' };
        }
        st0.quiet = true;
        var warm = rot(['مش لازم تقول حاجة. أنا هنا، ومش مستعجل عليك.',
          'خلاص. مش هنحتاج نتكلم في حاجة دلوقتي. أنا موجود.',
          'تمام. لو حبيت تحكي، أنا سامع. ولو مش حابب، ده برضو تمام.'], st0.used, 'r3') || 'أنا هنا.';
        return { text: warm, quick: ['تحب نتكلم', 'سيبني شوية'], mode: 'talk' };
      }
      if (st0 && st0.quiet && words >= 6) st0.quiet = false;
      if (words <= 2 && t.length < 14) {
        if (!st0 || !st0.turns) return base;
        st0.turns++;
        if (/^(اه|أه|ايوه|صح|مظبوط|تمام|ماشي|اكيد|قريب|مش عارف|مش متاكد|لأ|لا)(\s|$)/.test(N(t))) {
          var dom0 = nextDomain(st0);
          st0.turns++;
          recordAnswer(st0, t);
          if (dom0) {
            st0.asked[dom0.id] = 1; st0.lastDomain = dom0.id;
            if (dom0.id === 'risk') st0.pendingRisk = true;
            return { text: dom0.ask()[0], mode: 'talk' };
          }
          var dq = rot(['إيه اللي نفسك تقوله ومقولتوش لحد؟', 'إيه اللي مش قادر تقوله لحد دلوقتي؟',
            'إيه أصعب حاجة في اللي إنت فيه دلوقتي؟'], st0.used, 'deep2') || 'إيه اللي في دماغك دلوقتي؟';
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
