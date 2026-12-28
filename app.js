/* ============================================================
   تصاريح الخروج — الشاشات والإدخال والحفظ
   ============================================================ */

(function () {
  'use strict';

  /* خط الورد للكتابة على الورقة */
  var fst = document.createElement('style');
  fst.textContent = window.FONT_CSS || '';
  document.head.appendChild(fst);

  var $ = function (id) { return document.getElementById(id); };
  var el = {
    back: $('btn-back'), title: $('title'),
    home: $('screen-home'), form: $('screen-form'), prev: $('screen-preview'),
    wrap: $('sheet-wrap'), actForm: $('actions-form'), actPrev: $('actions-preview'),
    toast: $('toast'), next: $('btn-next'), nextLabel: $('next-label')
  };
  var state = { screen: 'home', form: null, data: null, canvas: null, busy: false,
                saved: false, claimed: null, formSeq: 0 };

  var ICONS = {
    doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    truck: '<path d="M2 7h12v9H2zM14 10h4.5l3.5 3.5V16h-8z"/><circle cx="6.5" cy="17.5" r="2"/><circle cx="17.5" cy="17.5" r="2"/>',
    drop: '<path d="M12 3s6.5 6.6 6.5 11.2a6.5 6.5 0 0 1-13 0C5.5 9.6 12 3 12 3z"/><path d="M9 15a3 3 0 0 0 3 3"/>',
    bin: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    reject: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
    wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3.5 17.5a2.1 2.1 0 0 0 3 3l5.8-5.8a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
    done: '<circle cx="12" cy="12" r="9"/><path d="M8 12.4l2.8 2.8L16.2 9.8"/>'
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  var NL = String.fromCharCode(10);   // سطر جديد جوّه خانة واحدة

  /* أي رقم عربي (٠-٩ أو ۰-۹) يتحوّل إنجليزي 0-9 ، والحروف المستخبية اللي بتيجي مع
     اللزق بتتشال: علامات الاتجاه (رقم متنسخ من الواتساب كان بيتقال عليه «فيه حروف») ،
     وحروف التحكم (سطر متنسخ من الورد — ملف الورد كان بيفشل بسببها) */
  var AR_DIGITS = /[٠-٩۰-۹]/g;
  var HIDDEN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u061C\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF\uFFFE\uFFFF]/g;
  function toEn(v) {
    return String(v == null ? '' : v).replace(AR_DIGITS, function (c) {
      var n = c.charCodeAt(0);
      return String(n >= 0x06F0 ? n - 0x06F0 : n - 0x0660);
    }).replace(HIDDEN, function (c) { return c < ' ' ? ' ' : ''; });
  }
  function enDeep(o) {
    if (typeof o === 'string') return toEn(o);
    if (Array.isArray(o)) return o.map(enDeep);
    if (o && typeof o === 'object') {
      var r = {};
      Object.keys(o).forEach(function (k) { r[k] = enDeep(o[k]); });
      return r;
    }
    return o;
  }
  function fmtDate(iso) {
    var p = splitISO(iso);
    return p ? p.d + ' / ' + p.m + ' / ' + p.y : '';
  }
  function esc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/"/g, '&quot;')
      .replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function toast(msg, ms) {
    el.toast.textContent = msg;
    el.toast.classList.add('on');
    clearTimeout(el.toast._t);
    el.toast._t = setTimeout(function () { el.toast.classList.remove('on'); }, ms || 2200);
  }
  function untoast(msg) { if (el.toast.textContent === msg) el.toast.classList.remove('on'); }
  // تاريخ النهارده (0) أو بعده بكام يوم
  function dayISO(add) {
    var d = new Date();
    d.setDate(d.getDate() + add);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function pad(n) { n = String(n); return n.length < 2 ? '0' + n : n; }
  function splitISO(iso) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(iso || '');
    return m ? { y: m[1], m: pad(m[2]), d: pad(m[3]) } : null;
  }

  /* ============================================================
     الرئيسية
     ============================================================ */
  function renderHome() {
    var permits = window.FORMS.filter(function (f) { return f.kind !== 'decl'; });
    var decls = window.FORMS.filter(function (f) { return f.kind === 'decl'; });
    var n = 0;
    function tile(f, label, wide) {
      return '<button class="tile rise' + (wide ? ' wide' : '') + '" data-id="' + f.id + '" style="--c:' + f.color +
        ';animation-delay:' + (n++ * 70) + 'ms">' +
        '<span class="ico"><svg viewBox="0 0 24 24">' + ICONS[f.icon] + '</svg></span>' +
        '<span class="tt"><span class="k">' + label + '</span><span class="n">' + f.short + '</span></span>' +
        '</button>';
    }
    var h = '<div class="hero rise"><img src="logo.png" alt="NCM"></div>';
    h += '<h2 class="sect-h rise" style="animation-delay:' + (n++ * 70) + 'ms">تصاريح الخروج</h2>';
    h += '<div class="grid permits">';
    permits.forEach(function (f) { h += tile(f, 'تصريح خروج'); });
    h += '</div>';
    if (decls.length) {
      h += '<h2 class="sect-h rise" style="animation-delay:' + (n * 70) + 'ms">الإقرارات</h2>';
      h += '<div class="grid decls">';
      decls.forEach(function (f) { h += tile(f, 'إقرار تصريح خروج', true); });
      h += '</div>';
    }
    // التوقيع
    h += '<div class="credit rise" style="animation-delay:' + (n * 70) + 'ms">' +
      '<span class="credit-by">Designed by</span>' +
      '<span class="credit-sig">' +
      '<span class="credit-name">KHALED SABRY</span></span></div>';
    el.home.innerHTML = h;
    Array.prototype.forEach.call(el.home.querySelectorAll('.tile'), function (b) {
      b.addEventListener('click', function () { openForm(b.getAttribute('data-id')); });
    });
  }

  /* ============================================================
     رقم التصريح: سجل بآخر رقم اتعمل في كل نوع لوحده

     لو sync.js موجود (جوّه الـ APK): السجل مشترك بين كل الموبايلات —
     الرقم بيتقرا من السيرفر أول ما التصريح يتفتح ، وبيترسل لما الورقة تتحفظ.
     مفيش نت = الخانة تفضل فاضية واللي شغال يكتب الرقم بإيده (طلب خالد).
     من غير sync.js: كل موبايل بيعدّ لوحده من localStorage.
     ============================================================ */
  var LS_LASTNO = 'exitpermit.lastNo.';
  var LS_PEND = 'exitpermit.pending';
  var SY = (window.SYNC && window.SYNC.url && window.SYNC.key) ? window.SYNC : null;

  // بيزوّد (أو ينقّص) على آخر رقم في النص ، والأصفار اللي قدامه زي ما هي (001 ← 002)
  function stepNo(s, by) {
    var m = toEn(String(s == null ? '' : s).trim()).match(/^(.*?)(\d+)(\D*)$/);
    if (!m || Number(m[2]) + by < 1) return '';
    var n = String(Number(m[2]) + by);
    if (m[2].charAt(0) === '0') while (n.length < m[2].length) n = '0' + n;
    return m[1] + n + m[3];
  }
  function bumpNo(s) { return stepNo(s, 1); }

  // قيمة الرقم نفسه للمقارنة (نفس الجزء اللي bumpNo بيزوّده)
  function noVal(s) {
    var m = toEn(String(s == null ? '' : s).trim()).match(/^(.*?)(\d+)(\D*)$/);
    return m ? Number(m[2]) : null;
  }

  /* السجل بيمشي بالأرقام العادية بس. «86/1» أو «86 مكرر» أو تليفون اتكتب هنا بالغلط
     بيطلعوا على الورقة زي ما هما ، بس مبيحرّكوش العدّاد — كان بيعلّق عليهم عند الكل
     (السجل مبيرجعش لورا) */
  function plainNo(s) {
    s = toEn(s).trim();
    return /^\d{1,5}$/.test(s) ? Number(s) : null;
  }

  function startNoOf(f) { return f.startNo == null ? '' : String(f.startNo); }

  /* الرقم اللي السجل بيتعامل معاه = اللي في الخانة. نسخة الكمبيوتر ممكن يكون فيها
     كذا تصريح ورا بعض (pc.js) ، فبتبدّل الاتنين دول: الرقم بيتحط على أولهم والباقي بيمشي وراه */
  var appNo = {
    get: function () { return String(state.data.appNo || '').trim(); },
    set: function (v) {
      state.data.appNo = v;
      var inp = el.form.querySelector('[data-k="appNo"]');
      if (inp) inp.value = v;
    }
  };

  /* آخر رقم اتعمل حسب اللي نعرفه (للتنبيه بس): من السيرفر لو رد على التصريح ده ،
     وإلا آخر حاجة اتعرفت على الجهاز ده — عشان التنبيه يشتغل والنت قاطع كمان */
  var LS_SEEN = 'exitpermit.seenNo.';
  function noteLast(f, last) {
    last = String(last == null || last === '' ? 0 : last);
    state.last = { seq: state.formSeq, no: last };
    try { localStorage.setItem(LS_SEEN + f.id, last); } catch (e) {}
  }
  function lastKnown(f) {
    if (state.last && state.last.seq === state.formSeq) return { no: state.last.no, sure: true };
    var best = null;
    [LS_SEEN, LS_LASTNO].forEach(function (k) {
      var v = null;
      try { v = localStorage.getItem(k + f.id); } catch (e) {}
      if (noVal(v) !== null && (best === null || noVal(v) > noVal(best))) best = v;
    });
    return best === null ? null : { no: best, sure: !SY };
  }

  function nextNoFor(f) {
    if (f.kind === 'decl') return '';            // الإقرارات ملهاش أرقام
    var last = null;
    try { last = localStorage.getItem(LS_LASTNO + f.id); } catch (e) {}
    if (last === null || last === '') return startNoOf(f);
    return bumpNo(last);
  }

  /* ---------- الكلام مع السيرفر ---------- */
  function syncCall(fn, body) {
    return new Promise(function (resolve, reject) {
      var over = false;
      var t = setTimeout(function () { if (!over) { over = true; x.abort(); reject(new Error('timeout')); } }, 7000);
      var x = new XMLHttpRequest();
      x.open('POST', SY.url + '/rest/v1/rpc/' + fn, true);
      x.setRequestHeader('apikey', SY.key);
      x.setRequestHeader('Authorization', 'Bearer ' + SY.key);
      x.setRequestHeader('Content-Type', 'application/json');
      x.onload = function () {
        if (over) return;
        over = true; clearTimeout(t);
        if (x.status >= 200 && x.status < 300) {
          try { resolve(JSON.parse(x.responseText)); } catch (e) { resolve(null); }
        } else { reject(new Error('http ' + x.status)); }
      };
      x.onerror = function () { if (!over) { over = true; clearTimeout(t); reject(new Error('net')); } };
      x.send(JSON.stringify(body));
    });
  }

  /* أرقام اتعملت ولسه السيرفر ماردّش عليها. الرقم بيتكتب هنا **الأول** وبيتشال بعد
     الرد بس — فلو النت قاطع أو البرنامج اتقفل في ساعتها الرقم ميضيعش ومحدش ياخده
     تاني. (لو اتبعت مرتين عادي: السجل بيمشي لقدّام بس) */
  function pendList() { var a = lsGet(LS_PEND, []); return Array.isArray(a) ? a : []; }
  function pendSave(a) {
    try { localStorage.setItem(LS_PEND, JSON.stringify(a.slice(-20))); return true; } catch (e) { return false; }
  }
  function pendAdd(form, no) { var a = pendList(); a.push([form, no]); return pendSave(a); }
  function pendFlush() {
    if (!SY) return Promise.resolve();
    // أول واحد يفشل بيوقّف الباقي (النت قاطع) — كلهم بيفضلوا محفوظين للمرة الجاية
    return pendList().reduce(function (p, it) {
      return p.then(function () {
        return syncCall('exitp_no_used', { p_form: it[0], p_no: it[1] });
      }).catch(function (e) {
        if (e.message !== 'http 400') throw e;     // رقم مرفوض: هيترفض كل مرة ، متوقّفش اللي وراه
      }).then(function () {
        pendSave(pendList().filter(function (x) { return x[0] !== it[0] || x[1] !== it[1]; }));
      });
    }, Promise.resolve()).catch(function () {});
  }

  var claimWait = Promise.resolve();   // آخر رقم اتبعت لسه في السكة

  // الرقم ده اتعمل — التصريح اللي بعده ياخد اللي بعده
  function rememberNo() { claimNo(state.form, state.data.appNo); }

  /* بيسجّل رقم معيّن لنوع معيّن — مش لازم يكون اللي على الشاشة دلوقتي
     (الكمبيوتر: الطباعة بتاخد 10 ثواني وممكن يكون فتح تصريح تاني في النص) */
  function claimNo(f, no) {
    if (!f || f.kind === 'decl') return;
    no = toEn(no).trim();
    if (plainNo(no) === null) return;
    if (state.form === f) {
      state.claimed = no;
      if (state.last && noVal(no) > noVal(state.last.no)) state.last.no = no;
    }
    try {
      var prev = localStorage.getItem(LS_LASTNO + f.id);
      var pv = noVal(prev), nv = noVal(no);
      if (pv === null || nv === null || nv >= pv) localStorage.setItem(LS_LASTNO + f.id, no);
    } catch (e) {}
    if (!SY) return;
    claimWait = pendAdd(f.id, no) ? pendFlush()
      : syncCall('exitp_no_used', { p_form: f.id, p_no: no }).catch(function () {});
  }

  /* بيجيب الرقم من السجل المشترك ويحطه في الخانة (الفورم بيفضل شغال طول الوقت).
     noWait: الرقم لسه جاي — الحفظ والطباعة بيستنوه (كان التصريح بيطلع من غير رقم
     لو داس بسرعة والنت بطيء) */
  var noWait = null, WAIT_NO = 'بيراجع رقم التصريح';
  function numberWait() { return appNo.get() ? null : noWait; }     // كتبه بإيده؟ منستناش
  function fillSharedNo(f, seq) {
    var me = noWait = claimWait.then(pendFlush).then(function () {
      return syncCall('exitp_no_get', { p_form: f.id });
    }).then(function (last) {
      if (seq !== state.formSeq || state.form !== f) return;
      // رقم اتعمل هنا ولسه موصلش السيرفر: الجاي بعده هو
      pendList().forEach(function (p) {
        if (p[0] === f.id && noVal(p[1]) !== null && !(noVal(last) >= noVal(p[1]))) last = p[1];
      });
      noteLast(f, last);
      var no = (last === null || last === undefined || last === '') ? startNoOf(f) : bumpNo(String(last));
      if (appNo.get()) return;   // كتب رقم بإيده قبل ما الرد يوصل
      appNo.set(no);
      // لو كان سابق الرد وفتح الورقة ، تترسم تاني بالرقم
      if (state.screen === 'preview') { updateNextBtn(); renderPreview(); }
    }).catch(function () {
      if (seq !== state.formSeq || state.form !== f) return;
      if (!appNo.get()) toast('مفيش نت — اكتب رقم التصريح بإيدك');
    }).then(function () {
      if (noWait !== me) return;
      noWait = null;
      if (state.screen !== 'home') showIssues();
    });
  }

  /* الموبايل: الفحص اللي تحت بيشتغل والورقة بتتفتح في نفس الوقت — والحفظ بيستناه
     (exportAs) ، عشان لو النت بطيء موبايلين ميحفظوش بنفس الرقم */
  var noCheck = null;
  function checkNo() {
    var c = noCheck = refreshNoIfTaken().then(function () { if (noCheck === c) noCheck = null; });
  }

  // قبل ما الورقة تتعرض: لو حد تاني اخد الرقم ده ، الرقم بيتصحّح
  function refreshNoIfTaken() {
    var f = state.form;
    if (!SY || !f || f.kind === 'decl' || state.saved) return Promise.resolve();
    var no = toEn(appNo.get());
    if (plainNo(no) === null || no === state.claimed) return Promise.resolve();
    var seq = state.formSeq;
    return syncCall('exitp_no_get', { p_form: f.id }).then(function (last) {
      if (seq !== state.formSeq || state.form !== f || state.saved) return;
      noteLast(f, last);
      if (last === null || last === undefined || last === '') return;
      var mine = noVal(no), theirs = noVal(String(last));
      if (mine === null || theirs === null || mine > theirs) return;
      /* الرقم مكتوب بإيده: خالد بيعيد تصريح اتعمل غلط بنفس رقمه (طلبه) —
         فبيتساب ، والسجل المشترك مبيرجعش لورا فالأرقام الجاية مش بتتأثر */
      if (state.manualNo) {
        toast('رقم ' + no + ' اتعمل قبل كده — التصريح ده هيبقى مكانه');
        return;
      }
      var fixed = bumpNo(String(last));
      if (!fixed || fixed === no) return;
      appNo.set(fixed);
      toast('رقم ' + no + ' اتاخد — بقى ' + fixed);
      if (state.screen === 'preview') { updateNextBtn(); renderPreview(); }
    }).catch(function () {});
  }

  /* ============================================================
     الفورم — كل تصريح بيبدأ جديد من بياناته الثابتة
     ============================================================ */
  function openForm(id) {
    var f = window.FORMS.filter(function (x) { return x.id === id; })[0];
    state.form = f;
    state.formSeq = (state.formSeq || 0) + 1;
    state.claimed = null;
    state.data = {
      // السجل المشترك: الخانة بتفضل فاضية لحد ما الرقم يوصل من السيرفر
      appNo: SY ? '' : nextNoFor(f),
      date: dayISO(0),
      unloadPlace: f.unloadPlace,
      purpose: f.purpose,
      items: clone(f.items),
      driver: defaultDriver(f),
      sigTitles: clone(f.sigTitles || [])
    };
    state.rows = 1; // التصريح العام والإقرارات بيبدأوا بصنف واحد
    state.saved = false; state.carried = false;
    state.manualNo = false; state.noOk = false;
    state.drvPicked = !!f.askDriver;   // الردش: أي سائق على الشاشة هو اللي اختاره
    document.body.style.setProperty('--c', f.color);
    if (SY && f.kind !== 'decl') fillSharedNo(f, state.formSeq);
    renderForm();
    show('form');
    if (SY && f.fixed) pullDrivers();        // قائمة السواقين المشتركة
  }

  function field(label, key, value, opts) {
    opts = opts || {};
    var attrs = ' data-k="' + key + '" enterkeyhint="next"';
    if (opts.mode) attrs += ' inputmode="' + opts.mode + '"';
    if (opts.ltr) attrs += ' class="ltr"';
    var input;
    if (opts.type === 'date') {
      // التقويم بتاع الموبايل بيكتب بأرقام عربي، فاحنا اللي بنعرض التاريخ بأرقام إنجليزي
      return '<div class="f"><label>' + label + '</label><div class="datebox">' +
        '<span class="dv">' + fmtDate(value) + '</span>' +
        '<input type="date" value="' + esc(value) + '"' + attrs + '></div>' +
        // أيام الشغل بتتطبع قبلها بيوم أو اتنين (الخميس للجمعة والسبت) — طلب خالد 28/12
        '<div class="seg days">' + ['النهارده', 'بكرة', 'بعد بكرة'].map(function (t, i) {
          return '<button type="button" data-day="' + i + '"' + (value === dayISO(i) ? ' class="on"' : '') +
            '>' + t + '</button>';
        }).join('') + '</div></div>';
    }
    if (opts.area) {
      input = '<textarea rows="2"' + attrs + '>' + esc(value) + '</textarea>';
    } else {
      input = '<input type="' + (opts.type || 'text') + '" value="' + esc(value) + '"' +
        ' autocomplete="off"' + attrs + '>';
      // وحدة ثابتة جنب الرقم (زي KG) — بتتكتب لوحدها على الورقة
      if (opts.suffix) input = '<div class="sfx">' + input + '<span>' + opts.suffix + '</span></div>';
      // سهم جوّه الصندوق بيفتح قائمة (السواقين)
      if (opts.pick) input = '<div class="pickbox">' + input + opts.pick + '</div>';
    }
    return '<div class="f' + (opts.big ? ' big' : '') + (opts.narrow ? ' narrow' : '') + '"><label>' +
      label + '</label>' + input + '</div>';
  }

  function card(title, body, delay) {
    return '<div class="card rise" style="animation-delay:' + delay + 'ms">' +
      '<div class="card-h">' + title + '</div>' + body + '</div>';
  }

  function driverCard(d, delay) {
    var dr = d.driver, fixed = state.form.fixed;
    return card('السائق والعربية',
      // التصريح العام: السائق بيتكتب بإيد اللي شغال عليه ، من غير قائمة
      field('اسم السائق رباعي', 'driver.name', dr.name, fixed ? { pick: pickHtml() } : {}) +
      field('الرقم القومي', 'driver.id', dr.id, { mode: 'numeric', ltr: true }) +
      '<div class="row">' +
        field('نوع المركبة', 'driver.brand', dr.brand) +
        field('اللون / الموديل', 'driver.color', dr.color) +
      '</div>' +
      '<div class="row">' +
        field('رقم المركبة', 'driver.tractor', dr.tractor) +
        field('رقم المقطورة', 'driver.trailer', dr.trailer) +
      '</div>' +
      field('تليفون السائق', 'driver.phone', dr.phone, { mode: 'tel', ltr: true }) +
      (fixed ?
        '<button type="button" class="addrow savedrv" id="btn-drv-save" hidden>' +
        '<svg viewBox="0 0 24 24"><path d="M5 12l5 5L20 7"/></svg><span></span></button>' +
        '<button type="button" class="drvdel" id="btn-drv-del" hidden></button>' : ''),
      delay);
  }

  /* ============================================================
     قائمة السواقين (الردش / الكسح / المخلفات بس — طلب خالد 28/12)

     كل تصريح من التلاتة ليه قائمة سواقين: السهم اللي على صندوق الاسم بيفتحها ،
     والاختيار بيملا كل بيانات السائق والعربية. والتصريح بيفتح على آخر سواق
     اتختار فيه على نفس الجهاز — إلا الردش (askDriver في forms.js): بيفتح من
     غير سائق وهو اللي يختار كل مرة («ميقفش على سواق معين»).

     الأصلي جوّه الـ APK (drivers.js) ، واللي بيتضاف أو يتعدّل أو يتشال
     **مشترك بين كل الموبايلات والكمبيوتر** (لو sync.js موجود):
       LS_DRV   آخر نسخة من السيرفر: { radsh: [{ d: البيانات ، x: اتشال ، t: وقته }] }
       LS_DPEND تغييرات لسه ما اتبعتتش (النت كان قاطع) — بتتبعت أول ما يرجع
       LS_DLAST آخر سواق اتختار في كل تصريح ، على الجهاز ده بس
     السائق بيتعرف باسمه: نفس الاسم = نفس السائق (تعديل) ، اسم جديد = سائق جديد.
     من غير sync.js: كل جهاز بقائمته لوحده.
     ============================================================ */
  var LS_DRV = 'exitpermit.drivers';
  var LS_DPEND = 'exitpermit.driversPend';
  var LS_DLAST = 'exitpermit.driverLast.';
  var DRIVER_KEYS = ['name', 'id', 'brand', 'color', 'tractor', 'trailer', 'phone'];

  function formById(id) {
    return window.FORMS.filter(function (x) { return x.id === id; })[0] || null;
  }
  function lsGet(k, def) {
    try { return JSON.parse(localStorage.getItem(k) || 'null') || def; } catch (e) { return def; }
  }
  function lsSet(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; }
  }

  function norm(v) { return toEn(v).replace(/\s+/g, ' ').trim(); }
  function cleanDriver(o) {
    var d = {};
    DRIVER_KEYS.forEach(function (k) { d[k] = norm(o && o[k]).slice(0, 120); });
    return d;
  }
  function sameDriver(a, b) {
    return DRIVER_KEYS.every(function (k) { return norm(a[k]) === norm(b[k]); });
  }
  function findDrv(list, name) {
    var k = norm(name);
    return (k && list.filter(function (d) { return norm(d.name) === k; })[0]) || null;
  }

  // سواقين التصريح: الأصلي ، وفوقه اللي من السيرفر ، وفوقه اللي لسه ما اتبعتش
  function driversOf(f) {
    var out = [];
    function put(d, gone) {
      var old = findDrv(out, d && d.name), i = out.indexOf(old);
      if (gone) { if (old) out.splice(i, 1); return; }
      if (old) out[i] = d; else if (d && norm(d.name)) out.push(d);
    }
    put(f.driver);
    (lsGet(LS_DRV, {})[f.id] || []).forEach(function (r) { put(r.d, r.x); });
    lsGet(LS_DPEND, []).forEach(function (p) { if (p.f === f.id) put(p.d, p.x); });
    return out;
  }

  // السائق اللي التصريح بيفتح عليه: آخر واحد اتختار هنا ، وإلا الأول في القائمة
  function defaultDriver(f) {
    if (!f.fixed) return clone(f.driver);
    if (f.askDriver) return cleanDriver(null);
    var list = driversOf(f);
    return cleanDriver(findDrv(list, lsGet(LS_DLAST + f.id, '')) || list[0]);
  }

  /* ---------- الحفظ على الجهاز والسيرفر ---------- */
  // نسخة السيرفر اللي على الجهاز: السائق ده بقى كده
  function drvStore(id, d, gone, t) {
    var all = lsGet(LS_DRV, {}), rec = { d: gone ? { name: d.name } : d, x: !!gone, t: t };
    var list = all[id] || (all[id] = []), at = -1;
    list.forEach(function (r, i) { if (norm(r.d && r.d.name) === norm(d.name)) at = i; });
    if (at < 0) list.push(rec);
    else if (list[at].x && !gone) { list.splice(at, 1); list.push(rec); }   // رجع بعد ما كان اتشال
    else list[at] = rec;
    return lsSet(LS_DRV, all);
  }

  // تغيير جديد: بيظهر هنا على طول ، وبيتبعت لوحده
  function drvChange(id, d, gone) {
    if (!SY) return drvStore(id, d, gone, Date.now());
    var a = lsGet(LS_DPEND, []).filter(function (p) {
      return !(p.f === id && norm(p.d.name) === norm(d.name));      // الأحدث لنفس السائق بس
    });
    a.push({ n: Date.now() + '-' + Math.random(), f: id, d: gone ? { name: d.name } : d, x: !!gone });
    return lsSet(LS_DPEND, a);
  }

  var drvSeq = 0;                      // قراية قديمة وصلت بعد تغيير جديد = بتترمي
  var drvQueue = Promise.resolve();    // التغييرات بتتبعت واحد ورا واحد بالترتيب
  function drvFlush() {
    function step() {
      var p = lsGet(LS_DPEND, [])[0];
      if (!SY || !p) return true;
      return syncCall('exitp_drvl_set', { p_form: p.f, p_data: p.d, p_del: p.x }).catch(function (e) {
        if (e.message === 'http 400') return null;   // البيانات نفسها مرفوضة — متوقّفش اللي وراها
        throw e;
      }).then(function (t) {
        drvSeq++;
        if (t) drvStore(p.f, p.d, p.x, Number(t));
        lsSet(LS_DPEND, lsGet(LS_DPEND, []).filter(function (q) { return q.n !== p.n; }));
        if (!t) toast('مش قادر يحفظ السائق');     // السيرفر رفضه
        return step();
      });
    }
    drvQueue = drvQueue.then(step).catch(function () { return false; });
    return drvQueue;
  }
  function drvSend() {
    if (SY) drvFlush().then(function (ok) {
      drvRefresh();
      if (!ok) toast('مفيش نت — بيوصل للباقي أول ما النت يرجع');
    });
  }

  function pullDrivers() {
    if (!SY) return Promise.resolve();
    return drvFlush().then(function () {
      var seq = ++drvSeq;
      return syncCall('exitp_drvl_all', {}).then(function (m) {
        if (seq !== drvSeq || !m || typeof m !== 'object') return;
        var f = state.form && state.form.fixed ? state.form : null;
        var before = f ? driversOf(f) : [], all = {};
        window.FORMS.forEach(function (g) {
          if (!g.fixed || !Array.isArray(m[g.id])) return;
          all[g.id] = m[g.id].filter(function (r) { return r && r.d && norm(r.d.name); })
            .map(function (r) { return { d: cleanDriver(r.d), x: !!r.x, t: Number(r.t) || 0 }; });
        });
        if (lsSet(LS_DRV, all) && f) driversArrived(f, before);
      });
    }).catch(function () {});
  }

  // لو هو واقف على نفس التصريح والبيانات لسه ما اتلمستش ، بتتحدّث قدامه
  function driversArrived(f, before) {
    if (state.screen === 'home') return;
    function newer(cur) {
      var was = findDrv(before, cur.name);
      if (!was || !sameDriver(was, cur)) return null;      // كتب حاجة بإيده — متلمسهاش
      var now = findDrv(driversOf(f), cur.name) || (state.drvPicked ? null : defaultDriver(f));
      return now && !sameDriver(now, cur) ? now : null;
    }
    if (!state.saved && !state.busy) {
      // نسخة الكمبيوتر: باقي التصاريح اللي مجهّزها مع ده (pc.js)
      (window.__others ? window.__others() : []).forEach(function (d) { d.driver = newer(d.driver) || d.driver; });
      var now = newer(state.data.driver);
      if (now) {
        setDriver(now);
        if (state.screen === 'preview') renderPreview();
        toast('بيانات السائق اتغيّرت من جهاز تاني');
        return;
      }
    }
    drvRefresh();
  }

  /* ---------- القائمة اللي على صندوق الاسم ---------- */
  function pickOptions() {
    var f = state.form, mine = driversOf(f);
    function group(g, list) {
      return list.length ? '<optgroup label="سواقين ' + esc(g.short) + '">' + list.map(function (d) {
        return '<option value="' + g.id + '|' + esc(norm(d.name)) + '">' + esc(d.name) + '</option>';
      }).join('') + '</optgroup>' : '';
    }
    var h = '<option value="" hidden></option>' + group(f, mine);
    // سواقين التصريحين التانيين تحتهم — اللي مش موجود هنا بس
    window.FORMS.forEach(function (g) {
      if (g.fixed && g !== f) {
        h += group(g, driversOf(g).filter(function (d) { return !findDrv(mine, d.name); }));
      }
    });
    return h + '<option value="new">+ سائق جديد</option>';
  }
  function pickHtml() {
    return '<select id="drv-pick" aria-label="اختار السائق"></select>' +
      '<span class="arr"><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></span>';
  }

  function setDriver(d) {
    state.data.driver = cleanDriver(d);
    DRIVER_KEYS.forEach(function (k) {
      var box = el.form.querySelector('[data-k="driver.' + k + '"]');
      if (box) box.value = state.data.driver[k];
    });
    drvRefresh();
    showIssues();
  }

  /* مسح اسم السائق = مسح كل بياناته (طلب خالد 28/12) — عشان بيانات سائق
     متفضلش تحت اسم سائق تاني. بيشمل لو حدّد الاسم كله وكتب فوقه. */
  function restOfDriver(fill) {
    DRIVER_KEYS.slice(1).forEach(function (k) {
      state.data.driver[k] = norm(fill && fill[k]);
      var box = el.form.querySelector('[data-k="driver.' + k + '"]');
      if (box) box.value = state.data.driver[k];
    });
    drvRefresh();
    showIssues();
  }
  function anyDriver(name) {
    var hit = findDrv(driversOf(state.form), name);
    window.FORMS.forEach(function (g) { if (!hit && g.fixed) hit = findDrv(driversOf(g), name); });
    return hit;
  }
  function bindDriverName(box) {
    var whole = false;
    box.addEventListener('beforeinput', function (e) {
      whole = !!norm(box.value) && box.selectionStart === 0 && box.selectionEnd === box.value.length &&
        // كيبورد الموبايل بيحدّد الكلمة اللي بتتكتب لوحده — ده مش مسح ، إلا لو كان اسم سائق كامل
        (e.inputType !== 'insertCompositionText' || !!anyDriver(box.value));
    });
    box.addEventListener('input', function () {
      if (whole || !norm(box.value)) restOfDriver(null);
      whole = false;
    });
    // كتب اسم سائق موجود بإيده والباقي فاضي: بياناته بتتملا
    box.addEventListener('change', function () {
      var d = state.data.driver, hit = anyDriver(box.value);
      if (hit && DRIVER_KEYS.slice(1).every(function (k) { return !norm(d[k]); })) restOfDriver(hit);
    });
  }

  // القائمة والزرارين على حسب اللي مكتوب دلوقتي في صناديق السائق
  var NO_ARM = { name: '', t: 0 }, delArm = NO_ARM;   // «متأكد؟» على سائق بعينه
  function drvRefresh() {
    var pick = $('drv-pick'), save = $('btn-drv-save'), del = $('btn-drv-del');
    if (!pick || !state.form.fixed) return;
    var f = state.form, d = state.data.driver, list = driversOf(f);
    var hit = findDrv(list, d.name), same = !!hit && sameDriver(hit, d);
    // القائمة ممكن تكون مفتوحة دلوقتي — متتغيّرش تحت إيده ، بتتحدّث أول ما يسيبها
    if (document.activeElement !== pick) {
      var h = pickOptions();
      if (pick._h !== h) { pick.innerHTML = h; pick._h = h; }
    }
    // مفيش علامة على سائق اتعدّل بإيده ، عشان لو اختاره تاني بياناته ترجع
    pick.value = same ? f.id + '|' + norm(d.name) : '';
    save.hidden = same || !norm(d.name);
    save.querySelector('span').textContent = hit ? 'حفظ تعديل السائق' : 'إضافة السائق للقائمة';
    del.hidden = !same || list.length < 2;
    if (del.hidden || delArm.name !== norm(d.name)) delArm = NO_ARM;
    del.classList.toggle('sure', !!delArm.t);
    del.textContent = delArm.t ? 'متأكد؟ دوس تاني عشان يتشال من عند الكل' : 'شيل السائق ده من القائمة';
  }

  function pickDriver() {
    var v = $('drv-pick').value, i = v.indexOf('|');
    var g = i > 0 ? formById(v.slice(0, i)) : null;
    var d = g && findDrv(driversOf(g), v.slice(i + 1));
    if (!d && v !== 'new') return;
    state.saved = false; state.carried = false;
    state.drvPicked = true;
    if (d && g === state.form) lsSet(LS_DLAST + g.id, norm(d.name));
    setDriver(d);
    if (!d) el.form.querySelector('[data-k="driver.name"]').focus();   // سائق جديد: صناديق فاضية
  }

  function saveDriver() {
    var f = state.form, d = cleanDriver(state.data.driver);
    var old = findDrv(driversOf(f), d.name);
    if (!d.name || needFix(true)) return;      // القائمة مشتركة — الرقم الناقص هيوصل للكل
    if (!drvChange(f.id, d, false)) { toast('مش قادر يحفظ'); return; }
    lsSet(LS_DLAST + f.id, d.name);
    $('drv-pick').blur();
    drvRefresh();
    toast(old ? 'اتحفظ التعديل' : 'السائق اتضاف للقائمة');
    drvSend();
  }

  // بيتشال من عند الكل ، فبيستنى لمسة تانية مقصودة
  function removeDriver() {
    var f = state.form, d = cleanDriver(state.data.driver), gap = Date.now() - delArm.t;
    if (gap < 400) return;                 // لمستين ورا بعض بالغلط
    if (gap > 5000) {
      var arm = delArm = { name: d.name, t: Date.now() };
      drvRefresh();
      setTimeout(function () { if (delArm === arm) { delArm = NO_ARM; drvRefresh(); } }, 5000);
      return;
    }
    delArm = NO_ARM;
    if (!drvChange(f.id, d, true)) { toast('مش قادر يشيله'); return; }
    state.saved = false; state.carried = false;
    $('drv-pick').blur();
    setDriver(defaultDriver(f));
    toast('السائق اتشال من القائمة');
    drvSend();
  }

  /* الردش بيفتح من غير سائق: لو نسي يختار ، الورقة كانت هتطلع «لا يوجد» في كل
     بيانات السائق وتاخد رقم — فبيقف هنا (قبل عرض الورقة ، وقبل الحفظ والطباعة
     في نسخة الكمبيوتر) */
  function needDriver() {
    if (!state.form || !state.form.askDriver || norm(state.data.driver.name)) return false;
    toast('اختار السائق الأول');
    var box = el.form.querySelector('.pickbox');
    if (box) box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return true;
  }

  /* ============================================================
     التنبيه (طلب خالد 28/12): الرقم القومي مش 14 رقم ، التليفون مش 11 ،
     أو رقم التصريح بعيد عن اللي عليه الدور.
     الخانة بتحمرّ أول ما يسيبها ، وقبل ما الورقة تطلع بيستنى دوسة تانية —
     تنبيه مش منع (ممكن يكون جواز سفر) ، واللي وافق عليه مبيتسألش عليه تاني.
     الخانة الفاضية عادي: بيتكتب فيها «لا يوجد».
     ============================================================ */
  var DIGITS = { id: 14, phone: 11 };
  var okVals = {};                       // أرقام قال عليها تمام
  function badDigits(k) {
    var v = toEn(state.data.driver[k]).replace(/[\s-]+/g, ''), n = v.replace(/\D/g, '').length;
    if (!v || v === NONE.replace(' ', '') || okVals[k + v] || (n === DIGITS[k] && n === v.length)) return null;
    return { v: k + v, msg: !n ? 'مفيهوش أرقام' : n === DIGITS[k] ? 'فيه حروف وسط الأرقام'
      : n + (n > 2 && n < 11 ? ' أرقام' : ' رقم') + ' بدل ' + DIGITS[k] };
  }

  /* رقم مكتوب بإيده: الزيادة بتزوّد السجل عند الكل ومبيرجعش ، والقديم أوي غالباً
     رقم ناقص (8 بدل 87) وهيتحفظ فوق تصريح قديم. إعادة تصريح قريب برقمه عادي
     (أبعد واحدة حصلت 13 رقم لورا). النت قاطع: مش عارفين الباقي وصلوا لفين ، فبنسمح بـ 20 زيادة. */
  function badNo() {
    var f = state.form, k = lastKnown(f), no = toEn(appNo.get());
    if (f.kind === 'decl' || state.noOk) return null;
    // النت قاطع ونسي يكتبه (لسه جاي من السجل؟ ده مش غلط ، الحفظ بيستناه)
    if (!no) return numberWait() ? null : { v: 'no', msg: 'اكتب الرقم', say: 'التصريح من غير رقم' };
    if (!state.manualNo) return null;
    if (/\D/.test(no)) return { v: 'no' + no, msg: 'فيه حاجة غير الأرقام', say: 'رقم ' + no + ' فيه حاجة غير الأرقام' };
    var n = Number(no), due = k && noVal(k.no) + 1;
    if (!k || (n <= due + (k.sure ? 0 : 20) && n >= due - 20 && n * 2 >= due)) return null;
    var msg = k.sure ? 'الدور على ' + bumpNo(k.no) : 'آخر رقم معروف ' + k.no;
    return { v: 'no' + n, msg: msg, say: 'رقم ' + no + ' بعيد ، ' + msg };
  }

  function issues(drvOnly) {
    var out = [], no = drvOnly ? null : badNo(), id = badDigits('id'), ph = badDigits('phone');
    if (no) out.push({ k: 'appNo', v: no.v, msg: no.msg, say: no.say });
    if (id) out.push({ k: 'driver.id', v: id.v, msg: id.msg, say: 'الرقم القومي ' + id.msg });
    if (ph) out.push({ k: 'driver.phone', v: ph.v, msg: ph.msg, say: 'التليفون ' + ph.msg });
    return out;
  }

  // العلامة الحمرا تحت الخانة. left: الخانة اللي لسه سايبها (اللي بيكتب فيها دلوقتي متتعلّمش)
  function showIssues(left) {
    var list = issues();
    ['appNo', 'driver.id', 'driver.phone'].forEach(function (k) {
      var inp = el.form.querySelector('[data-k="' + k + '"]'), box = inp && inp.closest('.f');
      if (!box) return;
      var hit = list.filter(function (x) { return x.k === k; })[0], m = box.querySelector('.bad-msg');
      if (hit && !m && inp === document.activeElement && inp !== left) return;
      box.classList.toggle('bad', !!hit);
      if (!hit) { if (m) m.remove(); return; }
      if (!m) { m = document.createElement('div'); m.className = 'bad-msg'; box.appendChild(m); }
      m.textContent = hit.msg;
    });
  }

  var fixArm = { key: '', t: 0 };
  function needFix(drvOnly) {
    var list = issues(drvOnly), gap = Date.now() - fixArm.t;
    if (!list.length) return false;
    var key = list.map(function (x) { return x.v; }).join();
    if (fixArm.key === key && gap < 8000) {
      if (gap < 400) return true;                  // دوستين ورا بعض بالغلط
      list.forEach(function (x) { if (x.k === 'appNo') state.noOk = true; else okVals[x.v] = 1; });
      showIssues();
      return false;
    }
    fixArm = { key: key, t: Date.now() };
    toast(list.map(function (x) { return x.say; }).join(' ، ') + ' — دوس تاني لو تمام', 5000);
    var box = el.form.querySelector('[data-k="' + list[0].k + '"]');
    showIssues(box);
    if (box) box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return true;
  }

  // كتب رقم بإيده: نجيب آخر رقم دلوقتي من السجل ، عشان التنبيه يبقى على رقم صح
  function numberTyped(inp) {
    var f = state.form, seq = state.formSeq;
    if (!SY || f.kind === 'decl' || !state.manualNo) { showIssues(inp); return; }
    claimWait.then(function () { return syncCall('exitp_no_get', { p_form: f.id }); }).then(function (last) {
      if (seq === state.formSeq) noteLast(f, last);
    }).catch(function () {}).then(function () {
      if (seq === state.formSeq) showIssues(inp);
    });
  }

  /* السائق الثابت اللي كان محفوظ على الجهاز بالطريقة القديمة (واحد بس لكل تصريح)
     بيدخل القائمة ، والتصريح يفضل يفتح عليه */
  function moveOldFixed() {
    window.FORMS.forEach(function (f) {
      var k = 'exitpermit.fixed.' + f.id, o = lsGet(k, null);
      if (!f.fixed || !o) return;
      var d = cleanDriver(o.d || o);
      if (d.name && !sameDriver(d, f.driver)) {
        if (!drvChange(f.id, d, false)) return;
        lsSet(LS_DLAST + f.id, d.name);
      }
      try { localStorage.removeItem(k); } catch (e) {}
    });
    try { localStorage.removeItem('exitpermit.drvPending'); } catch (e) {}
  }

  /* quiet: من غير ما الصناديق تتحرك تاني (بعد إضافة/حذف صنف) ، newRow: الصف اللي لسه ضايفه */
  function delBtn(i) {
    return '<button type="button" class="item-del" data-del="' + i + '" aria-label="حذف">' +
      '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
  }
  function addBtn() {
    return '<button type="button" class="addrow" id="btn-add-row">' +
      '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>إضافة صنف</button>';
  }

  // الوظايف اللي بتوقّع تحت التصريح: مكتوبة جاهزة وتتعدّل لو احتاج
  /* الوظايف اللي بتوقّع: كلها ثابتة ، إلا اللي ليها اختيار في SIG_CHOICES
     (مدير الصيانة ← أو مدير المخازن) بتبقى قائمة بسهم */
  function sigOpts(i) {
    var def = ((state.form.sigTitles || [])[i] || {}).ar || '';
    return (window.SIG_CHOICES || {})[def] || null;
  }

  function sigCard(d, delay) {
    var h = '';
    (d.sigTitles || []).forEach(function (t, i) {
      var opts = sigOpts(i), body;
      if (opts) {
        body = '<div class="f"><label>الوظيفة</label><select data-k="sigTitles.' + i + '.ar">' +
          opts.map(function (o) {
            return '<option value="' + esc(o.ar) + '"' +
              (o.ar === t.ar ? ' selected' : '') + '>' + esc(o.ar) + '</option>';
          }).join('') +
          '</select></div>' +
          '<div class="sigv"><span class="sig-en" data-en="' + i + '">' + esc(t.en) + '</span></div>';
      } else {
        body = '<div class="sigv"><b>' + esc(t.ar) + '</b>' +
          '<span class="sig-en">' + esc(t.en) + '</span></div>';
      }
      h += '<div class="item" data-sig="' + i + '">' +
        '<div class="item-top"><span class="item-no">' + (i + 1) + '</span></div>' +
        body + '</div>';
    });
    return h ? card('التوقيعات', h, delay) : '';
  }

  function renderForm(quiet, newRow) {
    var f = state.form, d = state.data, h = '';

    if (f.kind === 'decl') {
      // الإقرار: التاريخ + الأصناف + السائق بس
      h += card('الإقرار', field('التاريخ', 'date', d.date, { type: 'date' }), 0);
      var its = '';
      d.items.slice(0, state.rows).forEach(function (it, i) {
        its += '<div class="item' + (i === newRow ? ' pop' : '') + '" data-item="' + i + '">' +
          '<div class="item-top"><span class="item-no">' + (i + 1) + '</span>' + (i > 0 ? delBtn(i) : '') + '</div>' +
          field('الصنف', 'items.' + i + '.desc', it.desc) +
          '</div>';
      });
      if (state.rows < d.items.length) its += addBtn();
      h += card('الأصناف', its, 70);
      h += card('السائق',
        // الإقرار: السائق بيتكتب بالإيد ، من غير أسماء السواقين الثابتين
        field('اسم السائق', 'driver.name', d.driver.name) +
        field('الرقم القومي', 'driver.id', d.driver.id, { mode: 'numeric', ltr: true }) +
        field('رقم السيارة', 'driver.car', d.driver.car), 140);
    } else if (f.fixed) {
      h += card('التصريح',
        field('رقم التصريح', 'appNo', d.appNo, { mode: 'numeric', big: true }) +
        '<div class="row">' +
          field('التاريخ', 'date', d.date, { type: 'date' }) +
          field('العدد / الكمية', 'items.0.qty', d.items[0].qty, { mode: 'decimal', suffix: 'kg' }) +
        '</div>', 0);
      h += driverCard(d, 70);
      h += card('الحمولة',
        field('الصنف', 'items.0.desc', d.items[0].desc) +
        field('ملاحظة', 'items.0.note', d.items[0].note, { area: true }) +
        field('مكان التفريغ', 'unloadPlace', d.unloadPlace) +
        field('غرض الخروج', 'purpose', d.purpose), 140);
      h += sigCard(d, 210);
    } else {
      h += card('التصريح',
        field('رقم التصريح', 'appNo', d.appNo, { mode: 'numeric', big: true }) +
        field('التاريخ', 'date', d.date, { type: 'date' }) +
        field('مكان التفريغ', 'unloadPlace', d.unloadPlace) +
        field('غرض الخروج', 'purpose', d.purpose), 0);

      // بيظهر بس الصفوف اللي بتكتب فيها ، والورقة بتطلع بنفس العدد
      var items = '';
      d.items.slice(0, state.rows).forEach(function (it, i) {
        items += '<div class="item' + (i === newRow ? ' pop' : '') + '" data-item="' + i + '">' +
          '<div class="item-top"><span class="item-no">' + (i + 1) + '</span>' +
          (i > 0 ? '<button type="button" class="item-del" data-del="' + i + '" aria-label="حذف">' +
            '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' : '') +
          '</div>' +
          field('الصنف', 'items.' + i + '.desc', it.desc) +
          '<div class="row">' +
            field('العدد', 'items.' + i + '.qty', it.qty, { narrow: true }) +
            '<div class="f wide"><label>الخروج</label><div class="seg" data-i="' + i + '">' +
              '<button type="button" data-v="noreturn"' + (it.mode === 'noreturn' ? ' class="on"' : '') + '>بدون عودة</button>' +
              '<button type="button" data-v="return"' + (it.mode === 'return' ? ' class="on"' : '') + '>عودة</button>' +
            '</div></div>' +
          '</div>' +
          '<div class="reveal' + (it.mode === 'return' ? ' on' : '') + '" data-ret="' + i + '">' +
            field('تاريخ العودة', 'items.' + i + '.retDate', it.retDate) +
          '</div>' +
          field('ملاحظة', 'items.' + i + '.note', it.note) +
          '</div>';
      });
      if (state.rows < d.items.length) {
        items += '<button type="button" class="addrow" id="btn-add-row">' +
          '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>إضافة صنف</button>';
      }
      h += card('الأصناف', items, 70);
      h += driverCard(d, 140);
      h += sigCard(d, 210);
    }

    el.form.classList.toggle('quiet', !!quiet);
    el.form.innerHTML = h;
    bindForm();
  }

  function emptyItem() { return { desc: '', qty: '', mode: '', retDate: '', note: '' }; }

  function addRow() {
    if (state.rows >= state.data.items.length) return;
    state.saved = false; state.carried = false;
    state.rows++;
    var y = window.scrollY;
    renderForm(true, state.rows - 1);
    window.scrollTo(0, y);
    var box = el.form.querySelector('[data-item="' + (state.rows - 1) + '"]');
    if (box) {
      box.scrollIntoView({ behavior: 'smooth', block: 'center' });
      var first = box.querySelector('input');
      if (first) setTimeout(function () { first.focus(); }, 250);
    }
  }

  // حذف صف: اللي بعده بيطلع مكانه
  function delRow(i) {
    state.saved = false; state.carried = false;
    state.data.items.splice(i, 1);
    state.data.items.push(emptyItem());
    state.rows--;
    var y = window.scrollY;
    renderForm(true);
    window.scrollTo(0, y);
  }

  function setPath(obj, path, val) {
    var p = path.split('.'), o = obj;
    for (var i = 0; i < p.length - 1; i++) o = o[p[i]];
    o[p[p.length - 1]] = val;
  }

  function bindForm() {
    var inputs = Array.prototype.slice.call(el.form.querySelectorAll('[data-k]'));

    inputs.forEach(function (inp, idx) {
      inp.addEventListener('input', function () {
        var en = toEn(inp.value);
        if (en !== inp.value) {
          var pos = inp.selectionStart;
          inp.value = en;
          try { inp.setSelectionRange(pos, pos); } catch (e) {}
        }
        state.saved = false; state.carried = false;
        // كتب رقم التصريح بإيده (زي إنه يعيد تصريح اتعمل غلط بنفس رقمه) — الرقم ده بيتساب زي ما هو
        if (inp.getAttribute('data-k') === 'appNo') { state.manualNo = true; state.noOk = false; }
        setPath(state.data, inp.getAttribute('data-k'), inp.value);
        if (inp.type === 'date') {
          inp.parentNode.querySelector('.dv').textContent = fmtDate(inp.value);
          dayMarks();
        }
        if (inp.getAttribute('data-k').indexOf('driver.') === 0) drvRefresh();
        if (el.form.querySelector('.bad-msg')) showIssues();      // العلامة بتروح أول ما الرقم يتظبط
      });
      inp.addEventListener('change', function () {
        if (inp.type === 'date') inp.parentNode.querySelector('.dv').textContent = fmtDate(inp.value);
        var k = inp.getAttribute('data-k');
        if (k === 'appNo') numberTyped(inp);
        else if (k === 'driver.id' || k === 'driver.phone') showIssues(inp);
      });
      // Enter = الخانة اللي بعدها
      inp.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' || inp.tagName === 'TEXTAREA') return;
        e.preventDefault();
        var next = inputs[idx + 1];
        if (next) next.focus(); else inp.blur();
      });
    });

    // النهارده / بكرة / بعد بكرة: كأنه اختار اليوم من التقويم
    Array.prototype.forEach.call(el.form.querySelectorAll('[data-day]'), function (b) {
      b.addEventListener('click', function () {
        var inp = b.closest('.f').querySelector('input');
        inp.value = dayISO(+b.getAttribute('data-day'));
        inp.dispatchEvent(new Event('input', { bubbles: true }));
      });
    });

    // قائمة الوظيفة: لما تتغيّر ، الإنجليزي اللي تحتها يتغيّر معاها
    Array.prototype.forEach.call(el.form.querySelectorAll('select[data-k]'), function (sel) {
      sel.addEventListener('change', function () {
        var k = sel.getAttribute('data-k'), p = k.split('.');
        if (p[0] !== 'sigTitles' || p[2] !== 'ar') return;
        var i = +p[1], hit = (sigOpts(i) || []).filter(function (o) {
          return o.ar === sel.value;
        })[0];
        if (!hit) return;
        state.saved = false; state.carried = false;
        state.data.sigTitles[i].en = hit.en;
        var box = el.form.querySelector('[data-en="' + i + '"]');
        if (box) box.textContent = hit.en;
      });
    });

    // السائق: السهم بيفتح القائمة ، وزرار الإضافة/التعديل وزرار الشيل تحت بياناته
    var pick = $('drv-pick');
    if (pick) {
      delArm = NO_ARM;
      drvRefresh();
      bindDriverName(el.form.querySelector('[data-k="driver.name"]'));
      pick.addEventListener('change', pickDriver);
      pick.addEventListener('blur', function () { setTimeout(drvRefresh, 0); });
      $('btn-drv-save').addEventListener('click', saveDriver);
      $('btn-drv-del').addEventListener('click', removeDriver);
    }

    var add = document.getElementById('btn-add-row');
    if (add) add.addEventListener('click', addRow);
    Array.prototype.forEach.call(el.form.querySelectorAll('.item-del'), function (b) {
      b.addEventListener('click', function () { delRow(+b.getAttribute('data-del')); });
    });

    Array.prototype.forEach.call(el.form.querySelectorAll('.seg[data-i]'), function (seg) {
      var i = +seg.getAttribute('data-i');
      Array.prototype.forEach.call(seg.querySelectorAll('button'), function (b) {
        b.addEventListener('click', function () {
          var it = state.data.items[i];
          state.saved = false; state.carried = false;
          it.mode = it.mode === b.getAttribute('data-v') ? '' : b.getAttribute('data-v');
          Array.prototype.forEach.call(seg.querySelectorAll('button'), function (x) {
            x.classList.toggle('on', x.getAttribute('data-v') === it.mode);
          });
          el.form.querySelector('[data-ret="' + i + '"]').classList.toggle('on', it.mode === 'return');
        });
      });
    });
    showIssues();
  }

  function dayMarks() {
    Array.prototype.forEach.call(el.form.querySelectorAll('[data-day]'), function (b) {
      b.classList.toggle('on', state.data.date === dayISO(+b.getAttribute('data-day')));
    });
  }
  // البرنامج فضل مفتوح لتاني يوم: «النهارده» متفضلش منوّرة على تاريخ امبارح
  document.addEventListener('visibilitychange', dayMarks);
  window.addEventListener('focus', dayMarks);

  /* ============================================================
     الورقة
     ============================================================ */
  /* معلومات النقل: أي خانة متسابة فاضية بيتكتب فيها «لا يوجد» (طلب خالد)
     ده على الورقة بس — الصناديق في التطبيق بتفضل فاضية زي ما هي */
  var NONE = 'لا يوجد';
  function transport(dr) {
    var out = {};
    DRIVER_KEYS.forEach(function (k) {
      out[k] = String(dr[k] == null ? '' : dr[k]).trim() || NONE;
    });
    return out;
  }

  function sheetData() {
    var f = state.form, d = state.data, dt = splitISO(d.date) || { d: '', m: '', y: '' };
    if (f.kind === 'decl') {
      return enDeep({
        dateD: dt.d, dateM: dt.m, dateY: dt.y,
        items: d.items.map(function (it) { return { desc: it.desc }; }),
        driver: { name: d.driver.name, id: d.driver.id, car: d.driver.car }
      });
    }
    var items = d.items.map(function (it) {
      if (f.fixed) {
        // التلاتة الثابتين: الكمية بالكيلو — kg بتتكتب بعد الرقم لوحدها (زي الورق المطبوع)
        var q = String(it.qty || '').trim().replace(/\s*k\.?g\.?$/i, '').replace(/\s*كيلو(جرام)?$/, '').trim();
        return Object.assign({}, it, { qty: q ? q + ' kg' : '' });
      }
      return {
        desc: it.desc, qty: it.qty, note: it.note,
        // الخانة اللي متختارتش بيتكتب فيها × (يعني مفيش): بدون عودة ← × في «عودة» و«تاريخ العودة»
        noReturn: it.mode === 'noreturn' ? 'بدون عودة' : it.mode === 'return' ? '×' : '',
        ret: it.mode === 'return' ? 'عودة' : it.mode === 'noreturn' ? '×' : '',
        // تاريخ العودة بيتكتب زي ما هو (تاريخ أو أي كلام)
        retDate: it.mode === 'return' ? String(it.retDate || '').trim() : it.mode === 'noreturn' ? '×' : ''
      };
    });
    return enDeep({
      appNo: d.appNo, dateD: dt.d, dateM: dt.m, dateY: dt.y,
      unloadPlace: d.unloadPlace, purpose: d.purpose,
      items: items, driver: transport(d.driver), sigNames: [],
      // سطر عربي وسطر إنجليزي في نفس الخانة ، واللي يتساب فاضي مبيتكتبش
      sigTitles: (d.sigTitles || []).map(function (t) {
        return [String(t.ar || '').trim(), String(t.en || '').trim()]
          .filter(function (x) { return x; }).join(NL);
      })
    });
  }

  /* الورقة اللي هتطلع: التصريح العام بعدد الصفوف اللي اتكتبت بس (من الورد نفسه)
     والصفحة كلها زي ما هي ، الصفوف الزيادة بس هي اللي مش موجودة */
  function sheetId() {
    var id = state.form.id;
    var multi = id === 'general' || state.form.kind === 'decl';
    if (multi && state.rows < 4 && window.TEMPLATES[id + state.rows]) {
      return id + state.rows;
    }
    return id;
  }

  function renderPreview() {
    state.canvas = null;
    viewer.cv = null;
    el.wrap.innerHTML = '<div class="loading"><div class="spin"></div></div>';
    var id = sheetId(), my = state.drawSeq = (state.drawSeq || 0) + 1;
    window.renderPermit(id, sheetData()).then(function (c) {
      if (state.screen !== 'preview' || my !== state.drawSeq) return;
      state.sheetId = id;
      state.canvas = c;            // النسخة الكاملة (400 dpi) — دي اللي بتتحفظ
      // نسخة للعرض بس: الورقة الكاملة أعرض من اللي كارت الشاشة في موبايلات كتير يقدر يعرضه
      var k = Math.min(1, 3200 / c.width);
      var pv = document.createElement('canvas');
      pv.width = Math.round(c.width * k);
      pv.height = Math.round(c.height * k);
      var px = pv.getContext('2d');
      px.imageSmoothingEnabled = true;
      px.imageSmoothingQuality = 'high';
      px.drawImage(c, 0, 0, pv.width, pv.height);
      el.wrap.innerHTML = '';
      el.wrap.appendChild(pv);
      viewerReset(pv);
    }).catch(function () {
      if (my !== state.drawSeq) return;
      el.wrap.innerHTML = '';
      toast('حصلت مشكلة في تجهيز الورقة');
    });
  }

  // بيستنى الورقة تترسم (renderPreview) — أقصى حاجة ms
  function waitSheet(ms) {
    return new Promise(function (res) {
      var t0 = Date.now();
      (function tick() {
        if (state.canvas || Date.now() - t0 > ms) return res();
        setTimeout(tick, 60);
      })();
    });
  }

  /* ============================================================
     عارض الصورة: التكبير جوّه المعاينة بس (التطبيق نفسه ميتكبّرش)
     صباعين = تكبير وتصغير ، صباع واحد = تحريك ، لمستين = تكبير / رجوع
     ============================================================ */
  var viewer = { cv: null, s: 1, tx: 0, ty: 0, fw: 0, fh: 0, pts: {}, last: null, tap: null };
  var MAX_ZOOM = 5;

  function viewerReset(cv) {
    viewer.cv = cv;
    var W = el.wrap.clientWidth, H = el.wrap.clientHeight;
    var ar = cv.width / cv.height;
    viewer.fw = Math.min(W, H * ar);
    viewer.fh = viewer.fw / ar;
    cv.style.width = viewer.fw + 'px';
    cv.style.height = viewer.fh + 'px';
    viewer.s = 1;
    viewer.pts = {};
    viewerClamp();
  }
  function viewerClamp() {
    var W = el.wrap.clientWidth, H = el.wrap.clientHeight;
    var w = viewer.fw * viewer.s, h = viewer.fh * viewer.s;
    viewer.tx = w <= W ? (W - w) / 2 : Math.min(0, Math.max(W - w, viewer.tx));
    viewer.ty = h <= H ? (H - h) / 2 : Math.min(0, Math.max(H - h, viewer.ty));
    if (viewer.cv) {
      viewer.cv.style.transform = 'translate(' + viewer.tx + 'px,' + viewer.ty + 'px) scale(' + viewer.s + ')';
    }
  }
  function viewerZoomAt(px, py, s1) {
    s1 = Math.max(1, Math.min(MAX_ZOOM, s1));
    var k = s1 / viewer.s;
    viewer.tx = px - (px - viewer.tx) * k;
    viewer.ty = py - (py - viewer.ty) * k;
    viewer.s = s1;
    viewerClamp();
  }
  function localPoint(e) {
    var r = el.wrap.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function twoPoints() {
    var ids = Object.keys(viewer.pts);
    return ids.length >= 2 ? [viewer.pts[ids[0]], viewer.pts[ids[1]]] : null;
  }

  el.wrap.addEventListener('pointerdown', function (e) {
    if (!viewer.cv) return;
    try { el.wrap.setPointerCapture(e.pointerId); } catch (err) {}
    viewer.pts[e.pointerId] = localPoint(e);
    var two = twoPoints();
    viewer.last = two ? {
      d: Math.hypot(two[0].x - two[1].x, two[0].y - two[1].y),
      mx: (two[0].x + two[1].x) / 2, my: (two[0].y + two[1].y) / 2
    } : { mx: viewer.pts[e.pointerId].x, my: viewer.pts[e.pointerId].y };
  });
  el.wrap.addEventListener('pointermove', function (e) {
    if (!viewer.cv || !viewer.pts[e.pointerId]) return;
    viewer.pts[e.pointerId] = localPoint(e);
    var two = twoPoints();
    if (two) {
      var d = Math.hypot(two[0].x - two[1].x, two[0].y - two[1].y);
      var mx = (two[0].x + two[1].x) / 2, my = (two[0].y + two[1].y) / 2;
      if (viewer.last && viewer.last.d) {
        viewer.tx += mx - viewer.last.mx;
        viewer.ty += my - viewer.last.my;
        viewerZoomAt(mx, my, viewer.s * d / viewer.last.d);
      }
      viewer.last = { d: d, mx: mx, my: my };
    } else if (viewer.last) {
      var p = viewer.pts[e.pointerId];
      viewer.tx += p.x - viewer.last.mx;
      viewer.ty += p.y - viewer.last.my;
      viewer.last = { mx: p.x, my: p.y };
      viewerClamp();
    }
  });
  function pointerEnd(e) {
    if (!viewer.pts[e.pointerId]) return;
    var p = viewer.pts[e.pointerId];
    var wasSingle = Object.keys(viewer.pts).length === 1;
    delete viewer.pts[e.pointerId];
    var rest = Object.keys(viewer.pts);
    viewer.last = rest.length ? { mx: viewer.pts[rest[0]].x, my: viewer.pts[rest[0]].y } : null;
    // لمستين ورا بعض = تكبير عند المكان ، أو رجوع للحجم الطبيعي
    if (wasSingle && e.type === 'pointerup') {
      var now = Date.now();
      if (viewer.tap && now - viewer.tap.t < 320 && Math.hypot(p.x - viewer.tap.x, p.y - viewer.tap.y) < 30) {
        viewerZoomAt(p.x, p.y, viewer.s > 1.05 ? 1 : 2.5);
        viewer.tap = null;
      } else {
        viewer.tap = { t: now, x: p.x, y: p.y };
      }
    }
  }
  el.wrap.addEventListener('pointerup', pointerEnd);
  el.wrap.addEventListener('pointercancel', pointerEnd);
  // عجلة الماوس (للتجربة على الكمبيوتر)
  el.wrap.addEventListener('wheel', function (e) {
    if (!viewer.cv) return;
    e.preventDefault();
    var p = localPoint(e);
    viewerZoomAt(p.x, p.y, viewer.s * (e.deltaY < 0 ? 1.15 : 1 / 1.15));
  }, { passive: false });
  window.addEventListener('resize', function () {
    if (state.screen === 'preview' && viewer.cv) viewerReset(viewer.cv);
  });

  /* للاختبار من الكمبيوتر */
  window.__viewer = viewer;
  window.__viewerZoomAt = viewerZoomAt;

  // اسم الملف: نوع الورقة + الرقم + التاريخ — من غير أي علامة الموبايل يرفضها في اسم ملف (زي / في الرقم)
  function fileName(ext) {
    var dt = splitISO(state.data.date);
    var no = toEn(String(state.data.appNo || '').trim()).replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '_');
    return state.form.name.replace(/\s+/g, '_') + (no ? '_' + no : '') +
      (dt ? '_' + dt.y + '-' + dt.m + '-' + dt.d : '') + '.' + ext;
  }

  function deliver(b64, name, mime) {
    if (window.AndroidBridge && window.AndroidBridge.saveFile) {
      window.AndroidBridge.saveFile(b64, name, mime);
      return;
    }
    var bin = atob(b64), arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    var url = URL.createObjectURL(new Blob([arr], { type: mime }));
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
    toast('اتحفظ');
  }

  // الورقة اتحفظت فعلاً: دلوقتي بس الرقم بيتحسب ، والزرار بيبقى على اللي بعده
  function markSaved() {
    state.saved = true;
    rememberNo();
    if (state.screen === 'preview') updateNextBtn();
  }

  /* نسخة الكمبيوتر بعد الطباعة (طلب خالد): البيانات تفضل زي ما هي
     والرقم بس بيبقى اللي بعده — عشان التصريح اللي جاي غالباً نفس البيانات
     ويتغيّر فيه حاجات بسيطة. (الموبايل مبيناديهاش) */
  function nextNo() {
    if (!state.form || state.form.kind === 'decl') return;
    state.saved = false; state.noOk = false;
    state.carried = true;   // البيانات دي اتطبعت واتحفظت فعلاً — «تصريح جديد» ميسألش
    if (state.manualNo && SY) {
      /* كان بيعيد تصريح قديم برقمه — اللي بعده مش رقمه + 1 (ده متاخد) ،
         ده الرقم الجاي من السجل المشترك */
      state.manualNo = false;
      appNo.set('');
      fillSharedNo(state.form, state.formSeq);
      if (state.screen === 'preview') { updateNextBtn(); renderPreview(); }
      return;
    }
    state.manualNo = false;
    var n = bumpNo(appNo.get());
    if (!n) return;
    appNo.set(n);
    if (state.screen === 'preview') { updateNextBtn(); renderPreview(); }
  }

  function exportAs(kind) {
    if (state.busy || !state.canvas) return;
    state.busy = true;
    var btn = $(kind === 'pdf' ? 'btn-pdf' : 'btn-png');
    btn.disabled = true;
    function done() { btn.disabled = false; state.busy = false; }
    var saved = markSaved, seq = state.formSeq;
    if (numberWait() || noCheck) toast(WAIT_NO, 20000);      // النت بطيء — ثواني ويحفظ
    Promise.resolve(numberWait()).then(function () { return noCheck; }).then(function () { return waitSheet(8000); }).then(function () {
      untoast(WAIT_NO);
      // رجع أو فتح تصريح تاني وهو مستني — مفيش حفظ
      if (!state.canvas || state.screen !== 'preview' || state.formSeq !== seq) { done(); return; }
      if (needFix()) { done(); return; }           // الرقم مجاش (النت قاطع)
      setTimeout(write, 40);
    });
    function write() {
      try {
        var c = state.canvas, T = window.TEMPLATES[state.sheetId || state.form.id];
        var pt = T.pt || [841.89, 595.28];
        var a4Landscape = Math.abs(pt[0] - 841.9) < 2 && Math.abs(pt[1] - 595.3) < 2;
        if (kind === 'png') {
          deliver(window.pngWithDpi(c.toDataURL('image/png').split(',')[1], T.dpi || 400), fileName('png'), 'image/png');
        } else if (a4Landscape && window.AndroidBridge && window.AndroidBridge.savePdf) {
          // التصاريح: الموبايل بيعمل الـ PDF من الصورة نفسها من غير أي ضغط
          window.AndroidBridge.savePdf(c.toDataURL('image/png').split(',')[1], fileName('pdf'));
        } else {
          // الإقرارات (ورقة طولي): PDF بمقاس ورقة الورد بالظبط ومن غير ضغط
          window.makePdfLossless(c, pt[0], pt[1]).then(function (bytes) {
            deliver(window.bytesToB64(bytes), fileName('pdf'), 'application/pdf');
            saved();
            done();
          }).catch(function () { toast('مش قادر يحفظ'); done(); });
          return;
        }
        saved();
      } catch (e) {
        toast('مش قادر يحفظ');
      }
      done();
    }
  }

  /* ============================================================
     التنقل
     ============================================================ */
  function show(s) {
    state.screen = s;
    el.home.classList.toggle('on', s === 'home');
    el.form.classList.toggle('on', s === 'form');
    el.prev.classList.toggle('on', s === 'preview');
    el.actForm.classList.toggle('on', s === 'form');
    el.actPrev.classList.toggle('on', s === 'preview');
    document.body.classList.toggle('at-home', s === 'home');
    el.back.classList.toggle('hidden', s === 'home');
    el.title.textContent = s === 'home' ? 'تصاريح الخروج' : state.form.name;
    if (s === 'preview') updateNextBtn();
    if (s === 'home') document.body.style.removeProperty('--c');
    window.scrollTo(0, 0);
    if (window.__onShow) window.__onShow(s);   // نسخة الكمبيوتر (pc.js) — مفيش حاجة على الموبايل
  }

  el.back.addEventListener('click', function () {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    if (state.screen === 'preview') show('form');
    else if (state.screen === 'form') { show('home'); renderHome(); }
  });
  $('btn-preview').addEventListener('click', function () {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    if (needDriver() || needFix()) return;
    checkNo();
    show('preview');
    renderPreview();
  });
  /* «تصريح جديد» — بيفتح ورقة جديدة من نفس النوع.
     **الرقم مبيتحسبش غير لما الورقة تتحفظ** (طلب خالد) ، فلو ده لسه متحفظش
     الورقة الجديدة بتاخد نفس الرقم ، ولو اتحفظ بتاخد اللي بعده.
     ولو لسه متحفظش بيستنى لمسة تانية عشان اللي مكتوب ميروحش. */
  function updateNextBtn() {
    var decl = state.form.kind === 'decl';
    var no = decl ? '' : (state.saved ? (state.manualNo ? '' : bumpNo(appNo.get())) : toEn(appNo.get()));
    el.nextLabel.textContent = (decl ? 'إقرار جديد' : 'تصريح جديد') + (no ? ' رقم ' + no : '');
  }
  var nextArmed = 0;
  el.next.addEventListener('click', function () {
    // اللمسة التانية لازم تكون مقصودة: مش لمستين ورا بعض بالغلط ، ومش بعد وقت طويل
    var gap = Date.now() - nextArmed;
    if (!state.saved && !state.carried && (gap < 400 || gap > 5000)) {
      if (gap > 5000) {
        nextArmed = Date.now();
        toast('لسه متحفظش — دوس تاني لو عايز تبدأ واحد جديد');
      }
      return;
    }
    nextArmed = 0;
    openForm(state.form.id);
  });

  /* نسخة الكمبيوتر مفيهاش الزرارين دول (عندها «حفظ ورد») */
  var bPng = $('btn-png'), bPdf = $('btn-pdf');
  if (bPng) bPng.addEventListener('click', function () { exportAs('png'); });
  if (bPdf) bPdf.addEventListener('click', function () { exportAs('pdf'); });

  /* للاختبار من الكمبيوتر */
  window.__state = state;

  /* نسخة الكمبيوتر (pc.html + pc.js) بتشتغل بنفس الكود ده بالظبط —
     دي الدوال اللي بتناديها بس ، وملهاش أي أثر على الموبايل */
  window.__api = {
    state: state,
    show: show,
    openForm: openForm,
    renderHome: renderHome,
    renderForm: renderForm,
    renderPreview: renderPreview,
    waitSheet: waitSheet,
    sheetId: sheetId,
    sheetData: sheetData,
    exportAs: exportAs,
    refreshNoIfTaken: refreshNoIfTaken,
    numberWait: numberWait,
    WAIT_NO: WAIT_NO,
    needDriver: needDriver,
    needFix: needFix,
    issues: issues,
    updateNextBtn: updateNextBtn,
    appNo: appNo,
    stepNo: stepNo,
    claimNo: claimNo,
    nextNo: nextNo,
    fileName: fileName,
    toast: toast,
    untoast: untoast
  };

  moveOldFixed();
  renderHome();
  show('home');
  pullDrivers();
  // أرقام لسه متسجلتش من آخر مرة: أول ما البرنامج يفتح ، وأول ما النت يرجع
  claimWait = pendFlush();
  window.addEventListener('online', function () { claimWait = claimWait.then(pendFlush); });
})();
