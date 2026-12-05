/* Fontes do Território · catálogo de fontes oficiais (Portugal continental)
   Cada entrada: id, nome, tipo, escala, entidade, formato, url, sobre.
   Textos explicativos escritos para este site, a partir da legislação e das definições públicas. */
var API = "https://ogcapi.dgterritorio.gov.pt";
var SNIG = "https://snig.dgterritorio.gov.pt/rndg/srv/por/catalog.search#/metadata/";

var TIPOS = {
  limites: "Limites administrativos",
  planos: "Planos e programas",
  uso: "Uso e ocupação do solo",
  srup: "Servidões e restrições",
  ambiente: "Ambiente e risco",
  base: "Cartografia de base e imagem",
  estat: "Estatística",
  portal: "Portais e catálogos"
};

var ESCALAS = [
  { id: "nacional", n: "01", nome: "Nacional", quem: "DGT, INE, APA, ICNF", planos: "PNPOT e programas setoriais e especiais", dados: "CAOP, COS, CRUS, servidões, Censos, rede hidrográfica",
    texto: "É a escala do país. A DGT mantém os limites oficiais, a cartografia de uso do solo e o sistema onde ficam todos os planos em vigor (SNIT). Outras entidades nacionais tratam de temas próprios: o INE da estatística, a APA da água, o ICNF da natureza." },
  { id: "regional", n: "02", nome: "Regional · NUTS II", quem: "CCDR", planos: "Programas regionais de ordenamento do território (PROT)", dados: "Limites NUTS II, geoportais regionais",
    texto: "As NUTS II são as grandes regiões. Cada uma é acompanhada por uma Comissão de Coordenação e Desenvolvimento Regional (CCDR), que elabora o programa regional e acompanha os planos municipais da sua área." },
  { id: "subregional", n: "03", nome: "Sub-regional · NUTS III", quem: "Comunidades intermunicipais e áreas metropolitanas", planos: "Programas e planos intermunicipais, quando existem", dados: "Limites NUTS III",
    texto: "As NUTS III agrupam municípios vizinhos. São geridas por comunidades intermunicipais (CIM) ou pelas áreas metropolitanas de Lisboa e do Porto. Alguns grupos de municípios fazem planos em conjunto, mas não é obrigatório." },
  { id: "municipal", n: "04", nome: "Municipal", quem: "Câmara Municipal", planos: "Plano Diretor Municipal (PDM)", dados: "CRUS, REN e RAN do município, geoportal municipal",
    texto: "É a escala onde as regras chegam ao terreno. O PDM cobre todo o município e diz o que se pode fazer em cada sítio. É a peça mais consultada no dia a dia do urbanismo." },
  { id: "local", n: "05", nome: "Local", quem: "Câmara Municipal", planos: "Planos de urbanização (PU) e de pormenor (PP)", dados: "Plantas dos planos, publicadas no SNIT",
    texto: "Para partes do município que precisam de mais detalhe. O plano de urbanização organiza uma área urbana; o plano de pormenor desenha uma área concreta, quase lote a lote." }
];

var CATALOGO = [
  // Limites
  { id: "caop-mun", nome: "CAOP · municípios", tipo: "limites", escala: "nacional", entidade: "DGT", formato: "GeoJSON · API",
    url: SNIG + "198497815bf647ecaa990c34c42e932e", api: "municipios", sobre: "Carta Administrativa Oficial de Portugal. Os limites oficiais dos municípios, atualizados todos os anos pela DGT. É a base deste mapa." },
  { id: "caop-freg", nome: "CAOP · freguesias", tipo: "limites", escala: "nacional", entidade: "DGT", formato: "GeoJSON · API",
    url: SNIG + "198497815bf647ecaa990c34c42e932e", api: "freguesias", sobre: "Os limites oficiais das freguesias, com o município, o distrito e as NUTS a que pertencem." },
  { id: "caop-dist", nome: "CAOP · distritos", tipo: "limites", escala: "nacional", entidade: "DGT", formato: "GeoJSON · API",
    url: SNIG + "198497815bf647ecaa990c34c42e932e", api: "distritos", sobre: "Divisão administrativa antiga. Hoje quase não tem papel no ordenamento do território, mas ainda serve para orientar." },
  { id: "caop-nuts2", nome: "NUTS II", tipo: "limites", escala: "regional", entidade: "DGT", formato: "GeoJSON · API",
    url: SNIG + "198497815bf647ecaa990c34c42e932e", api: "nuts2", sobre: "Divisão estatística europeia. No Continente há 7 regiões NUTS II desde 2024: Norte, Centro, Oeste e Vale do Tejo, Grande Lisboa, Península de Setúbal, Alentejo e Algarve." },
  { id: "caop-nuts3", nome: "NUTS III", tipo: "limites", escala: "subregional", entidade: "DGT", formato: "GeoJSON · API",
    url: SNIG + "198497815bf647ecaa990c34c42e932e", api: "nuts3", sobre: "As sub-regiões. Correspondem às áreas das comunidades intermunicipais e das áreas metropolitanas." },
  // Planos
  { id: "snit", nome: "SNIT · planos e programas em vigor", tipo: "planos", escala: "nacional", entidade: "DGT", formato: "PDF · plantas",
    url: "https://snit-sgt.dgterritorio.gov.pt/igt", sobre: "Sistema Nacional de Informação Territorial. Reúne os planos e programas em vigor (PDM, PU, PP, programas regionais e especiais), com regulamentos e plantas tal como foram publicados." },
  { id: "pnpot", nome: "PNPOT", tipo: "planos", escala: "nacional", entidade: "DGT", formato: "PDF · web",
    url: "https://pnpot.dgterritorio.gov.pt", sobre: "Programa Nacional da Política de Ordenamento do Território. A estratégia do país para o território, que os programas regionais e os planos municipais têm de seguir." },
  { id: "prot", nome: "Programas regionais (PROT)", tipo: "planos", escala: "regional", entidade: "CCDR", formato: "PDF",
    url: "https://snit-mais.dgterritorio.gov.pt/portalsnit/", sobre: "Traduzem a estratégia nacional para cada região e dão orientações aos PDM. São elaborados pelas CCDR. Os que estão em vigor podem ser consultados no SNIT." },
  { id: "crus", nome: "CRUS · regime de uso do solo", tipo: "planos", escala: "municipal", entidade: "DGT", formato: "GeoJSON · API",
    url: SNIG + "517c5023-04cc-47a4-99f7-bb32814dd62f", api: "crus", sobre: "Carta de Regime de Uso do Solo. Junta a classificação e a qualificação do solo dos PDM num formato igual para todo o país, para se poder comparar municípios." },
  // Uso do solo
  { id: "cos2023", nome: "COS 2023", tipo: "uso", escala: "nacional", entidade: "DGT", formato: "GeoJSON · API",
    url: SNIG + "9a9c5548-eb27-48a2-b850-09d3c9069b2d", api: "cos2023v1", sobre: "Carta de Uso e Ocupação do Solo. Mostra o que existe de facto no terreno (floresta, agricultura, tecido urbano), a partir de imagens aéreas e de satélite. Não é um plano: é um retrato." },
  { id: "cos2025", nome: "COS 2025 (versão 1)", tipo: "uso", escala: "nacional", entidade: "DGT", formato: "GeoJSON · API",
    url: "https://smos.dgterritorio.gov.pt/dados-abertos", api: "cos2025v1", sobre: "A edição mais recente da Carta de Uso e Ocupação do Solo, com classes em quatro níveis de detalhe." },
  { id: "cos2018", nome: "COS 2018", tipo: "uso", escala: "nacional", entidade: "DGT", formato: "GeoJSON · API",
    url: SNIG + "e7d91649-71dd-4a3a-ae38-e680fc54be88", api: "cos2018v4", sobre: "Edição anterior da COS. Útil para comparar e ver o que mudou entre datas." },
  // Servidões e restrições
  { id: "srup", nome: "SRUP · visualizador de servidões", tipo: "srup", escala: "nacional", entidade: "DGT", formato: "Visualizador",
    url: "https://snit-mais.dgterritorio.gov.pt/PortalSobreposicoes", sobre: "Servidões e restrições de utilidade pública: limites ao uso do solo que vêm da lei, como a REN, a RAN, o domínio hídrico ou as faixas das estradas. O PDM mostra-as na planta de condicionantes." },
  { id: "ren", nome: "REN · Reserva Ecológica Nacional", tipo: "srup", escala: "municipal", entidade: "DGT · CCDR", formato: "GeoJSON · API",
    url: SNIG + "ad95b02a-fbd2-4b8e-89b6-f699a9ff3c0d", api: "srup_ren_areal", sobre: "Áreas que protegem o funcionamento natural do território: leitos de cheia, arribas, cabeceiras de linhas de água, zonas de infiltração. Cada município tem a sua delimitação, aprovada por despacho." },
  { id: "ran", nome: "RAN · Reserva Agrícola Nacional", tipo: "srup", escala: "municipal", entidade: "DGT · DGADR", formato: "GeoJSON · API",
    url: SNIG + "528a3b46-555a-4472-85d3-d06c18c34be5", api: "srup_ran", sobre: "Os solos com maior aptidão agrícola. Nestas áreas, construir ou mudar o uso precisa de parecer próprio." },
  { id: "ap", nome: "Áreas protegidas", tipo: "srup", escala: "nacional", entidade: "DGT · ICNF", formato: "GeoJSON · API",
    url: SNIG + "f656b20e-c253-4c4e-879f-d64d29a2a0f1", api: "srup_areas_protegidas", sobre: "Parques e reservas naturais, paisagens protegidas e outras áreas classificadas. Cada uma tem regras próprias, muitas vezes num programa especial." },
  { id: "zec", nome: "Rede Natura 2000 · ZEC", tipo: "srup", escala: "nacional", entidade: "DGT · ICNF", formato: "GeoJSON · API",
    url: SNIG + "0c23461e-3a64-4651-b4e7-7c013e3728d4", api: "srup_zec", sobre: "Zonas Especiais de Conservação: sítios da rede europeia Natura 2000 escolhidos pelos habitats e espécies que protegem." },
  { id: "zpe", nome: "Rede Natura 2000 · ZPE", tipo: "srup", escala: "nacional", entidade: "DGT · ICNF", formato: "GeoJSON · API",
    url: SNIG + "a56f0425-3967-4c59-bdde-95a79958ab73", api: "srup_zpe", sobre: "Zonas de Proteção Especial: áreas da rede Natura 2000 dedicadas à proteção das aves e dos seus habitats." },
  { id: "albuf", nome: "Albufeiras classificadas", tipo: "srup", escala: "nacional", entidade: "DGT · APA", formato: "GeoJSON · API",
    url: SNIG + "e62e0267-b32b-43bb-b953-7731f9a886f4", api: "srup_albufeiras", sobre: "Albufeiras de águas públicas com regras de proteção das margens e do uso da água." },
  { id: "incendio", nome: "Perigosidade de incêndio rural", tipo: "srup", escala: "municipal", entidade: "DGT · AGIF/ICNF", formato: "API",
    url: SNIG + "97ff884a-b0a8-41a7-865f-129b88110988", api: "srup_perigosidade_inc_rural", sobre: "Classifica o território pela perigosidade de incêndio. As classes mais altas limitam a construção fora dos aglomerados." },
  { id: "viaria", nome: "Rede rodoviária nacional", tipo: "srup", escala: "nacional", entidade: "DGT · IP", formato: "GeoJSON · API",
    url: "https://snit-mais.dgterritorio.gov.pt/PortalSobreposicoes", api: "srup_rede_viaria", sobre: "Estradas da rede nacional, com as faixas de proteção onde a construção é condicionada." },
  // Ambiente e risco
  { id: "sniamb", nome: "SNIAmb · água e ambiente", tipo: "ambiente", escala: "nacional", entidade: "APA", formato: "SHP · WMS",
    url: "https://sniamb.apambiente.pt", sobre: "O sistema de informação da Agência Portuguesa do Ambiente: rede hidrográfica, massas de água, zonas inundáveis, ruído e outros temas ambientais." },
  { id: "icnf", nome: "Geocatálogo do ICNF", tipo: "ambiente", escala: "nacional", entidade: "ICNF", formato: "SHP · WMS",
    url: "https://geocatalogo.icnf.pt", sobre: "Dados do Instituto da Conservação da Natureza e das Florestas: áreas classificadas, floresta, áreas ardidas." },
  // Base e imagem
  { id: "ortos", nome: "Ortofotomapas", tipo: "base", escala: "nacional", entidade: "DGT", formato: "Serviço de imagem",
    url: "https://snig.dgterritorio.gov.pt", api: "ortos-rgb", sobre: "Fotografia aérea corrigida, com a escala certa em todo o lado. Serve de fundo para desenhar e verificar o que existe." },
  { id: "cadastro", nome: "Cadastro predial", tipo: "base", escala: "nacional", entidade: "DGT", formato: "Serviço",
    url: "https://snig.dgterritorio.gov.pt", api: "cadastro", sobre: "Os limites das propriedades, onde o cadastro já está feito. Ainda não cobre todo o país." },
  { id: "altimetria", nome: "Altimetria · curvas de nível", tipo: "base", escala: "nacional", entidade: "DGT", formato: "API",
    url: "https://snig.dgterritorio.gov.pt", api: "altimetria_curvas_nivel", sobre: "O relevo do terreno, em curvas de nível e pontos cotados." },
  { id: "geosnit", nome: "Geoportal do SNIT · plantas georreferenciadas", tipo: "planos", escala: "nacional", entidade: "DGT", formato: "Visualizador · WMS",
    url: "https://snit-mais.dgterritorio.gov.pt/portalsnit/", sobre: "O visualizador do SNIT, para ver as plantas dos planos sobre o mapa e ligar os serviços WMS de cada PDM." },
  // Estatística
  { id: "bgri", nome: "BGRI 2021 · subsecções estatísticas", tipo: "estat", escala: "nacional", entidade: "INE", formato: "GPKG · SHP",
    url: "https://mapas.ine.pt", sobre: "Base geográfica do INE. Divide o território em secções e subsecções, às quais se ligam os dados dos Censos (população, edifícios, alojamentos)." },
  { id: "inemun", nome: "INE · ficha do município", tipo: "estat", escala: "municipal", entidade: "INE", formato: "PDF",
    url: "https://www.ine.pt", sobre: "Retrato estatístico de cada município numa ficha: população, habitação, emprego, empresas e ambiente, comparados com a sub-região, a região e o país." },
  // Portais
  { id: "ogcapi", nome: "OGC API da DGT", tipo: "portal", escala: "nacional", entidade: "DGT", formato: "API aberta",
    url: API + "/collections", sobre: "O serviço da DGT de onde este site lê os dados ao vivo e de onde saem as descargas. Cada coleção pode ser aberta no navegador, filtrada e descarregada em GeoJSON, ou ligada diretamente no QGIS." },
  { id: "snig", nome: "SNIG · catálogo nacional", tipo: "portal", escala: "nacional", entidade: "DGT", formato: "Catálogo",
    url: "https://snig.dgterritorio.gov.pt", sobre: "Sistema Nacional de Informação Geográfica. O catálogo onde as entidades públicas registam os seus dados geográficos. Bom para procurar o que não está aqui." },
  { id: "dadosgov", nome: "dados.gov.pt", tipo: "portal", escala: "nacional", entidade: "AMA", formato: "Catálogo",
    url: "https://dados.gov.pt", sobre: "O portal de dados abertos da Administração Pública. Tem conjuntos de dados de muitas entidades, incluindo câmaras municipais." }
];

var CCDR = {
  "Norte": { nome: "CCDR Norte", url: "https://www.ccdr-n.pt" },
  "Centro": { nome: "CCDR Centro", url: "https://www.ccdrc.pt" },
  "Oeste e Vale do Tejo": { nome: "CCDR Lisboa e Vale do Tejo", url: "https://www.ccdr-lvt.pt" },
  "Grande Lisboa": { nome: "CCDR Lisboa e Vale do Tejo", url: "https://www.ccdr-lvt.pt" },
  "Península de Setúbal": { nome: "CCDR Lisboa e Vale do Tejo", url: "https://www.ccdr-lvt.pt" },
  "Alentejo": { nome: "CCDR Alentejo", url: "https://www.ccdr-a.gov.pt" },
  "Algarve": { nome: "CCDR Algarve", url: "https://www.ccdr-alg.pt" }
};

function porId(id) { for (var i = 0; i < CATALOGO.length; i++) if (CATALOGO[i].id === id) return CATALOGO[i]; return null; }
