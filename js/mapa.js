/* Fontes do Território · mapa e painel */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var G = null;                    // dados CAOP
  var st = { nivel: "mun", sel: null, pai: null }; // sel/pai = {t:'m'|'n3'|'n2'|'d', k:código ou nome}
  var $ = function (id) { return document.getElementById(id); };
  var svg = $("svg"), gBase = $("g-base"), gCtx = $("g-ctx"), gSub = $("g-sub"), gSel = $("g-sel"), painel = $("painel"), tip = $("tip");
  var VB0 = [0, 0, 469, 961], vb = VB0.slice(), anim = null;
  var NOME_NIVEL = { mun: "Municípios", n3: "NUTS III", n2: "NUTS II", dist: "Distritos" };
  var TIPO_NIVEL = { mun: "m", n3: "n3", n2: "n2", dist: "d" };
  var ROT = { n3: "NUTS III · sub-região", n2: "NUTS II · região", d: "Distrito" };
  var TXT_NIVEL = {
    mun: "278 municípios. Cada um tem o seu PDM e a sua delimitação da REN e da RAN.",
    n3: "24 sub-regiões NUTS III, geridas por comunidades intermunicipais ou áreas metropolitanas. Escolhe uma e depois um dos seus municípios.",
    n2: "7 regiões NUTS II (divisão de 2024). Cada uma é acompanhada por uma CCDR.",
    dist: "18 distritos. Já não são escala de planeamento, mas ajudam a orientar."
  };

  /* ---------- utilitários ---------- */
  var bbCache = {};
  function bbox(d) {
    if (bbCache[d.length + d.slice(0, 40)]) return bbCache[d.length + d.slice(0, 40)];
    var a = d.match(/-?\d+(\.\d+)?/g), x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (var i = 0; i < a.length - 1; i += 2) { var x = +a[i], y = +a[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return (bbCache[d.length + d.slice(0, 40)] = [x0, y0, x1, y1]);
  }
  function uniao(bs) { return bs.reduce(function (a, b) { return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]; }, [1e9, 1e9, -1e9, -1e9]); }
  function enquadrar(b, pad) {
    var r = svg.getBoundingClientRect(), asp = (r.width || 469) / (r.height || 961);
    var w = Math.max(b[2] - b[0], 24), h = Math.max(b[3] - b[1], 24), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    w *= 1 + pad; h *= 1 + pad;
    if (w / h < asp) w = h * asp; else h = w / asp;
    irPara([cx - w / 2, cy - h / 2, w, h]);
  }
  function irPara(alvo) {
    if (anim) cancelAnimationFrame(anim);
    var de = vb.slice(), t0 = performance.now(), dur = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 550;
    (function passo(t) {
      var k = dur ? Math.min(1, (t - t0) / dur) : 1, e = 1 - Math.pow(1 - k, 3);
      vb = de.map(function (v, i) { return v + (alvo[i] - v) * e; });
      svg.setAttribute("viewBox", vb.join(" "));
      if (k < 1) anim = requestAnimationFrame(passo);
    })(t0);
  }
  function el(tag, attrs, txt) { var e = document.createElement(tag); for (var k in attrs || {}) e.setAttribute(k, attrs[k]); if (txt != null) e.textContent = txt; return e; }
  function caminho(d, cls, nome, onClick) {
    var p = document.createElementNS(NS, "path"); p.setAttribute("d", d); if (cls) p.setAttribute("class", cls);
    if (nome) { p.dataset.nome = nome; p.setAttribute("aria-label", nome); }
    if (onClick) { p.addEventListener("click", function (e) { e.stopPropagation(); onClick(); }); }
    return p;
  }
  var maiusc = function (s) { return s.toLocaleUpperCase("pt-PT"); };
  function munDe(t, k) { return G.mun.filter(function (m) { return t === "n3" ? m.n3 === k : t === "n2" ? m.n2 === k : m.d === k; }); }
  function camada(t) { return t === "n3" ? G.n3 : t === "n2" ? G.n2 : G.dist; }
  function mun(c) { for (var i = 0; i < G.mun.length; i++) if (G.mun[i].c === c) return G.mun[i]; return null; }

  /* ---------- desenho ---------- */
  function desenhar() {
    gBase.innerHTML = ""; gCtx.innerHTML = ""; gSub.innerHTML = ""; gSel.innerHTML = "";
    var t = TIPO_NIVEL[st.nivel];
    var regiao = (st.sel && st.sel.t !== "m") ? st.sel : st.pai;   // região aberta (para mostrar os seus municípios)
    gBase.setAttribute("class", (t === "m" ? "" : "regiao") + (regiao ? " atras" : ""));
    if (t === "m") {
      G.mun.forEach(function (m) {
        gBase.appendChild(caminho(m.p, st.sel && st.sel.k === m.c ? "on" : "", m.n, function () { selecionar({ t: "m", k: m.c }, null); }));
      });
    } else {
      camada(t).forEach(function (r) {
        var on = regiao && regiao.k === r.n && regiao.t === t;
        if (on) return; // a região aberta é desenhada pelos seus municípios
        gBase.appendChild(caminho(r.p, "", r.n, function () { selecionar({ t: t, k: r.n }, null); }));
      });
      G.mun.forEach(function (m) { gCtx.appendChild(caminho(m.p)); });
    }
    if (regiao) {
      gCtx.innerHTML = "";
      munDe(regiao.t, regiao.k).forEach(function (m) {
        gSub.appendChild(caminho(m.p, st.sel && st.sel.k === m.c ? "on" : "", m.n, function () { selecionar({ t: "m", k: m.c }, regiao); }));
      });
      var R = camada(regiao.t).filter(function (r) { return r.n === regiao.k; })[0];
      if (R) gSel.appendChild(caminho(R.p));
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
      if (!sel) irPara(VB0);
      else if (sel.t === "m") { var M = mun(sel.k); if (pai) enquadrar(uniao(munDe(pai.t, pai.k).map(function (m) { return bbox(m.p); })), .12); else enquadrar(bbox(M.p), 1.1); }
      else enquadrar(uniao(munDe(sel.t, sel.k).map(function (m) { return bbox(m.p); })), .12);
    }
    var h = !sel ? (st.nivel === "mun" ? "" : "nivel=" + st.nivel) : sel.t === "m" ? "m=" + sel.k + (pai ? "&de=" + pai.t + ":" + encodeURIComponent(pai.k) : "") : sel.t + "=" + encodeURIComponent(sel.k);
    history.replaceState(null, "", h ? "#" + h : location.pathname);
    if (sel && innerWidth < 900 && !semZoom && FT._clicou) painel.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function lerEndereco() {
    var p = {}; location.hash.slice(1).split("&").forEach(function (kv) { var i = kv.indexOf("="); if (i > 0) p[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); });
    if (p.nivel && NOME_NIVEL[p.nivel]) st.nivel = p.nivel;
    if (p.m && mun(p.m)) { var pai = null; if (p.de) { var j = p.de.indexOf(":"); pai = { t: p.de.slice(0, j), k: p.de.slice(j + 1) }; st.nivel = { n3: "n3", n2: "n2", d: "dist" }[pai.t] || "mun"; } selecionar({ t: "m", k: p.m }, pai); return; }
    var r = ["n3", "n2", "d"].filter(function (k) { return p[k]; })[0];
    if (r && camada(r).some(function (x) { return x.n === p[r]; })) { selecionar({ t: r, k: p[r] }, null); return; }
    selecionar(null, null);
  }

  /* ---------- dados ao vivo (OGC API da DGT) ---------- */
  var cache = {};
  function getJ(url) { if (!cache[url]) cache[url] = fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); return cache[url]; }
  function q(col, params) { var s = Object.keys(params).map(function (k) { return k + "=" + encodeURIComponent(params[k]); }).join("&"); return API + "/collections/" + col + "/items?" + s; }
  function todos(col) { // coleções pequenas, sem geometria
    if (!cache["todos:" + col]) cache["todos:" + col] = (function ler(off, acc) {
      return getJ(q(col, { f: "json", limit: 100, offset: off, skipGeometry: "true" })).then(function (j) { acc = acc.concat(j.features.map(function (f) { return f.properties; })); return j.numberReturned === 100 ? ler(off + 100, acc) : acc; });
    })(0, []);
    return cache["todos:" + col];
  }
  function dataPT(s) { if (!s) return ""; var d = new Date(s); return isNaN(d) ? s : d.toLocaleDateString("pt-PT"); }
  function vivo(fonteEl, html, aviso) { var slot = fonteEl.querySelector(".vivo-slot"); slot.innerHTML = '<div class="vivo' + (aviso ? " aviso" : "") + '">' + html + "</div>"; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function pdfLink(url, txt) { return url ? '<a href="' + esc(encodeURI(decodeURI(url))) + '" target="_blank" rel="noopener">' + esc(txt) + "</a>" : esc(txt); }

  /* descarregar: junta as páginas de 100 da API num só GeoJSON */
  function baixar(col, params, nome, btn, limite) {
    limite = limite || 5000;
    var lbl = btn.lastChild, orig = lbl.textContent, feats = [], total = null;
    btn.disabled = true; lbl.textContent = "A preparar…";
    (function ler(off) {
      var p = Object.assign({ f: "json", limit: 100, offset: off }, params);
      getJ(q(col, p)).then(function (j) {
        if (total == null) total = j.numberMatched;
        if (total > limite) { lbl.textContent = orig; btn.disabled = false; alert("Este recorte tem " + total.toLocaleString("pt-PT") + " elementos, demasiados para descarregar aqui. Usa o botão Aceder ou liga a coleção no QGIS (OGC API Features)."); return; }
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

  /* ---------- painel ---------- */
  function cabecalho(kick, titulo, cr, fx, texto, volta) {
    var h = el("div", { class: "ph" });
    if (volta) { var b = el("button", { class: "volta", type: "button" }); b.textContent = "‹ " + volta.txt; b.addEventListener("click", volta.fn); h.appendChild(b); }
    h.appendChild(el("span", { class: "kick on-dark" }, kick));
    h.appendChild(el("h1", null, titulo));
    if (cr) h.appendChild(el("span", { class: "cr" }, cr));
    if (fx) h.appendChild(el("span", { class: "fx" }, fx));
    if (texto) h.appendChild(el("p", null, texto));
    return h;
  }
  function grupo(pb, titulo) { var s = el("section", { class: "grp" }); s.appendChild(el("h2", null, titulo)); var l = el("div", { class: "lista" }); s.appendChild(l); pb.appendChild(s); return l; }
  function sobre(id) { var c = porId(id); return c ? c.sobre : ""; }

  function painelRender() {
    painel.innerHTML = ""; FT.fecharSobre();
    var s = st.sel;
    if (!s) {
      painel.appendChild(cabecalho(NOME_NIVEL[st.nivel], "Escolhe um lugar no mapa", null, null, TXT_NIVEL[st.nivel]));
      var pb = el("div", { class: "pb" }); var l = grupo(pb, "Fontes nacionais");
      ["snit", "srup", "ogcapi", "snig"].forEach(function (id) { var c = porId(id); l.appendChild(FT.fonte({ t: c.nome, m: c.entidade + " · " + c.formato, sobre: c.sobre, url: c.url })); });
      pb.appendChild(el("p", { class: "nota" }, "Também podes procurar pelo nome, no campo de pesquisa em cima."));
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
    painel.appendChild(cabecalho(ROT[s.t], s.k, cr, ms.length + " municípios · " + Math.round(area).toLocaleString("pt-PT") + " km²", txt));
    var pb = el("div", { class: "pb" });
    var sm = el("section", { class: "grp" }); sm.appendChild(el("h2", null, "Municípios (" + ms.length + ") · clica para abrir"));
    var g = el("div", { class: "muns" });
    ms.forEach(function (m) { var b = el("button", { type: "button" }); b.innerHTML = "<b></b><span>›</span>"; b.firstChild.textContent = m.n; b.firstChild.style.fontWeight = "500"; b.addEventListener("click", function () { FT._clicou = 1; selecionar({ t: "m", k: m.c }, s); }); g.appendChild(b); });
    sm.appendChild(g); pb.appendChild(sm);
    if (s.t === "n2") {
      var l = grupo(pb, "Planos e entidades");
      var C = CCDR[s.k];
      if (C) l.appendChild(FT.fonte({ t: C.nome, m: "Comissão de Coordenação e Desenvolvimento Regional", sobre: "Acompanha o ordenamento do território na região: elabora o programa regional e acompanha os planos municipais.", url: C.url }));
      l.appendChild(FT.fonte({ t: "Programa regional (PROT) e outros programas em vigor", m: "DGT · SNIT", sobre: sobre("prot"), url: porId("snit").url }));
    }
    var ld = grupo(pb, "Dados");
    var campo = s.t === "n3" ? "nuts3" : s.t === "n2" ? "nuts2" : "distrito_ilha";
    var colLim = s.t === "n3" ? "nuts3" : s.t === "n2" ? "nuts2" : "distritos", campoLim = s.t === "d" ? "distrito" : campo;
    ld.appendChild(FT.fonte({ t: "Limite " + (s.t === "d" ? "do distrito" : "da região") + " (CAOP 2025)", m: "DGT · OGC API · GeoJSON", sobre: sobre(s.t === "d" ? "caop-dist" : s.t === "n2" ? "caop-nuts2" : "caop-nuts3"),
      url: q(colLim, { f: "html", [campoLim]: s.k }), baixar: function (b) { baixar(colLim, { [campoLim]: s.k }, "limite_" + slug(s.k), b); } }));
    ld.appendChild(FT.fonte({ t: "Municípios desta " + (s.t === "d" ? "área" : "região") + " (CAOP 2025)", m: "DGT · OGC API · GeoJSON", sobre: sobre("caop-mun"),
      url: q("municipios", { f: "html", [campo]: s.k }), baixar: function (b) { baixar("municipios", { [campo]: s.k }, "municipios_" + slug(s.k), b); } }));
    painel.appendChild(pb);
  }

  function painelMunicipio(M) {
    var volta = st.pai ? { txt: (ROT[st.pai.t].split(" · ")[0]) + " " + st.pai.k, fn: function () { selecionar(st.pai, null); } } : null;
    painel.appendChild(cabecalho("Município", M.n, "Continente · " + M.n2 + " · " + M.n3, "Distrito de " + M.d + " · " + M.f + " freguesias · " + M.a.toLocaleString("pt-PT") + " km² · DTMN " + M.c, null, volta));
    var pb = el("div", { class: "pb" }), U = maiusc(M.n), C = CCDR[M.n2];
    var bb = M.b.join(",");

    // Planos
    var lp = grupo(pb, "Planos em vigor");
    var fPdm = FT.fonte({ t: "PDM de " + M.n, m: "Câmara Municipal · regulamento e plantas no SNIT", sobre: "Plano Diretor Municipal. Define o modelo do território do município: que solo é urbano ou rústico, as regras para construir e as redes. Vincula a Câmara e os particulares.", url: porId("snit").url, acederTxt: "Abrir SNIT" });
    lp.appendChild(fPdm);
    lp.appendChild(FT.fonte({ t: "Planos de urbanização e de pormenor", m: "Câmara Municipal · SNIT", sobre: "Detalham partes do município. O plano de urbanização organiza uma área urbana; o plano de pormenor desenha uma área concreta, quase lote a lote. No SNIT, pesquisa pelo nome do município.", url: porId("snit").url, acederTxt: "Abrir SNIT" }));
    if (C) lp.appendChild(FT.fonte({ t: "Programa regional · " + C.nome, m: "Orienta o PDM a partir da escala regional", sobre: sobre("prot"), url: C.url }));

    // Uso do solo
    var lu = grupo(pb, "Uso do solo");
    var fCrus = FT.fonte({ t: "CRUS · regime de uso do solo", m: "DGT · OGC API · GeoJSON", sobre: sobre("crus"), url: q("crus", { f: "html", dtcc: M.c, limit: 100 }), baixar: function (b) { baixar("crus", { dtcc: M.c }, "crus_" + M.c + "_" + slug(M.n), b); } });
    lu.appendChild(fCrus);
    ["cos2023", "cos2025"].forEach(function (id) {
      var c = porId(id), col = id === "cos2023" ? "cos2023v1" : "cos2025v1";
      var f = FT.fonte({ t: c.nome, m: "DGT · OGC API · GeoJSON · recorte pelo retângulo do município", sobre: c.sobre, url: q(col, { f: "html", bbox: bb, limit: 100 }), baixar: function (b) { baixar(col, { bbox: bb }, id + "_" + M.c + "_" + slug(M.n), b, 12000); } });
      lu.appendChild(f);
    });

    // Servidões
    var ls = grupo(pb, "Servidões e restrições");
    var fRen = FT.fonte({ t: "REN · Reserva Ecológica Nacional", m: "DGT · OGC API · GeoJSON", sobre: sobre("ren"), url: q("srup_ren_areal", { f: "html", dtcc: M.c, limit: 100 }), baixar: function (b) { baixar("srup_ren_areal", { dtcc: M.c }, "ren_" + M.c + "_" + slug(M.n), b, 20000); } });
    var ranNome = U; // o nome exato na coleção é confirmado ao vivo (há casos escritos de outra forma)
    var fRan = FT.fonte({ t: "RAN · Reserva Agrícola Nacional", m: "DGT · OGC API · GeoJSON", sobre: sobre("ran"), url: q("srup_ran", { f: "html", municipio: U }), baixar: function (b) { baixar("srup_ran", { municipio: ranNome }, "ran_" + M.c + "_" + slug(M.n), b, 20000); } });
    ls.appendChild(fRen); ls.appendChild(fRan);
    var listas = [["ap", "srup_areas_protegidas", "Áreas protegidas"], ["zec", "srup_zec", "Rede Natura 2000 · ZEC"], ["zpe", "srup_zpe", "Rede Natura 2000 · ZPE"], ["albuf", "srup_albufeiras", "Albufeiras classificadas"]];
    var fl = listas.map(function (x) { var c = porId(x[0]); var f = FT.fonte({ t: x[2], m: c.entidade + " · OGC API", sobre: c.sobre, url: q(x[1], { f: "html", limit: 100 }) }); ls.appendChild(f); return f; });
    ls.appendChild(FT.fonte({ t: "Perigosidade de incêndio rural", m: "DGT · OGC API", sobre: sobre("incendio"), url: q("srup_perigosidade_inc_rural", { f: "html", dtccs: M.c, limit: 100 }) }));
    ls.appendChild(FT.fonte({ t: "Todas as servidões sobrepostas", m: "DGT · visualizador SRUP", sobre: sobre("srup"), url: porId("srup").url }));

    // Limites e estatística
    var ll = grupo(pb, "Limites e estatística");
    ll.appendChild(FT.fonte({ t: "Limite do município (CAOP 2025)", m: "DGT · OGC API · GeoJSON", sobre: sobre("caop-mun"), url: q("municipios", { f: "html", dtmn: M.c }), baixar: function (b) { baixar("municipios", { dtmn: M.c }, "limite_" + M.c + "_" + slug(M.n), b); } }));
    ll.appendChild(FT.fonte({ t: "Freguesias (CAOP 2025)", m: "DGT · OGC API · GeoJSON", sobre: sobre("caop-freg"), url: q("freguesias", { f: "html", municipio: M.n }), baixar: function (b) { baixar("freguesias", { municipio: M.n }, "freguesias_" + M.c + "_" + slug(M.n), b); } }));
    ll.appendChild(FT.fonte({ t: "Subsecções estatísticas (BGRI 2021)", m: "INE · GPKG · SHP", sobre: sobre("bgri"), url: porId("bgri").url }));

    var la = grupo(pb, "Ambiente");
    ["sniamb", "icnf"].forEach(function (id) { var c = porId(id); la.appendChild(FT.fonte({ t: c.nome, m: c.entidade + " · " + c.formato, sobre: c.sobre, url: c.url })); });
    pb.appendChild(el("p", { class: "nota" }, "As caixas a verde são lidas ao vivo da OGC API da DGT. Os recortes da COS usam o retângulo que envolve o município, por isso incluem um pouco dos vizinhos."));
    painel.appendChild(pb);

    var sel = st.sel.k, atual = function () { return st.sel && st.sel.k === sel; };
    // PDM e CRUS ao vivo
    getJ(q("crus", { f: "json", dtcc: M.c, limit: 1, skipGeometry: "true" })).then(function (j) {
      if (!atual()) return;
      var p = j.features[0] && j.features[0].properties;
      if (!p) { vivo(fPdm, "Este município não tem dados na CRUS.", 1); vivo(fCrus, "Sem polígonos na CRUS para este município.", 1); return; }
      vivo(fPdm, "Na CRUS: PDM <b>" + esc(p.situacao_pdm || "") + "</b>, versão publicada a " + esc(dataPT(p.data_pub_origem)) + (p.registo_ou_deposito ? " · registo " + esc(p.registo_ou_deposito) : "") + ".");
      vivo(fCrus, "<b>" + j.numberMatched.toLocaleString("pt-PT") + "</b> polígonos neste município · escala de origem " + esc(p.escala_origem || "?"));
    }).catch(function () { if (atual()) vivo(fCrus, "Não foi possível ler a API agora.", 1); });
    // REN e RAN ao vivo: diplomas
    function diplomas(f, col, params) {
      getJ(q(col, Object.assign({ f: "json", limit: 100, skipGeometry: "true", properties: "serv_lei,serv_data,serv_hiperligacao,designacao" }, params))).then(function (j) {
        if (!atual()) return;
        var vistos = {}, it = [];
        j.features.forEach(function (x) { var p = x.properties, k = p.serv_lei || p.designacao; if (!vistos[k]) { vistos[k] = 1; it.push(p); } });
        if (!it.length) { vivo(f, "Sem delimitação publicada nesta coleção para este município.", 1); return; }
        it.sort(function (a, b) { return String(b.serv_data).localeCompare(String(a.serv_data)); });
        vivo(f, (j.numberMatched > 1 ? j.numberMatched.toLocaleString("pt-PT") + " elementos · " : "") + "Em vigor por: " + it.slice(0, 3).map(function (p) { return pdfLink(p.serv_hiperligacao, (p.serv_lei || p.designacao) + (p.serv_data ? " (" + dataPT(p.serv_data) + ")" : "")); }).join(" · "));
      }).catch(function () { if (atual()) vivo(f, "Não foi possível ler a API agora.", 1); });
    }
    diplomas(fRen, "srup_ren_areal", { dtcc: M.c });
    todos("srup_ran").then(function (rows) {
      if (!atual()) return;
      var r = rows.filter(function (p) { return String(p.municipio || "").split(/\s*,\s*/).indexOf(U) > -1; })[0];
      if (!r) { vivo(fRan, "Sem RAN publicada nesta coleção para este município.", 1); var bt = fRan.querySelectorAll(".btn"); bt.forEach(function (b) { if (/Descarregar/.test(b.textContent)) b.remove(); }); return; }
      ranNome = r.municipio; fRan.querySelector("a.btn").href = q("srup_ran", { f: "html", municipio: ranNome });
      vivo(fRan, "Em vigor por: " + pdfLink(r.serv_hiperligacao, (r.serv_lei || r.designacao) + (r.serv_data ? " (" + dataPT(r.serv_data) + ")" : "")));
    }).catch(function () { if (atual()) vivo(fRan, "Não foi possível ler a API agora.", 1); });
    // listas pequenas filtradas pelo código do município
    listas.forEach(function (x, i) {
      todos(x[1]).then(function (rows) {
        if (!atual()) return;
        var aqui = rows.filter(function (p) { return String(p.dtccs || "").split(/\s*,\s*/).indexOf(M.c) > -1; });
        if (!aqui.length) { vivo(fl[i], "Nenhuma neste município.", 1); return; }
        vivo(fl[i], "Neste município: " + aqui.map(function (p) { return pdfLink(p.serv_hiperligacao, FT.titulo(p.designacao)); }).join(" · "));
      }).catch(function () { if (atual()) vivo(fl[i], "Não foi possível ler a API agora.", 1); });
    });
  }
  FT.titulo = function (s) { var low = { de: 1, do: 1, da: 1, dos: 1, das: 1, e: 1, a: 1, o: 1, "à": 1 }; var i = 0; return String(s || "").toLocaleLowerCase("pt-PT").replace(/[^\s\-/()]+/g, function (w) { return (i++ && low[w]) ? w : w.charAt(0).toLocaleUpperCase("pt-PT") + w.slice(1); }); };

  /* ---------- eventos ---------- */
  document.querySelectorAll(".niveisbar button").forEach(function (b) {
    b.addEventListener("click", function () { st.nivel = b.dataset.nivel; selecionar(null, null); });
  });
  $("casa").addEventListener("click", function () { selecionar(null, null); });
  svg.addEventListener("click", function () { FT._clicou = 1; });
  svg.addEventListener("pointerdown", function () { FT._clicou = 1; });
  var mapaEl = $("mapa");
  mapaEl.addEventListener("pointermove", function (e) {
    var n = e.target.dataset && e.target.dataset.nome;
    if (!n || e.pointerType === "touch") { tip.hidden = true; return; }
    var r = mapaEl.getBoundingClientRect(); tip.textContent = n; tip.style.left = (e.clientX - r.left) + "px"; tip.style.top = (e.clientY - r.top) + "px"; tip.hidden = false;
  });
  mapaEl.addEventListener("pointerleave", function () { tip.hidden = true; });
  addEventListener("hashchange", function () { if (G) lerEndereco(); });

  fetch("data/caop.json").then(function (r) { return r.json(); }).then(function (g) {
    G = g; $("carrega").hidden = true; lerEndereco();
  }).catch(function () { $("carrega").textContent = "Não foi possível carregar o mapa."; });
})();
