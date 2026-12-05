/* Fontes do Território · mapa e painel */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var G = null;
  var st = { nivel: "mun", sel: null, pai: null, fundo: "mapa", filtro: "" };
  var $ = function (id) { return document.getElementById(id); };
  var svg = $("svg"), gImg = $("g-img"), gBase = $("g-base"), gCtx = $("g-ctx"), gSub = $("g-sub"), gSel = $("g-sel"), painel = $("painel"), tip = $("tip");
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
  var FILTROS = [["", "Tudo"], ["planos", "Planos"], ["uso", "Uso do solo"], ["srup", "Servidões"], ["limites", "Limites e estatística"], ["ambiente", "Ambiente"]];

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
    gBase.innerHTML = ""; gCtx.innerHTML = ""; gSub.innerHTML = ""; gSel.innerHTML = "";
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
    if (st.sel && st.sel.t === "m") { var M = mun(st.sel.k); if (M) gSel.appendChild(caminho(M.p)); }
    document.querySelectorAll(".niveisbar button").forEach(function (b) { b.setAttribute("aria-selected", b.dataset.nivel === st.nivel ? "true" : "false"); });
  }

  /* ---------- seleção e endereço ---------- */
  function selecionar(sel, pai, semZoom) {
    st.sel = sel; st.pai = pai;
    if (sel && sel.t !== "m") st.nivel = { n3: "n3", n2: "n2", d: "dist" }[sel.t];
    desenhar(); painelRender();
    if (!semZoom) {
      if (!sel) tudo();
      else if (sel.t === "m") { var M = mun(sel.k); if (pai) enquadrar(uniao(munDe(pai.t, pai.k).map(function (m) { return bbox(m.p); })), .12); else enquadrar(bbox(M.p), 1.1); }
      else enquadrar(uniao(munDe(sel.t, sel.k).map(function (m) { return bbox(m.p); })), .12);
    }
    var h = !sel ? (st.nivel === "mun" ? "" : "nivel=" + st.nivel) : sel.t === "m" ? "m=" + sel.k + (pai ? "&de=" + pai.t + ":" + encodeURIComponent(pai.k) : "") : sel.t + "=" + encodeURIComponent(sel.k);
    history.replaceState(null, "", h ? "#" + h : location.pathname);
    if (sel && innerWidth < 900 && FT._clicou) painel.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function lerEndereco() {
    var p = {}; location.hash.slice(1).split("&").forEach(function (kv) { var i = kv.indexOf("="); if (i > 0) p[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); });
    if (p.nivel && NOME_NIVEL[p.nivel]) st.nivel = p.nivel;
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
  function vivo(fonteEl, html, aviso) { var slot = fonteEl.querySelector(".vivo-slot"); slot.innerHTML = '<div class="vivo' + (aviso ? " aviso" : "") + '">' + html + "</div>"; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function href(u) { try { return encodeURI(decodeURI(u)); } catch (e) { return u; } }
  function pdfLink(url, txt) { return url ? '<a href="' + esc(href(url)) + '" target="_blank" rel="noopener">' + esc(txt) + "</a>" : esc(txt); }
  function acederPara(f, url, txt) { var a = f.querySelector("a.btn.go"); if (a && url) { a.href = href(url); if (txt) a.firstChild.textContent = txt; } }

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
  function cabecalho(kick, titulo, cr, fx, texto, volta, links) {
    var h = el("div", { class: "ph" });
    if (volta) { var b = el("button", { class: "volta", type: "button" }); b.textContent = "‹ " + volta.txt; b.addEventListener("click", volta.fn); h.appendChild(b); }
    h.appendChild(el("span", { class: "kick on-dark" }, kick));
    h.appendChild(el("h1", null, titulo));
    if (cr) h.appendChild(el("span", { class: "cr" }, cr));
    if (fx) h.appendChild(el("span", { class: "fx" }, fx));
    if (texto) h.appendChild(el("p", null, texto));
    if (links && links.length) {
      var d = el("div", { class: "phl" });
      links.forEach(function (l) { var a = el("a", { href: l.h, target: "_blank", rel: "noopener" }); a.innerHTML = "<span></span>" + FT.I.out; a.firstChild.textContent = l.t; d.appendChild(a); });
      h.appendChild(d);
    }
    return h;
  }
  function barraFiltro(pb) {
    var d = el("div", { class: "filtro", role: "group", "aria-label": "Mostrar só" });
    FILTROS.forEach(function (f) {
      var b = el("button", { type: "button", "aria-pressed": st.filtro === f[0] ? "true" : "false" }, f[1]);
      b.addEventListener("click", function () { st.filtro = f[0]; d.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); aplicarFiltro(); });
      d.appendChild(b);
    });
    pb.appendChild(d);
  }
  function aplicarFiltro() { painel.querySelectorAll(".grp[data-tipo]").forEach(function (g) { g.hidden = g.dataset.vazio === "1" || (!!st.filtro && g.dataset.tipo !== st.filtro); }); }
  function grupo(pb, titulo, tipo, sub) {
    var s = el("section", { class: "grp" }); if (tipo) s.dataset.tipo = tipo;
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
      ["snit", "srup", "snig", "ogcapi"].forEach(function (id) { var c = porId(id); l.appendChild(FT.fonte({ t: c.nome, m: c.entidade + " · " + c.formato, sobre: c.sobre, url: c.url })); });
      pb.appendChild(el("p", { class: "nota" }, "Roda do rato ou pinça para aproximar, arrasta para mover. Também podes procurar pelo nome no campo em cima."));
      painel.appendChild(pb); return;
    }
    if (s.t === "m") return painelMunicipio(mun(s.k));
    painelRegiao(s);
  }

  function painelRegiao(s) {
    var ms = munDe(s.t, s.k).sort(function (a, b) { return a.n.localeCompare(b.n, "pt"); });
    var area = ms.reduce(function (a, m) { return a + m.a; }, 0);
    var cr = s.t === "n3" ? "Continente · " + ms[0].n2 : "Continente";
    var txt = s.t === "d" ? "O distrito já não é escala de planeamento. Para os planos, abre um dos municípios." : s.t === "n2" ? "Acompanhada pela " + (CCDR[s.k] ? CCDR[s.k].nome : "CCDR") + "." : "Os municípios desta sub-região formam uma " + (/Metropolitana|Grande Lisboa|Península/.test(s.k) ? "área metropolitana" : "comunidade intermunicipal") + ".";
    var links = s.t === "n2" && CCDR[s.k] ? [{ t: "Site da " + CCDR[s.k].nome, h: CCDR[s.k].url }] : null;
    painel.appendChild(cabecalho(ROT[s.t], s.k, cr, ms.length + " municípios · " + Math.round(area).toLocaleString("pt-PT") + " km²", txt, null, links));
    var pb = el("div", { class: "pb" });
    var sm = el("section", { class: "grp" }); sm.appendChild(el("h2", null, "Municípios (" + ms.length + ") · clica para abrir"));
    var g = el("div", { class: "muns" });
    ms.forEach(function (m) { var b = el("button", { type: "button" }); b.innerHTML = "<span class='mn'></span><span>›</span>"; b.firstChild.textContent = m.n; b.addEventListener("click", function () { FT._clicou = 1; selecionar({ t: "m", k: m.c }, s); }); g.appendChild(b); });
    sm.appendChild(g); pb.appendChild(sm);
    if (s.t === "n2") {
      var l = grupo(pb, "Programas regionais");
      l.appendChild(FT.fonte({ t: "Programa regional (PROT) e outros programas em vigor", m: "DGT · SNIT", sobre: sobre("prot"), url: porId("snit").url, acederTxt: "Abrir no SNIT" }));
    }
    var ld = grupo(pb, "Limites (CAOP 2025)");
    var campo = s.t === "n3" ? "nuts3" : s.t === "n2" ? "nuts2" : "distrito_ilha";
    var colLim = s.t === "n3" ? "nuts3" : s.t === "n2" ? "nuts2" : "distritos", campoLim = s.t === "d" ? "distrito" : campo;
    var pl = {}; pl[campoLim] = s.k; var pm = {}; pm[campo] = s.k;
    ld.appendChild(FT.fonte({ t: "Limite " + (s.t === "d" ? "do distrito" : "da região"), m: "DGT · GeoJSON", sobre: sobre("caop-mun"), url: porId("caop-mun").url, acederTxt: "Ficha oficial", api: q(colLim, Object.assign({ f: "json" }, pl)), baixar: function (b) { baixar(colLim, pl, "limite_" + slug(s.k), b); } }));
    ld.appendChild(FT.fonte({ t: "Os municípios desta " + (s.t === "d" ? "área" : "região"), m: "DGT · GeoJSON", sobre: sobre("caop-mun"), url: porId("caop-mun").url, acederTxt: "Ficha oficial", api: q("municipios", Object.assign({ f: "json" }, pm)), baixar: function (b) { baixar("municipios", pm, "municipios_" + slug(s.k), b); } }));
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
  function linhaIGT(p, M) {
    var dyn = (p.listDynamic || []).slice().sort(function (a, b) { return String(b.pubDate).localeCompare(String(a.pubDate)); });
    var ult = dyn[0] || {}, base = dyn.filter(function (d) { return /REVIS|1.ª PUBLICA|1ª PUBLICA/i.test(d.condition || ""); })[0] || dyn[dyn.length - 1] || {};
    var f = el("div", { class: "fonte igt" });
    f.innerHTML = '<div class="row"><div class="txt"><span class="t"><span class="badge"></span><span class="nm"></span></span><span class="m"></span><div class="docs"></div></div><div class="acts"></div></div><div class="sobre" role="note" hidden><span class="kick">O que é</span><span class="st"></span></div><div class="extra" hidden></div>';
    f.querySelector(".badge").textContent = p.type;
    f.querySelector(".nm").textContent = nomeIGT(p, M);
    f.querySelector(".m").textContent = (base.condition ? FT.titulo(base.condition) + " · " : "") + (base.pubDR || "") + (base.pubDate ? " · " + dataPT(base.pubDate) : "") + (dyn.length > 1 ? " · " + dyn.length + " publicações" : "");
    f.querySelector(".st").textContent = SOBRE_IGT[p.type] || "Instrumento de gestão territorial em vigor.";
    var docs = f.querySelector(".docs");
    if (base.dinLink) docs.innerHTML += pdfLink(base.dinLink, (/PDM|PU|PP/.test(p.type) ? "Regulamento e plantas · " : "Diploma · ") + (base.pubDR || "PDF"));
    if (ult.dinLink && ult !== base) docs.innerHTML += pdfLink(ult.dinLink, "Última alteração · " + (ult.pubDR || "") + " (" + dataPT(ult.pubDate) + ")");
    var acts = f.querySelector(".acts"), extra = f.querySelector(".extra");
    var bS = el("button", { type: "button", class: "btn ghost sb", "aria-expanded": "false" }); bS.innerHTML = FT.I.info + "<span>Saiba mais</span>";
    bS.addEventListener("click", function (e) { e.stopPropagation(); var abre = bS.getAttribute("aria-expanded") !== "true"; FT.fecharSobre(); if (abre) { bS.setAttribute("aria-expanded", "true"); bS.lastChild.textContent = "Fechar"; f.querySelector(".sobre").hidden = false; } });
    acts.appendChild(bS);
    function painelExtra(nome, html) {
      var b = el("button", { type: "button", class: "btn ghost tog", "aria-expanded": "false" }, nome);
      b.addEventListener("click", function () {
        var abre = b.getAttribute("aria-expanded") !== "true";
        acts.querySelectorAll(".tog").forEach(function (x) { x.setAttribute("aria-expanded", "false"); });
        if (abre) { extra.innerHTML = html(); extra.hidden = false; b.setAttribute("aria-expanded", "true"); } else extra.hidden = true;
      });
      acts.appendChild(b);
    }
    var R = (p.listRasters || []).filter(function (r) { return r.finalImageName; });
    if (R.length) painelExtra("Plantas (" + R.length + ")", function () {
      return '<div class="plantas">' + R.map(function (r) { return '<a href="' + esc(href(r.finalImageName)) + '" target="_blank" rel="noopener"><img loading="lazy" alt="" src="' + esc(href(r.finalImageName)) + '"><span>' + esc(r.name) + "</span></a>"; }).join("") + "</div>";
    });
    if (dyn.length > 1) painelExtra("Histórico (" + dyn.length + ")", function () {
      return '<ol class="hist">' + dyn.map(function (d) { return "<li><span>" + esc(dataPT(d.pubDate)) + "</span>" + esc(FT.titulo(d.condition || "")) + " · " + pdfLink(d.dinLink, d.pubDR || "PDF") + "</li>"; }).join("") + "</ol>";
    });
    return f;
  }

  function painelMunicipio(M) {
    var volta = st.pai ? { txt: (ROT[st.pai.t].split(" · ")[0]) + " " + st.pai.k, fn: function () { selecionar(st.pai, null); } } : null;
    var S = site(M.c), links = [];
    if (S) links.push({ t: "Site da Câmara", h: "https://" + S });
    links.push({ t: "Ficha estatística INE", h: "https://www.ine.pt/documentos/municipios/" + M.c + "_2025.pdf" });
    painel.appendChild(cabecalho("Município", M.n, "Continente · " + M.n2 + " · " + M.n3, "Distrito de " + M.d + " · " + M.f + " freguesias · " + M.a.toLocaleString("pt-PT") + " km² · DTMN " + M.c, null, volta, links));
    var pb = el("div", { class: "pb" }), U = maiusc(M.n), C = CCDR[M.n2], bb = M.b.join(",");
    barraFiltro(pb);

    // Planos (SNIT, ao vivo)
    var lp = grupo(pb, "Planos municipais em vigor", "planos", "Lidos do SNIT, o sistema oficial onde ficam os planos publicados em Diário da República.");
    var ca = el("div", { class: "carrega-l" }, "A ler os planos no SNIT…"); lp.appendChild(ca);
    var lo = grupo(pb, "Programas de outras escalas que se aplicam aqui", "planos");
    lo.parentNode.dataset.vazio = "1"; lo.parentNode.hidden = true;

    // Uso do solo
    var lu = grupo(pb, "Uso do solo", "uso");
    var fCrus = FT.fonte({ t: "CRUS · regime de uso do solo", m: "DGT · a partir do PDM em vigor · GeoJSON", sobre: sobre("crus"), url: porId("crus").url, acederTxt: "Ficha oficial", api: q("crus", { f: "json", dtcc: M.c }),
      links: [{ t: "Ver no geoportal SNIT", h: porId("geosnit").url }], baixar: function (b) { baixar("crus", { dtcc: M.c }, "crus_" + M.c + "_" + slug(M.n), b); } });
    lu.appendChild(fCrus);
    [["cos2023", "cos2023v1"], ["cos2025", "cos2025v1"]].forEach(function (x) {
      var c = porId(x[0]);
      lu.appendChild(FT.fonte({ t: c.nome, m: "DGT · recorte pelo retângulo do município · GeoJSON", sobre: c.sobre, url: c.url, acederTxt: x[0] === "cos2025" ? "Página oficial" : "Ficha oficial", api: q(x[1], { f: "json", bbox: bb }), baixar: function (b) { baixar(x[1], { bbox: bb }, x[0] + "_" + M.c + "_" + slug(M.n), b, 12000); } }));
    });

    // Servidões
    var ls = grupo(pb, "Servidões e restrições", "srup");
    var fRen = FT.fonte({ t: "REN · Reserva Ecológica Nacional", m: "DGT · CCDR · GeoJSON", sobre: sobre("ren"), url: porId("ren").url, acederTxt: "Ficha oficial", api: q("srup_ren_areal", { f: "json", dtcc: M.c }), baixar: function (b) { baixar("srup_ren_areal", { dtcc: M.c }, "ren_" + M.c + "_" + slug(M.n), b, 20000); } });
    var ranNome = U;
    var fRan = FT.fonte({ t: "RAN · Reserva Agrícola Nacional", m: "DGT · DGADR · GeoJSON", sobre: sobre("ran"), url: porId("ran").url, acederTxt: "Ficha oficial", api: q("srup_ran", { f: "json", municipio: U }), baixar: function (b) { baixar("srup_ran", { municipio: ranNome }, "ran_" + M.c + "_" + slug(M.n), b, 20000); } });
    ls.appendChild(fRen); ls.appendChild(fRan);
    var listas = [["ap", "srup_areas_protegidas", "Áreas protegidas"], ["zec", "srup_zec", "Rede Natura 2000 · ZEC"], ["zpe", "srup_zpe", "Rede Natura 2000 · ZPE"], ["albuf", "srup_albufeiras", "Albufeiras classificadas"]];
    var fl = listas.map(function (x) { var c = porId(x[0]); var f = FT.fonte({ t: x[2], m: c.entidade, sobre: c.sobre, url: c.url, acederTxt: "Ficha oficial", api: q(x[1], { f: "json" }) }); ls.appendChild(f); return f; });
    ls.appendChild(FT.fonte({ t: "Perigosidade de incêndio rural", m: "DGT · AGIF/ICNF", sobre: sobre("incendio"), url: porId("incendio").url, acederTxt: "Ficha oficial", api: q("srup_perigosidade_inc_rural", { f: "json", dtccs: M.c }) }));
    ls.appendChild(FT.fonte({ t: "Todas as servidões sobrepostas", m: "DGT · visualizador SRUP", sobre: sobre("srup"), url: porId("srup").url, acederTxt: "Abrir visualizador" }));

    // Limites e estatística
    var ll = grupo(pb, "Limites e estatística", "limites");
    ll.appendChild(FT.fonte({ t: "Limite do município (CAOP 2025)", m: "DGT · GeoJSON", sobre: sobre("caop-mun"), url: porId("caop-mun").url, acederTxt: "Ficha oficial", api: q("municipios", { f: "json", dtmn: M.c }), baixar: function (b) { baixar("municipios", { dtmn: M.c }, "limite_" + M.c + "_" + slug(M.n), b); } }));
    ll.appendChild(FT.fonte({ t: "Freguesias (CAOP 2025)", m: "DGT · " + M.f + " freguesias · GeoJSON", sobre: sobre("caop-freg"), url: porId("caop-freg").url, acederTxt: "Ficha oficial", api: q("freguesias", { f: "json", municipio: M.n }), baixar: function (b) { baixar("freguesias", { municipio: M.n }, "freguesias_" + M.c + "_" + slug(M.n), b); } }));
    ll.appendChild(FT.fonte({ t: "Subsecções estatísticas BGRI 2021 de " + M.n, m: "INE · Censos 2021 · GeoPackage (ZIP)", sobre: sobre("bgri"), url: "https://mapas.ine.pt/download/filesGPG/2021/municipios/BGRI2021_" + M.c + ".zip", acederTxt: "Descarregar do INE" }));
    ll.appendChild(FT.fonte({ t: "Ficha estatística de " + M.n, m: "INE · 2025 · PDF", sobre: sobre("inemun"), url: "https://www.ine.pt/documentos/municipios/" + M.c + "_2025.pdf", acederTxt: "Abrir PDF" }));

    var la = grupo(pb, "Ambiente", "ambiente");
    ["sniamb", "icnf"].forEach(function (id) { var c = porId(id); la.appendChild(FT.fonte({ t: c.nome, m: c.entidade + " · " + c.formato, sobre: c.sobre, url: c.url })); });
    pb.appendChild(el("p", { class: "nota" }, "As caixas a verde são lidas ao vivo das fontes oficiais (SNIT e DGT). As descargas vêm da API aberta da DGT. Os recortes da COS usam o retângulo que envolve o município, por isso incluem um pouco dos vizinhos."));
    painel.appendChild(pb); aplicarFiltro();

    var sel = st.sel.k, atual = function () { return st.sel && st.sel.k === sel; };
    // planos do SNIT
    planosSNIT(M.c).then(function (arr) {
      if (!atual()) return;
      ca.remove();
      arr = (arr || []).filter(function (p) { return p.type !== "PNPOT"; });
      var munis = arr.filter(function (p) { return ORDEM[p.type]; }).sort(function (a, b) { return ORDEM[a.type] - ORDEM[b.type] || nomeIGT(a, M).localeCompare(nomeIGT(b, M), "pt"); });
      var outros = arr.filter(function (p) { return !ORDEM[p.type]; }).sort(function (a, b) { return a.type.localeCompare(b.type); });
      if (!munis.length) lp.appendChild(el("p", { class: "nota" }, "O SNIT não devolveu planos municipais em vigor para este município."));
      munis.forEach(function (p) { lp.appendChild(linhaIGT(p, M)); });
      if (outros.length) { lo.parentNode.dataset.vazio = ""; outros.forEach(function (p) { lo.appendChild(linhaIGT(p, M)); }); aplicarFiltro(); }
    }).catch(function () {
      if (!atual()) return;
      ca.remove();
      lp.appendChild(FT.fonte({ t: "PDM, PU e PP de " + M.n, m: "DGT · SNIT", sobre: SOBRE_IGT.PDM, url: porId("snit").url, acederTxt: "Abrir no SNIT" }));
      vivo(lp.lastChild, "Não foi possível ler o SNIT agora. No SNIT, escolhe a região e o município " + esc(M.n) + ".", 1);
    });
    // CRUS ao vivo
    getJ(q("crus", { f: "json", dtcc: M.c, limit: 1, skipGeometry: "true" })).then(function (j) {
      if (!atual()) return;
      var p = j.features[0] && j.features[0].properties;
      if (!p) { vivo(fCrus, "Sem polígonos na CRUS para este município.", 1); return; }
      vivo(fCrus, "<b>" + j.numberMatched.toLocaleString("pt-PT") + "</b> polígonos · PDM " + esc((p.situacao_pdm || "").toLowerCase()) + " · versão de " + esc(dataPT(p.data_pub_origem)) + " · escala " + esc(p.escala_origem || "?"));
    }).catch(function () { if (atual()) vivo(fCrus, "Não foi possível ler a DGT agora.", 1); });
    // REN ao vivo
    getJ(q("srup_ren_areal", { f: "json", limit: 100, skipGeometry: "true", dtcc: M.c, properties: "serv_lei,serv_data,serv_hiperligacao,designacao" })).then(function (j) {
      if (!atual()) return;
      var vistos = {}, it = [];
      j.features.forEach(function (x) { var p = x.properties, k = p.serv_lei || p.designacao; if (!vistos[k]) { vistos[k] = 1; it.push(p); } });
      if (!it.length) { vivo(fRen, "Sem delimitação publicada para este município.", 1); return; }
      it.sort(function (a, b) { return String(b.serv_data).localeCompare(String(a.serv_data)); });
      vivo(fRen, "Em vigor por: " + it.slice(0, 3).map(function (p) { return pdfLink(p.serv_hiperligacao, (p.serv_lei || p.designacao) + (p.serv_data ? " (" + dataPT(p.serv_data) + ")" : "")); }).join(" · "));
      if (it[0].serv_hiperligacao) acederPara(fRen, it[0].serv_hiperligacao, "Diploma (PDF)");
    }).catch(function () { if (atual()) vivo(fRen, "Não foi possível ler a DGT agora.", 1); });
    // RAN ao vivo
    todos("srup_ran", "municipio,designacao,serv_lei,serv_data,serv_hiperligacao").then(function (rows) {
      if (!atual()) return;
      var r = rows.filter(function (p) { return String(p.municipio || "").split(/\s*,\s*/).indexOf(U) > -1; })[0];
      if (!r) { vivo(fRan, "Sem RAN publicada para este município.", 1); fRan.querySelectorAll(".btn").forEach(function (b) { if (/Descarregar/.test(b.textContent)) b.remove(); }); return; }
      ranNome = r.municipio;
      vivo(fRan, "Em vigor por: " + pdfLink(r.serv_hiperligacao, (r.serv_lei || r.designacao) + (r.serv_data ? " (" + dataPT(r.serv_data) + ")" : "")));
      if (r.serv_hiperligacao) acederPara(fRan, r.serv_hiperligacao, "Diploma (PDF)");
    }).catch(function () { if (atual()) vivo(fRan, "Não foi possível ler a DGT agora.", 1); });
    // listas pequenas
    listas.forEach(function (x, i) {
      todos(x[1], "designacao,dtccs,serv_lei,serv_data,serv_hiperligacao").then(function (rows) {
        if (!atual()) return;
        var aqui = rows.filter(function (p) { return String(p.dtccs || "").split(/\s*,\s*/).indexOf(M.c) > -1; });
        if (!aqui.length) { vivo(fl[i], "Nenhuma neste município.", 1); return; }
        vivo(fl[i], "Neste município: " + aqui.map(function (p) { return pdfLink(p.serv_hiperligacao, FT.titulo(p.designacao) + (p.serv_lei ? " · " + p.serv_lei : "")); }).join(" · "));
      }).catch(function () { if (atual()) vivo(fl[i], "Não foi possível ler a DGT agora.", 1); });
    });
  }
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

  fetch("data/caop.json").then(function (r) { return r.json(); }).then(function (g) {
    G = g; $("carrega").hidden = true; vb = caixa([0, 0, 469, 961], .04); svg.setAttribute("viewBox", vb.join(" ")); lerEndereco();
  }).catch(function () { $("carrega").textContent = "Não foi possível carregar o mapa."; });
})();
