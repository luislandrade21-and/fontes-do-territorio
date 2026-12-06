/* Tradução PT/EN. O site é escrito em português; em inglês, cada texto é trocado
   pelo dicionário EN (js/en.js). Textos com números ou nomes de lugares usam
   modelos: {n} para números e {x} para um nome qualquer. Mudar de língua recarrega a página. */
(function () {
  var CH = "ft-lang";
  function ler() { var v = null; try { v = localStorage.getItem(CH); } catch (e) {} if (!v) { var m = /ftlang=(pt|en)/.exec(window.name || ""); v = m ? m[1] : null; } return v === "en" ? "en" : "pt"; }
  function gravar(v) { try { localStorage.setItem(CH, v); } catch (e) {} try { window.name = (window.name || "").replace(/ftlang=(pt|en)/, "") + "ftlang=" + v; } catch (e) {} }
  var LANG = ler();
  window.FT_LANG = LANG;

  function botao() {
    var top = document.querySelector(".topin"); if (!top || top.querySelector(".lang")) return;
    var b = document.createElement("button"); b.type = "button"; b.className = "lang"; b.setAttribute("translate", "no");
    b.textContent = LANG === "en" ? "PT" : "EN";
    b.title = LANG === "en" ? "Ver em português" : "View in English";
    b.setAttribute("aria-label", b.title);
    b.addEventListener("click", function () { var v = LANG === "en" ? "pt" : "en"; gravar(v); if (window.FT_PREVIA) { try { parent.postMessage({ ftlang: v }, "*"); return; } catch (e) {} } location.reload(); });
    top.appendChild(b);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", botao); else botao();
  if (LANG !== "en") return;

  document.documentElement.lang = "en";
  var D = window.EN || {}, MOD = [];
  var norm = function (s) { return s.replace(/\s+/g, " ").trim(); };
  var DN = {}; Object.keys(D).forEach(function (k) { DN[norm(k)] = D[k]; });
  Object.keys(DN).forEach(function (k) {
    if (k.indexOf("{x}") < 0) return;
    var re = "^" + k.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{n\}/g, "(\\d+(?:[.,\\s]\\d+)*)").replace(/\{x\}/g, "(.+?)") + "$";
    var ord = (k.match(/\{[nx]\}/g) || []);
    MOD.push({ re: new RegExp(re), ord: ord, v: DN[k] });
  });
  MOD.sort(function (a, b) { return b.re.source.length - a.re.source.length; });

  function encher(v, ord, vals) {
    var i = 0, nx = { n: [], x: [] };
    ord.forEach(function (o, j) { nx[o.charAt(1)].push(vals[j]); });
    var cn = 0, cx = 0;
    return v.replace(/\{([nx])\}/g, function (_, t) { return t === "n" ? (nx.n[cn++] || "") : trad(nx.x[cx++] || "", true); });
  }
  function trad(t, dentro) {
    var s = norm(t); if (!s || !/[A-Za-zÀ-ÿ]/.test(s)) return null;
    if (DN.hasOwnProperty(s)) return DN[s];
    var nums = [], k = s.replace(/\d+(?:[.,\s]\d+)*/g, function (m) { nums.push(m); return "{n}"; });
    if (nums.length && DN.hasOwnProperty(k)) { var i = 0; return DN[k].replace(/\{n\}/g, function () { return nums[i++] || ""; }); }
    // sufixos: seta, ponto médio, dois pontos
    var sf = /^(.*?)(\s*(?:↗|·|:))$/.exec(s);
    if (sf && sf[1]) { var b = trad(sf[1]); if (b != null) return b + sf[2]; }
    // textos compostos
    var SEP = [[" Onde está: ", " Where to find it: "], [" · ", " · "]];
    for (var q = 0; q < SEP.length; q++) {
      if (s.indexOf(SEP[q][0]) < 0) continue;
      var ps = s.split(SEP[q][0]), alg = false;
      var out = ps.map(function (x) { var r = trad(x); if (r != null) { alg = true; return r; } return x; });
      if (alg) return out.join(SEP[q][1]);
    }
    for (var j = 0; j < MOD.length; j++) { var m = MOD[j].re.exec(s); if (m) return encher(MOD[j].v, MOD[j].ord, m.slice(1)); }
    return dentro ? s : null;
  }
  window.FT_T = function (t) { var r = trad(t); return r == null ? t : r; };

  var SALTA = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, CODE: 1 };
  var ATR = ["placeholder", "title", "aria-label", "alt"];
  function noTexto(n) {
    var v = n.nodeValue; if (!v || !/[A-Za-zÀ-ÿ]/.test(v)) return;
    var p = n.parentNode; if (!p || SALTA[p.nodeName] || (p.closest && p.closest("[translate=no]"))) return;
    var r = trad(v); if (r == null || r === norm(v)) return;
    var a = v.match(/^\s*/)[0], z = v.match(/\s*$/)[0];
    n.nodeValue = a + r + z;
  }
  function noEl(e) {
    if (e.nodeType !== 1 || SALTA[e.nodeName] || e.getAttribute("translate") === "no") return;
    ATR.forEach(function (at) { var v = e.getAttribute(at); if (v) { var r = trad(v); if (r != null && r !== v) e.setAttribute(at, r); } });
    if (e.nodeName === "INPUT" && (e.type === "button" || e.type === "submit") && e.value) { var r = trad(e.value); if (r) e.value = r; }
  }
  function percorrer(raiz) {
    if (raiz.nodeType === 3) { noTexto(raiz); return; }
    if (raiz.nodeType !== 1 || SALTA[raiz.nodeName]) return;
    noEl(raiz);
    var w = document.createTreeWalker(raiz, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) noTexto(n); else noEl(n); }
  }
  var aTraduzir = false;
  function tudo() {
    aTraduzir = true;
    percorrer(document.body);
    var tt = trad(document.title); if (tt) document.title = tt;
    aTraduzir = false;
  }
  function arrancar() {
    tudo();
    new MutationObserver(function (ms) {
      if (aTraduzir) return; aTraduzir = true;
      ms.forEach(function (m) {
        if (m.type === "characterData") noTexto(m.target);
        else if (m.type === "attributes") noEl(m.target);
        else m.addedNodes.forEach(percorrer);
      });
      var tt = trad(document.title); if (tt) document.title = tt;
      aTraduzir = false;
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATR });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arrancar); else arrancar();
})();
