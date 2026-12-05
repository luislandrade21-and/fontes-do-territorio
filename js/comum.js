/* Fontes do Território · peças comuns: pesquisa e linhas de fonte com "Saiba mais" */
(function () {
  "use strict";
  var norm = function (s) { return String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); };
  window.FT = window.FT || {};
  FT.norm = norm;

  /* ---------- índice de pesquisa ---------- */
  function indice() {
    var out = [], seen = {};
    MUNS.forEach(function (m) {
      out.push({ t: m[1], k: "Município", h: "mapa.html#m=" + m[0] });
      [["n3", m[3], "NUTS III"], ["n2", m[4], "NUTS II"], ["d", m[2], "Distrito"]].forEach(function (r) {
        var key = r[0] + r[1];
        if (!seen[key]) { seen[key] = 1; out.push({ t: r[1], k: r[2], h: "mapa.html#" + r[0] + "=" + encodeURIComponent(r[1]) }); }
      });
    });
    CATALOGO.forEach(function (c) { out.push({ t: c.nome, k: TIPOS[c.tipo], h: "fontes.html#f-" + c.id, x: c.sobre }); });
    out.forEach(function (o) { o.n = norm(o.t); o.nx = norm(o.x || ""); });
    return out;
  }
  var IDX = null;

  FT.pesquisa = function (input) {
    var box = input.closest(".busca"), list = box.querySelector(".sug"), sel = -1, res = [];
    function fechar() { list.hidden = true; input.setAttribute("aria-expanded", "false"); sel = -1; }
    function marcar() { [].forEach.call(list.children, function (li, i) { li.setAttribute("aria-selected", i === sel ? "true" : "false"); }); }
    function ir(r) { if (r) location.href = r.h; }
    input.addEventListener("input", function () {
      IDX = IDX || indice();
      var q = norm(input.value.trim());
      list.innerHTML = "";
      if (q.length < 2) { fechar(); return; }
      res = IDX.filter(function (o) { return o.n.indexOf(q) > -1 || (q.length > 3 && o.nx.indexOf(q) > -1); })
        .sort(function (a, b) { return (a.n.indexOf(q) === 0 ? 0 : 1) - (b.n.indexOf(q) === 0 ? 0 : 1) || (a.nx && !b.nx ? 1 : 0) || a.t.localeCompare(b.t, "pt"); })
        .slice(0, 10);
      if (!res.length) { list.innerHTML = '<li class="vazio" role="option" aria-disabled="true">Sem resultados. Experimenta o nome de um município ou de um dado (COS, REN, PDM).</li>'; }
      res.forEach(function (r, i) {
        var li = document.createElement("li");
        li.setAttribute("role", "option"); li.id = input.id + "-o" + i;
        li.innerHTML = "<span></span><span></span>";
        li.firstChild.textContent = r.t; li.lastChild.textContent = r.k;
        li.addEventListener("mousedown", function (e) { e.preventDefault(); ir(r); });
        list.appendChild(li);
      });
      sel = -1; list.hidden = false; input.setAttribute("aria-expanded", "true");
    });
    input.addEventListener("keydown", function (e) {
      if (list.hidden) return;
      if (e.key === "ArrowDown") { sel = Math.min(sel + 1, res.length - 1); marcar(); e.preventDefault(); }
      else if (e.key === "ArrowUp") { sel = Math.max(sel - 1, 0); marcar(); e.preventDefault(); }
      else if (e.key === "Enter") { ir(res[sel < 0 ? 0 : sel]); e.preventDefault(); }
      else if (e.key === "Escape") fechar();
      if (sel > -1) input.setAttribute("aria-activedescendant", input.id + "-o" + sel);
    });
    input.addEventListener("blur", function () { setTimeout(fechar, 120); });
  };

  /* ---------- ícones ---------- */
  var I = {
    info: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
    out: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>',
    down: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M12 4v12M6 11l6 6 6-6M5 20h14"/></svg>'
  };
  FT.I = I;
  var nSobre = 0;

  /* ---------- linha de fonte ----------
     o = { t, m, sobre, url, acederTxt, baixar: function(btn){}, id } */
  FT.fonte = function (o) {
    var el = document.createElement("div"); el.className = "fonte"; if (o.id) el.id = o.id;
    var sid = "sobre-" + (++nSobre);
    el.innerHTML = '<div class="row"><div class="txt"><span class="t"></span><span class="m"></span><div class="vivo-slot"></div><div class="mais"></div></div><div class="acts"></div></div>' +
      '<div class="sobre" id="' + sid + '" role="note" hidden><span class="kick">O que é</span><span class="st"></span></div>';
    el.querySelector(".t").textContent = o.t;
    el.querySelector(".m").textContent = o.m || "";
    el.querySelector(".st").textContent = o.sobre || "";
    if (o.tipo) el.dataset.tipo = o.tipo;
    var mais = el.querySelector(".mais");
    (o.links || []).forEach(function (l) { var a = document.createElement("a"); a.href = l.h; a.target = "_blank"; a.rel = "noopener"; a.textContent = l.t + " ↗"; mais.appendChild(a); });
    if (o.api) {
      var sb = el.querySelector(".sobre"), p = document.createElement("span"); p.className = "qgis";
      p.innerHTML = 'Para o QGIS (OGC API Features): <button type="button">Copiar ligação</button>';
      p.querySelector("button").addEventListener("click", function (e) { e.stopPropagation(); var b = e.target; (navigator.clipboard ? navigator.clipboard.writeText(o.api) : Promise.reject()).then(function () { b.textContent = "Copiado"; }, function () { b.textContent = o.api; }); });
      sb.appendChild(p);
    }
    var acts = el.querySelector(".acts");
    if (o.sobre || o.api) {
      var b = document.createElement("button"); b.type = "button"; b.className = "btn ghost sb";
      b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", sid);
      b.innerHTML = I.info + "<span>Saiba mais</span>";
      b.addEventListener("click", function (e) { e.stopPropagation(); var abre = b.getAttribute("aria-expanded") !== "true"; FT.fecharSobre(); if (abre) { b.setAttribute("aria-expanded", "true"); b.lastChild.textContent = "Fechar"; el.querySelector(".sobre").hidden = false; } });
      acts.appendChild(b);
    }
    if (o.baixar) {
      var d = document.createElement("button"); d.type = "button"; d.className = "btn ghost";
      d.innerHTML = I.down + "<span>Descarregar</span>";
      d.addEventListener("click", function () { o.baixar(d); });
      acts.appendChild(d);
    }
    if (o.url) {
      var a = document.createElement("a"); a.className = "btn go"; a.href = o.url; a.target = "_blank"; a.rel = "noopener";
      a.innerHTML = "<span>" + (o.acederTxt || "Aceder") + "</span>" + I.out;
      acts.appendChild(a);
    }
    return el;
  };
  FT.fecharSobre = function () {
    document.querySelectorAll('.fonte .btn.sb[aria-expanded="true"]').forEach(function (b) { b.setAttribute("aria-expanded", "false"); b.lastChild.textContent = "Saiba mais"; });
    document.querySelectorAll(".fonte .sobre").forEach(function (s) { s.hidden = true; });
  };
  document.addEventListener("click", function (e) { if (!e.target.closest(".sobre")) FT.fecharSobre(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") FT.fecharSobre(); });

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll(".busca input").forEach(FT.pesquisa);
  });
})();
