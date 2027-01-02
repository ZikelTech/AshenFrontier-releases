(function () {
  "use strict";
  var plain = function (s) { return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // Menu on a phone
  var open = $(".abrir-menu"), menu = $("#menu");
  // The bar of sections folds: on a wide screen it makes room, on a phone it slides in over the page
  var root = document.documentElement, small = window.matchMedia("(max-width:900px)");
  function kept(v) { try { if (v === undefined) return localStorage.getItem("barra"); localStorage.setItem("barra", v); } catch (e) { return null; } }
  function state() { open.setAttribute("aria-expanded", String(small.matches ? menu.classList.contains("abierto") : !root.classList.contains("plegada"))); }
  function drawer(on) { menu.classList.toggle("abierto", on); state(); if (on) $("a", menu).focus({ preventScroll: true }); }
  if (kept() === "plegada") root.classList.add("plegada");
  open.addEventListener("click", function () {
    if (small.matches) drawer(!menu.classList.contains("abierto"));
    else { kept(root.classList.toggle("plegada") ? "plegada" : "abierta"); state(); }
  });
  [$(".cerrar-menu"), $(".velo")].forEach(function (x) { x.addEventListener("click", function () { drawer(false); open.focus(); }); });
  menu.addEventListener("keydown", function (e) { if (e.key === "Escape" && small.matches) { drawer(false); open.focus(); } });
  state();

  // Search: every page, spell, monster, zone, item and quest
  var box = $("#buscar"), list = $("#resultados"), sel = -1;
  var rows = (window.WIKI_INDEX || []).map(function (r) { return { n: r[0], s: r[2], u: r[3], k: plain(r[0]), x: plain(r[1] || "") }; });
  function find(q) {
    var words = plain(q).split(/\s+/).filter(Boolean);
    return rows.map(function (r) {
      var all = r.k + " " + r.x;
      if (!words.every(function (w) { return all.indexOf(w) >= 0; })) return null;
      var at = r.k.indexOf(words[0]);
      return { r: r, p: at === 0 ? 0 : at > 0 ? 1 : 2 };
    }).filter(Boolean).sort(function (a, b) { return a.p - b.p || a.r.n.length - b.r.n.length; }).slice(0, 30);
  }
  function show() {
    list.textContent = ""; sel = -1;
    if (!box.value.trim()) { list.hidden = true; return; }
    var hits = find(box.value);
    hits.forEach(function (h) {
      var li = document.createElement("li"), a = document.createElement("a"), s = document.createElement("small");
      a.href = h.r.u; a.textContent = h.r.n; s.textContent = h.r.s; a.appendChild(s); li.appendChild(a); list.appendChild(li);
    });
    if (!hits.length) {
      var li = document.createElement("li"); li.className = "nada";
      li.textContent = "Nada con ese nombre. Prueba con otra palabra o con el nombre en inglés."; list.appendChild(li);
    }
    list.hidden = false;
  }
  box.addEventListener("input", show);
  box.addEventListener("focus", show);
  box.addEventListener("keydown", function (e) {
    var links = $$("a", list);
    if (e.key === "Escape") { list.hidden = true; return; }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      sel = (sel + (e.key === "ArrowDown" ? 1 : links.length - 1) + links.length) % Math.max(1, links.length);
      links.forEach(function (a, i) { a.classList.toggle("sel", i === sel); });
      if (links[sel]) links[sel].scrollIntoView({ block: "nearest" });
    }
    if (e.key === "Enter" && links.length) links[Math.max(0, sel)].click();
  });
  document.addEventListener("click", function (e) { if (!e.target.closest(".buscador")) list.hidden = true; });
  list.addEventListener("click", function () { list.hidden = true; });

  // Generic filter: <input data-filtra="#table, #cards">
  $$("[data-filtra]").forEach(function (inp) {
    var things = [];
    $$(inp.dataset.filtra).forEach(function (box) { things = things.concat(box.tagName === "TABLE" ? $$("tbody tr", box) : $$(".tarjeta", box)); });
    inp.addEventListener("input", function () {
      var q = plain(inp.value);
      things.forEach(function (x) { x.hidden = plain(x.textContent).indexOf(q) < 0; });
    });
  });
  $$("[data-vistas]").forEach(function (bar) {
    var bs = $$("button", bar);
    bs.forEach(function (b) {
      b.addEventListener("click", function () {
        bs.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); document.getElementById(x.dataset.vista).hidden = x !== b; });
      });
    });
  });

  // Clips play only while in view; with reduced motion they wait for a click
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var clips = $$(".clip video");
  if (calm || !("IntersectionObserver" in window)) clips.forEach(function (v) { v.controls = true; });
  else {
    var run = function (v) { var p = v.play(); if (p) p.catch(function () {}); };
    var eye = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.inView = e.isIntersecting; if (e.isIntersecting) run(e.target); else e.target.pause(); });
    }, { threshold: 0.35 });
    // A clip that finishes loading after it came into view starts then
    clips.forEach(function (v) { v.addEventListener("canplay", function () { if (v.inView && v.paused) run(v); }); eye.observe(v); });
  }

  // A click makes a clip or a picture big
  function big(el) {
    var d = document.createElement("dialog"), c = el.cloneNode(), cap = $("figcaption", el.closest("figure")), p = document.createElement("p");
    d.className = "ampliado"; c.removeAttribute("loading"); c.removeAttribute("tabindex");
    if (c.tagName === "VIDEO") { c.controls = true; c.autoplay = true; c.muted = true; c.loop = true; }
    d.appendChild(c); p.textContent = cap ? cap.textContent : "Pulsa Esc o haz clic fuera para cerrar"; d.appendChild(p);
    d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
    d.addEventListener("close", function () { d.remove(); el.focus(); });
    document.body.appendChild(d); d.showModal();
  }
  if (window.HTMLDialogElement) $$(".clip video, .foto img").forEach(function (el) {
    el.addEventListener("click", function () { if (!el.controls) big(el); });
    el.addEventListener("keydown", function (e) { if (e.key === "Enter") big(el); });
  });

  // Models you turn by dragging: 24 views round the body, 6 x 4
  $$(".giro-vista").forEach(function (v) {
    var at = 0, from = null;
    function go(n) {
      at = ((n % 24) + 24) % 24;
      v.style.backgroundPosition = (at % 6) * 20 + "% " + Math.floor(at / 6) * (100 / 3) + "%"; v.setAttribute("aria-valuenow", at);
    }
    v.addEventListener("pointerdown", function (e) { from = { x: e.clientX, at: at }; v.setPointerCapture(e.pointerId); e.preventDefault(); });
    v.addEventListener("pointermove", function (e) { if (from) go(from.at + Math.round((e.clientX - from.x) / 11)); });
    ["pointerup", "pointercancel"].forEach(function (n) { v.addEventListener(n, function () { from = null; }); });
    v.addEventListener("keydown", function (e) { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { go(at + (e.key === "ArrowRight" ? 1 : -1)); e.preventDefault(); } });
    go(0);
  });

  // The card a link shows under the mouse
  var cards = window.FICHAS || {}, page = location.pathname.split("/").pop() || "index.html", fly = null, timer = 0;
  function gone() { clearTimeout(timer); if (fly) { fly.remove(); fly = null; } }
  function add(tag, cls, text, to) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; to.appendChild(e); return e; }
  function showCard(a, c) {
    gone(); fly = document.createElement("div"); fly.className = "volante"; fly.setAttribute("aria-hidden", "true");
    if (c.v && !calm) { var v = add("video", "", "", fly); v.muted = v.loop = v.autoplay = true; v.playsInline = true; v.src = c.v; }
    var wide = c.i && /fotos/.test(c.i);
    if (wide) add("img", "ancha", "", fly).src = c.i;
    var head = add("div", "cab", "", fly);
    if (c.i && !wide) add("img", "", "", head).src = c.i;
    add("strong", "", c.t, head);
    if (c.f.length) { var dl = add("dl", "", "", fly); c.f.forEach(function (r) { add("dt", "", r[0], dl); add("dd", "", r[1], dl); }); }
    if (c.d) add("p", "", c.d, fly);
    document.body.appendChild(fly);
    var place = function () {
      if (!fly) return;
      var r = a.getBoundingClientRect(), h = fly.offsetHeight, w = fly.offsetWidth;
      fly.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left)) + "px";
      fly.style.top = (r.bottom + h + 12 < innerHeight ? r.bottom + 8 : Math.max(8, r.top - h - 8)) + "px";
    };
    place(); $$("img,video", fly).forEach(function (m) { m.addEventListener(m.tagName === "VIDEO" ? "loadedmetadata" : "load", place); });
  }
  document.addEventListener("mouseover", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.hasAttribute("data-sin-ficha") || a.closest("#menu")) return;
    var u = a.getAttribute("href"); if (u.charAt(0) === "#") u = page + u;
    var c = cards[u]; if (!c) return;
    clearTimeout(timer); timer = setTimeout(function () { showCard(a, c); }, 220);
    a.addEventListener("mouseleave", gone, { once: true });
  });
  document.addEventListener("scroll", gone, true);

  // Calculators
  function dots(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
  $$(".calculadora").forEach(function (f) {
    var costs = JSON.parse(f.dataset.polvo || f.dataset.xp);
    function sum() {
      var a = Math.max(1, +f.de.value || 1), b = Math.min(50, +f.a.value || 1), t = 0;
      for (var i = a; i < b; i++) t += costs[i];
      $("output", f).textContent = dots(t * (f.piezas ? Math.min(6, Math.max(1, +f.piezas.value || 1)) : 1));
    }
    f.addEventListener("input", sum); f.addEventListener("submit", function (e) { e.preventDefault(); }); sum();
  });

  // The gear viewer
  $$(".visor").forEach(function (v) {
    var d = JSON.parse(v.dataset.visor), cls = "warrior", body = "m", range = $("input", v), fig = $(".visor-figura", v), dl = $("dl", v);
    var two = function (r) { return r[0] === r[1] ? dots(r[0]) : dots(r[0]) + " a " + dots(r[1]); };
    function draw() {
      var lv = +range.value, t = 0, s = d.n[cls][lv - 1]; $("output", v).textContent = lv;
      d.escalones.forEach(function (x, i) { if (lv >= x) t = i; });
      fig.style.backgroundImage = "url(" + d.hojas[cls + "_" + body] + ")";
      fig.style.backgroundPosition = (t % 5) * 25 + "% " + Math.floor(t / 5) * (100 / 3) + "%";
      dl.textContent = "";
      [["Vida", dots(s[0])], ["Man\u00e1", s[1] ? dots(s[1]) : "No usa"], ["Golpe de arma", two(s[2])], ["Bono a hechizos", s[3] ? "+" + s[3] + "%" : "Ninguno"], ["Defensa", two(s[4])], ["Defensa m\u00e1gica", two(s[5])]].forEach(function (r) {
        var x = add("div", "", "", dl); add("dt", "", r[0], x); add("dd", "", r[1], x);
      });
    }
    $$("button", v).forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.dataset.clase) cls = b.dataset.clase; else body = b.dataset.cuerpo;
        $$("button", b.parentNode).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); draw();
      });
    });
    range.addEventListener("input", draw); draw();
  });

  // World events: the next ones, in the reader's own time (the rule of WorldEvents.gd)
  $$(".reloj").forEach(function (r) {
    var d = JSON.parse(r.dataset.eventos), off = d.z * 3600;
    function list(now) {
      var out = [], day = Math.floor((now + off) / 86400);
      for (var k = -1; k < 4; k++) d.h.forEach(function (h, i) {
        var p = h.split(":"), at = (day + k) * 86400 + p[0] * 3600 + p[1] * 60 - off;
        if (at + d.d > now) out.push({ at: at, e: d.e[d.r[(((day + k) % d.r.length) + d.r.length) % d.r.length][i]] });
      });
      return out.slice(0, 4);
    }
    function two(n) { return (n < 10 ? "0" : "") + n; }
    function left(s) { return Math.floor(s / 3600) + ":" + two(Math.floor(s / 60) % 60) + ":" + two(s % 60); }
    function when(at) { return new Date(at * 1000).toLocaleString("es", { weekday: "long", hour: "2-digit", minute: "2-digit", hour12: false }); }
    var shown = "";
    function tick() {
      var now = Math.floor(Date.now() / 1000), l = list(now), n = l[0], on = n.at <= now;
      $(".reloj-titulo", r).textContent = on ? "Ahora mismo: " + n.e.n + ", en " + n.e.z + ". Termina en" : "Falta para " + n.e.n + ", en " + n.e.z;
      $(".reloj-cuenta", r).textContent = left(on ? n.at + d.d - now : n.at - now);
      if (shown !== String(n.at)) { shown = String(n.at); var ul = $("ul", r); ul.textContent = ""; l.slice(1).forEach(function (x) { add("li", "", "Despu\u00e9s: " + x.e.n + ", el " + when(x.at), ul); }); }
    }
    r.hidden = false; tick(); setInterval(tick, 1000);
  });

  // Spells: the level slider, the filters and the rows that open
  var data = window.HECHIZOS;
  if (!data) return;
  var slider = $("#nivel"), out = $("#nivel-valor"), type = $("#tipo"), words = $("#palabra");
  var fmt = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "."); };
  var span = function (r) { return r[0] === r[1] ? fmt(r[0]) : fmt(r[0]) + " a " + fmt(r[1]); };
  function level() {
    var lv = +slider.value; out.textContent = lv;
    Object.keys(data).forEach(function (id) {
      var d = data[id], tr = document.getElementById("h-" + id), known = lv >= d.n, at = d.v[known ? lv - d.n : 0];
      tr.classList.toggle("fuera", !known);
      $(".mana", tr).textContent = at.m ? fmt(at.m) : "No usa";
      $$(".linea", tr).forEach(function (el, i) {
        var l = at.l[i];
        $$("i", el).forEach(function (n) { n.textContent = span(l[n.className === "j" ? 1 : 0]); });
      });
    });
  }
  function filter() {
    var cls = ($('#clases [aria-pressed=true]') || { dataset: {} }).dataset.clase || "", q = plain(words.value);
    $$(".bloque-clase").forEach(function (b) {
      var any = false;
      $$("tr[id]", b).forEach(function (tr) {
        var ok = (!type.value || tr.dataset.tipo === type.value) &&
          (!q || plain(tr.textContent).indexOf(q) >= 0);
        tr.hidden = !ok; any = any || ok;
        if (!ok) { var d = tr.nextElementSibling; d.hidden = true; $(".ver", tr).setAttribute("aria-expanded", "false"); }
      });
      b.hidden = !any || (cls && b.dataset.clase !== cls);
    });
    $("#sin-hechizos").hidden = $$(".bloque-clase").some(function (b) { return !b.hidden; });
  }
  function toggle(btn, on) {
    var row = btn.closest("tr").nextElementSibling;
    if (on === undefined) on = row.hidden;
    row.hidden = !on; btn.setAttribute("aria-expanded", String(on));
  }
  $$(".ver").forEach(function (b) { b.addEventListener("click", function () { toggle(b); }); });
  $$("#clases button").forEach(function (b) {
    b.addEventListener("click", function () {
      $$("#clases button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); filter();
      var first = $(".bloque-clase:not([hidden])");
      if (first && first.getBoundingClientRect().top < 0) first.scrollIntoView();
    });
  });
  slider.addEventListener("input", level); type.addEventListener("change", filter);
  words.addEventListener("input", filter);
  function goTo() {
    var tr = location.hash.indexOf("#h-") === 0 && document.getElementById(location.hash.slice(1));
    if (!tr) return;
    words.value = ""; type.value = ""; $("#clases button").click();
    toggle($(".ver", tr), true); tr.scrollIntoView({ block: "center" });
  }
  window.addEventListener("hashchange", goTo); level(); goTo();
})();
