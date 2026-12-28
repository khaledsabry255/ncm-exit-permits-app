/* ============================================================
   رسم التصريح: خلفية الورد نفسها + البيانات بولد في أماكنها
   الخلفية والأماكن جايين من templates.js (اتولّدوا من ملفات الورد)
   ============================================================ */

(function () {
  'use strict';

  var FONT = '"NCM Serif", "Times New Roman", serif';
  var bgCache = {};

  function loadBg(id) {
    if (bgCache[id]) return bgCache[id];
    bgCache[id] = new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      // فشلت مرة: المرة الجاية تتجاب من الأول (كانت بتفضل فاشلة لحد ما البرنامج يتقفل)
      img.onerror = function (e) { delete bgCache[id]; reject(e); };
      img.src = window.TEMPLATES[id].bg;
    });
    return bgCache[id];
  }

  function fontReady() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all([
      document.fonts.load('bold 40px "NCM Serif"', 'Aa'),
      document.fonts.load('bold 40px "NCM Serif"', 'ابت')
    ]).catch(function () {});
  }

  var AR = /[؀-ۿ]/;
  var LATIN = /[A-Za-z]/;
  function isRtl(s) {
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      if (AR.test(c)) return true;
      if (LATIN.test(c)) return false;
    }
    return false;
  }

  function dateText(d) {
    var dd = String(d.dateD || '').trim(), mm = String(d.dateM || '').trim(), yy = String(d.dateY || '').trim();
    if (!dd && !mm && !yy) return '';
    return (dd || '    ') + ' / ' + (mm || '    ') + ' / ' + yy;
  }

  /* قيمة كل خانة من البيانات */
  function valueFor(key, d) {
    if (key === 'date') return dateText(d);
    if (key === 'appNo') return d.appNo || '';
    if (key === 'unload') return d.unloadPlace || '';
    if (key === 'purpose') return d.purpose || '';
    var p = key.split('.');
    if (p[0] === 'items') {
      var it = (d.items || [])[+p[1]];
      return it ? (it[p[2]] || '') : '';
    }
    if (p[0] === 'driver') return (d.driver || {})[p[1]] || '';
    if (p[0] === 'sigNames') return (d.sigNames || [])[+p[1]] || '';
    if (p[0] === 'sigTitle') return (d.sigTitles || [])[+p[1]] || '';
    return '';
  }

  // سطور الخانة: كل سطر بكلامه واتجاهه
  function linesOf(raw) {
    return String(raw == null ? '' : raw).replace(/\r/g, '').split('\n')
      .map(function (s) { return s.trim(); }).filter(function (s) { return s; })
      .map(function (s) { return { t: s, rtl: isRtl(s) }; });
  }
  // السطر اللي أعرض من maxW بينزل باقيه تحته (كلمة كلمة ، زي الورد)
  function wrap(ctx, lines, maxW) {
    var out = [];
    lines.forEach(function (l) {
      var cur = '';
      l.t.split(/\s+/).forEach(function (w) {
        var t = cur ? cur + ' ' + w : w;
        if (cur && ctx.measureText(t).width > maxW) { out.push({ t: cur, rtl: l.rtl }); t = w; }
        cur = t;
      });
      out.push({ t: cur, rtl: l.rtl });
    });
    return out;
  }

  function drawField(ctx, f, raw) {
    var all = linesOf(raw), lines = all;
    if (!lines.length) return;

    var size = f.size;
    var pad = f.size * 0.25;
    var maxW = (f.cell[2] - f.cell[0]) - pad * 2;
    var maxH = (f.cell[1] != null && f.cell[3] != null) ? (f.cell[3] - f.cell[1]) - pad : null;

    function inside(sz) {
      return lines.every(function (l) { return ctx.measureText(l.t).width <= maxW; }) &&
        !(maxH && lines.length > 1 && lines.length * sz * 1.15 > maxH);
    }
    // بيصغر لحد ما يدخل. الطويل أوي بيتقسم سطرين جوّه خانته — كان بيطلع بره الخانة على اللي جنبها
    function fits(sz) {
      ctx.font = 'bold ' + sz + 'px ' + FONT;
      lines = all;
      if (inside(sz) || !maxH) return inside(sz);
      lines = wrap(ctx, all, maxW);
      return inside(sz);
    }
    while (!fits(size) && size > f.size * 0.45) size *= 0.95;

    ctx.font = 'bold ' + size + 'px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#000';
    var lh = size * 1.15;
    // لو الحجم صغر، نخلّي منتصف السطر في نفس المكان
    var shift = (f.size - size) * 0.35;
    var ys = [];
    if (f.lines && f.lines.length === lines.length) {
      // نفس عدد سطور الورد: كل سطر في مكانه بالظبط
      ys = f.lines.map(function (y) { return y - shift; });
    } else {
      var mid = f.lines ? (f.lines[0] + f.lines[f.lines.length - 1]) / 2 : f.by;
      for (var j = 0; j < lines.length; j++) ys.push(mid - shift + (j - (lines.length - 1) / 2) * lh);
    }
    for (var k = 0; k < lines.length; k++) {
      ctx.direction = lines[k].rtl ? 'rtl' : 'ltr';
      if (f.align === 'right') {
        // بيبدأ من مكان ثابت يمين (زي التاريخ بعد «التاريخ :» في الإقرار)
        // ومن اليمين للشمال: اليوم جنب «التاريخ :» والسنة آخر حاجة — زي نقط الورد
        ctx.direction = 'rtl';
        ctx.textAlign = 'right';
        ctx.fillText(lines[k].t, f.rx, ys[k]);
        ctx.textAlign = 'center';
      } else {
        ctx.fillText(lines[k].t, f.cx, ys[k]);
      }
    }
  }

  /* يرجّع canvas بالحجم الكامل (400 dpi) */
  window.renderPermit = function (formId, data) {
    var T = window.TEMPLATES[formId];
    return Promise.all([loadBg(formId), fontReady()]).then(function (r) {
      var img = r[0];
      // الورقة بنفس مقاس صورة الورد بالبكسل بالظبط (من غير أي تكبير أو تصغير)
      var c = document.createElement('canvas');
      c.width = img.naturalWidth || T.w;
      c.height = img.naturalHeight || T.h;
      var ctx = c.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0);
      Object.keys(T.fields).forEach(function (key) {
        var f = T.fields[key];
        if (key === 'appNo') {
          f = { cx: f.cx, by: f.by - f.size * 0.08, size: f.size, cell: f.cell };
        }
        drawField(ctx, f, valueFor(key, data));
      });
      return c;
    });
  };

  /* نسخة الكمبيوتر بس: الطباعة من الورد ، والورد بينزّل الكلام الطويل سطر تاني فالصف
     بيطول. لو الصفوف طولت عن المكان الفاضي تحت ، التصريح كان بيطلع ورقتين (4 أصناف
     بملاحظات طويلة) — ساعتها بس الكلام الطويل بيصغر لحد ما الورقة تبقى واحدة.
     والكلمة أو الرقم اللي أعرض من خانته بيصغر (الورد كان بيقسمه من النص).
     بيرجّع { اسم الخانة: أكبر حجم بالنقطة } ، أو null لو مفيش داعي.
     كل الأرقام بالنقطة ومتقاسة من الورد نفسه:
       ROOM  الفاضي تحت الجدول في كل ورقة
       WORD  [حجم الخط ، ارتفاع السطر ، اللي الصف بيشيله من غير ما يطول]
     (الخانة اللي بتصغر سطورها بتبقى أقرب لبعض ، في fill_docx.py) */
  var ROOM = { general: 10, general3: 30, general2: 49, general1: 69, radsh: 46, kasah: 46, waste: 46 };
  var WORD = {
    general: { unload: [12, 12.7, 21], purpose: [10, 10.6, 31.5], items: [12, 16.1, 16.1], driver: [12, 16.1, 16.1] },
    fixed: { unload: [11, 11.6, 21], purpose: [12, 12.7, 31.8], items: [12, 16.1, 29.5], driver: [10, 13.4, 15.2], phone: [12, 16.1, 16.1] }
  };
  window.fitWord = function (formId, data) {
    var F = window.TEMPLATES[formId].fields, W = WORD[/^general/.test(formId) ? 'general' : 'fixed'];
    var ctx = document.createElement('canvas').getContext('2d'), cells = [], out = null;
    if (!ROOM[formId]) return null;
    function font(pt) { ctx.font = 'bold ' + pt * 10 + 'px ' + FONT; }      // ×10 عشان القياس يبقى أدق
    Object.keys(F).forEach(function (key) {
      var p = key.split('.'), m = W[p[1]] || W[p[0]], lines = linesOf(valueFor(key, data));
      if (!m || !lines.length) return;
      // عرض الخانة (400 نقطة في البوصة) من غير هامشها ، وشعرة أقل عشان الورد لو قسم السطر بدري
      var c = { key: key, row: p.length > 1 ? p[0] + p[1] : 'head', m: m, lines: lines, k: 1,
                w: ((F[key].cell[2] - F[key].cell[0]) * 0.18 - 10) * 9.7 };
      font(m[0]);
      lines.forEach(function (l) {
        l.t.split(/\s+/).forEach(function (w) { c.k = Math.min(c.k, Math.max(0.45, c.w / ctx.measureText(w).width)); });
      });
      cells.push(c);
    });
    function grow(c) {                                // الخانة بتطوّل الصف قد إيه
      font(c.m[0] * c.k);
      return wrap(ctx, c.lines, c.w).length * c.m[1] * c.k * (c.k < 1 && c.row !== 'head' ? 0.86 : 1) - c.m[2];
    }
    for (var k = 1; k > 0.35; k -= 0.05) {
      var rows = {}, sum = 0;
      cells.forEach(function (c) {
        var g = grow(c);
        if (g > 0 && c.k > k) { c.k = k; g = grow(c); }      // اللي دخل في صفه خلاص مبيصغرش تاني
        rows[c.row] = Math.max(rows[c.row] || 0, g);
      });
      Object.keys(rows).forEach(function (r) { sum += rows[r]; });
      if (sum <= ROOM[formId]) break;
    }
    cells.forEach(function (c) { if (c.k < 1) (out = out || {})[c.key] = Math.floor(c.m[0] * c.k * 2) / 2; });
    return out;
  };

  /* عدد صفوف الأصناف والتوقيعات في كل ورقة */
  window.templateRows = function (formId) {
    var f = window.TEMPLATES[formId].fields, items = 0, sigs = 0;
    Object.keys(f).forEach(function (k) {
      var m = /^items\.(\d+)\.desc$/.exec(k);
      if (m) items = Math.max(items, +m[1] + 1);
      m = /^sigNames\.(\d+)$/.exec(k);
      if (m) sigs = Math.max(sigs, +m[1] + 1);
    });
    return { items: items, sigs: sigs };
  };
})();
