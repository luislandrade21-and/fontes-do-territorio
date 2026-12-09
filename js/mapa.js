/* Fontes do Território · mapa e painel */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var G = null;
  var st = { nivel: "mun", sel: null, pai: null, fundo: "mapa", bloco: "", blocoIni: "", div: "", vista: FT.lerPref("ft-vista-mapa", "blocos"), freg: null };
  var $ = function (id) { return document.getElementById(id); };
  var PAGINA = document.body.classList.contains("pg-ficha");
  function irA(url) { if (window.FT_PREVIA) window.FT_PREVIA(url); else location.href = url; }
  var svg = $("svg"), gFreg = $("g-freg"), gImg = $("g-img"), gBase = $("g-base"), gCtx = $("g-ctx"), gSub = $("g-sub"), gSel = $("g-sel"), painel = $("painel"), tip = $("tip");
  var X0 = -119191.4075, Y1 = 276083.7674, ESC = 600; // EPSG:3763 → unidades do mapa
  var vb = [0, 0, 469, 961], anim = null;
  var NOME_NIVEL = { mun: "Municípios", n3: "NUTS III", n2: "NUTS II", dist: "Distritos" };
  var TIPO_NIVEL = { mun: "m", n3: "n3", n2: "n2", dist: "d" };
  var ROT = { n3: "NUTS III · sub-região", n2: "NUTS II · região", d: "Distrito" };
  var TXT_NIVEL = {
    mun: "278 municípios. Cada um tem o seu PDM e a sua delimitação da REN e da RAN.",
    n3: "24 sub-regiões NUTS III, geridas por comunidades intermunicipais ou áreas metropolitanas. Escolhe uma e depois um dos seus municípios.",
    n2: "7 regiões NUTS II (divisão de 2024). Cada uma é acompanhada por uma CCDR.",
    dist: "18 distritos. Já não são escala de planeamento, mas ajudam a orientar."
  };

  /* ---------- geometria e vista ---------- */
  var bbCache = {};
  function bbox(d) {
    var k = d.length + d.slice(0, 40);
    if (bbCache[k]) return bbCache[k];
    var a = d.match(/-?\d+(\.\d+)?/g), x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (var i = 0; i < a.length - 1; i += 2) { var x = +a[i], y = +a[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return (bbCache[k] = [x0, y0, x1, y1]);
  }
  function uniao(bs) { return bs.reduce(function (a, b) { return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]; }, [1e9, 1e9, -1e9, -1e9]); }
  function aspecto() { var r = svg.getBoundingClientRect(); return (r.width || 469) / (r.height || 961); }
  function caixa(b, pad) {
    var asp = aspecto(), w = Math.max(b[2] - b[0], 20), h = Math.max(b[3] - b[1], 20), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    w *= 1 + pad; h *= 1 + pad;
    if (w / h < asp) w = h * asp; else h = w / asp;
    return [cx - w / 2, cy - h / 2, w, h];
  }
  function enquadrar(b, pad) { irPara(caixa(b, pad)); }
  function porVB(v) { vb = v; svg.setAttribute("viewBox", vb.join(" ")); fundoMais(); }
  function irPara(alvo) {
    if (anim) cancelAnimationFrame(anim);
    var de = vb.slice(), t0 = performance.now(), dur = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 550;
    (function passo(t) {
      var k = dur ? Math.min(1, (t - t0) / dur) : 1, e = 1 - Math.pow(1 - k, 3);
      vb = de.map(function (v, i) { return v + (alvo[i] - v) * e; });
      svg.setAttribute("viewBox", vb.join(" "));
      if (k < 1) anim = requestAnimationFrame(passo); else fundoMais();
    })(t0);
  }
  function tudo() { enquadrar([0, 0, 469, 961], .04); }

  /* zoom com a roda, arrastar e pinça */
  function ptMapa(cx, cy) { var r = svg.getBoundingClientRect(); return [vb[0] + (cx - r.left) / r.width * vb[2], vb[1] + (cy - r.top) / r.height * vb[3], (cx - r.left) / r.width, (cy - r.top) / r.height]; }
  function zoomEm(cx, cy, f) {
    if (anim) cancelAnimationFrame(anim);
    var p = ptMapa(cx, cy), w = Math.min(1400, Math.max(6, vb[2] * f)), h = w * vb[3] / vb[2];
    porVB([p[0] - p[2] * w, p[1] - p[3] * h, w, h]);
  }
  svg.addEventListener("wheel", function (e) { e.preventDefault(); zoomEm(e.clientX, e.clientY, Math.exp(e.deltaY * (e.deltaMode ? 0.05 : 0.0015))); }, { passive: false });
  var ptrs = {}, arrastou = false, ini = null;
  svg.addEventListener("pointerdown", function (e) {
    ptrs[e.pointerId] = [e.clientX, e.clientY]; arrastou = false; FT._clicou = 1;
    ini = { vb: vb.slice(), pts: JSON.parse(JSON.stringify(ptrs)) };
  });
  svg.addEventListener("pointermove", function (e) {
    if (!ptrs[e.pointerId]) return;
    ptrs[e.pointerId] = [e.clientX, e.clientY];
    var ids = Object.keys(ptrs), r = svg.getBoundingClientRect();
    if (ids.length === 1 && ini && ini.pts[ids[0]]) {
      var dx = e.clientX - ini.pts[ids[0]][0], dy = e.clientY - ini.pts[ids[0]][1];
      if (!arrastou && Math.abs(dx) + Math.abs(dy) < 5) return;
      if (!arrastou) { arrastou = true; try { svg.setPointerCapture(e.pointerId); } catch (x) {} }
      if (anim) cancelAnimationFrame(anim);
      porVB([ini.vb[0] - dx / r.width * ini.vb[2], ini.vb[1] - dy / r.height * ini.vb[3], ini.vb[2], ini.vb[3]]);
      tip.hidden = true;
    } else if (ids.length === 2) {
      var a = ptrs[ids[0]], b = ptrs[ids[1]], a0 = ini.pts[ids[0]], b0 = ini.pts[ids[1]];
      if (!a0 || !b0) { ini = { vb: vb.slice(), pts: JSON.parse(JSON.stringify(ptrs)) }; return; }
      arrastou = true;
      var d0 = Math.hypot(a0[0] - b0[0], a0[1] - b0[1]), d1 = Math.hypot(a[0] - b[0], a[1] - b[1]);
      vb = ini.vb.slice(); zoomEm((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d0 / Math.max(d1, 1));
    }
  });
  function soltar(e) { delete ptrs[e.pointerId]; ini = { vb: vb.slice(), pts: JSON.parse(JSON.stringify(ptrs)) }; }
  svg.addEventListener("pointerup", soltar); svg.addEventListener("pointercancel", soltar);
  svg.addEventListener("click", function (e) { if (arrastou) { e.stopPropagation(); e.preventDefault(); arrastou = false; } }, true);
  $("zmais").addEventListener("click", function () { var r = svg.getBoundingClientRect(); zoomEm(r.left + r.width / 2, r.top + r.height / 2, 0.6); });
  $("zmenos").addEventListener("click", function () { var r = svg.getBoundingClientRect(); zoomEm(r.left + r.width / 2, r.top + r.height / 2, 1.6); });

  /* fundo de satélite: ortofotos da DGT, pedidas para a vista atual */
  var tFundo = null, imgAtual = null;
  function fundoMais() { if (st.fundo !== "sat") return; clearTimeout(tFundo); tFundo = setTimeout(carregaFundo, 220); }
  function carregaFundo() {
    var r = svg.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    var W = Math.min(2048, Math.round(r.width * dpr)), H = Math.min(2048, Math.round(r.height * dpr));
    var v = vb.slice(), x0 = X0 + v[0] * ESC, x1 = X0 + (v[0] + v[2]) * ESC, yT = Y1 - v[1] * ESC, yB = Y1 - (v[1] + v[3]) * ESC;
    var crs = "http://www.opengis.net/def/crs/EPSG/0/3763";
    var url = API + "/collections/ortos-rgb/map?f=png&bbox=" + [x0, yB, x1, yT].map(Math.round).join(",") + "&bbox-crs=" + crs + "&crs=" + crs + "&width=" + W + "&height=" + H;
    var im = document.createElementNS(NS, "image");
    im.setAttribute("x", v[0]); im.setAttribute("y", v[1]); im.setAttribute("width", v[2]); im.setAttribute("height", v[3]);
    im.setAttribute("preserveAspectRatio", "none"); im.style.opacity = 0;
    im.addEventListener("load", function () { im.style.opacity = 1; var olds = [].slice.call(gImg.children).filter(function (x) { return x !== im; }); setTimeout(function () { olds.forEach(function (o) { o.remove(); }); }, 300); });
    im.setAttribute("href", url);
    gImg.appendChild(im); imgAtual = im;
  }
  document.querySelectorAll(".fundo button").forEach(function (b) {
    b.addEventListener("click", function () {
      st.fundo = b.dataset.fundo;
      document.querySelectorAll(".fundo button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      svg.classList.toggle("sat", st.fundo === "sat");
      $("leg-fundo").textContent = st.fundo === "sat" ? " · Ortofotos DGT (OrtoSat 2023)" : "";
      if (st.fundo === "sat") carregaFundo(); else gImg.innerHTML = "";
    });
  });

  /* ---------- desenho ---------- */
  function el(tag, attrs, txt) { var e = document.createElement(tag); for (var k in attrs || {}) e.setAttribute(k, attrs[k]); if (txt != null) e.textContent = txt; return e; }
  function caminho(d, cls, nome, onClick) {
    var p = document.createElementNS(NS, "path"); p.setAttribute("d", d); if (cls) p.setAttribute("class", cls);
    if (nome) { p.dataset.nome = nome; p.setAttribute("aria-label", nome); }
    if (onClick) p.addEventListener("click", function (e) { e.stopPropagation(); onClick(); });
    return p;
  }
  var maiusc = function (s) { return s.toLocaleUpperCase("pt-PT"); };
  function munDe(t, k) { return G.mun.filter(function (m) { return t === "n3" ? m.n3 === k : t === "n2" ? m.n2 === k : m.d === k; }); }
  function camada(t) { return t === "n3" ? G.n3 : t === "n2" ? G.n2 : G.dist; }
  function mun(c) { for (var i = 0; i < G.mun.length; i++) if (G.mun[i].c === c) return G.mun[i]; return null; }
  function site(c) { for (var i = 0; i < MUNS.length; i++) if (MUNS[i][0] === c) return MUNS[i][5]; return null; }

  function desenhar() {
    gBase.innerHTML = ""; gCtx.innerHTML = ""; gSub.innerHTML = ""; gSel.innerHTML = ""; gFreg.innerHTML = "";
    var t = TIPO_NIVEL[st.nivel];
    var regiao = (st.sel && st.sel.t !== "m") ? st.sel : st.pai;
    gBase.setAttribute("class", (t === "m" ? "" : "regiao") + (regiao ? " atras" : ""));
    if (t === "m") {
      G.mun.forEach(function (m) { gBase.appendChild(caminho(m.p, st.sel && st.sel.k === m.c ? "on" : "", m.n, function () { selecionar({ t: "m", k: m.c }, null); })); });
    } else {
      camada(t).forEach(function (r) {
        if (regiao && regiao.k === r.n && regiao.t === t) return;
        gBase.appendChild(caminho(r.p, "", r.n, function () { selecionar({ t: t, k: r.n }, null); }));
      });
      if (!regiao) G.mun.forEach(function (m) { gCtx.appendChild(caminho(m.p)); });
    }
    if (regiao) {
      munDe(regiao.t, regiao.k).forEach(function (m) { gSub.appendChild(caminho(m.p, st.sel && st.sel.k === m.c ? "on" : "", m.n, function () { selecionar({ t: "m", k: m.c }, regiao); })); });
      var R = camada(regiao.t).filter(function (r) { return r.n === regiao.k; })[0];
      if (R) gSel.appendChild(caminho(R.p, "reg"));
    }
    if (st.sel && st.sel.t === "m") { var M = mun(st.sel.k); if (M) gSel.appendChild(caminho(M.p)); desenharFreg(M); }
    document.querySelectorAll(".niveisbar button").forEach(function (b) { b.setAttribute("aria-selected", b.dataset.nivel === st.nivel ? "true" : "false"); });
  }

  /* ---------- freguesias (ficheiro por distrito) ---------- */
  var fregCache = {};
  function fregDe(M) {
    var dd = M.c.slice(0, 2);
    if (!fregCache[dd]) fregCache[dd] = fetch("data/freg/" + dd + ".json?v=4").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(function (e) { delete fregCache[dd]; throw e; });
    return fregCache[dd].then(function (L) { return L.filter(function (f) { return f.c.slice(0, 4) === M.c; }); });
  }
  function nomeFreg(f) { return f.ns || f.n; }
  function desenharFreg(M) {
    var alvo = M.c;
    fregDe(M).then(function (L) {
      if (!st.sel || st.sel.k !== alvo) return;
      gFreg.innerHTML = "";
      L.forEach(function (f) {
        var p = caminho(f.p, st.freg === f.c ? "on" : "", nomeFreg(f), function () { marcarFreg(f.c, true); });
        p.dataset.c = f.c; gFreg.appendChild(p);
      });
    }).catch(function () {});
  }
  function marcarFreg(c, doMapa) {
    st.freg = st.freg === c && doMapa ? null : c;
    gFreg.querySelectorAll("path").forEach(function (p) { p.classList.toggle("on", p.dataset.c === st.freg); });
    painel.querySelectorAll(".fregs button").forEach(function (b) { var on = b.dataset.c === st.freg; b.setAttribute("aria-pressed", on ? "true" : "false"); if (on && doMapa) b.scrollIntoView({ block: "nearest", behavior: "smooth" }); });
  }

  /* ---------- seleção e endereço ---------- */
  function escreverHash() {
    var sel = st.sel, pai = st.pai;
    var h = !sel ? (st.nivel === "mun" ? "" : "nivel=" + st.nivel) : sel.t === "m" ? "m=" + sel.k + (pai ? "&de=" + pai.t + ":" + encodeURIComponent(pai.k) : "") : sel.t + "=" + encodeURIComponent(sel.k);
    history.replaceState(null, "", h ? "#" + h : location.pathname);
  }
  function selecionar(sel, pai, semZoom) {
    if (PAGINA && (!sel || sel.t !== "m")) { irA("mapa.html" + (sel ? "#" + sel.t + "=" + encodeURIComponent(sel.k) : "")); return; }
    st.sel = sel; st.pai = pai; st.freg = null; var capIni = st.blocoIni; st.blocoIni = "";
    if (sel && sel.t !== "m") st.nivel = { n3: "n3", n2: "n2", d: "dist" }[sel.t];
    desenhar(); painelRender();
    if (capIni) setTimeout(function () { irCap(capIni); }, 50);
    if (!semZoom) {
      if (!sel) tudo();
      else if (sel.t === "m") { var M = mun(sel.k); if (pai) enquadrar(uniao(munDe(pai.t, pai.k).map(function (m) { return bbox(m.p); })), .12); else enquadrar(bbox(M.p), 1.1); }
      else enquadrar(uniao(munDe(sel.t, sel.k).map(function (m) { return bbox(m.p); })), .12);
    }
    escreverHash();
    if (sel && innerWidth < 900 && FT._clicou) painel.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function lerEndereco() {
    var p = {}; location.hash.slice(1).split("&").forEach(function (kv) { var i = kv.indexOf("="); if (i > 0) p[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); });
    if (p.nivel && NOME_NIVEL[p.nivel]) st.nivel = p.nivel;
    st.blocoIni = p.cap && CAPS.some(function (c) { return c.k === p.cap; }) ? p.cap : "";
    if (p.m && mun(p.m)) { var pai = null; if (p.de) { var j = p.de.indexOf(":"); pai = { t: p.de.slice(0, j), k: p.de.slice(j + 1) }; st.nivel = { n3: "n3", n2: "n2", d: "dist" }[pai.t] || "mun"; } selecionar({ t: "m", k: p.m }, pai); return; }
    var r = ["n3", "n2", "d"].filter(function (k) { return p[k]; })[0];
    if (r && camada(r).some(function (x) { return x.n === p[r]; })) { selecionar({ t: r, k: p[r] }, null); return; }
    selecionar(null, null);
  }

  /* ---------- pedidos às fontes ---------- */
  var cache = {};
  function getJ(url, opts) {
    var k = url + (opts ? opts.body : "");
    if (!cache[k]) {
      var tentar = function (n) {
        return fetch(url, opts).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
          .catch(function (e) { if (n > 0) return new Promise(function (ok) { setTimeout(ok, 700 * (3 - n)); }).then(function () { return tentar(n - 1); }); throw e; });
      };
      cache[k] = tentar(2).catch(function (e) { delete cache[k]; throw e; });
    }
    return cache[k];
  }
  function q(col, params) { var s = Object.keys(params).map(function (k) { return k + "=" + encodeURIComponent(params[k]); }).join("&"); return API + "/collections/" + col + "/items?" + s; }
  function todos(col, props) {
    var k = "todos:" + col;
    if (!cache[k]) cache[k] = (function ler(off, acc) {
      var p = { f: "json", limit: 100, offset: off, skipGeometry: "true" }; if (props) p.properties = props;
      return getJ(q(col, p)).then(function (j) { acc = acc.concat(j.features.map(function (f) { return f.properties; })); return j.numberReturned === 100 ? ler(off + 100, acc) : acc; });
    })(0, []).catch(function (e) { delete cache[k]; throw e; });
    return cache[k];
  }
  var TIPOS_IGT = [17, 13, 57, 48, 47, 40, 3, 2, 5, 51, 4, 1, 7, 6, 10, 35, 38, 39, 65, 26, 41, 61, 71, 62, 36];
  function planosSNIT(c) {
    return getJ("/snit/api/Instrument/GetInstrumentsAsync", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ regionsMunicipalitiesSelected: [c], typesSelected: TIPOS_IGT, statusSelected: 1 }) });
  }
  function dataPT(s) { if (!s) return ""; var d = new Date(s); return isNaN(d) ? s : d.toLocaleDateString("pt-PT"); }
  function vivo(fonteEl, html, aviso) { var slot = fonteEl.querySelector(".vivo-slot"), tag = slot.classList.contains("bl-v") ? "span" : "div"; slot.innerHTML = "<" + tag + ' class="vivo' + (aviso ? " aviso" : "") + '">' + html + "</" + tag + ">"; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function href(u) { try { return encodeURI(decodeURI(u)); } catch (e) { return u; } }
  function pdfLink(url, txt) { return url ? '<a href="' + esc(href(url)) + '" target="_blank" rel="noopener">' + esc(txt) + "</a>" : esc(txt); }
  function acederPara(f, url, txt) { var a = f.querySelector("a.btn.go"); if (a && url) { a.href = href(url); if (txt) a.firstChild.textContent = txt; } var b = f.querySelector("a.bl-a"); if (b && url) b.href = href(url); }

  function baixar(col, params, nome, btn, limite) {
    limite = limite || 5000;
    var lbl = btn.lastChild, orig = lbl.textContent, feats = [], total = null;
    btn.disabled = true; lbl.textContent = "A preparar…";
    (function ler(off) {
      var p = Object.assign({ f: "json", limit: 100, offset: off }, params);
      getJ(q(col, p)).then(function (j) {
        if (total == null) total = j.numberMatched;
        if (total > limite) { lbl.textContent = "Demasiado grande"; btn.disabled = false; btn.title = total.toLocaleString("pt-PT") + " elementos: usa a ligação para o QGIS em Saiba mais"; return; }
        feats = feats.concat(j.features);
        lbl.textContent = feats.length + " de " + total;
        if (j.numberReturned === 100 && feats.length < total) return ler(off + 100);
        var blob = new Blob([JSON.stringify({ type: "FeatureCollection", name: nome, features: feats })], { type: "application/geo+json" });
        var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nome + ".geojson"; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        lbl.textContent = "Descarregado"; btn.disabled = false; setTimeout(function () { lbl.textContent = orig; }, 2500);
      }).catch(function () { lbl.textContent = "Falhou, tenta de novo"; btn.disabled = false; });
    })(0);
  }
  var slug = function (s) { return FT.norm(s).replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""); };

  /* ---------- painel: peças ---------- */
  var IC = {
    cm: '<svg class="hci" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 21h18M5 21V10M19 21V10M9 21v-6h6v6M2 10 12 4l10 6"/></svg>',
    ine: '<svg class="hci" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/></svg>',
    pag: '<svg class="hci" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M14 3h7v7M21 3l-9 9M19 14v6H4V5h6"/></svg>',
    mapa: '<svg class="hci" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m3 7 6-3 6 3 6-3v13l-6 3-6-3-6 3V7Z"/><path d="M9 4v13M15 7v13"/></svg>',
    tab: '<svg class="hci" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10"/></svg>'
  };
  function cabecalho(kick, titulo, cr, fx, texto, volta, links) {
    var h = el("div", { class: "ph" });
    if (volta) { var b = el("button", { class: "volta", type: "button" }); b.textContent = "‹ " + volta.txt; b.addEventListener("click", volta.fn); h.appendChild(b); }
    h.appendChild(el("span", { class: "kick on-dark" }, kick));
    h.appendChild(el("h1", null, titulo));
    if (cr) h.appendChild(el("span", { class: "cr" }, cr));
    if (fx) h.appendChild(el("span", { class: "fx" }, fx));
    if (texto) h.appendChild(el("p", null, texto));
    if ((links && links.length) || cabecalho.ficha) {
      var d = el("div", { class: "phl" });
      links = links || [];
      links.forEach(function (l) { var a = el("a", l.interno ? { class: "hc hci-in", href: l.h } : { class: "hc", href: l.h, target: "_blank", rel: "noopener" }); a.innerHTML = (l.ic || "") + "<span class='hct'><b></b><small></small></span>" + FT.I.out; a.querySelector("b").textContent = l.t; a.querySelector("small").textContent = l.s || ""; d.appendChild(a); });
      if (cabecalho.ficha) { var fb = el("button", { type: "button", class: "hc hcf" }); fb.innerHTML = IC.tab + "<span class='hct'><b>Ficha completa</b><small>Área e freguesias</small></span>"; fb.addEventListener("click", cabecalho.ficha); d.appendChild(fb); cabecalho.ficha = null; }
      h.appendChild(d);
    }
    return h;
  }
  function grupo(pb, titulo, tipo, sub) {
    var s = el("section", { class: "grp" }); if (tipo) { s.dataset.tipo = tipo; s.dataset.bloco = blocoK(tipo); }
    s.appendChild(el("h2", null, titulo)); if (sub) s.appendChild(el("p", { class: "gsub" }, sub));
    var l = el("div", { class: "lista" }); s.appendChild(l); pb.appendChild(s); return l;
  }
  function sobre(id) { var c = porId(id); return c ? c.sobre : ""; }

  function painelRender() {
    painel.innerHTML = ""; FT.fecharSobre(); painel.scrollTop = 0;
    var s = st.sel;
    if (!s) {
      painel.appendChild(cabecalho(NOME_NIVEL[st.nivel], "Escolhe um lugar no mapa", null, null, TXT_NIVEL[st.nivel]));
      var pb = el("div", { class: "pb" }); var l = grupo(pb, "Fontes nacionais");
      ["snit", "srup", "snig", "ogcapi"].forEach(function (id) { var c = porId(id); l.appendChild(FT.fonte({ t: c.nome, m: c.entidade + " · " + c.formato, rec: c.recebe, sobre: c.sobre, url: c.url })); });
      pb.appendChild(el("p", { class: "nota" }, "Roda do rato ou pinça para aproximar, arrasta para mover. Também podes procurar pelo nome no campo em cima.")); avisoCurto(pb);
      painel.appendChild(pb); return;
    }
    if (s.t === "m") return painelMunicipio(mun(s.k));
    painelRegiao(s);
  }

  // números do OOTU (DGT): % de solo urbano (CRUS), REN e RAN no município; pelo intermediário /ootu do Netlify
  function ootuNumeros(M, cb) {
    var B = "/ootu/olap/cube/", L = "%7Clocation:gg_concelhos," + M.c + "&apikey=", j = function (u) { return fetch(B + u).then(function (r) { if (!r.ok) throw r.status; return r.json(); }); };
    Promise.all([
      j("crus/aggregate?mode=proportion&drilldown=date%7Ccrusoccupation:nivel1&cut=indicator:2002" + L),
      j("srup/aggregate?mode=proportion&drilldown=date%40default%7Cindicator&cut=indicator:2003;2004" + L)
    ]).then(function (r) {
      var o = { urb: null, ren: null, ran: null, ano: 0 }, ult = function (arr, f) { var a = (arr || []).filter(f).sort(function (x, y) { return (y["date.year"] || 0) - (x["date.year"] || 0); })[0]; return a; };
      var u = ult(r[0], function (x) { return x["crusoccupation.nivel1"] === "Solo Urbano"; }); if (u) { o.urb = u.value_sum; o.ano = u["date.year"]; }
      var e = ult(r[1], function (x) { return x["indicator.id"] === 2004; }); if (e) o.ren = e.value_sum;
      var a = ult(r[1], function (x) { return x["indicator.id"] === 2003; }); if (a) o.ran = a.value_sum;
      cb(o);
    }).catch(function () { cb(null); });
  }
  function avisoCurto(box) { box.appendChild(el("p", { class: "nota aviso-c" }, "Material de estudo. Não substitui os documentos oficiais em vigor nem a informação da Câmara Municipal ou da CCDR.")); }
  function painelRegiao(s) {
    var ms = munDe(s.t, s.k).sort(function (a, b) { return a.n.localeCompare(b.n, "pt"); });
    var area = ms.reduce(function (a, m) { return a + m.a; }, 0);
    var cr = s.t === "n3" ? "Continente · " + ms[0].n2 : "Continente";
    var txt = s.t === "d" ? "O distrito já não é escala de planeamento. Para os planos, abre um dos municípios." : s.t === "n2" ? "Acompanhada pela " + (CCDR[s.k] ? CCDR[s.k].nome : "CCDR") + "." : "Os municípios desta sub-região formam uma " + (/Metropolitana|Grande Lisboa|Península/.test(s.k) ? "área metropolitana" : "comunidade intermunicipal") + ".";
    var links = s.t === "n2" && CCDR[s.k] ? [{ t: CCDR[s.k].nome, s: CCDR[s.k].url.replace(/^https?:\/\/(www\.)?/, ""), h: CCDR[s.k].url, ic: IC.cm }] : null;
    painel.appendChild(cabecalho(ROT[s.t], s.k, cr, ms.length + " municípios · " + Math.round(area).toLocaleString("pt-PT") + " km²", txt, null, links));
    if (s.t !== "d") {
      var n3d = s.t === "n3" ? [s.k] : munDe(s.t, s.k).map(function (m) { return m.n3; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
      var Ed = escalaN2(s.k, n3d), dbx = el("div", { class: "mdocs" }); dbx.innerHTML = '<div class="mdi"></div>';
      var add = function (sg, sub, h, tip) { var a = el("a", { class: "md", href: h, target: "_blank", rel: "noopener", title: tip || "" }); a.innerHTML = "<b></b><span></span>" + FT.I.out; a.querySelector("b").textContent = sg; a.querySelector("span").textContent = sub; dbx.querySelector(".mdi").appendChild(a); };
      Ed.prot.forEach(function (k) { var P = PROT[k], d0 = P.docs.filter(function (d) { return /Diário da República/.test(d[0]); })[0], rg = P.t.replace(/^PROT (d[aoe]s? )?/, "").replace(/\s*\(.*\)$/, ""); add("PROT", (d0 ? "Regulamento · " : "Página · ") + rg, d0 ? d0[1] : P.url, P.t); });
      Ed.prog.forEach(function (k) { add("2030", PROG[k].t, PROG[k].url, "Programa regional do Portugal 2030"); });
      if (s.t === "n3" && SUBREG[s.k] && SUBREG[s.k].eidt) add("EIDT", "Estratégia da sub-região", SUBREG[s.k].eidt, SUBREG[s.k].e);
    }
    var pb = el("div", { class: "pb" });
    var sm = el("section", { class: "grp" }); sm.appendChild(el("h2", null, "Municípios (" + ms.length + ") · clica para abrir"));
    var g = el("div", { class: "muns" });
    ms.forEach(function (m) { var b = el("button", { type: "button" }); b.innerHTML = "<span class='mn'></span><span>›</span>"; b.firstChild.textContent = m.n; b.addEventListener("click", function () { FT._clicou = 1; selecionar({ t: "m", k: m.c }, s); }); g.appendChild(b); });
    sm.appendChild(g);
    if (s.t === "n2" || s.t === "n3") {
      var n3s = s.t === "n3" ? [s.k] : ms.map(function (m) { return m.n3; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
      var E = escalaN2(s.k, n3s);
      var lp = grupo(pb, "Programa regional (PROT)"); lp.classList.add("pblocos");
      E.prot.forEach(function (k) { var P = PROT[k]; var rg = P.t.replace(/^PROT (d[aoe]s? )?/, "").replace(/\s*\(.*\)$/, ""), d0 = P.docs.filter(function (d) { return /Diário da República/.test(d[0]); })[0]; lp.appendChild(FT.fonte({ sigla: "PROT", t: rg + (d0 ? " · regulamento" : ""), e: P.estado.split(":")[0], m: P.c + " · " + P.estado, rec: ["pdf"], sobre: SOBRE_IGT.PROT, url: d0 ? d0[1] : P.url, acederTxt: d0 ? "Regulamento em Diário da República" : "Página do PROT", links: P.docs.map(function (d) { return { t: d[0], h: d[1] }; }) })); });
      lp.appendChild(FT.fonte({ sigla: "SNIT", t: "Todos os programas", e: "DGT", m: "DGT · SNIT", rec: ["pdf", "mapa"], sobre: sobre("prot"), url: porId("snit").url, acederTxt: "Abrir no SNIT" }));
      var lf = grupo(pb, "Fundos europeus (Portugal 2030)"); lf.classList.add("pblocos");
      E.prog.forEach(function (k) { var G = PROG[k]; lf.appendChild(FT.fonte({ sigla: "2030", t: G.t, e: "Portugal 2030", m: "Programa regional do Portugal 2030 · a estratégia da região e os apoios", rec: ["pdf", "pagina"], sobre: "O programa do Portugal 2030 que financia projetos nesta região, com a estratégia regional que o orienta.", url: G.url, acederTxt: "Site do programa", links: G.docs.map(function (d) { return { t: d[0], h: d[1] }; }) })); });
      if (E.prog.length > 1) lf.appendChild(el("p", { class: "nota" }, "Esta região é financiada por mais do que um programa: os fundos europeus ainda seguem as antigas regiões."));
      var le = grupo(pb, s.t === "n3" ? "Entidade intermunicipal" : "Entidades intermunicipais (" + n3s.length + ")"); le.classList.add("pblocos");
      n3s.forEach(function (n3) { var S = SUBREG[n3]; if (!S) return; le.appendChild(FT.fonte({ sigla: /^Área Metropolitana/.test(S.e) ? "AM" : "CIM", t: S.e.replace(/^(Comunidade Intermunicipal|Área Metropolitana)( d[aoe]s?)? ?/, ""), e: n3, m: (s.t === "n2" ? n3 + " · " : "") + "estratégia sub-regional, mobilidade e adaptação climática" + (S.nota ? ". " + S.nota : ""), rec: ["pagina", "pdf"], sobre: "A comunidade intermunicipal ou área metropolitana junta os municípios da sub-região. Faz a estratégia integrada de desenvolvimento territorial (EIDT) e planos intermunicipais, como os de adaptação às alterações climáticas e de mobilidade.", url: S.s, acederTxt: "Site", links: S.eidt ? [{ t: "Estratégia integrada de desenvolvimento territorial (EIDT)", h: S.eidt }] : [] })); });
    }
    if (s.t === "d") {
      var ld0 = grupo(pb, "A esta escala"); ld0.classList.add("pblocos");
      ld0.appendChild(FT.fonte({ sigla: "ANEPC", t: "Plano distrital de emergência", e: "Proteção civil", m: "ANEPC · o distrito ainda é a escala da proteção civil", rec: ["pdf"], sobre: "O distrito deixou de ser escala de planeamento do território, mas continua a ser usado pela proteção civil, que tem planos de emergência distritais.", url: "https://prociv.gov.pt", acederTxt: "Site da ANEPC" }));
    }
    pb.appendChild(sm);
    var ld = grupo(pb, "Limites (CAOP 2025)"); ld.classList.add("pblocos");
    var campo = s.t === "n3" ? "nuts3" : s.t === "n2" ? "nuts2" : "distrito_ilha";
    var colLim = s.t === "n3" ? "nuts3" : s.t === "n2" ? "nuts2" : "distritos", campoLim = s.t === "d" ? "distrito" : campo;
    var pl = {}; pl[campoLim] = s.k; var pm = {}; pm[campo] = s.k;
    ld.appendChild(FT.fonte({ sigla: "CAOP", t: "Limite " + (s.t === "d" ? "do distrito" : "da região"), e: "DGT · 2025", m: "DGT · GeoJSON", rec: ["sig", "qgis"], sobre: sobre("caop-mun"), url: porId("caop-mun").url, acederTxt: "Ficha oficial", api: q(colLim, Object.assign({ f: "json" }, pl)), baixar: function (b) { baixar(colLim, pl, "limite_" + slug(s.k), b); } }));
    ld.appendChild(FT.fonte({ sigla: "CAOP", t: "Os municípios", e: "DGT · 2025", m: "DGT · GeoJSON", rec: ["sig", "qgis"], sobre: sobre("caop-mun"), url: porId("caop-mun").url, acederTxt: "Ficha oficial", api: q("municipios", Object.assign({ f: "json" }, pm)), baixar: function (b) { baixar("municipios", pm, "municipios_" + slug(s.k), b); } }));
    avisoCurto(pb);
    painel.appendChild(pb);
  }

  /* planos do SNIT */
  var SOBRE_IGT = {
    PDM: "Plano Diretor Municipal. Define o modelo do território do município: que solo é urbano ou rústico, as regras para construir e as redes. Vincula a Câmara e os particulares.",
    PU: "Plano de urbanização. Organiza uma área urbana: usos, redes, espaços verdes e equipamentos.",
    PP: "Plano de pormenor. Desenha uma área concreta, quase lote a lote: implantação, alturas, usos.",
    PROT: "Programa regional de ordenamento do território. Traduz a estratégia nacional para a região e orienta os PDM.",
    PNPOT: "A estratégia nacional para o território. Todos os outros programas e planos têm de a seguir.",
    PIOT: "Plano intermunicipal: um plano feito por vários municípios em conjunto.",
    POC: "Programa da orla costeira. Regras para a faixa junto ao mar, para proteger a costa e as praias.",
    POOC: "Plano de ordenamento da orla costeira, a geração anterior dos programas da orla costeira.",
    PEAP: "Programa especial de área protegida. As regras de um parque ou reserva natural.",
    POAP: "Plano de ordenamento de área protegida, a geração anterior dos programas especiais de áreas protegidas.",
    PAAP: "Programa de albufeira de águas públicas. Regras para a albufeira e as suas margens.",
    POAAP: "Plano de ordenamento de albufeira de águas públicas, a geração anterior dos programas de albufeira.",
    RN2000: "Plano setorial da Rede Natura 2000. Orientações para os sítios e zonas de proteção da natureza.",
    PROF: "Programa regional de ordenamento florestal. Orientações para a floresta da região.",
    PGRH: "Plano de gestão de região hidrográfica. Como gerir a água de cada bacia.",
    PGRI: "Plano de gestão dos riscos de inundação.",
    PNA: "Plano Nacional da Água.",
    PRN: "Plano Rodoviário Nacional: a rede de estradas nacionais.",
    MP: "Medidas preventivas: regras temporárias enquanto um plano está a ser feito ou revisto.",
    PRGP: "Programa de reordenamento e gestão da paisagem, para territórios vulneráveis a incêndios."
  };
  var ORDEM = { PDM: 1, PU: 2, PP: 3, MP: 4 };
  function nomeIGT(p, M) {
    var n = p.name || "";
    if (p.type === "PDM") return "PDM de " + M.n;
    if (/^[A-Z0-9 \-–]+$/.test(n.replace(/[ÁÀÂÃÉÊÍÓÔÕÚÇ]/g, "A"))) n = FT.titulo(n);
    return n.replace(/^(POAAP|PAAP|POC|POOC|PEAP|POAP|PROT|PROF|PGRH|PGRI|RN2000|PIOT|PRGP|MP) - /, "");
  }
  function dinamica(p) {
    var dyn = (p.listDynamic || []).slice().sort(function (a, b) { return String(b.pubDate).localeCompare(String(a.pubDate)); });
    var base = dyn.filter(function (d) { return /REVIS|1.ª PUBLICA|1ª PUBLICA/i.test(d.condition || ""); })[0] || dyn[dyn.length - 1] || {};
    return { dyn: dyn, ult: dyn[0] || {}, base: base };
  }
  function docsHTML(p, D) {
    var h = "";
    if (D.base.dinLink) h += pdfLink(D.base.dinLink, (/PDM|PU|PP/.test(p.type) ? "Regulamento e plantas · " : "Diploma · ") + (D.base.pubDR || "PDF") + (D.base.pubDate ? " (" + dataPT(D.base.pubDate) + ")" : ""));
    if (D.ult.dinLink && D.ult !== D.base) h += pdfLink(D.ult.dinLink, "Última alteração · " + (D.ult.pubDR || "") + " (" + dataPT(D.ult.pubDate) + ")");
    return h;
  }
  /* plantas: agrupadas por tipo (ordenamento, condicionantes, outras) e por título, com as folhas juntas */
  /* ano de uma planta, tirado do nome do ficheiro (ex.: PDM1116_1492024_Or_01 → 2024) */
  function anoPlanta(u) { var m = String(u).match(/_(\d{5,9})_/); if (!m) return 0; var y = +m[1].slice(-4); return y > 1980 && y < 2040 ? y : 0; }
  function tipoPlanta(nm) { return /ordenamento|zonamento|implanta|s[ií]ntese/i.test(nm) ? "Ordenamento" : (/condicionant|servid/i.test(nm) || /\b(REN|RAN)\b/.test(nm)) ? "Condicionantes" : "Outras"; }
  /* plantas: todas à vista, agrupadas por tipo; as versões de anos diferentes aparecem pelo ano, a mais recente primeiro */
  /* galeria de plantas que abre e fecha */
  function abrivel(titulo, n, conteudo) {
    var d = el("details", { class: "tg" }), sm = el("summary");
    sm.innerHTML = '<span class="tg-t"></span><span class="tg-b"><span class="tg-a"></span><span class="tg-f"></span></span>';
    sm.querySelector(".tg-t").textContent = titulo;
    sm.querySelector(".tg-a").textContent = "Ver plantas (" + n + ")"; sm.querySelector(".tg-f").textContent = "Esconder plantas";
    d.appendChild(sm); d.appendChild(conteudo); return d;
  }
  function plantasEl(R, filtro, ctx) {
    var grupos = {}, ordem = [];
    R.forEach(function (r) {
      var nm = String(r.name || "Planta").replace(/\s+/g, " ").trim();
      if (filtro && !filtro(nm)) return;
      var m = nm.match(/^Planta (?:de |do |da |dos |das )?([^-–]+?)\s*[-–]\s*(.+)$/i);
      var tipo = tipoPlanta(nm), tit = (m ? m[2] : nm).replace(/^\d+\s*[-–]\s*/, "");
      var num = nm.match(/[-–]\s*(\d{1,3})\s*[-–]/);
      var k = tipo + "|" + (num ? "n" + (+num[1]) : FT.norm(tit).replace(/[^a-z]/g, "").slice(0, 28));
      if (!grupos[k]) { grupos[k] = { tipo: tipo, tit: tit, f: [] }; ordem.push(k); }
      grupos[k].f.push(r.finalImageName);
    });
    var w = el("div", { class: "plantas" });
    var LISTA = [];
    ["Ordenamento", "Condicionantes", "Outras"].forEach(function (t) { ordem.filter(function (k) { return grupos[k].tipo === t; }).forEach(function (k) { var g = grupos[k]; g.fx = g.f.map(function (u) { return { u: u, y: anoPlanta(u) }; }).sort(function (a, b) { return b.y - a.y; }); LISTA.push(g); }); });
    function liga(a, g, vi) { a.addEventListener("click", function (e) { if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); abrirVisor(LISTA, LISTA.indexOf(g), vi, ctx); }); return a; }
    ["Ordenamento", "Condicionantes", "Outras"].forEach(function (t) {
      var ks = ordem.filter(function (k) { return grupos[k].tipo === t; }); if (!ks.length) return;
      if (!filtro) w.appendChild(el("p", { class: "pgt" }, (t === "Outras" ? "Outras plantas" : "Plantas de " + t.toLowerCase()) + " · " + ks.length));
      if (PAGINA) {
        var gal = el("div", { class: "pgal" });
        ks.forEach(function (k) {
          var g = grupos[k], fx = g.fx;
          var anos = fx.map(function (x) { return x.y; }), distintos = anos.every(function (y, i) { return y && anos.indexOf(y) === i; });
          var fg = el("figure", { class: "pfig" }), a0 = liga(el("a", { href: href(fx[0].u), target: "_blank", rel: "noopener", class: "pim" }), g, 0);
          var im = el("img", { src: href(fx[0].u), alt: g.tit, loading: "lazy" }); im.addEventListener("error", function () { a0.classList.add("sem"); im.remove(); });
          a0.appendChild(im); a0.appendChild(el("span", { class: "pph" }, "Planta")); fg.appendChild(a0);
          var cap = el("figcaption"); cap.appendChild(el("span", { class: "pt" }, g.tit));
          var fs = el("span", { class: "pf" });
          fx.forEach(function (x, i) { fs.appendChild(liga(el("a", { href: href(x.u), target: "_blank", rel: "noopener" }, fx.length === 1 ? "Ver" : distintos ? String(x.y) + (i === 0 ? " · atual" : "") : "Folha " + (i + 1)), g, i)); });
          cap.appendChild(fs); fg.appendChild(cap); gal.appendChild(fg);
        });
        w.appendChild(gal); return;
      }
      var ul = el("ul", { class: "plist" });
      ks.forEach(function (k) {
        var g = grupos[k], li = el("li"); li.appendChild(el("span", { class: "pt" }, g.tit));
        var fs = el("span", { class: "pf" });
        var fx = g.fx;
        var anos = fx.map(function (x) { return x.y; }), distintos = anos.every(function (y, i) { return y && anos.indexOf(y) === i; });
        fx.forEach(function (x, i) { fs.appendChild(liga(el("a", { href: href(x.u), target: "_blank", rel: "noopener", title: i === 0 && fx.length > 1 ? "Versão mais recente" : "" }, fx.length === 1 ? "Ver" : distintos ? String(x.y) + (i === 0 ? " · atual" : "") : "Folha " + (i + 1)), g, i)); });
        li.appendChild(fs); ul.appendChild(li);
      });
      w.appendChild(ul);
    });
    return w;
  }
  function historicoEl(D) {
    var d = el("details", { class: "histd" }); d.appendChild(el("summary", null, "Todas as publicações (" + D.dyn.length + ")"));
    var ol = el("ol", { class: "hist" });
    ol.innerHTML = D.dyn.map(function (x) { return "<li><span>" + esc(dataPT(x.pubDate)) + "</span>" + esc(FT.titulo(x.condition || "")) + " · " + pdfLink(x.dinLink, x.pubDR || "PDF") + "</li>"; }).join("");
    d.appendChild(ol); return d;
  }

  /* ---------- visualizador de plantas ---------- */
  var VIS = null;
  function abrirVisor(lista, i, vi, ctx) {
    if (!VIS) {
      var d = el("dialog", { class: "visor", "aria-label": "Visualizador de plantas" });
      d.innerHTML = '<div class="vh"><div><span class="kick on-dark vk"></span><h2 class="vt2"></h2></div><div class="vv"></div><button type="button" class="vx" aria-label="Fechar">×</button></div>' +
        '<div class="vb"><div class="vpal"><img alt=""><p class="vmsg" hidden>Não foi possível mostrar a imagem aqui. Abre o original.</p><div class="vz"><button type="button" data-z="1.4" aria-label="Aproximar">+</button><button type="button" data-z="0.7" aria-label="Afastar">−</button><button type="button" data-z="0" class="vfit">Ajustar</button></div><button type="button" class="vnav vprev" aria-label="Planta anterior">‹</button><button type="button" class="vnav vnext" aria-label="Planta seguinte">›</button></div>' +
        '<aside class="vlado"><p class="vtl">Plantas deste plano</p><ol class="vlist"></ol><div class="vlinks"></div></aside></div>';
      document.body.appendChild(d);
      VIS = { d: d, img: d.querySelector(".vpal img"), pal: d.querySelector(".vpal"), z: 1, x: 0, y: 0 };
      var V = VIS;
      function aplica() { V.img.style.transform = "translate(" + V.x + "px," + V.y + "px) scale(" + V.z + ")"; }
      function ajusta() { V.z = 1; V.x = 0; V.y = 0; aplica(); }
      function zoom(f, cx, cy) { var r = V.pal.getBoundingClientRect(); cx = cx == null ? r.width / 2 : cx - r.left; cy = cy == null ? r.height / 2 : cy - r.top; var nz = Math.min(12, Math.max(1, V.z * f)); var k = nz / V.z; V.x = cx - (cx - V.x - r.width / 2) * k - r.width / 2; V.y = cy - (cy - V.y - r.height / 2) * k - r.height / 2; V.z = nz; if (V.z === 1) { V.x = 0; V.y = 0; } aplica(); }
      V.ajusta = ajusta;
      d.querySelector(".vx").addEventListener("click", function () { d.close(); });
      d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
      d.querySelectorAll(".vz button").forEach(function (b) { b.addEventListener("click", function () { var z = +b.dataset.z; if (z) zoom(z); else ajusta(); }); });
      V.pal.addEventListener("wheel", function (e) { e.preventDefault(); zoom(e.deltaY < 0 ? 1.18 : 1 / 1.18, e.clientX, e.clientY); }, { passive: false });
      var ar = null;
      V.pal.addEventListener("pointerdown", function (e) { if (e.target.closest("button")) return; ar = { x: e.clientX, y: e.clientY, ox: V.x, oy: V.y }; V.pal.setPointerCapture(e.pointerId); V.pal.classList.add("arr"); });
      V.pal.addEventListener("pointermove", function (e) { if (!ar) return; V.x = ar.ox + e.clientX - ar.x; V.y = ar.oy + e.clientY - ar.y; aplica(); });
      V.pal.addEventListener("pointerup", function () { ar = null; V.pal.classList.remove("arr"); });
      V.pal.addEventListener("dblclick", function (e) { zoom(2, e.clientX, e.clientY); });
      d.querySelector(".vprev").addEventListener("click", function () { V.mostra(V.i - 1, 0); });
      d.querySelector(".vnext").addEventListener("click", function () { V.mostra(V.i + 1, 0); });
      d.addEventListener("keydown", function (e) { if (e.key === "ArrowLeft") V.mostra(V.i - 1, 0); else if (e.key === "ArrowRight") V.mostra(V.i + 1, 0); else if (e.key === "+") zoom(1.4); else if (e.key === "-") zoom(0.7); });
      V.img.addEventListener("error", function () { V.img.hidden = true; d.querySelector(".vmsg").hidden = false; });
      V.img.addEventListener("load", function () { V.img.hidden = false; d.querySelector(".vmsg").hidden = true; });
      V.mostra = function (i, vi) {
        var L = V.lista; i = (i + L.length) % L.length; V.i = i; var g = L[i]; vi = Math.min(vi || 0, g.fx.length - 1);
        d.querySelector(".vt2").textContent = g.tit;
        d.querySelector(".vk").textContent = (V.ctx && V.ctx.nome ? V.ctx.nome + " · " : "") + g.tipo + " · " + (i + 1) + " de " + L.length;
        V.img.hidden = false; V.img.src = href(g.fx[vi].u); V.img.alt = g.tit; ajusta();
        var vv = d.querySelector(".vv"); vv.innerHTML = "";
        if (g.fx.length > 1) g.fx.forEach(function (x, j) { var b = el("button", { type: "button", "aria-pressed": j === vi ? "true" : "false" }, x.y ? String(x.y) + (j === 0 ? " · atual" : "") : "Folha " + (j + 1)); b.addEventListener("click", function () { V.mostra(i, j); }); vv.appendChild(b); });
        var ol = d.querySelector(".vlist"); ol.innerHTML = "";
        L.forEach(function (h, j) { var li = el("li"), b = el("button", { type: "button", "aria-current": j === i ? "true" : "false" }); b.innerHTML = "<small></small><span></span>"; b.firstChild.textContent = h.tipo; b.lastChild.textContent = h.tit; b.addEventListener("click", function () { V.mostra(j, 0); }); li.appendChild(b); ol.appendChild(li); });
        var cur = ol.querySelector('[aria-current="true"]'); if (cur) cur.scrollIntoView({ block: "nearest" });
        var lk = d.querySelector(".vlinks"); lk.innerHTML = "";
        var o = el("a", { class: "btn go", href: href(g.fx[vi].u), target: "_blank", rel: "noopener" }); o.innerHTML = "<span>Abrir o original</span>" + FT.I.out; lk.appendChild(o);
        (V.ctx && V.ctx.docs || []).forEach(function (x) { var a = el("a", { class: "btn ghost", href: href(x.h), target: "_blank", rel: "noopener" }); a.innerHTML = "<span></span>" + FT.I.out; a.firstChild.textContent = x.t; lk.appendChild(a); });
        lk.appendChild(el("p", { class: "vnota" }, "Imagem publicada no SNIT (DGT). Para efeitos legais conta a versão publicada em Diário da República."));
      };
    }
    VIS.lista = lista; VIS.ctx = ctx || null;
    if (!VIS.d.open) { if (VIS.d.showModal) VIS.d.showModal(); else VIS.d.setAttribute("open", ""); }
    VIS.mostra(i, vi || 0);
  }
  function ctxPlano(p, M) {
    var D = dinamica(p), docs = [];
    if (D.base.dinLink) docs.push({ t: (/PDM|PU|PP/.test(p.type) ? "Regulamento · " : "Diploma · ") + (D.base.pubDR || "PDF"), h: D.base.dinLink });
    if (D.ult.dinLink && D.ult !== D.base) docs.push({ t: "Última alteração · " + (D.ult.pubDR || ""), h: D.ult.dinLink });
    return { nome: nomeIGT(p, M), docs: docs };
  }
  /* cartão de PU ou PP, na página do município */
  function cartaoPlano(p, M) {
    var D = dinamica(p), R = (p.listRasters || []).filter(function (r) { return r.finalImageName; }), c = el("article", { class: "pcard" });
    var pref = R.filter(function (r) { return /implanta|zonamento|s[ií]ntese|ordenamento/i.test(r.name || ""); }).sort(function (a, b) { return anoPlanta(b.finalImageName) - anoPlanta(a.finalImageName); })[0] || R[0];
    var th = el("a", { class: "pim", href: pref ? href(pref.finalImageName) : "#" });
    if (pref) { var im = el("img", { src: href(pref.finalImageName), alt: pref.name || "", loading: "lazy" }); im.addEventListener("error", function () { th.classList.add("sem"); im.remove(); }); th.appendChild(im); }
    th.appendChild(el("span", { class: "pph" }, R.length ? "Planta" : "Sem plantas no SNIT"));
    c.appendChild(th);
    var b = el("div", { class: "pcb" });
    b.innerHTML = '<span class="badge"></span><h4></h4><p class="m"></p><div class="docs"></div><div class="pca"></div>';
    b.querySelector(".badge").textContent = p.type; b.querySelector("h4").textContent = nomeIGT(p, M);
    b.querySelector("h4").appendChild(FT.info(SOBRE_IGT[p.type] || "Instrumento de gestão territorial em vigor.", null, p.type));
    b.querySelector(".m").textContent = (D.base.condition ? FT.titulo(D.base.condition) + " em " + dataPT(D.base.pubDate) : "") + (D.dyn.length > 1 ? " · última publicação " + dataPT(D.ult.pubDate) : "");
    b.querySelector(".docs").innerHTML = docsHTML(p, D);
    var ca = b.querySelector(".pca");
    if (R.length) {
      var lista = null, ver = el("button", { type: "button", class: "btn go" }); ver.innerHTML = "<span>Ver plantas (" + R.length + ")</span>";
      var abre = function (e) { if (e) { if (e.ctrlKey || e.metaKey) return; e.preventDefault(); } var tmp = plantasEl(R, null, ctxPlano(p, M)); var first = tmp.querySelector(".pim, .pf a"); if (first) first.click(); };
      ver.addEventListener("click", abre); th.addEventListener("click", abre); ca.appendChild(ver);
    }
    if (D.dyn.length > 1) b.appendChild(historicoEl(D));
    c.appendChild(b);
    return c;
  }
  /* PDM: cartão aberto */
  function cartaoPDM(p, M) {
    var D = dinamica(p), f = el("div", { class: "pdm" });
    var t = el("div", { class: "t" }); t.innerHTML = '<span class="badge">PDM</span><span class="nm"></span>'; t.querySelector(".nm").textContent = "PDM de " + M.n; t.appendChild(FT.info(SOBRE_IGT.PDM, null, "PDM")); f.appendChild(t);
    f.appendChild(el("p", { class: "m" }, (D.base.condition ? FT.titulo(D.base.condition) + " em " + dataPT(D.base.pubDate) : "") + (D.dyn.length > 1 ? " · " + (D.dyn.length - 1) + " alterações ou correções depois" : "")));
    var docs = el("div", { class: "docs" }); docs.innerHTML = docsHTML(p, D); f.appendChild(docs);
    var R = (p.listRasters || []).filter(function (r) { return r.finalImageName; });
    if (R.length) f.appendChild(abrivel("Plantas do PDM", R.length, plantasEl(R, null, ctxPlano(p, M))));
    if (D.dyn.length > 1) f.appendChild(historicoEl(D));
    return f;
  }
  /* PU, PP e outros: linha compacta que abre */
  function linhaPlano(p, M) {
    var D = dinamica(p), d = el("details", { class: "pl" });
    var sm = el("summary"); sm.innerHTML = '<span class="badge"></span><span class="nm"></span><span class="yr"></span>';
    sm.querySelector(".badge").textContent = p.type; sm.querySelector(".nm").textContent = nomeIGT(p, M); sm.querySelector(".yr").textContent = D.ult.pubDate ? new Date(D.ult.pubDate).getFullYear() : "";
    d.appendChild(sm);
    var c = el("div", { class: "pld" });
    var info = el("p", { class: "m" }); info.textContent = (D.base.condition ? FT.titulo(D.base.condition) + " · " : "") + (D.base.pubDR || "") + (D.base.pubDate ? " · " + dataPT(D.base.pubDate) : ""); info.appendChild(FT.info(SOBRE_IGT[p.type] || "Instrumento de gestão territorial em vigor.", null, p.type)); c.appendChild(info);
    var docs = el("div", { class: "docs" }); docs.innerHTML = docsHTML(p, D); c.appendChild(docs);
    var R = (p.listRasters || []).filter(function (r) { return r.finalImageName; });
    d.addEventListener("toggle", function () { if (d.open && R.length && !c.querySelector(".plantas")) { c.insertBefore(plantasEl(R, null, ctxPlano(p, M)), c.querySelector(".histd")); } }, { once: false });
    if (D.dyn.length > 1) c.appendChild(historicoEl(D));
    d.appendChild(c); d.dataset.q = FT.norm(nomeIGT(p, M));
    return d;
  }

  /* ---------- município: grandes blocos com sub-páginas ---------- */
  var SUB_MUN = { planos: "Planos em vigor", curso: "Planos em curso", uso: "Uso do solo", srup: "Servidões e restrições", natureza: "Natureza e floresta", agua: "Água e litoral", riscos: "Riscos", mobilidade: "Mobilidade e energia", patrimonio: "Património cultural", limites: "Limites e freguesias", base: "Relevo, ortofotos e satélite", cadastro: "Cadastro", estat: "Censos e indicadores" };
  function blocoK(tipo) { return tipo === "curso" ? "planos" : (blocoDe(tipo) || {}).k; }
  function fCat(id, extra) { var c = porId(id); return FT.fonte(Object.assign({ t: c.nome, m: c.entidade + " · " + c.formato + " · todo o país", rec: c.recebe, sobre: c.sobre, url: c.url }, extra || {})); }
  function pcgtLink(M) { var r = MUNS.filter(function (x) { return x[0] === M.c; })[0]; return "https://pcgt.dgterritorio.gov.pt/lista-procedimentos" + (r && r[6] ? "?field_ccdr_concelho_tid=" + r[6] : ""); }
  /* ---------- ficha do município, pelos capítulos de um diagnóstico ---------- */
  var CAPS = [
    { k: "enq", t: "Enquadramento", ic: "base", d: "Onde fica, os limites oficiais e as freguesias." },
    { k: "plan", t: "Planeamento em vigor", ic: "planos", d: "Os planos que se aplicam, com regulamentos e plantas, e o que está a mudar." },
    { k: "cond", t: "Condicionantes", ic: "cond", d: "As restrições que vêm da lei: REN, RAN e outras servidões." },
    { k: "fis", t: "Território físico", ic: "fis", d: "Relevo, fotografia aérea, rios e geologia." },
    { k: "uso", t: "Uso do solo", ic: "uso", d: "O que existe no terreno e a propriedade." },
    { k: "amb", t: "Ambiente e riscos", ic: "ambiente", d: "Natureza, água, cheias e incêndios." },
    { k: "pop", t: "População e habitação", ic: "estat", d: "Censos e estatísticas do município." },
    { k: "mob", t: "Mobilidade e redes", ic: "infra", d: "Estradas, ferrovia e redes de energia." },
    { k: "pat", t: "Património", ic: "pat", d: "Património arquitetónico e arqueológico." }
  ];
  /* tipos de plano do SNIT por capítulo */
  var CAP_IGT = { PDM: "plan", PU: "plan", PP: "plan", MP: "plan", PNPOT: "plan", PROT: "plan", PIOT: "plan", POC: "plan", POOC: "plan", POAP: "plan", PEAP: "plan", PAAP: "plan", POAAP: "plan", PRGP: "plan",
    PNA: "amb", PGRH: "amb", PGRI: "amb", PROF: "amb", RN2000: "amb", PAqAT: "amb", PRN: "mob", PFN: "mob", PSPRNDE: "mob" };
  function irCap(k) {
    if (!painel.querySelector("#cap-" + k)) return;
    painel.querySelectorAll(".caps .bt").forEach(function (t) { t.setAttribute("aria-pressed", t.dataset.k === k ? "true" : "false"); });
    painel.querySelectorAll(".cap").forEach(function (c) { c.hidden = c.id !== "cap-" + k; });
    FT.fecharSobre();
    var g = PAGINA ? painel.querySelector(".mcorpo") : painel.querySelector(".caps");
    if (PAGINA || innerWidth < 900) { if (g.getBoundingClientRect().top < 0) g.scrollIntoView({ block: "start" }); } else if (painel.scrollTop > g.offsetTop) painel.scrollTop = g.offsetTop - 8;
  }
  function contar() {}
  function mostrar() {}

  /* na página do município cada fonte é um bloco: sigla grande e nome curto */
  var SIGLA = { caop: ["CAOP", "Limites administrativos"], snit: ["SNIT", "Planos em vigor"], pcgt: ["PCGT", "Planos em elaboração ou revisão"], crus: ["CRUS", "Classificação do solo do PDM"],
    ren: ["REN", "Reserva Ecológica Nacional"], ran: ["RAN", "Reserva Agrícola Nacional"], srup: ["SRUP", "Todas as servidões num mapa"], cdd: ["Relevo", "Ortofotos, MDT e LiDAR"],
    imagem: ["Ortofotos", "Imagem para o QGIS"], cos: ["COS", "Uso e ocupação do solo"], classificadas: ["Natura", "Áreas protegidas e Rede Natura"], incendio: ["Incêndio", "Perigosidade de incêndio rural"],
    censos: ["Censos", "BGRI 2021 por subsecção"], fichamun: ["INE", "Retrato estatístico 2025"], ootu: ["OOTU", "Ficha territorial do município"] };
  function painelMunicipio(M) {
    var volta = st.pai ? { txt: (ROT[st.pai.t].split(" · ")[0]) + " " + st.pai.k, fn: function () { selecionar(st.pai, null); } } : null;
    var S = site(M.c), links = [];
    if (S) links.push({ t: "Câmara Municipal", s: S.replace(/^www\./, ""), h: "https://" + S, ic: IC.cm });
    links.push({ t: "Estatística INE", s: "Retrato 2025 · PDF", h: "https://www.ine.pt/documentos/municipios/" + M.c + "_2025.pdf", ic: IC.ine });
    var U = maiusc(M.n), bb = M.b.join(","), C = CCDR[M.n2];
    var sel = st.sel.k, atual = function () { return st.sel && st.sel.k === sel; };
    var pb, resumo = function () {};
    // no topo, só um bloquinho com os regulamentos: PDM e PROT
    var docsBox = el("div", { class: "mdocs" }); docsBox.innerHTML = '<div class="mdi"></div>';
    var DOCS = {};
    function docH(k, sg, sub, h, tip) {
      var a = DOCS[k];
      if (!a) { a = el("a", { class: "md", target: "_blank", rel: "noopener" }); a.innerHTML = "<b></b><span></span>" + FT.I.out; a.dataset.o = k === "pdm" ? 0 : 1; var box = docsBox.querySelector(".mdi"), dep = [].filter.call(box.children, function (x) { return +x.dataset.o > +a.dataset.o; })[0]; box.insertBefore(a, dep || null); DOCS[k] = a; }
      a.href = h; a.querySelector("b").textContent = sg; a.querySelector("span").textContent = sub; a.title = tip || "";
    }
    // o regulamento do PDM aparece logo, a partir da tabela dos 278 municípios; o SNIT ao vivo atualiza-o
    var PDR = window.PDM_DR && PDM_DR[M.c], dr = function (x) { return x.dr.replace(/^AVISO/, "Aviso").replace(/^DECL RET/, "Decl. Ret.").replace(/^DECL/, "Decl.").replace(/^REGULAMENTO/, "Regulamento").replace(/^DELIB/, "Delib.").replace(/^EDITAL/, "Edital").replace(/^PORT/, "Portaria"); };
    if (PDR) docH("pdm", "PDM", "Regulamento · " + PDR.base.data.slice(0, 4), PDR.base.url, "Regulamento do PDM de " + M.n + " em Diário da República · " + dr(PDR.base));
    var SR = SUBREG[M.n3];
    if (PAGINA) {
      document.title = M.n + " · Fontes do Território";
      var ent = /Metropolitana|Grande Lisboa|Península/.test(M.n3) ? "Área Metropolitana " + (/Porto/.test(M.n3) ? "do Porto" : "de Lisboa") : "Comunidade Intermunicipal " + M.n3;
      var hero = el("header", { class: "mhero" });
      hero.innerHTML = '<div class="mh-in"><div class="mh-t"><button type="button" class="volta"></button><span class="kick on-dark">Município · ' + esc(M.n3) + '</span><h1></h1><p class="mh-c"></p><div class="mh-b"></div></div><figure class="mh-map"><svg role="img"></svg><figcaption></figcaption></figure></div>';
      hero.querySelector(".volta").textContent = "‹ Voltar ao mapa"; hero.querySelector(".volta").addEventListener("click", function () { irA("mapa.html#m=" + M.c); });
      hero.querySelector("h1").textContent = M.n;
      hero.querySelector(".mh-c").textContent = "Continente · " + (M.n2 === M.n3 ? M.n2 : M.n2 + " · " + M.n3) + " · distrito de " + M.d;
      var hb = hero.querySelector(".mh-b");
      links.forEach(function (l) { var a = el("a", { class: "btn mhb", href: l.h, target: "_blank", rel: "noopener" }); a.innerHTML = "<span></span>" + FT.I.out; a.firstChild.textContent = l.t; hb.appendChild(a); });
      var fb = el("button", { type: "button", class: "btn mhb mhf" }, "Ficha completa (tabelas)"); fb.addEventListener("click", function () { abrirFicha(M); }); hb.appendChild(fb);
      painel.appendChild(hero);
      hero.querySelector(".mh-t").appendChild(docsBox);
      // mapa do município com as freguesias
      var sv = hero.querySelector(".mh-map svg"), B = bbox(M.p), pad = Math.max(B[2] - B[0], B[3] - B[1]) * 0.06;
      sv.setAttribute("viewBox", [B[0] - pad, B[1] - pad, B[2] - B[0] + 2 * pad, B[3] - B[1] + 2 * pad].join(" "));
      sv.setAttribute("aria-label", "Mapa de " + M.n + " com as freguesias");
      var pm = document.createElementNS(NS, "path"); pm.setAttribute("d", M.p); pm.setAttribute("class", "mm"); sv.appendChild(pm);
      hero.querySelector("figcaption").textContent = M.f + " freguesias · CAOP 2025";
      // números
      var nums = el("div", { class: "mnums" });
      [["Área", fmt(M.ha / 100, 2) + " km²"], ["Perímetro", fmt(M.per, 0) + " km"], ["Freguesias", String(M.f)], ["Código DTMN", M.c]].forEach(function (x) { var d = el("div"); d.appendChild(el("span", null, x[0])); d.appendChild(el("b", null, x[1])); nums.appendChild(d); });
      painel.appendChild(nums);
      // em resumo
      var rs = el("section", { class: "mres" }); rs.innerHTML = '<h2>Em resumo</h2><p>O que existe para ' + esc(M.n) + ', lido agora das fontes oficiais. Clica para ver o capítulo.</p><div class="mres-g"></div>';
      painel.appendChild(rs);
      var RES = {};
      resumo = function (k, cap, rot, html, aviso) {
        var b = RES[k];
        if (!b) { b = el("button", { type: "button", class: "mr" }); b.innerHTML = "<span></span><b></b>"; b.addEventListener("click", function () { irCap(cap); }); rs.querySelector(".mres-g").appendChild(b); RES[k] = b; }
        b.firstChild.textContent = rot; b.lastChild.innerHTML = html; b.classList.toggle("av", !!aviso);
      };
      resumo("pdm", "plan", "Planos em vigor", "A ler o SNIT…", 1);
      resumo("pcgt", "plan", "Em elaboração ou revisão", "A ler a PCGT…", 1);
      resumo("ren", "cond", "REN", "A ler a DGT…", 1);
      resumo("ran", "cond", "RAN", "A ler a DGT…", 1);
      resumo("cls", "amb", "Áreas protegidas e Rede Natura", "A ler a DGT…", 1);
      resumo("inc", "amb", "Perigosidade de incêndio", "A ler a DGT…", 1);
      resumo("ootu", "plan", "Território em números", "A ler o OOTU…", 1);
      ootuNumeros(M, function (o) { if (!o) { resumo("ootu", "plan", "Território em números", "OOTU indisponível agora", 1); return; }
        var pc = function (v) { return v == null ? "–" : (v < 1 ? fmt(v, 1) : Math.round(v)) + "%"; }, ps = [];
        if (o.urb != null) ps.push("<b>" + pc(o.urb) + "</b> solo urbano"); if (o.ren != null) ps.push("REN " + pc(o.ren)); if (o.ran != null) ps.push("RAN " + pc(o.ran));
        resumo("ootu", "plan", "Território em números", ps.length ? ps.join(" · ") : "Sem dados no OOTU", !ps.length); if (RES.ootu) RES.ootu.title = "Percentagem da área do município · OOTU, DGT" + (o.ano ? ", " + o.ano : ""); });
      // corpo: menu dos capítulos ao lado, capítulo à direita
      var corpo = el("div", { class: "mcorpo" }); painel.appendChild(corpo);
      var nav = el("nav", { class: "caps mnav", "aria-label": "Capítulos" }); corpo.appendChild(nav);
      pb = el("div", { class: "pb mcont" }); corpo.appendChild(pb);
      CAPS.forEach(function (c, i) {
        var t = el("button", { type: "button", class: "bt", "aria-pressed": "false" }); t.dataset.k = c.k;
        t.innerHTML = '<span class="ic">' + FT.icBloco(c.ic, 20) + '</span><span class="mn-n"></span><b></b>';
        t.querySelector(".mn-n").textContent = i + 1; t.querySelector("b").textContent = c.t;
        t.addEventListener("click", function () { irCap(c.k); });
        nav.appendChild(t);
      });
    } else {
      cabecalho.ficha = function () { abrirFicha(M); };
      painel.appendChild(cabecalho("Município", M.n, "Continente · " + (M.n2 === M.n3 ? M.n2 : M.n2 + " · " + M.n3), "Distrito de " + M.d + " · " + M.f + " freguesias · " + fmt(M.ha / 100, 2) + " km² · DTMN " + M.c, null, volta, links));
      var ab = el("a", { class: "abrir", href: "municipio.html#m=" + M.c }); ab.innerHTML = "<span></span>" + IC.pag; ab.firstChild.textContent = "Abrir a página de " + M.n; painel.querySelector(".ph").appendChild(ab);
      pb = el("div", { class: "pb" }); painel.appendChild(pb);
      // no mapa só os bloquinhos essenciais; o resto está na página do município
      var F = function (id) { return FONTES.filter(function (f) { return f.id === id; })[0] || {}; };
      var info = function (id) { var f = F(id); return f.oq ? f.oq + (f.on ? " Onde está: " + f.on.charAt(0).toLowerCase() + f.on.slice(1) : "") : ""; };
      var gb = el("div", { class: "pblocos" }); pb.appendChild(gb);
      var B = function (o) { var b = FT.fonte(o); gb.appendChild(b); return b; };
      if (PDR) B({ sigla: "PDM", t: "Regulamento", e: "Diário da República · " + dr(PDR.base), sobre: SOBRE_IGT.PDM, url: PDR.base.url, acederTxt: "Abrir o regulamento", links: PDR.ult ? [{ t: "Última alteração · " + dr(PDR.ult), h: PDR.ult.url }] : [] });
      (SR ? SR.r : []).forEach(function (k) { var P = PROT[k], d0 = P.docs.filter(function (d) { return /Diário da República/.test(d[0]); })[0], rg = P.t.replace(/^PROT (d[aoe]s? )?/, "").replace(/\s*\(.*\)$/, ""); B({ sigla: "PROT", t: rg, e: P.estado.split(":")[0], sobre: SOBRE_IGT.PROT, url: d0 ? d0[1] : P.url, acederTxt: "Abrir", links: P.docs.map(function (d) { return { t: d[0], h: d[1] }; }) }); docH("prot" + k, "PROT", (d0 ? "Regulamento · " : "Página · ") + rg, d0 ? d0[1] : P.url, P.t); });
      B({ sigla: "REN", t: "Reserva Ecológica", e: "DGT · CCDR", sobre: info("ren"), url: F("ren").url, baixar: [{ txt: "Recorte", fn: function (b) { baixar("srup_ren_areal", { dtcc: M.c }, "ren_" + M.c + "_" + slug(M.n), b, 20000); } }] });
      B({ sigla: "RAN", t: "Reserva Agrícola", e: "DGT · DGADR", sobre: info("ran"), url: F("ran").url, baixar: [{ txt: "Recorte", fn: function (b) { baixar("srup_ran", { municipio: U }, "ran_" + M.c + "_" + slug(M.n), b, 20000); } }] });
      B({ sigla: "CAOP", t: "Limites", e: "DGT · 2025", sobre: info("caop"), url: F("caop").url, baixar: [{ txt: "Limite", fn: function (b) { baixar("municipios", { dtmn: M.c }, "limite_" + M.c + "_" + slug(M.n), b); } }, { txt: "Freguesias", fn: function (b) { baixar("freguesias", { municipio: M.n }, "freguesias_" + M.c + "_" + slug(M.n), b); } }] });
      B({ sigla: "COS", t: "Uso do solo", e: "DGT · 2025", sobre: info("cos"), url: F("cos").url, baixar: [{ txt: "COS 2025", fn: function (b) { baixar("cos2025v1", { bbox: bb }, "cos2025_" + M.c + "_" + slug(M.n), b, 12000); } }] });
      B({ sigla: "Censos", t: "BGRI 2021", e: "INE · subsecção", sobre: info("censos"), url: "https://mapas.ine.pt/download/filesGPG/2021/municipios/BGRI2021_" + M.c + ".zip", acederTxt: "Descarregar do INE" });
      B({ sigla: "INE", t: "Retrato 2025", e: "INE · PDF", sobre: info("fichamun"), url: "https://www.ine.pt/documentos/municipios/" + M.c + "_2025.pdf", acederTxt: "Abrir PDF" });
      var mais = el("a", { class: "pmais", href: "municipio.html#m=" + M.c }); mais.innerHTML = "<b></b><span></span>"; mais.firstChild.textContent = "Tudo sobre " + M.n + " ›"; mais.lastChild.textContent = "Plantas, planos de urbanização e pormenor, condicionantes, ambiente, população e mobilidade";
      pb.appendChild(mais); avisoCurto(pb);
      return;
    }

    // capítulos
    var CAP = {};
    CAPS.forEach(function (c, i) {
      var s = el("section", { class: "cap", id: "cap-" + c.k });
      s.innerHTML = '<h2 class="caph"><span class="cn"></span><span class="ct"></span></h2><p class="cd"></p><div class="loc"></div>';
      s.querySelector(".cn").textContent = i + 1; s.querySelector(".ct").textContent = c.t; s.querySelector(".cd").textContent = c.d;
      pb.appendChild(s); CAP[c.k] = { s: s, loc: s.querySelector(".loc"), nac: [] };
    });
    function fonte(f, o) {
      o = o || {};
      var lk = (o.antes || []).concat((f.links || []).map(function (l) { return { t: l[0], h: l[1] }; }));
      var B = PAGINA && SIGLA[f.id];
      return FT.fonte({ t: B ? B[1] : (o.t || f.t), sigla: B ? B[0] : null, e: INFO_SITIO[f.id] || f.ent, m: f.ent + (f.formato ? " · " + f.formato : ""), rec: f.rec, sobre: f.oq + " Onde está: " + f.on.charAt(0).toLowerCase() + f.on.slice(1), url: o.url || f.url, acederTxt: o.acederTxt || "Aceder", baixar: o.baixar, links: lk, api: o.api });
    }
    var FT_ = function (id) { return FONTES.filter(function (f) { return f.id === id; })[0]; };
    function poe(cap, id, o) { var r = fonte(FT_(id), o); CAP[cap].loc.appendChild(r); return r; }
    function nac(cap, ids) { CAP[cap].nac = CAP[cap].nac.concat(ids); }
    function subt(cap, txt) { CAP[cap].loc.appendChild(el("h3", { class: "sub" }, txt)); }

    // 1 · Enquadramento
    var fLim = poe("enq", "caop", { t: "Limite e freguesias de " + M.n + " (CAOP 2025)", baixar: [{ txt: "Limite", fn: function (b) { baixar("municipios", { dtmn: M.c }, "limite_" + M.c + "_" + slug(M.n), b); } }, { txt: M.f + " freguesias", fn: function (b) { baixar("freguesias", { municipio: M.n }, "freguesias_" + M.c + "_" + slug(M.n), b); } }], api: q("municipios", { f: "json", dtmn: M.c }) });
    var sf = el("div", { class: "fregs-w" }); CAP.enq.loc.appendChild(sf);
    if (PAGINA) {
      fLim.classList.add("largo");
    }
    var enqBox = CAP.enq.loc;
    if (PAGINA) { enqBox = el("div", { class: "blocos-l" }); CAP.enq.loc.insertBefore(enqBox, sf); }
    if (SR) {
      if (!PAGINA) CAP.enq.loc.appendChild(el("h3", { class: "sub" }, "O que enquadra " + M.n + " acima do município"));
      SR.r.forEach(function (k) { var P = PROT[k]; enqBox.appendChild(FT.fonte({ sigla: PAGINA ? "PROT" : null, e: P.c, t: PAGINA ? P.t.replace(/^PROT (d[aoe]s? )?/, "").replace(/\s*\(.*\)$/, "") + " · " + P.estado.split(":")[0] : P.t, m: P.c + " · " + P.estado, rec: ["pdf"], sobre: SOBRE_IGT.PROT, url: P.url, acederTxt: "Página do PROT", links: P.docs.map(function (d) { return { t: d[0], h: d[1] }; }) })); var d0 = P.docs.filter(function (d) { return /Diário da República/.test(d[0]); })[0]; var rg = P.t.replace(/^PROT (d[aoe]s? )?/, "").replace(/\s*\(.*\)$/, ""); docH("prot" + k, "PROT", (d0 ? "Regulamento · " : "Página · ") + rg, d0 ? d0[1] : P.url, P.t + (d0 ? " em Diário da República" : "")); });
      var G = PROG[SR.p]; enqBox.appendChild(FT.fonte({ sigla: PAGINA ? G.t : null, e: "Portugal 2030", t: PAGINA ? "Fundos europeus e estratégia da região" : "Programa regional de fundos europeus: " + G.t, m: "Portugal 2030 · os apoios e a estratégia da região", rec: ["pdf", "pagina"], sobre: "O programa do Portugal 2030 que financia projetos nesta região, com a estratégia regional que o orienta.", url: G.url, acederTxt: "Site do programa", links: G.docs.map(function (d) { return { t: d[0], h: d[1] }; }) }));
      enqBox.appendChild(FT.fonte({ sigla: PAGINA ? (/^Área Metropolitana/.test(SR.e) ? "AM" : "CIM") : null, e: M.n3, t: SR.e, m: "Entidade intermunicipal de " + M.n3 + (SR.nota ? ". " + SR.nota : ""), rec: ["pagina", "pdf"], sobre: "A comunidade intermunicipal ou área metropolitana junta os municípios da sub-região. Faz a estratégia de desenvolvimento territorial (EIDT) e planos intermunicipais, como os de adaptação às alterações climáticas e de mobilidade.", url: SR.s, acederTxt: "Site", links: SR.eidt ? [{ t: "Estratégia integrada de desenvolvimento territorial (EIDT)", h: SR.eidt }] : [] }));
    }
    if (C) enqBox.appendChild(FT.fonte({ sigla: PAGINA ? "CCDR" : null, e: M.n2, t: PAGINA ? C.nome.replace(/^CCDR /, "") : C.nome, m: "Coordenação regional de " + M.n2 + ": acompanha o PDM, o programa regional e a REN", rec: ["pagina"], url: C.url, acederTxt: "Site da CCDR" }));

    // 2 · Planeamento em vigor
    var fSnit = poe("plan", "snit", { t: "Planos em vigor em " + M.n });
    var lp = el("div", { class: "snit-w" }); var ca = el("div", { class: "carrega-l" }, "A ler os planos de " + M.n + " no SNIT…"); lp.appendChild(ca); CAP.plan.loc.appendChild(lp);
    var fPcgt = poe("plan", "pcgt", { t: "Planos em elaboração ou revisão em " + M.n, url: pcgtLink(M), acederTxt: "Ver na PCGT" });
    poe("plan", "ootu", { t: "Ficha territorial de " + M.n + " (OOTU)", url: "https://ootu.dgterritorio.gov.pt/dashboards/territorios/municipios?location=" + M.c, acederTxt: "Abrir a ficha" });
    var lc = el("div", { class: "pcgt-w" }); CAP.plan.loc.appendChild(lc);
    nac("plan", ["aru", "dre"]);
    var fCrus = poe("uso", "crus", { t: "Uso previsto pelo PDM: classificação do solo (CRUS)", baixar: [{ txt: "Recorte", fn: function (b) { baixar("crus", { dtcc: M.c }, "crus_" + M.c + "_" + slug(M.n), b); } }], api: q("crus", { f: "json", dtcc: M.c }) });

    // 3 · Condicionantes
    var ranNome = U;
    var fRen = poe("cond", "ren", { t: "REN de " + M.n, baixar: [{ txt: "Recorte", fn: function (b) { baixar("srup_ren_areal", { dtcc: M.c }, "ren_" + M.c + "_" + slug(M.n), b, 20000); } }], api: q("srup_ren_areal", { f: "json", dtcc: M.c }) });
    var fRan = poe("cond", "ran", { t: "RAN de " + M.n, baixar: [{ txt: "Recorte", fn: function (b) { baixar("srup_ran", { municipio: ranNome }, "ran_" + M.c + "_" + slug(M.n), b, 20000); } }], api: q("srup_ran", { f: "json", municipio: U }) });
    var fSrup = poe("cond", "srup");
    var condPl = el("div", { class: "pdm-tema" }); CAP.cond.loc.appendChild(condPl);

    // 4 · Território físico
    poe("fis", "cdd", { t: "Relevo, LiDAR e ortofotos de " + M.n, acederTxt: "Abrir o CDD" });
    var fImg = poe("fis", "imagem"); vivo(fImg, "Também vês a fotografia aérea aqui no mapa, no botão Satélite.");
    nac("fis", ["vetorial", "linhas", "geologia", "solos"]);

    // 5 · Uso do solo
    poe("uso", "cos", { t: "Uso do solo de " + M.n + " (COS)", baixar: [{ txt: "COS 2025", fn: function (b) { baixar("cos2025v1", { bbox: bb }, "cos2025_" + M.c + "_" + slug(M.n), b, 12000); } }, { txt: "COS 2023", fn: function (b) { baixar("cos2023v1", { bbox: bb }, "cos2023_" + M.c + "_" + slug(M.n), b, 12000); } }], api: q("cos2025v1", { f: "json", bbox: bb }) });
    nac("uso", ["augi", "cadastro", "bupi"]);

    // 6 · Ambiente e riscos
    var fCls = poe("amb", "classificadas", { t: "Áreas protegidas e Rede Natura em " + M.n });
    var fInc = poe("amb", "incendio", { t: "Perigosidade de incêndio em " + M.n, api: q("srup_perigosidade_inc_rural", { f: "json", dtccs: M.c }) });
    var ambPl = el("div", { class: "pdm-tema" }); CAP.amb.loc.appendChild(ambPl);
    var ambIgt = el("div", { class: "igt-tema" }); CAP.amb.loc.appendChild(ambIgt);
    nac("amb", ["inundacao", "ruido", "clima", "qualar", "emergencia", "sniamb", "snirh", "icnf", "ardidas"]);

    // 7 · População e habitação
    poe("pop", "censos", { t: "Censos 2021 de " + M.n + " por subsecção (BGRI)", url: "https://mapas.ine.pt/download/filesGPG/2021/municipios/BGRI2021_" + M.c + ".zip", acederTxt: "Descarregar do INE" });
    poe("pop", "fichamun", { t: "Retrato estatístico de " + M.n + " (INE, 2025)", url: "https://www.ine.pt/documentos/municipios/" + M.c + "_2025.pdf", acederTxt: "Abrir PDF" });
    nac("pop", ["pordata", "cartasocial", "escolas", "saude", "habitacao"]);

    // 8 · Mobilidade e redes
    var mobIgt = el("div", { class: "igt-tema" }); CAP.mob.loc.appendChild(mobIgt);
    var mobPl = el("div", { class: "pdm-tema" }); CAP.mob.loc.appendChild(mobPl);
    nac("mob", ["transportes", "eletrica", "gtfs", "osm"]);

    // 9 · Património
    var patPl = el("div", { class: "pdm-tema" }); CAP.pat.loc.appendChild(patPl);
    nac("pat", ["patrimonio", "sipa"]);

    // fontes nacionais no fim de cada capítulo
    if (PAGINA) CAPS.forEach(function (c) {
      var ids = CAP[c.k].nac; if (!ids.length) return;
      var w = el("div", { class: "nacw" }); w.appendChild(el("p", { class: "nact" }, "Fontes nacionais que também cobrem " + M.n));
      var ul = el("ul", { class: "nacl" });
      ids.forEach(function (id) { var f = FT_(id); if (!f) return; var li = el("li"), a = el("a", { href: f.url, target: "_blank", rel: "noopener" }); a.innerHTML = "<span></span><small></small>" + FT.I.out; a.firstChild.textContent = f.t; a.querySelector("small").textContent = f.ent; li.appendChild(a); li.appendChild(FT.info(f.oq + " Onde está: " + f.on.charAt(0).toLowerCase() + f.on.slice(1), f.api ? API + "/collections/" + f.api + "/items?f=json" : null, f.t)); ul.appendChild(li); });
      w.appendChild(ul); CAP[c.k].s.appendChild(w);
    });
    pb.appendChild(el("p", { class: "nota" }, "As notas por baixo de cada fonte são lidas ao vivo das fontes oficiais (SNIT, PCGT e DGT). As descargas vêm da API aberta da DGT, já recortadas para " + M.n + ". A COS é recortada pelo retângulo do município, por isso inclui um pouco dos vizinhos."));
    if (PAGINA) CAPS.forEach(function (c) { CAP[c.k].s.querySelectorAll(".bloco").forEach(function (b, i) { b.classList.add("largo"); if (i > 0) b.classList.add("sec"); }); });
    irCap(CAPS[0].k);

    // plantas do PDM que tratam de cada capítulo
    function plantasTema(box, titulo, re, pdm) {
      var R = (pdm.listRasters || []).filter(function (r) { return r.finalImageName && re.test(r.name || ""); });
      if (!R.length) return;
      box.appendChild(abrivel(titulo, R.length, plantasEl(R, function () { return true; }, ctxPlano(pdm, M))));
    }
    function igtTema(box, titulo, arr) {
      if (!arr.length) return;
      box.appendChild(el("h3", { class: "sub" }, titulo));
      if (PAGINA && /^(PU|PP)$/.test(arr[0].type)) { var g = el("div", { class: "pcards" }); arr.forEach(function (p) { g.appendChild(cartaoPlano(p, M)); }); box.appendChild(g); return; }
      var l = el("div", { class: "pls" }); arr.forEach(function (p) { l.appendChild(linhaPlano(p, M)); }); box.appendChild(l);
    }

    // freguesias
    fregDe(M).then(function (L) {
      if (!atual()) return;
      L = L.slice().sort(function (a, b) { return nomeFreg(a).localeCompare(nomeFreg(b), "pt"); });
      if (PAGINA) {
        var sv = painel.querySelector(".mh-map svg");
        if (sv) L.forEach(function (f) { var pp = document.createElementNS(NS, "path"); pp.setAttribute("d", f.p); pp.setAttribute("class", "mf"); var tt = document.createElementNS(NS, "title"); tt.textContent = nomeFreg(f) + " · " + fmt(f.ha / 100, 1) + " km²"; pp.appendChild(tt); sv.appendChild(pp); });
        sf.innerHTML = '<details class="tg"><summary><span class="tg-t">As ' + L.length + ' freguesias</span><span class="tg-b"><span class="tg-a">Ver tabela</span><span class="tg-f">Esconder tabela</span></span></summary><div class="tfw"><table class="tf tfr"><thead><tr><th>Freguesia</th><th class="n">Área (km²)</th><th class="n">% do município</th><th class="n">Perímetro (km)</th></tr></thead><tbody>' + L.map(function (f) { return "<tr><td>" + esc(nomeFreg(f)) + "</td><td class='n'>" + fmt(f.ha / 100, 2) + "</td><td class='n'>" + fmt(f.ha / M.ha * 100, 1) + "%</td><td class='n'>" + fmt(f.per, 0) + "</td></tr>"; }).join("") + '</tbody></table></div></details>';
        return;
      }
      sf.innerHTML = '<p class="fregs-t">As ' + L.length + ' freguesias · clica para as ver no mapa</p>';
      var g = el("div", { class: "fregs" });
      L.forEach(function (f) { var b = el("button", { type: "button", "aria-pressed": "false" }); b.dataset.c = f.c; b.innerHTML = "<span></span><span></span>"; b.firstChild.textContent = nomeFreg(f); b.lastChild.textContent = fmt(f.ha / 100, 1) + " km²"; b.addEventListener("click", function () { marcarFreg(f.c, false); }); g.appendChild(b); });
      sf.appendChild(g);
    }).catch(function () {});

    // planos do SNIT, repartidos pelos capítulos
    planosSNIT(M.c).then(function (arr) {
      if (!atual()) return;
      ca.remove();
      arr = arr || [];
      var porData = function (a, b) { return String(dinamica(b).ult.pubDate).localeCompare(String(dinamica(a).ult.pubDate)); };
      var pdm = arr.filter(function (p) { return p.type === "PDM"; })[0];
      var pu = arr.filter(function (p) { return p.type === "PU"; }).sort(porData), pp = arr.filter(function (p) { return p.type === "PP"; }).sort(porData), mp = arr.filter(function (p) { return p.type === "MP"; });
      var prog = arr.filter(function (p) { return CAP_IGT[p.type] === "plan" && !/^(PDM|PU|PP|MP)$/.test(p.type); });
      var dP = pdm && dinamica(pdm).base;
      resumo("pdm", "plan", "Planos em vigor", (pdm ? "<b>PDM</b> de " + (dP && dP.pubDate ? new Date(dP.pubDate).getFullYear() : "?") : "Sem PDM no SNIT") + (pu.length ? " · " + pu.length + " PU" : "") + (pp.length ? " · " + pp.length + " PP" : "") + " · " + arr.length + " no total");
      vivo(fSnit, (pdm ? "<b>PDM</b>" + (dP && dP.pubDate ? " de " + new Date(dP.pubDate).getFullYear() : "") : "Sem PDM no SNIT") + (pu.length ? " · <b>" + pu.length + "</b> PU" : "") + (pp.length ? " · <b>" + pp.length + "</b> PP" : "") + (prog.length ? " · <b>" + prog.length + "</b> programas que também se aplicam" : "") + ". Regulamentos e plantas por baixo.");
      if (pdm) {
        lp.appendChild(cartaoPDM(pdm, M));
        var DP = dinamica(pdm);
        if (DP.base.dinLink) docH("pdm", "PDM", "Regulamento" + (DP.base.pubDate ? " · " + new Date(DP.base.pubDate).getFullYear() : ""), DP.base.dinLink, "Regulamento do PDM de " + M.n + " em Diário da República · " + dr({ dr: String(DP.base.pubDR || "").trim() }));
      }
      igtTema(lp, "Planos de urbanização · " + pu.length, pu);
      igtTema(lp, "Planos de pormenor · " + pp.length, pp);
      igtTema(lp, "Medidas preventivas · " + mp.length, mp);
      igtTema(lp, "Programas nacionais, regionais e especiais que se aplicam · " + prog.length, prog);
      igtTema(ambIgt, "Planos setoriais de ambiente que se aplicam a " + M.n, arr.filter(function (p) { return CAP_IGT[p.type] === "amb"; }));
      igtTema(mobIgt, "Planos setoriais de transportes e energia que se aplicam a " + M.n, arr.filter(function (p) { return CAP_IGT[p.type] === "mob"; }));
      if (pdm) {
        plantasTema(condPl, "Plantas de condicionantes do PDM", /condicionant|servid|\bREN\b|\bRAN\b/i, pdm);
        plantasTema(ambPl, "Plantas do PDM sobre ambiente e riscos", /risco|cheia|inunda|inc[eê]ndio|ru[ií]do|ecol[oó]gica/i, pdm);
        plantasTema(mobPl, "Plantas do PDM sobre redes e equipamentos", /rede|via|mobilidade|transporte|equipamento|infraestrutura/i, pdm);
        plantasTema(patPl, "Plantas do PDM sobre património", /patrim[oó]nio|arqueol/i, pdm);
      }
    }).catch(function () {
      if (!atual()) return;
      ca.remove();
      vivo(fSnit, "Não foi possível ler o SNIT agora. No SNIT, escolhe a região e o município " + esc(M.n) + ".", 1);
      if (PDR) {
        var lk = [{ t: "Regulamento · " + dr(PDR.base), h: PDR.base.url }];
        if (PDR.ult) lk.push({ t: "Última alteração · " + dr(PDR.ult), h: PDR.ult.url });
        lp.appendChild(FT.fonte({ sigla: PAGINA ? "PDM" : null, t: PAGINA ? "Plano Diretor Municipal de " + M.n : "PDM de " + M.n, e: "Diário da República, via SNIT", m: "Diário da República, via SNIT", rec: ["pdf"], sobre: SOBRE_IGT.PDM, url: PDR.base.url, acederTxt: "Abrir o regulamento", botoes: lk, links: PAGINA ? [] : lk }));
        if (PAGINA) lp.querySelectorAll(".bloco").forEach(function (b) { b.classList.add("largo"); });
      }
      resumo("pdm", "plan", "Planos em vigor", PDR ? "<b>PDM</b> de " + PDR.base.data.slice(0, 4) + " · " + esc(dr(PDR.base)) : "SNIT indisponível agora", !PDR);
    });
    // PCGT: só os procedimentos ativos
    pcgtProcs(M).then(function (L) {
      if (!atual()) return;
      L = L.filter(function (r) { return !/caducad|dep[oó]sito|conclu|arquiv/i.test(r.fase); });
      if (!L.length) { vivo(fPcgt, "Nenhum plano em elaboração ou revisão registado na PCGT.", 1); resumo("pcgt", "plan", "Em elaboração ou revisão", "Nenhum procedimento ativo"); return; }
      resumo("pcgt", "plan", "Em elaboração ou revisão", "<b>" + L.length + "</b> " + (L.length === 1 ? "procedimento ativo" : "procedimentos ativos") + (L.some(function (r) { return /PDM/.test(r.t) && /Revis/.test(r.proc); }) ? " · PDM em revisão" : ""));
      vivo(fPcgt, "<b>" + L.length + "</b> " + (L.length === 1 ? "procedimento ativo" : "procedimentos ativos") + ", do mais recente para o mais antigo.");
      var ul = el("ul", { class: "procs" });
      L.forEach(function (r) {
        var li = el("li"); li.appendChild(el("a", { href: r.h, target: "_blank", rel: "noopener" }, r.t));
        li.appendChild(el("span", { class: "pm" }, [r.proc, r.fase ? "fase: " + r.fase : "", r.prazo ? "prazo: " + r.prazo : ""].filter(Boolean).join(" · ")));
        if (r.muns.split(",").length > 1) li.appendChild(el("span", { class: "pm" }, "Abrange " + r.muns.split(",").length + " municípios"));
        ul.appendChild(li);
      });
      lc.appendChild(ul);
    }).catch(function () { if (atual()) { vivo(fPcgt, "Não foi possível ler a PCGT agora. O botão abre a lista já filtrada para " + esc(M.n) + ".", 1); resumo("pcgt", "plan", "Em elaboração ou revisão", "PCGT indisponível agora", 1); } });
    // CRUS
    getJ(q("crus", { f: "json", dtcc: M.c, limit: 1, skipGeometry: "true" })).then(function (j) {
      if (!atual()) return;
      var p = j.features[0] && j.features[0].properties;
      if (!p) { vivo(fCrus, "Sem polígonos na CRUS para este município.", 1); return; }
      vivo(fCrus, "<b>" + j.numberMatched.toLocaleString("pt-PT") + "</b> polígonos · PDM " + esc((p.situacao_pdm || "").toLowerCase()) + " · versão de " + esc(dataPT(p.data_pub_origem)) + " · escala " + esc(p.escala_origem || "?"));
    }).catch(function () { if (atual()) vivo(fCrus, "Não foi possível ler a DGT agora.", 1); });
    // REN
    getJ(q("srup_ren_areal", { f: "json", limit: 100, skipGeometry: "true", dtcc: M.c, properties: "serv_lei,serv_data,serv_hiperligacao,designacao" })).then(function (j) {
      if (!atual()) return;
      var vistos = {}, it = [];
      j.features.forEach(function (x) { var p = x.properties, k = p.serv_lei || p.designacao; if (!vistos[k]) { vistos[k] = 1; it.push(p); } });
      if (!it.length) { vivo(fRen, "Sem delimitação publicada para este município.", 1); resumo("ren", "cond", "REN", "Sem delimitação publicada"); return; }
      it.sort(function (a, b) { return String(b.serv_data).localeCompare(String(a.serv_data)); });
      resumo("ren", "cond", "REN", "Publicada · " + esc(it[0].serv_lei || ""));
      vivo(fRen, "Em vigor por: " + it.slice(0, 3).map(function (p) { return pdfLink(p.serv_hiperligacao, (p.serv_lei || p.designacao) + (p.serv_data ? " (" + dataPT(p.serv_data) + ")" : "")); }).join(" · "));
    }).catch(function () { if (atual()) { vivo(fRen, "Não foi possível ler a DGT agora.", 1); resumo("ren", "cond", "REN", "DGT indisponível agora", 1); } });
    // RAN
    todos("srup_ran", "municipio,designacao,serv_lei,serv_data,serv_hiperligacao").then(function (rows) {
      if (!atual()) return;
      var r = rows.filter(function (p) { return String(p.municipio || "").split(/\s*,\s*/).indexOf(U) > -1; })[0];
      if (!r) { resumo("ran", "cond", "RAN", "Sem RAN publicada"); vivo(fRan, "Sem RAN publicada para este município.", 1); fRan.querySelectorAll(".btn.ghost").forEach(function (b) { b.remove(); }); return; }
      ranNome = r.municipio;
      resumo("ran", "cond", "RAN", "Publicada · " + esc(r.serv_lei || ""));
      vivo(fRan, "Em vigor por: " + pdfLink(r.serv_hiperligacao, (r.serv_lei || r.designacao) + (r.serv_data ? " (" + dataPT(r.serv_data) + ")" : "")));
    }).catch(function () { if (atual()) { vivo(fRan, "Não foi possível ler a DGT agora.", 1); resumo("ran", "cond", "RAN", "DGT indisponível agora", 1); } });
    // áreas classificadas e albufeiras
    function presentes(cols, onde, nada) {
      Promise.all(cols.map(function (x) {
        return todos(x[0], "designacao,dtccs,serv_lei,serv_hiperligacao").then(function (rows) { return rows.filter(function (p) { return String(p.dtccs || "").split(/\s*,\s*/).indexOf(M.c) > -1; }).map(function (p) { return x[1] + pdfLink(p.serv_hiperligacao, FT.titulo(p.designacao)); }); });
      })).then(function (rs) {
        if (!atual()) return;
        var all = [].concat.apply([], rs);
        vivo(onde, all.length ? all.join(" · ") : nada, !all.length);
        if (onde === fCls) resumo("cls", "amb", "Áreas protegidas e Rede Natura", all.length ? "<b>" + all.length + "</b> no município" : "Nenhuma no município");
      }).catch(function () { if (atual()) { vivo(onde, "Não foi possível ler a DGT agora.", 1); if (onde === fCls) resumo("cls", "amb", "Áreas protegidas e Rede Natura", "DGT indisponível agora", 1); } });
    }
    presentes([["srup_areas_protegidas", ""], ["srup_zec", "ZEC "], ["srup_zpe", "ZPE "]], fCls, "Nenhuma área protegida nem sítio da Rede Natura 2000 em " + esc(M.n) + ".");
    presentes([["srup_albufeiras", "Albufeira classificada: "]], fSrup, "Nenhuma albufeira classificada em " + esc(M.n) + ". Vê as restantes servidões no visualizador.");
    getJ(q("srup_perigosidade_inc_rural", { f: "json", limit: 1, skipGeometry: "true", dtccs: M.c })).then(function (j) {
      if (!atual()) return;
      resumo("inc", "amb", "Perigosidade de incêndio", j.numberMatched ? "<b>" + j.numberMatched.toLocaleString("pt-PT") + "</b> áreas classificadas" : "Sem carta publicada");
      vivo(fInc, j.numberMatched ? "<b>" + j.numberMatched.toLocaleString("pt-PT") + "</b> áreas classificadas por perigosidade em " + esc(M.n) + "." : "Sem carta de perigosidade publicada para este município.", !j.numberMatched);
    }).catch(function () { if (atual()) resumo("inc", "amb", "Perigosidade de incêndio", "DGT indisponível agora", 1); });
  }

  var pcgtCache = {};
  function pcgtProcs(M) {
    var r = MUNS.filter(function (x) { return x[0] === M.c; })[0], tid = r && r[6];
    if (!tid) return Promise.reject(new Error("sem código"));
    if (!pcgtCache[tid]) pcgtCache[tid] = fetch("/pcgt/lista-procedimentos?field_ccdr_concelho_tid=" + tid).then(function (x) { if (!x.ok) throw new Error(x.status); return x.text(); }).then(function (h) {
      var d = new DOMParser().parseFromString(h, "text/html"), tb = d.querySelector("table.views-table tbody");
      if (!tb) throw new Error("formato");
      return [].map.call(tb.querySelectorAll("tr"), function (tr) {
        var c = function (k) { var x = tr.querySelector(".views-field-" + k); return x ? x.textContent.replace(/\s+/g, " ").trim() : ""; };
        var a = tr.querySelector(".views-field-title a");
        return { id: +c("field-n-processo-pcgt-composto") || 0, t: c("title"), h: a ? "https://pcgt.dgterritorio.gov.pt" + a.getAttribute("href") : pcgtLink(M), muns: c("field-ccdr-concelho"), proc: c("field-estado-procedimento"), fase: c("views-conditional"), prazo: c("field-prazo-de-elaboracao") };
      }).sort(function (a, b) { return b.id - a.id; });
    }).catch(function (e) { delete pcgtCache[tid]; throw e; });
    return pcgtCache[tid];
  }
  /* ---------- ficha completa ---------- */
  function fmt(n, d) { return Number(n).toLocaleString("pt-PT", { minimumFractionDigits: d, maximumFractionDigits: d }); }
  var fichaDados = null;
  function abrirFicha(M) {
    var dlg = $("ficha"), b = $("ficha-b"), C = CCDR[M.n2], S = site(M.c);
    $("ficha-t").textContent = M.n; $("ficha-msg").textContent = "";
    var ent = /Metropolitana|Grande Lisboa|Península/.test(M.n3) ? "Área Metropolitana " + (/Porto/.test(M.n3) ? "do Porto" : "de Lisboa") : "Comunidade Intermunicipal · " + M.n3;
    var linhas = [
      ["Município", M.n], ["Código DTMN", M.c], ["Distrito", M.d], ["NUTS I", "Continente"], ["NUTS II", M.n2], ["NUTS III", M.n3 + " (" + M.n3c + ")"],
      ["Área oficial", fmt(M.ha, 2) + " ha · " + fmt(M.ha / 100, 2) + " km²"], ["Perímetro", fmt(M.per, 0) + " km"], ["Número de freguesias", String(M.f)],
      ["Coordenação regional", C ? C.nome : "—"], ["Entidade sub-regional", ent], ["Site da Câmara", S ? S : "—"]
    ];
    var h = '<table class="tf"><tbody>' + linhas.map(function (l) { return "<tr><th scope='row'>" + esc(l[0]) + "</th><td>" + esc(l[1]) + "</td></tr>"; }).join("") + "</tbody></table>";
    h += '<h3>Freguesias</h3><div class="tfw"><table class="tf tfr"><thead><tr><th>Código</th><th>Freguesia</th><th class="n">Área (ha)</th><th class="n">Área (km²)</th><th class="n">% do município</th><th class="n">Perímetro (km)</th></tr></thead><tbody id="ficha-fr"><tr><td colspan="6">A carregar…</td></tr></tbody></table></div>';
    h += '<p class="nota">Fonte: Carta Administrativa Oficial de Portugal 2025, DGT (CC-BY 4.0). Áreas e perímetros oficiais da CAOP; o desenho do mapa é simplificado.</p>';
    b.innerHTML = h; fichaDados = { M: M, linhas: linhas, fr: [] };
    fregDe(M).then(function (L) {
      fichaDados.fr = L;
      $("ficha-fr").innerHTML = L.map(function (f) { return "<tr><td class='c'>" + esc(f.c) + "</td><td>" + esc(f.n) + "</td><td class='n'>" + fmt(f.ha, 2) + "</td><td class='n'>" + fmt(f.ha / 100, 2) + "</td><td class='n'>" + fmt(f.ha / M.ha * 100, 1) + "%</td><td class='n'>" + fmt(f.per, 0) + "</td></tr>"; }).join("");
    }).catch(function () { $("ficha-fr").innerHTML = "<tr><td colspan='6'>Não foi possível carregar as freguesias.</td></tr>"; });
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
  }
  function fichaTexto(sep) {
    if (!fichaDados) return "";
    var q = function (v) { v = String(v); return sep === ";" && /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var o = fichaDados.linhas.map(function (l) { return q(l[0]) + sep + q(l[1]); });
    o.push(""); o.push(["Código", "Freguesia", "Área (ha)", "Área (km²)", "% do município", "Perímetro (km)"].join(sep));
    fichaDados.fr.forEach(function (f) { o.push([f.c, q(f.n), fmt(f.ha, 2), fmt(f.ha / 100, 2), fmt(f.ha / fichaDados.M.ha * 100, 1), fmt(f.per, 0)].join(sep)); });
    o.push(""); o.push("Fonte" + sep + "CAOP 2025, DGT (CC-BY 4.0)");
    return o.join("\n");
  }
  $("ficha-x").addEventListener("click", function () { $("ficha").close(); });
  $("ficha").addEventListener("click", function (e) { if (e.target === $("ficha")) $("ficha").close(); });
  $("ficha-cp").addEventListener("click", function () {
    var t = fichaTexto("\t");
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { $("ficha-msg").textContent = "Copiado. Cola no Excel ou no Word."; }, function () { $("ficha-msg").textContent = "Não foi possível copiar."; });
  });
  $("ficha-csv").addEventListener("click", function () {
    var blob = new Blob(["\ufeff" + fichaTexto(";")], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "ficha_" + fichaDados.M.c + "_" + slug(fichaDados.M.n) + ".csv"; document.body.appendChild(a); a.click(); a.remove();
  });

  FT.titulo = function (s) { var low = { de: 1, do: 1, da: 1, dos: 1, das: 1, e: 1, a: 1, o: 1, "à": 1, em: 1, no: 1, na: 1 }; var i = 0; return String(s || "").toLocaleLowerCase("pt-PT").replace(/[^\s\-/()]+/g, function (w) { return (i++ && low[w]) ? w : w.charAt(0).toLocaleUpperCase("pt-PT") + w.slice(1); }); };

  /* ---------- eventos ---------- */
  document.querySelectorAll(".niveisbar button").forEach(function (b) { b.addEventListener("click", function () { st.nivel = b.dataset.nivel; selecionar(null, null); }); });
  $("casa").addEventListener("click", function () { selecionar(null, null); });
  var mapaEl = $("mapa");
  mapaEl.addEventListener("pointermove", function (e) {
    var n = e.target.dataset && e.target.dataset.nome;
    if (!n || e.pointerType === "touch" || arrastou) { tip.hidden = true; return; }
    var r = mapaEl.getBoundingClientRect(); tip.textContent = n; tip.style.left = (e.clientX - r.left) + "px"; tip.style.top = (e.clientY - r.top) + "px"; tip.hidden = false;
  });
  mapaEl.addEventListener("pointerleave", function () { tip.hidden = true; });
  addEventListener("hashchange", function () { if (G) lerEndereco(); });
  var tRes = null; addEventListener("resize", function () { clearTimeout(tRes); tRes = setTimeout(function () { var c = [vb[0] + vb[2] / 2, vb[1] + vb[3] / 2], asp = aspecto(), w = vb[2], h = w / asp; porVB([c[0] - w / 2, c[1] - h / 2, w, h]); }, 150); });

  fetch("data/caop.json?v=4").then(function (r) { return r.json(); }).then(function (g) {
    G = g; $("carrega").hidden = true; vb = caixa([0, 0, 469, 961], .04); svg.setAttribute("viewBox", vb.join(" ")); lerEndereco();
  }).catch(function () { $("carrega").textContent = "Não foi possível carregar o mapa."; });
})();
