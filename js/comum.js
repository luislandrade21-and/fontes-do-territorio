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

  /* ---------- "o que recebes": rótulos simples ---------- */
  var IR = {
    sig: '<path d="M12 3 3 8l9 5 9-5-9-5Z"/><path d="m3 13 9 5 9-5"/>',
    qgis: '<path d="M9 7V3M15 7V3M7 7h10v4a5 5 0 0 1-10 0V7ZM12 16v5"/>',
    pdf: '<path d="M14 3H6v18h12V7l-4-4Z"/><path d="M14 3v4h4M9 13h6M9 17h6"/>',
    mapa: '<path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2V6Z"/><path d="M9 4v14M15 6v14"/>',
    tabela: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 10h18M3 15h18M9 4v16"/>',
    pagina: '<path d="M4 6h16M4 12h16M4 18h10"/>'
  };
  FT.icRec = function (k, n) { return '<svg width="' + (n || 14) + '" height="' + (n || 14) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IR[k] || "") + "</svg>"; };
  /* ícones dos grandes blocos */
  var IB = {
    planos: '<path d="M4 4h16v16H4z"/><path d="M4 10h7v10M11 14h9M15 4v10"/>',
    ambiente: '<path d="M12 21c-5-3-8-7-8-11a8 8 0 0 1 16 0c0 4-3 8-8 11Z"/><path d="M12 21V9M12 13l-3-3M12 15l3-3"/>',
    infra: '<path d="M3 20h18M6 20V9l6-5 6 5v11"/><path d="M10 20v-5h4v5M3 9h18"/>',
    base: '<path d="m3 7 6-3 6 3 6-3v13l-6 3-6-3-6 3V7Z"/><path d="M9 4v13M15 7v13"/>',
    estat: '<path d="M4 20V11M10 20V5M16 20v-6M22 20H2"/>',
    portal: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    cond: '<path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6l-8-3Z"/><path d="m9 12 2 2 4-4"/>',
    fis: '<path d="m2 20 7-11 4 6 3-4 6 9H2Z"/><circle cx="17" cy="6" r="2"/>',
    uso: '<path d="M12 3 3 8l9 5 9-5-9-5Z"/><path d="m3 13 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
    pat: '<path d="M3 21h18M4 10h16M12 3 3 8h18l-9-5Z"/><path d="M6 10v9M10 10v9M14 10v9M18 10v9"/>'
  };
  FT.icBloco = function (k, n) { return '<svg width="' + (n || 26) + '" height="' + (n || 26) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IB[k] || "") + "</svg>"; };
  FT.lerPref = function (k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  FT.gravarPref = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };
  FT.rec = function (ks) {
    var d = document.createElement("span"); d.className = "rec";
    (ks || []).forEach(function (k) {
      var R = window.RECEBE && RECEBE[k]; if (!R) return;
      var s = document.createElement("span"); s.className = "rc rc-" + k; s.title = R.d;
      s.innerHTML = FT.icRec(k) + "<span></span>"; s.lastChild.textContent = R.t; d.appendChild(s);
    });
    return d;
  };
  var nSobre = 0;

  /* ---------- ícone "o que é" com explicação ao passar o rato ---------- */
  var nInfo = 0;
  FT.info = function (texto, api, nome) {
    var w = document.createElement("span"); w.className = "info";
    var id = "info-" + (++nInfo);
    var b = document.createElement("button"); b.type = "button"; b.className = "ib";
    b.setAttribute("aria-label", "O que é" + (nome ? " " + nome : "") + "?"); b.setAttribute("aria-describedby", id);
    b.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>';
    var pop = document.createElement("span"); pop.className = "sobre"; pop.id = id; pop.setAttribute("role", "tooltip");
    pop.innerHTML = '<span class="kick">O que é</span><span class="st"></span>';
    pop.querySelector(".st").textContent = texto || "";
    if (api) {
      var p = document.createElement("span"); p.className = "qgis";
      p.innerHTML = 'Ligar no QGIS (OGC API): <button type="button">Copiar ligação</button>';
      p.querySelector("button").addEventListener("click", function (e) { e.stopPropagation(); var bt = e.target; (navigator.clipboard ? navigator.clipboard.writeText(api) : Promise.reject()).then(function () { bt.textContent = "Copiado"; }, function () { bt.textContent = api; }); });
      pop.appendChild(p);
    }
    b.addEventListener("click", function (e) { e.stopPropagation(); var abre = !w.classList.contains("aberto"); FT.fecharSobre(); if (abre) w.classList.add("aberto"); });
    w.appendChild(b); w.appendChild(pop);
    return w;
  };
  FT.fecharSobre = function () { document.querySelectorAll(".info.aberto").forEach(function (x) { x.classList.remove("aberto"); }); };
  document.addEventListener("click", function (e) { if (!e.target.closest(".info")) FT.fecharSobre(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { FT.fecharSobre(); if (document.activeElement && document.activeElement.classList.contains("ib")) document.activeElement.blur(); } });

  /* ---------- linha de fonte ----------
     o = { t, m, rec, sobre, url, acederTxt, baixar, id, tipo, links, api } */
  FT.fonte = function (o) {
    if (o.sigla) return FT.bloco(o);
    var el = document.createElement("div"); el.className = "fonte"; if (o.id) el.id = o.id;
    el.innerHTML = '<div class="row"><div class="txt"><span class="t"><span class="nm"></span></span><span class="m"></span><div class="vivo-slot"></div><div class="mais"></div></div><div class="acts"></div></div>';
    el.querySelector(".nm").textContent = o.t;
    if (o.sobre || o.api) el.querySelector(".t").appendChild(FT.info(o.sobre, o.api, o.t));
    el.querySelector(".m").textContent = o.m || "";
    if (o.rec && o.rec.length) el.querySelector(".m").after(FT.rec(o.rec));
    if (o.tipo) el.dataset.tipo = o.tipo;
    var mais = el.querySelector(".mais");
    (o.links || []).forEach(function (l) { var a = document.createElement("a"); a.href = l.h; a.target = "_blank"; a.rel = "noopener"; a.textContent = l.t + " ↗"; mais.appendChild(a); });
    var acts = el.querySelector(".acts");
    var bx = !o.baixar ? [] : typeof o.baixar === "function" ? [{ txt: "Descarregar", fn: o.baixar }] : o.baixar;
    bx.forEach(function (x) {
      var d = document.createElement("button"); d.type = "button"; d.className = "btn ghost";
      d.innerHTML = I.down + "<span></span>"; d.lastChild.textContent = x.txt;
      d.title = "Descarregar recortado (GeoJSON)";
      d.addEventListener("click", function () { x.fn(d); });
      acts.appendChild(d);
    });
    if (o.url) {
      var a = document.createElement("a"); a.className = "btn go"; a.href = o.url; a.target = "_blank"; a.rel = "noopener";
      a.innerHTML = "<span>" + (o.acederTxt || "Aceder") + "</span>" + I.out;
      acts.appendChild(a);
    }
    if (!acts.children.length) acts.remove();
    return el;
  };

  /* bloco grande: sigla, nome curto, entidade. O bloco todo leva ao site; as descargas ficam por baixo. */
  FT.bloco = function (o) {
    var el = document.createElement("div"); el.className = "fonte bloco"; if (o.id) el.id = o.id;
    var a = document.createElement(o.url ? "a" : "div"); a.className = "bl-a";
    if (o.url) { a.href = o.url; a.target = "_blank"; a.rel = "noopener"; a.title = (o.acederTxt || "Abrir") + ": " + o.t; }
    a.innerHTML = '<b class="bl-s"></b><span class="t"><span class="nm"></span></span><small class="bl-e"></small>' + (o.url ? '<span class="bl-o">' + I.out + "</span>" : "");
    a.querySelector(".bl-s").textContent = o.sigla; a.querySelector(".nm").textContent = o.t; a.querySelector(".bl-e").textContent = o.e || "";
    el.appendChild(a);
    var inf = FT.info(o.sobre || o.t, o.api, o.t); inf.classList.add("bl-i"); el.appendChild(inf);
    var pop = inf.querySelector(".sobre");
    // o que é lido ao vivo fica dentro do ⓘ
    var vs = document.createElement("span"); vs.className = "vivo-slot bl-v"; pop.insertBefore(vs, pop.querySelector(".qgis"));
    if (o.links && o.links.length) { var ml = document.createElement("span"); ml.className = "bl-l"; o.links.forEach(function (l) { var x = document.createElement("a"); x.href = l.h; x.target = "_blank"; x.rel = "noopener"; x.textContent = l.t + " ↗"; ml.appendChild(x); }); pop.appendChild(ml); }
    var bx = !o.baixar ? [] : typeof o.baixar === "function" ? [{ txt: "Descarregar", fn: o.baixar }] : o.baixar;
    if (bx.length || (o.botoes && o.botoes.length)) {
      var acts = document.createElement("div"); acts.className = "acts";
      (o.botoes || []).forEach(function (l) { var x = document.createElement("a"); x.className = "btn ghost"; x.href = l.h; x.target = "_blank"; x.rel = "noopener"; x.innerHTML = "<span></span>" + I.out; x.firstChild.textContent = l.t; acts.appendChild(x); });
      bx.forEach(function (x) { var d = document.createElement("button"); d.type = "button"; d.className = "btn ghost"; d.innerHTML = I.down + "<span></span>"; d.lastChild.textContent = x.txt; d.title = "Descarregar recortado (GeoJSON)"; d.addEventListener("click", function () { x.fn(d); }); acts.appendChild(d); });
      el.appendChild(acts);
    }
    return el;
  };

  document.addEventListener("DOMContentLoaded", function () {
    // site irmão no topo: Território Explicado
    var nv = document.querySelector(".nav");
    if (nv && !nv.querySelector(".irma")) { var ir = document.createElement("a"); ir.className = "irma"; ir.href = "https://territorioportugal.netlify.app"; ir.target = "_blank"; ir.rel = "noopener"; ir.title = "Site irmão: como funciona o ordenamento do território em Portugal"; ir.innerHTML = "<span>Território Explicado</span> ↗"; nv.appendChild(ir); }
    // aviso e autoria no rodapé de todas as páginas
    var rod = document.querySelector("footer.rod");
    if (rod) {
      var av = document.createElement("div"); av.className = "aviso";
      av.innerHTML = "<b>Material de estudo e de apoio.</b> <span>Este site junta e aponta para as fontes oficiais, mas não substitui a consulta dos documentos em vigor (regulamentos, plantas e diplomas publicados em Diário da República) nem a informação da Câmara Municipal, da CCDR ou de outras entidades competentes. Os dados lidos ao vivo dependem dos serviços de origem e podem estar desatualizados ou indisponíveis.</span>";
      rod.insertBefore(av, rod.firstChild);
      var au = document.createElement("p"); au.className = "autor"; au.textContent = "Feito por Luis Andrade, arquiteto e urbanista. Informação verificada em dezembro de 2026."; rod.appendChild(au);
    }
    document.querySelectorAll(".busca input:not([data-local])").forEach(FT.pesquisa);
  });
})();
