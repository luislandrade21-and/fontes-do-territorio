/* O que existe a cada escala acima do município: programas regionais (PROT),
   programas regionais de fundos europeus (Portugal 2030) e entidades intermunicipais.
   Fontes verificadas em dezembro de 2026 (sites das CCDR, Portugal 2030, ANMP). */
var PROT = {
  norte: { t: "PROT Norte", c: "CCDR Norte", estado: "Em vigor desde 2026: Resolução do Conselho de Ministros n.º 56/2026, de 23 de março.",
    url: "https://www.ccdr-n.pt/pagina/prot-norte", docs: [["Texto em Diário da República (RCM n.º 56/2026)", "https://diariodarepublica.pt/dr/detalhe/resolucao-conselho-ministros/56-2026-1075293616"], ["Documentos do PROT Norte (CCDR Norte)", "https://www.ccdr-n.pt/pagina/prot-norte"], ["Declaração ambiental (APA, PDF)", "https://apambiente.pt/sites/default/files/_Avaliacao_Gestao_Ambiental/AAE/da-aae1081-prot-norte.pdf"], ["Documentos da consulta pública (Participa)", "https://participa.pt/pt/consulta/prot-norte"]] },
  centro: { t: "PROT Centro", c: "CCDR Centro", estado: "Em vigor desde 2026: Resolução do Conselho de Ministros n.º 57/2026, de 23 de março.",
    url: "https://www.ccdrc.pt/en/areas-de-atuacao/ordenamento/prot-centro/",
    docs: [["Texto publicado em Diário da República (PDF)", "https://files.diariodarepublica.pt/1s/2026/03/05700/0018700286.pdf"], ["Todos os documentos do PROT Centro", "https://www.ccdrc.pt/pt/?p=93821"], ["Página no Diário da República", "https://diariodarepublica.pt/dr/detalhe/resolucao-conselho-ministros/57-2026-1075293617"], ["Procedimento na PCGT", "https://pcgt.dgterritorio.gov.pt/node/20534"]] },
  aml: { t: "PROT da Área Metropolitana de Lisboa (PROTAML)", c: "CCDR Lisboa e Vale do Tejo", estado: "Em vigor: Resolução do Conselho de Ministros n.º 68/2002. Em revisão: vai ser integrado no novo PROT de Lisboa, Oeste e Vale do Tejo (RCM n.º 39/2023).",
    url: "https://www.ccdr-lvt.pt/ordenamento-do-territorio/programas-planos-regionais-de-ordenamento-do-territorio-prot/prot-da-area-metropolitana-de-lisboa-prot-aml/",
    docs: [["Texto em Diário da República (RCM n.º 68/2002)", "https://diariodarepublica.pt/dr/detalhe/resolucao-conselho-ministros/68-2002-302557"], ["Plano de 2002 (PDF)", "https://www.ccdr-lvt.pt/wp-content/uploads/2022/03/PROTAML-Proposta-jan2002.pdf"], ["Sumário executivo da alteração (PDF)", "https://www.ccdr-lvt.pt/wp-content/uploads/2022/02/sumario-executivo.pdf"], ["Novo PROT de Lisboa, Oeste e Vale do Tejo", "https://www.ccdr-lvt.pt/ordenamento-do-territorio/programas-planos-regionais-de-ordenamento-do-territorio-prot/programas-regionais-de-ordenamento-do-territorio-prot/"]] },
  ovt: { t: "PROT do Oeste e Vale do Tejo (PROT OVT)", c: "CCDR Lisboa e Vale do Tejo", estado: "Em vigor: Resolução do Conselho de Ministros n.º 64-A/2009. Em revisão: vai ser integrado no novo PROT de Lisboa, Oeste e Vale do Tejo (RCM n.º 39/2023).",
    url: "https://www.ccdr-lvt.pt/ordenamento-do-territorio/programas-planos-regionais-de-ordenamento-do-territorio-prot/programas-regionais-de-ordenamento-do-territorio-prot/",
    docs: [["Texto publicado em Diário da República (PDF)", "https://www.ccdr-a.gov.pt/docs/desenv_regional/2014-2020/PROT_OVT.pdf"], ["Declaração de Retificação n.º 71-A/2009", "https://diariodarepublica.pt/dr/detalhe/declaracao-rectificacao/71-a-2009-579075"], ["Plano (PDF)", "https://www.ccdr-lvt.pt/wp-content/uploads/2022/02/proposta-PROT-OVT.pdf"], ["Sumário executivo (PDF)", "https://www.ccdr-lvt.pt/wp-content/uploads/2022/02/sumario-executivo_PROT-OVT-1.pdf"], ["Diagnóstico estratégico (PDF)", "https://www.ccdr-lvt.pt/wp-content/uploads/2022/02/diagnostico-estrategico_PROT-OVT.pdf"]] },
  alentejo: { t: "PROT Alentejo (PROTA)", c: "CCDR Alentejo", estado: "Em vigor: Resolução do Conselho de Ministros n.º 53/2010. Em alteração (RCM n.º 39/2023).",
    url: "https://www.ccdr-a.gov.pt", docs: [["Texto publicado em Diário da República (PDF)", "https://files.diariodarepublica.pt/gratuitos/1s/2010/08/14800.pdf"]] },
  algarve: { t: "PROT Algarve", c: "CCDR Algarve", estado: "Em vigor: Resolução do Conselho de Ministros n.º 102/2007, alterada pela RCM n.º 188/2007. Em alteração (RCM n.º 39/2023).",
    url: "https://www.ccdr-alg.pt/site/info/prot-algarve", docs: [["Texto publicado em Diário da República (RCM n.º 102/2007, PDF)", "https://files.diariodarepublica.pt/1s/2007/08/14900/0493305021.pdf"], ["Alteração (RCM n.º 188/2007) no Diário da República", "https://diariodarepublica.pt/dr/detalhe/resolucao-conselho-ministros/188-2007-628019"]] }
};
var PROG = {
  norte: { t: "Norte 2030", url: "https://www.norte2030.pt/", docs: [["Estratégia regional Norte 2030 (PDF)", "https://portugal2030.pt/wp-content/uploads/sites/3/2023/02/Estrategia-Regional-Norte-2030.pdf"], ["Texto do programa e versões (PDF)", "https://portugal2030.pt/wp-content/uploads/sites/3/2025/12/Reprogramacao_Programas_Norte2030.pdf"]] },
  centro: { t: "Centro 2030", url: "https://www.ccdrc.pt/pt/areas-de-atuacao/fundos-europeus/", docs: [["Estratégia regional Centro 2030 (PDF)", "https://portugal2030.pt/wp-content/uploads/sites/3/2023/02/Estrategia-Regional-Centro-2030.pdf"], ["Texto do programa e versões (PDF)", "https://portugal2030.pt/wp-content/uploads/sites/3/2025/12/Reprogramacao_Programas_Centro2030.pdf"]] },
  lisboa: { t: "Lisboa 2030", url: "https://lisboa.portugal2030.pt", docs: [["Estratégia regional Lisboa 2030 (PDF)", "https://portugal2030.pt/wp-content/uploads/sites/3/2023/02/Estrategia-Regional-Lisboa-2030.pdf"], ["Texto do programa e versões (PDF)", "https://portugal2030.pt/wp-content/uploads/sites/3/2025/12/Reprogramacao_Programas_Lisboa2030.pdf"]] },
  alentejo: { t: "Alentejo 2030", url: "https://alentejo.portugal2030.pt", docs: [["Estratégia de especialização inteligente (PDF)", "https://alentejo.portugal2030.pt/wp-content/uploads/sites/13/2023/07/EREI2030.pdf"], ["Estratégias regionais do Portugal 2030", "https://portugal2030.pt/en/?p=24806"]] },
  algarve: { t: "Algarve 2030", url: "https://algarve.portugal2030.pt", docs: [["Estratégias regionais do Portugal 2030", "https://portugal2030.pt/en/?p=24806"]] }
};
/* por NUTS III: entidade intermunicipal, programa de fundos, PROT e estratégia (EIDT) quando encontrada */
var SUBREG = {
  "Alto Minho": { e: "CIM do Alto Minho", s: "http://www.cim-altominho.pt", p: "norte", r: ["norte"] },
  "Cávado": { e: "CIM do Cávado", s: "http://www.cimcavado.pt", p: "norte", r: ["norte"], eidt: "https://www.cimcavado.pt/wp-content/uploads/2021/10/EIDT_Cavado2030-QuadroEstrategico_FINAL_25JUNHO2021.pdf" },
  "Ave": { e: "CIM do Ave", s: "http://www.cim-ave.pt", p: "norte", r: ["norte"] },
  "Área Metropolitana do Porto": { e: "Área Metropolitana do Porto", s: "http://www.amp.pt", p: "norte", r: ["norte"] },
  "Alto Tâmega e Barroso": { e: "CIM do Alto Tâmega e Barroso", s: "http://www.cimat.pt/", p: "norte", r: ["norte"] },
  "Tâmega e Sousa": { e: "CIM do Tâmega e Sousa", s: "http://www.cimtamegaesousa.pt/", p: "norte", r: ["norte"] },
  "Douro": { e: "CIM do Douro", s: "http://www.cimdouro.pt", p: "norte", r: ["norte"] },
  "Terras de Trás-os-Montes": { e: "CIM das Terras de Trás-os-Montes", s: "http://cim-ttm.pt/", p: "norte", r: ["norte"] },
  "Região de Aveiro": { e: "CIM da Região de Aveiro", s: "http://www.regiaodeaveiro.pt", p: "centro", r: ["centro"], eidt: "https://www.regiaodeaveiro.pt/regiaodeaveiro/uploads/document/file/2638/eidt2030___plano_de_acao.pdf" },
  "Região de Coimbra": { e: "CIM da Região de Coimbra", s: "http://cim-regiaodecoimbra.pt/", p: "centro", r: ["centro"], eidt: "https://www.cim-regiaodecoimbra.pt/wp-content/uploads/2024/04/CIMRC_EIDT2021-2027_VFinal_abril2021.pdf" },
  "Região de Leiria": { e: "CIM da Região de Leiria", s: "https://www.cimregiaodeleiria.pt/", p: "centro", r: ["centro"] },
  "Viseu Dão Lafões": { e: "CIM Viseu Dão Lafões", s: "http://cimvdl.pt/", p: "centro", r: ["centro"] },
  "Beiras e Serra da Estrela": { e: "CIM das Beiras e Serra da Estrela", s: "http://cimbse.pt/", p: "centro", r: ["centro"] },
  "Beira Baixa": { e: "CIM da Beira Baixa", s: "http://www.cimbb.pt/", p: "centro", r: ["centro"] },
  "Oeste": { e: "CIM do Oeste", s: "http://www.oestecim.pt", p: "centro", r: ["ovt"] },
  "Médio Tejo": { e: "CIM do Médio Tejo", s: "http://www.mediotejo.pt", p: "centro", r: ["ovt"] },
  "Lezíria do Tejo": { e: "CIM da Lezíria do Tejo", s: "http://www.cimlt.eu/index.php", p: "alentejo", r: ["ovt"], eidt: "https://alentejo.portugal2030.pt/wp-content/uploads/sites/13/2024/03/EIDT_Leziria_do_Tejo_2030.pdf" },
  "Grande Lisboa": { e: "Área Metropolitana de Lisboa", s: "http://www.aml.pt", p: "lisboa", r: ["aml"] },
  "Península de Setúbal": { e: "Área Metropolitana de Lisboa", s: "http://www.aml.pt", p: "lisboa", r: ["aml"], nota: "Desde a nova divisão NUTS existe também a Comunidade Intermunicipal da Península de Setúbal. Os nove municípios continuam na Área Metropolitana de Lisboa." },
  "Alentejo Central": { e: "CIM do Alentejo Central", s: "http://www.cimac.pt", p: "alentejo", r: ["alentejo"], eidt: "https://www.cimac.pt/?p=4232" },
  "Alto Alentejo": { e: "CIM do Alto Alentejo", s: "http://www.cimaa.pt/", p: "alentejo", r: ["alentejo"], eidt: "https://alentejo.portugal2030.pt/wp-content/uploads/sites/13/2024/03/EIDT_Alto_Alentejo_2030.pdf" },
  "Baixo Alentejo": { e: "CIM do Baixo Alentejo", s: "http://www.cimbal.pt", p: "alentejo", r: ["alentejo"], eidt: "https://alentejo.portugal2030.pt/wp-content/uploads/sites/13/2024/03/EIDT_Baixo_Alentejo_2030.pdf" },
  "Alentejo Litoral": { e: "CIM do Alentejo Litoral", s: "http://www.cimal.pt", p: "alentejo", r: ["alentejo"] },
  "Algarve": { e: "Comunidade Intermunicipal do Algarve (AMAL)", s: "http://www.amal.pt/", p: "algarve", r: ["algarve"] }
};
/* NUTS II: os PROT e os programas que a cobrem (juntando as sub-regiões) */
function escalaN2(n2, munsN3) {
  var r = [], p = [];
  munsN3.forEach(function (n3) { var S = SUBREG[n3]; if (!S) return; S.r.forEach(function (k) { if (r.indexOf(k) < 0) r.push(k); }); if (p.indexOf(S.p) < 0) p.push(S.p); });
  return { prot: r, prog: p };
}
