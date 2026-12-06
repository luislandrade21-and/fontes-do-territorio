/* Fontes do Território · catálogo de fontes oficiais (Portugal continental), por tema.
   Cada entrada: id, nome, tipo (tema), escala, entidade, formato, recebe [sig|qgis|pdf|mapa|tabela|pagina]: o que a pessoa recebe ao abrir a fonte, url, sobre.
   Textos explicativos escritos para este site, a partir da legislação e das definições públicas. Links verificados a 05/12/2026. */
var API = "https://ogcapi.dgterritorio.gov.pt";
var SNIG = "https://snig.dgterritorio.gov.pt/rndg/srv/por/catalog.search#/metadata/";
var COL = function (id) { return API + "/collections/" + id; };

var TIPOS = {
  limites: "Limites administrativos",
  planos: "Planos e programas",
  uso: "Uso e ocupação do solo",
  srup: "Servidões e restrições",
  agua: "Água e litoral",
  natureza: "Natureza e floresta",
  riscos: "Riscos e geologia",
  base: "Relevo, ortofotos e satélite",
  cadastro: "Cadastro e propriedade",
  estat: "População e estatística",
  mobilidade: "Mobilidade e energia",
  patrimonio: "Património cultural",
  portal: "Portais e catálogos"
};
/* Grandes blocos: juntam os temas em cinco entradas. Os temas ficam como divisões dentro de cada bloco. */
var BLOCOS = [
  { k: "planos", t: "Planos e ordenamento", d: "O que os planos dizem para cada sítio, o que está a mudar e as restrições que vêm da lei.", temas: ["planos", "uso", "srup"] },
  { k: "ambiente", t: "Ambiente e riscos", d: "Natureza, floresta, água, litoral e os riscos do território.", temas: ["natureza", "agua", "riscos"] },
  { k: "infra", t: "Infraestruturas e património", d: "Estradas, ferrovia, redes de energia e os bens culturais protegidos.", temas: ["mobilidade", "patrimonio"] },
  { k: "base", t: "Base cartográfica", d: "Limites oficiais, relevo, ortofotos, satélite e cadastro: o fundo de qualquer trabalho.", temas: ["limites", "base", "cadastro"] },
  { k: "estat", t: "População e estatística", d: "Censos e indicadores, ligados ao território em pequenas áreas.", temas: ["estat"] }
];
function blocoDe(tema) { for (var i = 0; i < BLOCOS.length; i++) if (BLOCOS[i].temas.indexOf(tema) > -1) return BLOCOS[i]; return null; }
var TEMA_TXT = {
  limites: "Onde acaba cada freguesia, município ou região. A base de quase todos os mapas.",
  planos: "Os planos e programas em vigor, do país ao lote, com regulamentos e plantas.",
  uso: "O que existe no terreno e o que os planos permitem em cada sítio.",
  srup: "Limites ao uso do solo que vêm da lei: REN, RAN, estradas, redes, defesa.",
  agua: "Rios, bacias, albufeiras, zonas inundáveis e a linha de costa.",
  natureza: "Áreas protegidas, Rede Natura 2000 e floresta.",
  riscos: "Perigosidade de incêndio, áreas ardidas, geologia e águas subterrâneas.",
  base: "O fundo de qualquer trabalho: ortofotos, relevo, toponímia e imagens de satélite.",
  cadastro: "Os limites das propriedades, onde existem.",
  estat: "Censos e indicadores, ligados ao território em pequenas áreas.",
  mobilidade: "Estradas, ferrovia e redes de energia.",
  patrimonio: "Bens classificados, sítios arqueológicos e as suas zonas de proteção.",
  portal: "Onde procurar o que não está aqui."
};
/* O que recebes: em linguagem simples, com uma explicação curta */
var RECEBE = {
  sig: { t: "Ficheiro para SIG", d: "Descarregas um ficheiro (GeoPackage, shapefile ou GeoJSON) que abres no QGIS ou no ArcGIS." },
  qgis: { t: "Ligação ao QGIS", d: "Ligas o serviço no QGIS (WMS, WFS ou OGC API) e vês os dados sem descarregar." },
  pdf: { t: "Documento PDF", d: "Abres um documento: regulamento, diploma, planta ou ficha." },
  mapa: { t: "Mapa online", d: "Consultas num visualizador no navegador, sem instalar nada." },
  tabela: { t: "Tabela e números", d: "Recebes valores e indicadores, em tabela ou em ficha." },
  pagina: { t: "Lista ou catálogo", d: "Uma página onde procuras e filtras, que te leva às fontes." }
};
var ORDEM_REC = ["sig", "qgis", "pdf", "mapa", "tabela", "pagina"];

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
  // Limites administrativos
  { id: "caop-mun", nome: "CAOP · municípios", tipo: "limites", escala: "nacional", entidade: "DGT", formato: "GeoPackage · GeoJSON", recebe: ["sig", "qgis"],
    url: SNIG + "198497815bf647ecaa990c34c42e932e", api: "municipios", sobre: "Carta Administrativa Oficial de Portugal. Os limites oficiais dos municípios, atualizados todos os anos pela DGT, com área e perímetro oficiais. É a base deste mapa." },
  { id: "caop-freg", nome: "CAOP · freguesias", tipo: "limites", escala: "nacional", entidade: "DGT", formato: "GeoPackage · GeoJSON", recebe: ["sig", "qgis"],
    url: SNIG + "198497815bf647ecaa990c34c42e932e", api: "freguesias", sobre: "Os limites oficiais das freguesias, com o município, o distrito e as NUTS a que pertencem." },
  { id: "caop-dist", nome: "CAOP · distritos", tipo: "limites", escala: "nacional", entidade: "DGT", formato: "GeoJSON", recebe: ["sig", "qgis"],
    url: SNIG + "198497815bf647ecaa990c34c42e932e", api: "distritos", sobre: "Divisão administrativa antiga. Hoje quase não tem papel no ordenamento do território, mas ainda serve para orientar." },
  { id: "caop-nuts2", nome: "NUTS II", tipo: "limites", escala: "regional", entidade: "DGT", formato: "GeoJSON", recebe: ["sig", "qgis"],
    url: SNIG + "198497815bf647ecaa990c34c42e932e", api: "nuts2", sobre: "Divisão estatística europeia. No Continente há 7 regiões NUTS II desde 2024: Norte, Centro, Oeste e Vale do Tejo, Grande Lisboa, Península de Setúbal, Alentejo e Algarve." },
  { id: "caop-nuts3", nome: "NUTS III", tipo: "limites", escala: "subregional", entidade: "DGT", formato: "GeoJSON", recebe: ["sig", "qgis"],
    url: SNIG + "198497815bf647ecaa990c34c42e932e", api: "nuts3", sobre: "As sub-regiões. Correspondem às áreas das comunidades intermunicipais e das áreas metropolitanas." },

  // Ordenamento e planos
  { id: "snit", nome: "SNIT · planos e programas em vigor", tipo: "planos", escala: "nacional", entidade: "DGT", formato: "PDF · plantas", recebe: ["pdf", "mapa"],
    url: "https://snit-sgt.dgterritorio.gov.pt/igt", sobre: "Sistema Nacional de Informação Territorial. Reúne os planos e programas em vigor (PDM, PU, PP, programas regionais e especiais), com os diplomas publicados em Diário da República e as plantas." },
  { id: "geosnit", nome: "Geoportal do SNIT", tipo: "planos", escala: "nacional", entidade: "DGT", formato: "Visualizador · WMS", recebe: ["mapa", "qgis"],
    url: "https://snit-mais.dgterritorio.gov.pt/portalsnit/", sobre: "O visualizador do SNIT, para ver as plantas dos planos sobre o mapa e ligar os serviços WMS de cada PDM." },
  { id: "pcgt", nome: "PCGT · planos em elaboração e revisão", tipo: "planos", escala: "municipal", entidade: "DGT · CCDR", formato: "Lista de procedimentos", recebe: ["pagina"],
    url: "https://pcgt.dgterritorio.gov.pt/lista-procedimentos", sobre: "Plataforma Colaborativa de Gestão Territorial. Mostra os planos que estão a ser feitos, revistos ou alterados, com a fase em que estão e o prazo. É aqui que se vê o que vai mudar, antes de ser publicado no SNIT." },
  { id: "inteligt", nome: "InteliGT · regulamentos dos planos", tipo: "planos", escala: "municipal", entidade: "DGT", formato: "Pesquisa em texto", recebe: ["pagina"],
    url: "https://point.dgterritorio.gov.pt/sistemas/intelligt", sobre: "Ferramenta da DGT para explorar os regulamentos dos planos territoriais. Útil para comparar como vários planos tratam o mesmo assunto." },
  { id: "plantaloc", nome: "SNIT · planta de localização", tipo: "planos", escala: "local", entidade: "DGT", formato: "Planta", recebe: ["mapa", "pdf"],
    url: "https://snit-mais.dgterritorio.gov.pt/PortalSNITLoc/", sobre: "Serviço do SNIT para obter a planta de localização de um sítio sobre a cartografia oficial." },
  { id: "pnpot", nome: "PNPOT", tipo: "planos", escala: "nacional", entidade: "DGT", formato: "PDF · web", recebe: ["pdf"],
    url: "https://pnpot.dgterritorio.gov.pt", sobre: "Programa Nacional da Política de Ordenamento do Território. A estratégia do país para o território, que os programas regionais e os planos municipais têm de seguir." },
  { id: "prot", nome: "Programas regionais (PROT)", tipo: "planos", escala: "regional", entidade: "CCDR", formato: "PDF", recebe: ["pdf"],
    url: "https://snit-sgt.dgterritorio.gov.pt/igt", sobre: "Traduzem a estratégia nacional para cada região e dão orientações aos PDM. São elaborados pelas CCDR. Os que estão em vigor podem ser consultados no SNIT." },
  { id: "crus", nome: "CRUS · regime de uso do solo", tipo: "planos", escala: "municipal", entidade: "DGT", formato: "GeoJSON · WMS", recebe: ["sig", "qgis"],
    url: SNIG + "517c5023-04cc-47a4-99f7-bb32814dd62f", api: "crus", sobre: "Carta de Regime de Uso do Solo. Junta a classificação e a qualificação do solo dos PDM num formato igual para todo o país, para se poder comparar municípios." },

  // Uso e ocupação do solo
  { id: "cos2023", nome: "COS 2023", tipo: "uso", escala: "nacional", entidade: "DGT", formato: "GeoPackage · GeoJSON", recebe: ["sig", "qgis"],
    url: SNIG + "9a9c5548-eb27-48a2-b850-09d3c9069b2d", api: "cos2023v1", sobre: "Carta de Uso e Ocupação do Solo. Mostra o que existe de facto no terreno (floresta, agricultura, tecido urbano), a partir de imagens aéreas e de satélite. Não é um plano: é um retrato." },
  { id: "cos2025", nome: "COS 2025 (versão 1)", tipo: "uso", escala: "nacional", entidade: "DGT", formato: "GeoPackage · GeoJSON", recebe: ["sig", "qgis"],
    url: "https://smos.dgterritorio.gov.pt/dados-abertos", api: "cos2025v1", sobre: "A edição mais recente da Carta de Uso e Ocupação do Solo, com classes em quatro níveis de detalhe." },
  { id: "cos2018", nome: "COS 2018", tipo: "uso", escala: "nacional", entidade: "DGT", formato: "GeoPackage · GeoJSON", recebe: ["sig", "qgis"],
    url: SNIG + "e7d91649-71dd-4a3a-ae38-e680fc54be88", api: "cos2018v4", sobre: "Edição anterior da COS. Útil para comparar e ver o que mudou entre datas." },
  { id: "smos", nome: "SMOS · monitorização do solo", tipo: "uso", escala: "nacional", entidade: "DGT", formato: "Visualizador · dados abertos", recebe: ["mapa", "sig"],
    url: "https://smos.dgterritorio.gov.pt", sobre: "Sistema de Monitorização da Ocupação do Solo. Reúne a COS, a COS conjuntural (anual) e outros produtos de satélite sobre o uso do solo." },

  // Servidões e restrições
  { id: "srup", nome: "SRUP · visualizador de servidões", tipo: "srup", escala: "nacional", entidade: "DGT", formato: "Visualizador", recebe: ["mapa"],
    url: "https://snit-mais.dgterritorio.gov.pt/PortalSobreposicoes", sobre: "Servidões e restrições de utilidade pública: limites ao uso do solo que vêm da lei, como a REN, a RAN, o domínio hídrico ou as faixas das estradas. O PDM mostra-as na planta de condicionantes." },
  { id: "ren", nome: "REN · Reserva Ecológica Nacional", tipo: "srup", escala: "municipal", entidade: "DGT · CCDR", formato: "GeoJSON", recebe: ["sig", "qgis"],
    url: SNIG + "ad95b02a-fbd2-4b8e-89b6-f699a9ff3c0d", api: "srup_ren_areal", sobre: "Áreas que protegem o funcionamento natural do território: leitos de cheia, arribas, cabeceiras de linhas de água, zonas de infiltração. Cada município tem a sua delimitação, aprovada por despacho." },
  { id: "ran", nome: "RAN · Reserva Agrícola Nacional", tipo: "srup", escala: "municipal", entidade: "DGT · DGADR", formato: "GeoJSON", recebe: ["sig", "qgis"],
    url: SNIG + "528a3b46-555a-4472-85d3-d06c18c34be5", api: "srup_ran", sobre: "Os solos com maior aptidão agrícola. Nestas áreas, construir ou mudar o uso precisa de parecer próprio." },
  { id: "defesa", nome: "Servidões militares e aeronáuticas", tipo: "srup", escala: "nacional", entidade: "DGT", formato: "GeoJSON", recebe: ["sig", "qgis"],
    url: COL("srup_defesa_militar"), api: "srup_defesa_militar", sobre: "Zonas à volta de instalações militares e de aeródromos onde a construção tem limites de altura ou de uso." },
  { id: "arvores", nome: "Árvores de interesse público", tipo: "srup", escala: "nacional", entidade: "DGT · ICNF", formato: "GeoJSON", recebe: ["sig", "qgis"],
    url: COL("srup_arvores_point"), api: "srup_arvores_point", sobre: "Árvores e conjuntos classificados pelo seu valor. À volta delas há uma zona de proteção." },

  // Água e litoral
  { id: "sniamb", nome: "SNIAmb · água e ambiente", tipo: "agua", escala: "nacional", entidade: "APA", formato: "SHP · WMS · WFS", recebe: ["sig", "qgis", "mapa"],
    url: "https://sniamb.apambiente.pt", sobre: "O sistema de informação da Agência Portuguesa do Ambiente: rede hidrográfica, massas de água, zonas inundáveis, ruído e outros temas ambientais." },
  { id: "snirh", nome: "SNIRH · recursos hídricos", tipo: "agua", escala: "nacional", entidade: "APA", formato: "Dados · séries", recebe: ["sig", "mapa"],
    url: "https://snirh.apambiente.pt", sobre: "Sistema Nacional de Informação de Recursos Hídricos. Estações de monitorização, caudais, precipitação, armazenamento das albufeiras e bacias hidrográficas." },
  { id: "albuf", nome: "Albufeiras classificadas", tipo: "agua", escala: "nacional", entidade: "DGT · APA", formato: "GeoJSON", recebe: ["sig", "qgis"],
    url: SNIG + "e62e0267-b32b-43bb-b953-7731f9a886f4", api: "srup_albufeiras", sobre: "Albufeiras de águas públicas com regras de proteção das margens e do uso da água." },
  { id: "aquiferos", nome: "Aquíferos protegidos", tipo: "agua", escala: "nacional", entidade: "DGT · APA", formato: "GeoJSON", recebe: ["sig", "qgis"],
    url: COL("srup_aquiferos"), api: "srup_aquiferos", sobre: "Zonas de proteção de captações e sistemas aquíferos, onde algumas atividades são limitadas para proteger a água subterrânea." },
  { id: "linhas", nome: "Linhas de água e linha de costa", tipo: "agua", escala: "nacional", entidade: "DGT", formato: "API", recebe: ["sig", "qgis"],
    url: COL("linhas_agua"), api: "linhas_agua", sobre: "A rede de rios e ribeiras da cartografia de base da DGT, e a linha de costa." },

  // Natureza e floresta
  { id: "ap", nome: "Áreas protegidas", tipo: "natureza", escala: "nacional", entidade: "DGT · ICNF", formato: "GeoJSON", recebe: ["sig", "qgis"],
    url: SNIG + "f656b20e-c253-4c4e-879f-d64d29a2a0f1", api: "srup_areas_protegidas", sobre: "Parques e reservas naturais, paisagens protegidas e outras áreas classificadas. Cada uma tem regras próprias, muitas vezes num programa especial." },
  { id: "zec", nome: "Rede Natura 2000 · ZEC", tipo: "natureza", escala: "nacional", entidade: "DGT · ICNF", formato: "GeoJSON", recebe: ["sig", "qgis"],
    url: SNIG + "0c23461e-3a64-4651-b4e7-7c013e3728d4", api: "srup_zec", sobre: "Zonas Especiais de Conservação: sítios da rede europeia Natura 2000 escolhidos pelos habitats e espécies que protegem." },
  { id: "zpe", nome: "Rede Natura 2000 · ZPE", tipo: "natureza", escala: "nacional", entidade: "DGT · ICNF", formato: "GeoJSON", recebe: ["sig", "qgis"],
    url: SNIG + "a56f0425-3967-4c59-bdde-95a79958ab73", api: "srup_zpe", sobre: "Zonas de Proteção Especial: áreas da rede Natura 2000 dedicadas à proteção das aves e dos seus habitats." },
  { id: "icnf", nome: "Geocatálogo do ICNF", tipo: "natureza", escala: "nacional", entidade: "ICNF", formato: "SHP · WMS", recebe: ["sig", "qgis"],
    url: "https://geocatalogo.icnf.pt", sobre: "Dados do Instituto da Conservação da Natureza e das Florestas: áreas classificadas, floresta, programas regionais de ordenamento florestal." },

  // Riscos e geologia
  { id: "incendio", nome: "Perigosidade de incêndio rural", tipo: "riscos", escala: "municipal", entidade: "DGT · AGIF/ICNF", formato: "API", recebe: ["sig", "qgis"],
    url: SNIG + "97ff884a-b0a8-41a7-865f-129b88110988", api: "srup_perigosidade_inc_rural", sobre: "Classifica o território pela perigosidade de incêndio. As classes mais altas limitam a construção fora dos aglomerados." },
  { id: "ardidas", nome: "Áreas ardidas desde 1975", tipo: "riscos", escala: "nacional", entidade: "ICNF", formato: "SHP", recebe: ["sig"],
    url: "https://dados.gov.pt/en/datasets/areas-ardidas-desde-1975", sobre: "A cartografia oficial das áreas ardidas, ano a ano, desde 1975." },
  { id: "lneg", nome: "geoPortal do LNEG · geologia", tipo: "riscos", escala: "nacional", entidade: "LNEG", formato: "WMS · WFS · SHP", recebe: ["mapa", "qgis", "sig"],
    url: "https://geoportal.lneg.pt", sobre: "Cartas geológicas a várias escalas, recursos minerais, águas subterrâneas e sondagens, do Laboratório Nacional de Energia e Geologia." },
  { id: "hidrogeo", nome: "Carta hidrogeológica 1:100 000", tipo: "riscos", escala: "nacional", entidade: "LNEG", formato: "Descarga", recebe: ["sig"],
    url: "https://geoportal.lneg.pt/en/opendata/geologicalmaps/", sobre: "A cartografia das águas subterrâneas do LNEG, de descarga livre." },

  // Cartografia de base e imagem
  { id: "ortos", nome: "Ortofotomapas e OrtoSat", tipo: "base", escala: "nacional", entidade: "DGT", formato: "Serviço de imagem", recebe: ["qgis", "sig"],
    url: COL("ortos-rgb"), api: "ortos-rgb", sobre: "Fotografia aérea e de satélite corrigida, com a escala certa em todo o lado. Serve de fundo para desenhar e verificar o que existe. É o fundo de satélite deste mapa." },
  { id: "sentinel", nome: "Mosaicos Sentinel-2 mensais", tipo: "base", escala: "nacional", entidade: "DGT", formato: "Serviço de imagem", recebe: ["qgis", "sig"],
    url: COL("IPSentinel2PT-dez-2025-RGB"), api: "IPSentinel2PT-dez-2025-RGB", sobre: "Imagens de satélite de todo o Continente, um mosaico por mês. Boas para ver mudanças recentes." },
  { id: "cdd", nome: "Centro de Descarga de Dados · relevo e imagem", tipo: "base", escala: "nacional", entidade: "DGT", formato: "GeoTIFF · LAZ", recebe: ["sig", "mapa"],
    url: "https://cdd.dgterritorio.gov.pt/dgt-fe/mapa", sobre: "Onde a DGT disponibiliza para descarga o modelo digital do terreno e de superfície (50 cm e 2 m), a nuvem de pontos LiDAR e os ortofotomapas de vários anos. Escolhes a área no mapa ou vais diretamente a um município." },
  { id: "altimetria", nome: "Altimetria · curvas de nível", tipo: "base", escala: "nacional", entidade: "DGT", formato: "API", recebe: ["sig", "qgis"],
    url: COL("altimetria_curvas_nivel"), api: "altimetria_curvas_nivel", sobre: "O relevo do terreno, em curvas de nível e pontos cotados." },
  { id: "toponimia", nome: "Toponímia", tipo: "base", escala: "nacional", entidade: "DGT", formato: "API", recebe: ["sig", "qgis"],
    url: COL("toponimia"), api: "toponimia", sobre: "Os nomes dos lugares, serras, rios e outros elementos, com a sua localização." },

  // Cadastro e propriedade
  { id: "cadastro", nome: "Cadastro predial", tipo: "cadastro", escala: "nacional", entidade: "DGT", formato: "Serviço", recebe: ["qgis", "sig"],
    url: COL("cadastro"), sobre: "Os limites das propriedades, onde o cadastro geométrico ou predial já está feito. Ainda não cobre todo o país." },
  { id: "bupi", nome: "BUPi · mapa público", tipo: "cadastro", escala: "municipal", entidade: "eBUPi", formato: "Visualizador", recebe: ["mapa"],
    url: "https://mapapublico.bupi.gov.pt/pesquisaprocesso/", sobre: "Balcão Único do Prédio. Mostra os prédios rústicos e mistos já identificados pelos proprietários, nos municípios sem cadastro geométrico." },

  // População e estatística
  { id: "bgri", nome: "BGRI 2021 · subsecções estatísticas", tipo: "estat", escala: "nacional", entidade: "INE", formato: "GeoPackage", recebe: ["sig", "tabela"],
    url: "https://mapas.ine.pt", sobre: "Base geográfica do INE. Divide o território em secções e subsecções, às quais se ligam os dados dos Censos (população, edifícios, alojamentos). Há um ficheiro por município." },
  { id: "grelha", nome: "Grelha de 1 km e lugares 2021", tipo: "estat", escala: "nacional", entidade: "INE", formato: "GeoPackage", recebe: ["sig", "tabela"],
    url: "https://mapas.ine.pt", sobre: "Os dados dos Censos numa grelha regular de 1 km, e os lugares (aglomerados) de 2021." },
  { id: "inemun", nome: "INE · ficha do município", tipo: "estat", escala: "municipal", entidade: "INE", formato: "PDF", recebe: ["pdf", "tabela"],
    url: "https://www.ine.pt", sobre: "Retrato estatístico de cada município numa ficha: população, habitação, emprego, empresas e ambiente, comparados com a sub-região, a região e o país. No mapa, cada município tem o link direto." },

  // Mobilidade e infraestruturas
  { id: "viaria", nome: "Rede rodoviária nacional", tipo: "mobilidade", escala: "nacional", entidade: "DGT · IP", formato: "GeoJSON", recebe: ["sig", "qgis"],
    url: COL("srup_rede_viaria"), api: "srup_rede_viaria", sobre: "Estradas da rede nacional, com as faixas de proteção onde a construção é condicionada." },
  { id: "ferroviaria", nome: "Rede ferroviária e estações", tipo: "mobilidade", escala: "nacional", entidade: "DGT · IP", formato: "GeoJSON", recebe: ["sig", "qgis"],
    url: COL("srup_rede_ferroviaria"), api: "srup_rede_ferroviaria", sobre: "Linhas de comboio e estações, com as faixas de proteção." },
  { id: "eletrica", nome: "Rede elétrica", tipo: "mobilidade", escala: "nacional", entidade: "DGT", formato: "GeoJSON", recebe: ["sig", "qgis"],
    url: COL("srup_rede_eletrica"), api: "srup_rede_eletrica", sobre: "Linhas de transporte de eletricidade, com os corredores onde a construção é limitada." },

  // Património cultural
  { id: "patrimonio", nome: "Geoportal do Património Cultural", tipo: "patrimonio", escala: "nacional", entidade: "Património Cultural, I.P.", formato: "Visualizador", recebe: ["mapa"],
    url: "https://www.patrimoniocultural.gov.pt", sobre: "Monumentos classificados e em vias de classificação, sítios arqueológicos e património imaterial, com as respetivas zonas de proteção." },
  { id: "arqueologia", nome: "Património arqueológico · Endovélico", tipo: "patrimonio", escala: "nacional", entidade: "Património Cultural, I.P.", formato: "WMS · WFS", recebe: ["qgis"],
    url: "https://geo.patrimoniocultural.pt/arcgis/services/INSPIRE/PatArqueologico_Servicos_WMS_WFS/MapServer/WMSServer?request=GetCapabilities&service=WMS", sobre: "Os sítios arqueológicos inventariados, como serviço para ligar no QGIS. A informação é atualizada todos os dias." },

  // Portais
  { id: "ogcapi", nome: "OGC API da DGT", tipo: "portal", escala: "nacional", entidade: "DGT", formato: "API aberta", recebe: ["qgis", "sig"],
    url: API + "/collections", sobre: "O serviço da DGT de onde este site lê os dados ao vivo e de onde saem as descargas. Cada coleção pode ser ligada diretamente no QGIS." },
  { id: "point", nome: "PoInT · portal da informação territorial", tipo: "portal", escala: "nacional", entidade: "DGT", formato: "Portal", recebe: ["pagina", "mapa"],
    url: "https://point.dgterritorio.gov.pt/", sobre: "O portal da DGT que junta os seus sistemas: SNIT, SNIG, cadastro, cartografia e indicadores do território." },
  { id: "snig", nome: "SNIG · catálogo nacional", tipo: "portal", escala: "nacional", entidade: "DGT", formato: "Catálogo", recebe: ["pagina"],
    url: "https://snig.dgterritorio.gov.pt", sobre: "Sistema Nacional de Informação Geográfica. O catálogo onde as entidades públicas registam os seus dados geográficos. Bom para procurar o que não está aqui." },
  { id: "dadosgov", nome: "dados.gov.pt", tipo: "portal", escala: "nacional", entidade: "AMA", formato: "Catálogo", recebe: ["pagina", "sig"],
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
