const { useState, useEffect, useMemo, useRef } = React;

/* ================================================================== *
 *  ANGELUS — companheiro católico de oração (Igreja Católica
 *  Apostólica Romana). 100% offline (só o jornalzinho e o texto do
 *  dia buscam a liturgia oficial ao vivo).
 *
 *  Home (menu):
 *   • Terço / Rosário — trilha de contas, abre no mistério do dia;
 *     modo Terço (5 dezenas) e modo Rosário (20 dezenas); meditação
 *     on/off; orações completas; Salve-Rainha + oração final.
 *   • Jornalzinho — liturgia do dia (via API pública; textos © CNBB).
 *   • Texto do dia — Evangelho do dia + reflexão própria (adulto /
 *     criança), das reflexões embarcadas (reflexoes-ano-a.json).
 *
 *  Cor de destaque = cor litúrgica da época (cálculo local); no
 *  terço, a cor acompanha o mistério; no jornalzinho, a cor oficial.
 * ================================================================== */

/* --- datas / ano litúrgico ----------------------------------------- */
function easterDate(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, month - 1, day);
}
const addDays = (dt, n) => { const r = new Date(dt); r.setDate(r.getDate() + n); return r; };
const dayOnly = (dt) => new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
const lastSundayOnOrBefore = (dt) => addDays(dt, -dt.getDay());
const advent1Of = (y) => addDays(lastSundayOnOrBefore(new Date(y, 11, 24)), -21);

function liturgicalSeason(now) {
  const y = now.getFullYear(), today = dayOnly(now);
  const easter = easterDate(y), ash = addDays(easter, -46), pentecost = addDays(easter, 49);
  const christmas = new Date(y, 11, 25);
  const baptism = addDays(lastSundayOnOrBefore(new Date(y, 0, 6)), 7);
  const advent1 = advent1Of(y);
  const S = {
    advento:  { label: "Advento",     color: "#5E4C86", soft: "#ECE6F3" },
    natal:    { label: "Natal",       color: "#B0883A", soft: "#F4ECD8" },
    comum:    { label: "Tempo Comum", color: "#4B6A4E", soft: "#E7EEE6" },
    quaresma: { label: "Quaresma",    color: "#5E4C86", soft: "#ECE6F3" },
    pascoa:   { label: "Páscoa",      color: "#B0883A", soft: "#F4ECD8" },
  };
  if (today >= advent1 && today < christmas) return S.advento;
  if (today >= christmas || today < baptism)  return S.natal;
  if (today >= baptism && today < ash)        return S.comum;
  if (today >= ash && today < easter)         return S.quaresma;
  if (today >= easter && today <= pentecost)  return S.pascoa;
  return S.comum;
}
function sundayCycle(now) {
  const litYear = dayOnly(now) >= advent1Of(now.getFullYear()) ? now.getFullYear() + 1 : now.getFullYear();
  return ["C", "A", "B"][litYear % 3];
}
function ferialCycle(now) { // dias de semana: Ano I (ímpar) / Ano II (par)
  const litYear = dayOnly(now) >= advent1Of(now.getFullYear()) ? now.getFullYear() + 1 : now.getFullYear();
  return litYear % 2 === 0 ? "II" : "I";
}
function corToTheme(cor) {
  const c = (cor || "").toLowerCase();
  if (c.includes("verde")) return { color: "#4B6A4E", soft: "#E7EEE6", label: "Verde" };
  if (c.includes("roxo") || c.includes("violeta")) return { color: "#5E4C86", soft: "#ECE6F3", label: "Roxo" };
  if (c.includes("branco")) return { color: "#B0883A", soft: "#F4ECD8", label: "Branco" };
  if (c.includes("vermelho")) return { color: "#9A3535", soft: "#F1E2E0", label: "Vermelho" };
  if (c.includes("rosa") || c.includes("róseo")) return { color: "#B5677D", soft: "#F3E6EA", label: "Rosa" };
  return null;
}

/* --- helpers texto ------------------------------------------------- */
const WD = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const MOL = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
const refKey = (r) => (r || "").toLowerCase().replace(/\s+/g, "");

/* ================================================================== *
 *  ORAÇÕES (texto tradicional, de uso livre)
 * ================================================================== */
const OR = {
  sinal: "Em nome do Pai, e do Filho, e do Espírito Santo. Amém.",
  creio: "Creio em Deus Pai todo-poderoso, criador do céu e da terra; e em Jesus Cristo, seu único Filho, nosso Senhor, que foi concebido pelo poder do Espírito Santo; nasceu da Virgem Maria; padeceu sob Pôncio Pilatos, foi crucificado, morto e sepultado; desceu à mansão dos mortos; ressuscitou ao terceiro dia; subiu aos céus, está sentado à direita de Deus Pai todo-poderoso, donde há de vir a julgar os vivos e os mortos. Creio no Espírito Santo, na santa Igreja católica, na comunhão dos santos, na remissão dos pecados, na ressurreição da carne, na vida eterna. Amém.",
  paiNosso: "Pai nosso que estais nos céus, santificado seja o vosso nome; venha a nós o vosso reino; seja feita a vossa vontade, assim na terra como no céu. O pão nosso de cada dia nos dai hoje; perdoai-nos as nossas ofensas, assim como nós perdoamos a quem nos tem ofendido; e não nos deixeis cair em tentação, mas livrai-nos do mal. Amém.",
  aveMaria: "Ave Maria, cheia de graça, o Senhor é convosco; bendita sois vós entre as mulheres, e bendito é o fruto do vosso ventre, Jesus. Santa Maria, Mãe de Deus, rogai por nós, pecadores, agora e na hora da nossa morte. Amém.",
  gloria: "Glória ao Pai, ao Filho e ao Espírito Santo, como era no princípio, agora e sempre. Amém.",
  fatima: "Ó meu Jesus, perdoai-nos, livrai-nos do fogo do inferno; levai as almas todas para o Céu, principalmente as que mais precisarem da vossa misericórdia.",
  salve: "Salve, Rainha, Mãe de misericórdia, vida, doçura e esperança nossa, salve! A vós bradamos, os degredados filhos de Eva; a vós suspiramos, gemendo e chorando neste vale de lágrimas. Eia, pois, advogada nossa, esses vossos olhos misericordiosos a nós volvei; e depois deste desterro, mostrai-nos Jesus, bendito fruto do vosso ventre. Ó clemente, ó piedosa, ó doce sempre Virgem Maria! Rogai por nós, santa Mãe de Deus, para que sejamos dignos das promessas de Cristo. Amém.",
  final: "Ó Deus, cujo Filho Unigênito, com a sua vida, morte e ressurreição, nos alcançou os prêmios da salvação eterna, concedei-nos, nós vos pedimos, que, meditando estes mistérios do Santíssimo Rosário da Bem-aventurada Virgem Maria, imitemos o que eles contêm e alcancemos o que prometem. Por Cristo, Senhor nosso. Amém.",
};

/* ================================================================== *
 *  MISTÉRIOS (cena em resumo próprio + reflexão própria + fruto)
 *  Cor acompanha o conjunto do mistério.
 * ================================================================== */
const MIST = {
  gozosos: {
    nome: "Mistérios Gozosos", dias: "segunda e sábado",
    color: "#B0883A", soft: "#F4ECD8",
    lista: [
      { nome: "A Anunciação do Anjo a Maria", ref: "Lc 1,26-38",
        cena: "O anjo Gabriel anuncia a Maria que ela será a Mãe do Filho de Deus, e ela responde com plena confiança: “Faça-se em mim segundo a tua palavra.”",
        reflexao: "O “sim” de Maria, livre e confiante, abre a porta para Deus entrar no mundo. Também a nós Deus faz convites que pedem a coragem de confiar sem ver ainda o caminho todo.",
        fruto: "Humildade" },
      { nome: "A Visitação de Maria a Isabel", ref: "Lc 1,39-45",
        cena: "Grávida, Maria vai depressa servir a prima Isabel; ao ouvir sua saudação, a criança salta de alegria no ventre de Isabel.",
        reflexao: "Quem carrega Cristo se apressa a servir. O amor verdadeiro não fica parado: vai ao encontro de quem precisa.",
        fruto: "Caridade" },
      { nome: "O Nascimento de Jesus em Belém", ref: "Lc 2,1-14",
        cena: "Jesus nasce em Belém, deitado numa manjedoura, e os anjos anunciam aos pastores a alegria da salvação.",
        reflexao: "Deus escolhe a pobreza e a simplicidade para vir até nós. Ele cabe onde há espaço e humildade, não onde há ostentação.",
        fruto: "Pobreza de espírito" },
      { nome: "A Apresentação de Jesus no Templo", ref: "Lc 2,22-35",
        cena: "Maria e José apresentam o menino no Templo; o velho Simeão o reconhece como “luz para iluminar as nações”.",
        reflexao: "Oferecer a Deus o que temos de mais precioso é um ato de confiança. Simeão nos ensina a reconhecer a salvação nos momentos simples da vida.",
        fruto: "Obediência" },
      { nome: "O Encontro de Jesus no Templo", ref: "Lc 2,41-52",
        cena: "Depois de três dias de busca aflita, Maria e José encontram Jesus no Templo, no meio dos mestres, tratando “das coisas do Pai”.",
        reflexao: "Também nós às vezes “perdemos” Jesus na correria e precisamos procurá-lo de novo. Ele se deixa achar na oração e nas coisas de Deus.",
        fruto: "Busca de Deus" },
    ],
  },
  luminosos: {
    nome: "Mistérios Luminosos", dias: "quinta-feira",
    color: "#3E6B8C", soft: "#E5ECF2",
    lista: [
      { nome: "O Batismo de Jesus no Jordão", ref: "Mt 3,13-17",
        cena: "Batizado por João, Jesus vê o Céu se abrir e ouve a voz do Pai: “Este é o meu Filho amado.”",
        reflexao: "No Batismo, também nós fomos chamados de filhos amados de Deus. Viver a partir dessa identidade é o começo de tudo.",
        fruto: "Fidelidade ao Batismo" },
      { nome: "As Bodas de Caná", ref: "Jo 2,1-11",
        cena: "A pedido de Maria, Jesus transforma água em vinho; ela diz aos servos: “Fazei tudo o que Ele vos disser.”",
        reflexao: "Maria conduz sempre a Jesus. Levar-lhe as nossas faltas — “não têm mais vinho” — já é o começo do milagre.",
        fruto: "Fazer o que Ele disser" },
      { nome: "O Anúncio do Reino e o convite à conversão", ref: "Mc 1,14-15",
        cena: "Jesus percorre a Galileia proclamando: “Convertei-vos e crede no Evangelho; o Reino de Deus está próximo.”",
        reflexao: "Conversão não é um único dia, mas um voltar-se diário para Deus. O Reino começa hoje, em cada pequena escolha.",
        fruto: "Conversão do coração" },
      { nome: "A Transfiguração no Monte", ref: "Mt 17,1-8",
        cena: "No alto do monte, Jesus se transfigura em luz diante de Pedro, Tiago e João, e o Pai diz: “Escutai-o.”",
        reflexao: "Vislumbrar a glória dá forças para descer e enfrentar a vida. A oração é esse monte onde recobramos o rumo.",
        fruto: "Desejo da santidade" },
      { nome: "A Instituição da Eucaristia", ref: "Mt 26,26-28",
        cena: "Na última Ceia, Jesus toma o pão e o cálice: “Isto é o meu Corpo… isto é o meu Sangue”, dando-se a nós em alimento.",
        reflexao: "Jesus se faz pão para caminhar conosco. A Eucaristia é o amor que permanece e nos transforma por dentro.",
        fruto: "Amor à Eucaristia" },
    ],
  },
  dolorosos: {
    nome: "Mistérios Dolorosos", dias: "terça e sexta",
    color: "#5E4C86", soft: "#ECE6F3",
    lista: [
      { nome: "A Agonia de Jesus no Horto", ref: "Mt 26,36-46",
        cena: "No Getsêmani, tomado de angústia, Jesus reza ao Pai: “Não seja feita a minha vontade, mas a tua.”",
        reflexao: "Jesus enfrenta o medo rezando e entregando-se ao Pai. Nas horas de aflição, é na oração que se encontra força para dizer “sim”.",
        fruto: "Conformidade à vontade de Deus" },
      { nome: "A Flagelação de Jesus", ref: "Jo 19,1",
        cena: "Jesus é açoitado, sofrendo na própria carne, em silêncio, por amor a nós.",
        reflexao: "Ele carrega uma dor que não merecia. Diante do sofrimento injusto, Cristo nos ensina uma paciência que não perde a dignidade.",
        fruto: "Domínio de si" },
      { nome: "A Coroação de Espinhos", ref: "Mt 27,27-31",
        cena: "Os soldados tecem uma coroa de espinhos, vestem Jesus de púrpura e zombam dele como falso rei.",
        reflexao: "Escarnecido, Jesus permanece manso. A verdadeira realeza não se impõe pela força: revela-se no amor humilhado.",
        fruto: "Humildade" },
      { nome: "Jesus carrega a Cruz até o Calvário", ref: "Lc 23,26-32",
        cena: "Carregando a cruz rumo ao Calvário, exausto, Jesus é ajudado por Simão de Cirene.",
        reflexao: "Ninguém carrega a cruz totalmente sozinho. Aceitar ajuda — e ajudar a carregar a cruz do outro — faz parte do caminho.",
        fruto: "Paciência" },
      { nome: "A Crucifixão e Morte de Jesus", ref: "Lc 23,33-46",
        cena: "Pregado na cruz, Jesus perdoa quem o crucifica e entrega o espírito nas mãos do Pai.",
        reflexao: "No auge da dor, Jesus perdoa e confia. O amor que se doa até o fim é a semente da vida nova.",
        fruto: "Perdão" },
    ],
  },
  gloriosos: {
    nome: "Mistérios Gloriosos", dias: "quarta e domingo",
    color: "#7A5C34", soft: "#F1E8D2",
    lista: [
      { nome: "A Ressurreição de Jesus", ref: "Mt 28,1-10",
        cena: "No primeiro dia da semana, o túmulo está vazio: Jesus ressuscitou, vencendo a morte.",
        reflexao: "A última palavra não é a morte, mas a vida. A Ressurreição é a razão da nossa esperança diante de toda perda.",
        fruto: "Fé" },
      { nome: "A Ascensão de Jesus ao Céu", ref: "At 1,6-11",
        cena: "Depois de prometer o Espírito Santo, Jesus é elevado ao Céu diante dos discípulos.",
        reflexao: "Jesus vai adiante para nos preparar um lugar. Vivemos com os pés na terra e o coração voltado para a pátria definitiva.",
        fruto: "Esperança" },
      { nome: "A Vinda do Espírito Santo", ref: "At 2,1-4",
        cena: "No Pentecostes, o Espírito Santo desce sobre os discípulos em línguas de fogo, e nasce a Igreja.",
        reflexao: "O mesmo Espírito que animou os apóstolos age em nós. Pedir seus dons é abrir-se à coragem de anunciar e amar.",
        fruto: "Dons do Espírito Santo" },
      { nome: "A Assunção de Maria ao Céu", ref: "Lc 1,46-49",
        cena: "Maria é elevada ao Céu em corpo e alma, primícia da vitória de seu Filho sobre a morte.",
        reflexao: "O destino de Maria antecipa o nosso: Deus não abandona quem a Ele se entrega. Nela, a esperança já é realidade.",
        fruto: "Graça de uma boa morte" },
      { nome: "A Coroação de Maria como Rainha", ref: "Ap 12,1",
        cena: "Maria é coroada Rainha do Céu e da Terra, mãe e sinal de esperança para o povo de Deus.",
        reflexao: "A que se fez serva é exaltada como rainha. Confiar-se a Maria é caminhar amparado por uma mãe atenta.",
        fruto: "Confiança em Maria" },
    ],
  },
};
const SET_DO_DIA = ["gloriosos", "gozosos", "dolorosos", "gloriosos", "luminosos", "dolorosos", "gozosos"];
const ORDEM_ROSARIO = ["gozosos", "luminosos", "dolorosos", "gloriosos"];

const APP_URL = "https://auroraexpedition.github.io/angelus/";

/* ================================================================== *
 *  ORAÇÃO DO ANGELUS / REGINA CAELI (texto tradicional)
 * ================================================================== */
const ANGELUS_OR = {
  nome: "Angelus",
  passos: [
    { v: "O Anjo do Senhor anunciou a Maria.", r: "E ela concebeu do Espírito Santo.", ave: true },
    { v: "Eis aqui a serva do Senhor.", r: "Faça-se em mim segundo a vossa palavra.", ave: true },
    { v: "E o Verbo se fez carne.", r: "E habitou entre nós.", ave: true },
    { v: "Rogai por nós, Santa Mãe de Deus.", r: "Para que sejamos dignos das promessas de Cristo." },
  ],
  oremos: "Infundi, Senhor, a vossa graça em nossas almas, para que nós, que conhecemos, pelo anúncio do Anjo, a Encarnação do vosso Filho, cheguemos, por sua Paixão e Cruz, à glória da Ressurreição. Por Cristo, Senhor nosso. Amém.",
};
const REGINA_OR = {
  nome: "Regina Caeli",
  passos: [
    { v: "Rainha do Céu, alegrai-vos, aleluia!", r: "Porque aquele que merecestes trazer em vosso seio, aleluia!" },
    { v: "Ressuscitou como disse, aleluia!", r: "Rogai a Deus por nós, aleluia!" },
    { v: "Exultai e alegrai-vos, ó Virgem Maria, aleluia!", r: "Porque o Senhor ressuscitou verdadeiramente, aleluia!" },
  ],
  oremos: "Ó Deus, que vos dignastes alegrar o mundo com a Ressurreição do vosso Filho, nosso Senhor Jesus Cristo, concedei-nos, vos pedimos, que, por sua Mãe, a Virgem Maria, alcancemos as alegrias da vida eterna. Por Cristo, Senhor nosso. Amém.",
};

/* ================================================================== *
 *  LADAINHA DE NOSSA SENHORA (Ladainha Lauretana, texto tradicional)
 * ================================================================== */
const LADAINHA = {
  abertura: [
    ["Senhor, tende piedade de nós.", "Senhor, tende piedade de nós."],
    ["Jesus Cristo, tende piedade de nós.", "Jesus Cristo, tende piedade de nós."],
    ["Senhor, tende piedade de nós.", "Senhor, tende piedade de nós."],
    ["Jesus Cristo, ouvi-nos.", "Jesus Cristo, ouvi-nos."],
    ["Jesus Cristo, atendei-nos.", "Jesus Cristo, atendei-nos."],
    ["Pai celeste, que sois Deus,", "tende piedade de nós."],
    ["Filho, Redentor do mundo, que sois Deus,", "tende piedade de nós."],
    ["Espírito Santo, que sois Deus,", "tende piedade de nós."],
    ["Santíssima Trindade, que sois um só Deus,", "tende piedade de nós."],
  ],
  resposta: "rogai por nós.",
  invocacoes: [
    "Santa Maria", "Santa Mãe de Deus", "Santa Virgem das virgens",
    "Mãe de Cristo", "Mãe da Igreja", "Mãe da misericórdia", "Mãe da divina graça",
    "Mãe da esperança", "Mãe puríssima", "Mãe castíssima", "Mãe imaculada",
    "Mãe amável", "Mãe admirável", "Mãe do bom conselho", "Mãe do Criador",
    "Mãe do Salvador", "Virgem prudentíssima", "Virgem venerável", "Virgem louvável",
    "Virgem poderosa", "Virgem clemente", "Virgem fiel", "Espelho de justiça",
    "Sede de sabedoria", "Causa da nossa alegria", "Vaso espiritual",
    "Vaso honorífico", "Vaso insigne de devoção", "Rosa mística", "Torre de Davi",
    "Torre de marfim", "Casa de ouro", "Arca da aliança", "Porta do céu",
    "Estrela da manhã", "Saúde dos enfermos", "Refúgio dos pecadores",
    "Conforto dos migrantes", "Consoladora dos aflitos", "Auxílio dos cristãos",
    "Rainha dos Anjos", "Rainha dos Patriarcas", "Rainha dos Profetas",
    "Rainha dos Apóstolos", "Rainha dos Mártires", "Rainha dos Confessores",
    "Rainha das Virgens", "Rainha de todos os Santos",
    "Rainha concebida sem pecado original", "Rainha assunta ao Céu",
    "Rainha do Santíssimo Rosário", "Rainha da família", "Rainha da paz",
  ],
  cordeiro: [
    ["Cordeiro de Deus, que tirais os pecados do mundo,", "perdoai-nos, Senhor."],
    ["Cordeiro de Deus, que tirais os pecados do mundo,", "ouvi-nos, Senhor."],
    ["Cordeiro de Deus, que tirais os pecados do mundo,", "tende piedade de nós."],
  ],
  vr: { v: "Rogai por nós, Santa Mãe de Deus.", r: "Para que sejamos dignos das promessas de Cristo." },
  oremos: "Concedei-nos, Senhor nosso Deus, gozar de contínua saúde de alma e de corpo; e, pela gloriosa intercessão da bem-aventurada sempre Virgem Maria, livrai-nos das tristezas presentes e dai-nos alcançar as alegrias eternas. Por Cristo, Senhor nosso. Amém.",
};

/* ================================================================== *
 *  VIA-SACRA — 14 estações (cena e reflexão próprias)
 * ================================================================== */
const VS_COR = { color: "#5E4C86", soft: "#ECE6F3" };
const VS_VERS = { v: "Nós vos adoramos, Senhor Jesus Cristo, e vos bendizemos.", r: "Porque pela vossa santa Cruz remistes o mundo." };
const VS_ABERTURA = "Senhor Jesus, queremos acompanhar-vos no caminho da Cruz. Dai-nos um coração atento e agradecido, para aprender convosco a amar até o fim. Amém.";
const VS_FINAL = "Senhor Jesus, que por nós carregastes a Cruz e nela destes a vida: gravai em nós o amor que contemplamos neste caminho, para que saibamos carregar as nossas cruzes com fé e ajudar os irmãos a carregar as suas. Amém.";
const VIASACRA = [
  { nome: "Jesus é condenado à morte",
    cena: "Pilatos lava as mãos e entrega Jesus, inocente, à morte.",
    reflexao: "Quantas vezes o medo da opinião alheia nos faz calar diante da injustiça. Senhor, dai-nos coragem para ficar do lado da verdade." },
  { nome: "Jesus carrega a Cruz",
    cena: "Jesus recebe o madeiro sobre os ombros feridos e começa a subida.",
    reflexao: "Cada um tem a cruz de cada dia. Aceitá-la com amor, como Jesus, transforma o peso em caminho." },
  { nome: "Jesus cai pela primeira vez",
    cena: "O peso esmaga, e Jesus cai por terra — e se levanta.",
    reflexao: "Cair não é o fim. O Senhor nos ensina a levantar, mesmo quando as forças parecem faltar." },
  { nome: "Jesus encontra sua Mãe",
    cena: "No caminho, os olhos de Jesus encontram os olhos de Maria.",
    reflexao: "Nenhuma palavra: só amor e dor partilhada. Maria acompanha de perto cada filho que sofre." },
  { nome: "Simão Cireneu ajuda Jesus a levar a Cruz",
    cena: "Simão, que voltava do campo, é chamado a carregar a cruz com Jesus.",
    reflexao: "O que parecia um fardo imposto tornou-se honra. Ajudar quem sofre é tocar o próprio Cristo." },
  { nome: "Verônica enxuga o rosto de Jesus",
    cena: "Uma mulher rompe a multidão e enxuga o rosto ferido do Senhor.",
    reflexao: "Um gesto pequeno, uma coragem enorme. A compaixão sempre encontra um jeito de agir." },
  { nome: "Jesus cai pela segunda vez",
    cena: "De novo por terra, Jesus se ergue e continua.",
    reflexao: "A perseverança do amor: seguir em frente mesmo quando tudo pede desistência." },
  { nome: "Jesus consola as mulheres de Jerusalém",
    cena: "Mesmo sofrendo, Jesus se volta para consolar as mulheres que choram.",
    reflexao: "Ele pensa nos outros até dentro da própria dor. O amor verdadeiro se esquece de si." },
  { nome: "Jesus cai pela terceira vez",
    cena: "A queda mais dura, já tão perto do fim — e ainda assim Ele se levanta.",
    reflexao: "Quando a fraqueza se repete, a misericórdia de Deus também se repete. Nunca é tarde para recomeçar." },
  { nome: "Jesus é despojado de suas vestes",
    cena: "Tiram de Jesus até a túnica; nada lhe resta.",
    reflexao: "Despojado de tudo, permanece rico de amor. O essencial, ninguém pode tirar." },
  { nome: "Jesus é pregado na Cruz",
    cena: "Cravam na madeira as mãos que curaram e abençoaram.",
    reflexao: "Presas, e mesmo assim abertas — para acolher o mundo inteiro." },
  { nome: "Jesus morre na Cruz",
    cena: "“Pai, em tuas mãos entrego o meu espírito.” E tudo se consuma.",
    reflexao: "Silêncio. Aqui o amor chegou ao extremo. Vale ficar um instante calado diante da Cruz." },
  { nome: "Jesus é descido da Cruz e entregue à sua Mãe",
    cena: "O corpo de Jesus repousa nos braços de Maria.",
    reflexao: "A Mãe recebe o Filho como o recebeu em Belém. A dor não teve a última palavra: ela guardou a esperança." },
  { nome: "Jesus é sepultado",
    cena: "Colocam Jesus no sepulcro novo, e a pedra é rolada.",
    reflexao: "A semente é lançada à terra. O sábado silencioso prepara a manhã da Ressurreição." },
];

/* --- ícones -------------------------------------------------------- */
const Ico = {
  bell: (p) => (<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M18 10a6 6 0 0 0-12 0c0 5-2 6-2 6h16s-2-1-2-6"/><path d="M10.3 20a2 2 0 0 0 3.4 0"/></svg>),
  beads: (p) => (<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M12 3v3"/><path d="M12 21a4 4 0 0 0 4-4c0-2-1.6-3-4-5s-4-3-4-5"/><path d="M12 21a4 4 0 0 1-4-4c0-2 1.6-3 4-5s4-3 4-5"/><circle cx="12" cy="4" r="1.4"/><circle cx="7.5" cy="8.5" r="1.1"/><circle cx="16.5" cy="8.5" r="1.1"/><circle cx="9" cy="13" r="1.1"/><circle cx="15" cy="13" r="1.1"/></svg>),
  book: (p) => (<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M12 6.5C10.5 5 8 4.5 4 5v13c4-.5 6.5 0 8 1.5 1.5-1.5 4-2 8-1.5V5c-4-.5-6.5 0-8 1.5Z"/><path d="M12 6.5V20"/></svg>),
  sun: (p) => (<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>),
  back: (p) => (<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M15 18 9 12l6-6"/></svg>),
  chev: (p) => (<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="m9 6 6 6-6 6"/></svg>),
  cross: (p) => (<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M12 3v18M8 8h8"/></svg>),
};

/* --- tela sempre acesa durante a oração (Wake Lock) ----------------- */
function useWakeLock(active) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let lock = null, alive = true;
    const acquire = () => navigator.wakeLock.request("screen")
      .then((l) => { if (alive) lock = l; else l.release().catch(() => {}); })
      .catch(() => {});
    acquire();
    const onVis = () => { if (document.visibilityState === "visible") acquire(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { alive = false; document.removeEventListener("visibilitychange", onVis); if (lock) lock.release().catch(() => {}); };
  }, [active]);
}

/* --- retomar o terço de onde parou (salvo no aparelho) -------------- */
const TERCO_KEY = "angelus.terco";
function loadTercoSess() {
  try {
    const s = JSON.parse(localStorage.getItem(TERCO_KEY));
    if (s && Array.isArray(s.setsKeys) && s.setsKeys.every((k) => MIST[k]) && s.pos > 0) return s;
  } catch (e) {}
  return null;
}

/* ================================================================== */
function AngelusApp() {
  const [now, setNow] = useState(new Date());
  const [screen, setScreen] = useState("home");
  const [fontScale, setFontScale] = useState(() => {
    try { const v = parseFloat(localStorage.getItem("angelus.font")); return v >= 1 && v <= 1.5 ? v : 1; } catch (e) { return 1; }
  });
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(id); }, []);
  useEffect(() => { try { localStorage.setItem("angelus.font", String(fontScale)); } catch (e) {} }, [fontScale]);
  const season = useMemo(() => liturgicalSeason(now), [now]);

  return (
    <div style={S.root}>
      <style>{CSS}</style>
      <div style={{ ...S.shell, zoom: fontScale }}>
        {screen === "home" && <Home season={season} now={now} go={setScreen} fontScale={fontScale} setFontScale={setFontScale} />}
        {screen === "angelus" && <OracaoAngelus season={season} now={now} back={() => setScreen("home")} />}
        {screen === "terco" && <Terco season={season} now={now} back={() => setScreen("home")} onLadainha={() => setScreen("ladainha")} />}
        {screen === "ladainha" && <Ladainha season={season} back={() => setScreen("home")} />}
        {screen === "viasacra" && <ViaSacra season={season} back={() => setScreen("home")} />}
        {screen === "jornalzinho" && <Jornalzinho season={season} now={now} back={() => setScreen("home")} />}
        {screen === "texto" && <TextoDoDia season={season} now={now} back={() => setScreen("home")} />}
      </div>
    </div>
  );
}

/* --- HOME ---------------------------------------------------------- */
function Home({ season, now, go, fontScale, setFontScale }) {
  const fullDate = `${WD[now.getDay()]}, ${now.getDate()} de ${MOL[now.getMonth()]}`;
  const setHoje = MIST[SET_DO_DIA[now.getDay()]];
  const pascoa = season.label === "Páscoa";
  const [visitas, setVisitas] = useState(null);
  useEffect(() => {
    let alive = true;
    fetch("https://angelus-app.goatcounter.com/counter/TOTAL.json")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (alive && d && d.count) setVisitas(String(d.count).trim()); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  const items = [
    { id: "angelus", icon: Ico.bell, title: "Oração do Angelus", sub: pascoa ? "No Tempo Pascal: Regina Caeli" : "Manhã, meio-dia e fim de tarde" },
    { id: "terco", icon: Ico.beads, title: "Terço & Rosário", sub: `Hoje: ${setHoje.nome.replace("Mistérios ", "")}` },
    { id: "viasacra", icon: Ico.cross, title: "Via-Sacra", sub: "As 14 estações do caminho da Cruz" },
    { id: "jornalzinho", icon: Ico.book, title: "Jornalzinho", sub: "A liturgia de hoje, passo a passo" },
    { id: "texto", icon: Ico.sun, title: "Texto do dia", sub: "O Evangelho de hoje e uma reflexão" },
  ];
  return (
    <>
      <header style={{ textAlign: "center", marginBottom: 26 }}>
        <div style={S.wordmark}>ANGELUS</div>
        <div style={{ ...S.pill, background: season.soft, color: season.color }}><span style={{ ...S.dot, background: season.color }} /> {season.label}</div>
        <div style={S.date}>{fullDate}</div>
      </header>
      <nav>
        {items.map((it, i) => (
          <button key={it.id} onClick={() => go(it.id)} style={{ ...S.menuCard, ...(i === 0 ? { borderLeft: `5px solid ${season.color}` } : {}) }}>
            <span style={{ ...S.menuIcon, background: season.soft, color: season.color }}>{it.icon()}</span>
            <span style={{ flex: 1, textAlign: "left" }}>
              <span style={S.menuTitle}>{it.title}</span>
              <span style={S.menuSub}>{it.sub}</span>
            </span>
            <span style={{ color: "#C4BAA3" }}>{Ico.chev()}</span>
          </button>
        ))}
      </nav>
      <div style={S.fontRow}>
        <span style={S.fontLabel}>Tamanho da letra</span>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button aria-label="Diminuir letra" onClick={() => setFontScale(Math.max(1, +(fontScale - 0.125).toFixed(3)))}
            style={{ ...S.fontBtn, opacity: fontScale <= 1 ? 0.4 : 1 }}>A−</button>
          <button aria-label="Aumentar letra" onClick={() => setFontScale(Math.min(1.5, +(fontScale + 0.125).toFixed(3)))}
            style={{ ...S.fontBtn, opacity: fontScale >= 1.5 ? 0.4 : 1 }}>A+</button>
        </div>
      </div>
      <footer style={S.footer}>
        “Reza e trabalha.” · Um companheiro de oração para cada dia.
        {visitas && <span style={{ display: "block", marginTop: 4 }}>{visitas} visitas</span>}
      </footer>
    </>
  );
}

/* ================================================================== *
 *  TERÇO / ROSÁRIO — trilha de contas
 * ================================================================== */
function construirPassos(setsKeys) {
  const p = [];
  p.push({ tipo: "sinal", fase: "abertura" });
  p.push({ tipo: "creio", fase: "abertura" });
  p.push({ tipo: "paense", fase: "abertura" }); // Pai-Nosso de abertura
  for (let i = 0; i < 3; i++) p.push({ tipo: "ave", n: i + 1, total: 3, fase: "abertura" });
  p.push({ tipo: "gloria", fase: "abertura" });
  setsKeys.forEach((sk, si) => {
    MIST[sk].lista.forEach((m, mi) => {
      p.push({ tipo: "anuncio", sk, si, mi, ordinal: mi + 1 });
      p.push({ tipo: "paense", sk, si, mi });
      for (let a = 0; a < 10; a++) p.push({ tipo: "ave", n: a + 1, total: 10, sk, si, mi });
      p.push({ tipo: "gloria", sk, si, mi });
      p.push({ tipo: "fatima", sk, si, mi });
    });
  });
  p.push({ tipo: "salve", fase: "encerramento" });
  p.push({ tipo: "final", fase: "encerramento" });
  p.push({ tipo: "fim" });
  return p;
}

function Terco({ season, now, back, onLadainha }) {
  const setHojeKey = SET_DO_DIA[now.getDay()];
  const [sess, setSess] = useState(null);          // { modo, setsKeys } | null
  const [pos, setPos] = useState(0);
  const [med, setMed] = useState(false);
  const [saved, setSaved] = useState(loadTercoSess);
  const cardRef = useRef(null);

  const passos = useMemo(() => (sess ? construirPassos(sess.setsKeys) : []), [sess]);
  const passo = passos[pos];

  // tela acesa enquanto reza
  useWakeLock(!!sess && passo && passo.tipo !== "fim");

  // salva a posição no aparelho (retomar depois); limpa ao concluir
  useEffect(() => {
    if (!sess) return;
    try {
      if (passo && passo.tipo === "fim") { localStorage.removeItem(TERCO_KEY); setSaved(null); }
      else localStorage.setItem(TERCO_KEY, JSON.stringify({ modo: sess.modo, setsKeys: sess.setsKeys, pos, med, ts: Date.now() }));
    } catch (e) {}
  }, [sess, pos, med, passo]);

  useEffect(() => { window.scrollTo(0, 0); if (cardRef.current) cardRef.current.scrollTop = 0; }, [pos]);

  const start = (modo) => {
    try { localStorage.removeItem(TERCO_KEY); } catch (e) {}
    setSaved(null); setMed(false);
    setSess({ modo, setsKeys: modo === "rosario" ? ORDEM_ROSARIO.slice() : [setHojeKey] });
    setPos(0);
  };
  const resume = () => {
    setSess({ modo: saved.modo, setsKeys: saved.setsKeys });
    setPos(saved.pos); setMed(!!saved.med);
  };

  if (!sess) {
    const setH = MIST[setHojeKey];
    // descreve a sessão salva, se houver
    let savedDesc = null;
    if (saved) {
      const sp = construirPassos(saved.setsKeys)[saved.pos];
      const setSalvo = MIST[saved.setsKeys[sp && sp.si != null ? sp.si : 0]];
      const totalM = saved.setsKeys.length * 5;
      const mAtual = sp && sp.si != null && sp.mi != null ? sp.si * 5 + sp.mi + 1 : null;
      savedDesc = {
        titulo: saved.modo === "rosario" ? "Rosário" : `Terço · ${setSalvo.nome.replace("Mistérios ", "")}`,
        onde: mAtual ? `Mistério ${mAtual} de ${totalM}` : "no início",
        cor: setSalvo.color,
      };
    }
    return (
      <>
        <TopBar title="Terço & Rosário" back={back} season={season} />
        {savedDesc && (
          <button onClick={resume} style={{ ...S.modeCard, borderLeft: `5px solid ${savedDesc.cor}`, background: "#FBF8F1" }}>
            <span style={{ ...S.eyebrow, color: savedDesc.cor }}>Continuar de onde parou</span>
            <span style={{ ...S.menuTitle, marginTop: 4 }}>{savedDesc.titulo}</span>
            <span style={S.menuSub}>{savedDesc.onde} · toque para retomar</span>
          </button>
        )}
        <div style={{ ...S.tercoIntro, borderColor: setH.color, marginTop: savedDesc ? 10 : 0 }}>
          <div style={{ ...S.eyebrow, color: setH.color }}>Mistérios de hoje ({WD[now.getDay()].toLowerCase()})</div>
          <div style={{ ...S.tercoIntroTitle, color: setH.color }}>{setH.nome}</div>
          <div style={S.tercoIntroSub}>Rezados às {setH.dias}.</div>
        </div>
        <button onClick={() => start("terco")} style={{ ...S.modeCard, borderLeft: `5px solid ${setH.color}` }}>
          <span style={{ ...S.menuTitle, color: setH.color }}>Rezar o Terço de hoje</span>
          <span style={S.menuSub}>As 5 dezenas dos {setH.nome.replace("Mistérios ", "")}.</span>
        </button>
        <button onClick={() => start("rosario")} style={S.modeCard}>
          <span style={S.menuTitle}>Rezar o Rosário completo</span>
          <span style={S.menuSub}>Os quatro conjuntos de mistérios · 20 dezenas.</span>
        </button>
        <label style={S.medRow}>
          <span style={S.medRowText}>Meditar cada mistério</span>
          <button onClick={() => setMed(!med)} style={{ ...S.switch, background: med ? setH.color : "#D8CFBB" }} aria-pressed={med}>
            <span style={{ ...S.knob, transform: med ? "translateX(20px)" : "translateX(0)" }} />
          </button>
        </label>
        <footer style={S.footer}>A meditação pode ser ligada ou desligada também durante a reza.{"\n"}A tela permanece acesa enquanto você reza.</footer>
      </>
    );
  }

  if (passo.tipo === "fim") {
    return (
      <>
        <TopBar title="Terço concluído" back={back} season={season} />
        <div style={{ ...S.doneCard, borderColor: season.color }}>
          <div style={{ ...S.cross, color: season.color }}>{Ico.cross({ width: 30, height: 30 })}</div>
          <div style={S.doneTitle}>Terço concluído</div>
          <div style={S.doneText}>Que a Virgem Maria interceda por você e por quem você levou na oração.</div>
        </div>
        <button onClick={onLadainha} style={{ ...S.route, background: season.color, display: "block", textAlign: "center", marginTop: 6 }}>Rezar a Ladainha de Nossa Senhora</button>
        <button onClick={() => { setSess(null); setPos(0); }} style={{ ...S.modeCard, textAlign: "center", marginTop: 12 }}><span style={S.menuTitle}>Rezar novamente</span></button>
        <button onClick={back} style={{ ...S.modeCard, textAlign: "center" }}><span style={S.menuTitle}>Voltar ao início</span></button>
      </>
    );
  }

  // conteúdo do passo atual
  const sk = passo.sk || sess.setsKeys[0];
  const set = MIST[sk];
  const cor = passo.fase ? season : { color: set.color, soft: set.soft };
  const mist = passo.tipo === "anuncio" || passo.mi != null ? set.lista[passo.mi] : null;

  let titulo = "", texto = "", legenda = "";
  if (passo.tipo === "sinal") { titulo = "Sinal da Cruz"; texto = OR.sinal; legenda = "Abertura"; }
  else if (passo.tipo === "creio") { titulo = "Creio"; texto = OR.creio; legenda = "Abertura"; }
  else if (passo.tipo === "paense") { titulo = "Pai-Nosso"; texto = OR.paiNosso; legenda = passo.fase ? "Abertura" : `${set.nome.replace("Mistérios ", "")} · ${passo.ordinal || passo.mi + 1}ª dezena`; }
  else if (passo.tipo === "ave") { titulo = "Ave-Maria"; texto = OR.aveMaria; legenda = passo.fase ? `Abertura · ${passo.n} de 3` : `${passo.n} de 10`; }
  else if (passo.tipo === "gloria") { titulo = "Glória ao Pai"; texto = OR.gloria; legenda = passo.fase ? "Abertura" : ""; }
  else if (passo.tipo === "fatima") { titulo = "Ó meu Jesus (Oração de Fátima)"; texto = OR.fatima; legenda = ""; }
  else if (passo.tipo === "salve") { titulo = "Salve-Rainha"; texto = OR.salve; legenda = "Encerramento"; }
  else if (passo.tipo === "final") { titulo = "Oração final"; texto = OR.final; legenda = "Encerramento"; }

  const totalMist = sess.setsKeys.length * 5;
  const mistAtual = passo.si != null && passo.mi != null ? passo.si * 5 + passo.mi + 1 : null;
  const progresso = pos / (passos.length - 1);

  return (
    <>
      <TopBar title={sess.modo === "rosario" ? "Rosário" : "Terço"} back={back} season={cor} />

      {/* barra de progresso + meditação */}
      <div style={S.tercoTop}>
        <div style={{ ...S.progWrap }}>
          <div style={{ ...S.progBar, width: `${Math.round(progresso * 100)}%`, background: cor.color }} />
        </div>
        <button onClick={() => setMed(!med)} style={{ ...S.medToggle, color: med ? cor.color : "#9A917E", borderColor: med ? cor.color : "#D8CFBB" }}>
          {Ico.book({ width: 16, height: 16 })} {med ? "Meditação" : "Meditar"}
        </button>
      </div>
      {mistAtual && (
        <div style={S.mistLabel}>
          <span style={{ color: cor.color, fontWeight: 700 }}>{set.nome.replace("Mistérios ", "")}</span>
          {" · "}Mistério {mistAtual} de {totalMist}
        </div>
      )}

      {/* trilha da dezena */}
      {passo.mi != null && passo.tipo !== "anuncio" && (
        <BeadTrail passo={passo} cor={cor} />
      )}

      {/* cartão de oração / anúncio */}
      <div ref={cardRef} onClick={() => setPos((x) => Math.min(x + 1, passos.length - 1))} style={{ ...S.prayerCard, borderColor: cor.color }}>
        {passo.tipo === "anuncio" ? (
          <>
            <div style={{ ...S.eyebrow, color: cor.color }}>{passo.ordinal}º {set.nome.replace("Mistérios ", "").replace(/s$/, "")} <span style={S.medRef}>· {mist.ref}</span></div>
            <div style={{ ...S.mistName, color: cor.color }}>{mist.nome}</div>
            {med ? (
              <div style={{ marginTop: 12 }}>
                <p style={S.medCena}>{mist.cena}</p>
                <p style={S.medRefl}>{mist.reflexao}</p>
                <div style={{ ...S.fruto, color: cor.color, borderColor: cor.color }}>Fruto: {mist.fruto}</div>
              </div>
            ) : (
              <div style={S.medHint}>Toque em “Meditar” acima para acompanhar com uma reflexão.</div>
            )}
          </>
        ) : (
          <>
            <div style={{ ...S.prayerLegend, color: cor.color }}>{legenda}</div>
            <div style={{ ...S.prayerTitle, color: cor.color }}>{titulo}</div>
            <p style={S.prayerText}>{texto}</p>
          </>
        )}
        <div style={S.tapHint}>toque para continuar {Ico.chev({ width: 14, height: 14, style: { verticalAlign: "middle" } })}</div>
      </div>

      <div style={S.tercoControls}>
        <button onClick={() => setPos((x) => Math.max(x - 1, 0))} disabled={pos === 0} style={{ ...S.ctrlBtn, opacity: pos === 0 ? 0.4 : 1 }}>Voltar</button>
        <button onClick={() => setPos((x) => Math.min(x + 1, passos.length - 1))} style={{ ...S.ctrlBtn, ...S.ctrlBtnMain, background: cor.color }}>Continuar</button>
      </div>
    </>
  );
}

function BeadTrail({ passo, cor }) {
  // índice atual dentro da dezena: paense=0, ave n=n, gloria/fatima=11
  let cur = 0;
  if (passo.tipo === "paense") cur = 0;
  else if (passo.tipo === "ave") cur = passo.n;
  else if (passo.tipo === "gloria" || passo.tipo === "fatima") cur = 11;

  // serpentina horizontal (2 fileiras de 6): baixa, deixa a tela para a oração
  const W = 340, H = 104, mx = 28, y1 = 30, y2 = 74, perRow = 6;
  const gap = (W - 2 * mx) / (perRow - 1);
  const pos = (i) => (i < perRow
    ? { x: mx + i * gap, y: y1 }                   // 0..5  esquerda -> direita
    : { x: W - mx - (i - perRow) * gap, y: y2 });  // 6..11 direita -> esquerda

  const segs = [];
  for (let i = 0; i < 11; i++) { const a = pos(i), b = pos(i + 1); segs.push({ a, b, done: i < cur }); }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={S.trailSvg}>
      {segs.map((s, i) => (
        <line key={"l" + i} x1={s.a.x} y1={s.a.y} x2={s.b.x} y2={s.b.y}
          stroke={s.done ? cor.color : "#E4DCC9"} strokeWidth={s.done ? 4 : 3} strokeLinecap="round" />
      ))}
      {Array.from({ length: 12 }).map((_, i) => {
        const p = pos(i), big = i === 0 || i === 11;
        const state = i < cur ? "done" : i === cur ? "cur" : "todo";
        const r = big ? 9 : 7;
        return (
          <g key={"b" + i}>
            {state === "cur" && <circle cx={p.x} cy={p.y} r={r + 5} fill={cor.soft} />}
            <circle cx={p.x} cy={p.y} r={r}
              fill={state === "done" ? cor.color : state === "cur" ? "#FBF8F1" : "#F0EADC"}
              stroke={state === "todo" ? "#DDD3BE" : cor.color} strokeWidth={2} />
          </g>
        );
      })}
    </svg>
  );
}

/* ================================================================== *
 *  JORNALZINHO — liturgia do dia (via API pública; textos © CNBB)
 * ================================================================== */
function Jornalzinho({ season, now, back }) {
  const [lit, setLit] = useState(null);
  const [state, setState] = useState("loading");
  const dia = dayOnly(now);

  useEffect(() => {
    let alive = true;
    const url = `https://liturgia.up.railway.app/v2/?dia=${dia.getDate()}&mes=${dia.getMonth() + 1}&ano=${dia.getFullYear()}`;
    fetch(url)
      .then((r) => { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
      .then((d) => { if (alive) { setLit(d); setState("ok"); } })
      .catch(() => { if (alive) setState("error"); });
    return () => { alive = false; };
  }, [dia.getTime()]);

  const theme = (lit && corToTheme(lit.cor)) || season;
  const cycle = dia.getDay() === 0 ? `ANO ${sundayCycle(dia)}` : `ANO ${ferialCycle(dia)}`;
  const L = lit?.leituras || {};
  const first = (x) => (Array.isArray(x) ? x[0] : x) || null;
  const dateBR = `${String(dia.getDate()).padStart(2, "0")}/${String(dia.getMonth() + 1).padStart(2, "0")}/${dia.getFullYear()}`;
  const nomeLit = (lit?.liturgia || "").toLowerCase();
  const isDom = nomeLit.includes("domingo");
  const isSolen = nomeLit.includes("solenidade");
  const isFesta = nomeLit.includes("festa");
  const corRoxa = corToTheme(lit?.cor)?.label === "Roxo";
  const temGloria = (isDom && !corRoxa) || isSolen || isFesta; // omitido no Advento/Quaresma
  const temCredo = isDom || isSolen;

  return (
    <>
      <TopBar title="Jornalzinho" back={back} season={theme} />
      <div style={{ ...S.mast, borderColor: theme.color }}>
        <div style={S.mastEyebrow}>
          <span>{cycle}</span>
          <span style={{ color: theme.color, fontWeight: 700 }}>{(lit && corToTheme(lit.cor)?.label?.toUpperCase()) || season.label.toUpperCase()}</span>
          <span>{dateBR}</span>
        </div>
        <div style={{ ...S.mastTitle, color: theme.color }}>Liturgia do Dia</div>
        {lit && <div style={S.mastLit}>{lit.liturgia}</div>}
      </div>

      {state === "loading" && <div style={S.empty}>Carregando a liturgia…</div>}
      {state === "error" && (
        <div style={S.noteWarn}>
          Não consegui carregar a liturgia agora (sem rede ou bloqueado neste preview).
          Publicado no GitHub, funciona normalmente — a API libera acesso direto.
        </div>
      )}

      {state === "ok" && lit && (
        <>
          <Movement title="Ritos Iniciais" theme={theme} />
          <Prop n="1" title="Antífona de Entrada" theme={theme} body={lit.antifonas?.entrada} italic />
          <Fixed title="Ato Penitencial" theme={theme}>
            <PA pr="Senhor, tende piedade de nós." as="Senhor, tende piedade de nós." />
            <PA pr="Cristo, tende piedade de nós." as="Cristo, tende piedade de nós." />
            <PA pr="Senhor, tende piedade de nós." as="Senhor, tende piedade de nós." />
            <div style={S.small}>A fórmula pode variar conforme o celebrante.</div>
          </Fixed>
          {temGloria && (
            <Fixed title="Glória" theme={theme}>
              <p style={S.pray}>Glória a Deus nas alturas, e paz na terra aos homens por Ele amados. Senhor Deus, rei dos céus, Deus Pai todo-poderoso: nós vos louvamos, nós vos bendizemos, nós vos adoramos, nós vos glorificamos, nós vos damos graças por vossa imensa glória. Senhor Jesus Cristo, Filho Unigênito, Senhor Deus, Cordeiro de Deus, Filho de Deus Pai. Vós que tirais o pecado do mundo, tende piedade de nós. Vós que tirais o pecado do mundo, acolhei a nossa súplica. Vós que estais à direita do Pai, tende piedade de nós. Só vós sois o Santo, só vós, o Senhor, só vós, o Altíssimo, Jesus Cristo, com o Espírito Santo, na glória de Deus Pai. Amém.</p>
            </Fixed>
          )}
          <Prop n="2" title="Oração do Dia" theme={theme} body={lit.oracoes?.coleta} resp="Amém." />

          <Movement title="Liturgia da Palavra" theme={theme} />
          <Reading n="3" theme={theme} label="1ª Leitura" it={first(L.primeiraLeitura)} resp={["Palavra do Senhor.", "Graças a Deus!"]} />
          <Psalm n="4" theme={theme} it={first(L.salmo)} />
          {first(L.segundaLeitura) && <Reading n="5" theme={theme} label="2ª Leitura" it={first(L.segundaLeitura)} resp={["Palavra do Senhor.", "Graças a Deus!"]} />}
          <Prop n="6" title="Aclamação ao Evangelho" theme={theme} body="Aleluia, aleluia, aleluia." italic />
          <Reading n="7" theme={theme} label="Evangelho" it={first(L.evangelho)} gospel resp={["Palavra da Salvação.", "Glória a vós, Senhor!"]} />
          {temCredo && (
            <Fixed title="Profissão de Fé" theme={theme}>
              <p style={S.pray}>Creio em Deus Pai todo-poderoso, criador do céu e da terra; e em Jesus Cristo, seu único Filho, nosso Senhor; que foi concebido pelo poder do Espírito Santo, nasceu da Virgem Maria; padeceu sob Pôncio Pilatos, foi crucificado, morto e sepultado; desceu à mansão dos mortos, ressuscitou ao terceiro dia; subiu aos céus, está sentado à direita de Deus Pai todo-poderoso, donde há de vir a julgar os vivos e os mortos. Creio no Espírito Santo, na santa Igreja católica, na comunhão dos santos, na remissão dos pecados, na ressurreição da carne, na vida eterna. Amém.</p>
            </Fixed>
          )}

          <Movement title="Liturgia Eucarística" theme={theme} />
          <Prop n="8" title="Sobre as Oferendas" theme={theme} body={lit.oracoes?.oferendas} resp="Amém." />
          <Prop n="9" title="Antífona da Comunhão" theme={theme} body={lit.antifonas?.comunhao} italic />
          <Prop n="10" title="Depois da Comunhão" theme={theme} body={lit.oracoes?.comunhao} resp="Amém." />

          <footer style={S.footer}>
            Textos litúrgicos © CNBB · liturgia via API pública.<br />
            Layout inspirado na ordem da missa (universal).
          </footer>
        </>
      )}
    </>
  );
}
const Movement = ({ title, theme }) => (<div style={{ ...S.movement, background: theme.soft, color: theme.color }}>{title}</div>);
const NumBadge = ({ n, theme }) => (<span style={{ ...S.badge, background: theme.color }}>{n}</span>);
function Prop({ n, title, body, theme, italic, resp }) {
  if (!body) return null;
  return (
    <div style={S.sec}>
      <div style={S.secHead}><NumBadge n={n} theme={theme} /><span style={{ ...S.secTitle, color: theme.color }}>{title}</span></div>
      <p style={{ ...S.pray, ...(italic ? { fontStyle: "italic" } : {}) }}>{body}</p>
      {resp && <div style={S.resp}><b>AS:</b> {resp}</div>}
    </div>
  );
}
function Reading({ n, label, it, resp, gospel, theme }) {
  if (!it) return null;
  return (
    <div style={S.sec}>
      <div style={S.secHead}><NumBadge n={n} theme={theme} /><span style={{ ...S.secTitle, color: theme.color }}>{label} <span style={S.ref}>{it.referencia}</span></span></div>
      {it.titulo && <div style={S.readingTitle}>{it.titulo}.</div>}
      <p style={S.pray}>{it.texto}</p>
      <div style={S.resp}>
        <div><b>{gospel ? "PR" : "—"}:</b> {resp[0]}</div>
        <div><b>AS:</b> {resp[1]}</div>
      </div>
    </div>
  );
}
function Psalm({ n, it, theme }) {
  if (!it) return null;
  const strophes = (it.texto || "").split("\n").filter((s) => s.trim());
  return (
    <div style={S.sec}>
      <div style={S.secHead}><NumBadge n={n} theme={theme} /><span style={{ ...S.secTitle, color: theme.color }}>Salmo Responsorial <span style={S.ref}>{it.referencia}</span></span></div>
      <div style={{ ...S.refrao, borderColor: theme.color }}>{it.refrao}</div>
      {strophes.map((s, i) => <p key={i} style={S.pray}>{s.replace(/^–\s*/, "")}</p>)}
    </div>
  );
}
const PA = ({ pr, as }) => (
  <div style={{ ...S.resp, marginBottom: 8 }}>
    <div><b>PR:</b> {pr}</div>
    <div><b>AS:</b> {as}</div>
  </div>
);
function Fixed({ title, children, theme }) {
  return (
    <details open style={S.details}>
      <summary style={{ ...S.summary, color: theme.color }}>{title} <span style={S.summaryHint}>toque para recolher</span></summary>
      <div style={{ marginTop: 8 }}>{children}</div>
    </details>
  );
}

/* ================================================================== *
 *  TEXTO DO DIA — Evangelho do dia + reflexão (adulto / criança)
 * ================================================================== */
function TextoDoDia({ season, now, back }) {
  const [lit, setLit] = useState(null);
  const [state, setState] = useState("loading");
  const [refl, setRefl] = useState(null);       // base de reflexões
  const [idade, setIdade] = useState("adulto"); // adulto | crianca
  const dia = dayOnly(now);
  const mmdd = `${String(dia.getMonth() + 1).padStart(2, "0")}-${String(dia.getDate()).padStart(2, "0")}`;

  useEffect(() => {
    let alive = true;
    fetch("./reflexoes-ano-a.json").then((r) => r.json()).then((d) => { if (alive) setRefl(d); }).catch(() => {});
    const url = `https://liturgia.up.railway.app/v2/?dia=${dia.getDate()}&mes=${dia.getMonth() + 1}&ano=${dia.getFullYear()}`;
    fetch(url)
      .then((r) => { if (!r.ok) throw new Error("http"); return r.json(); })
      .then((d) => { if (alive) { setLit(d); setState("ok"); } })
      .catch(() => { if (alive) setState("error"); });
    return () => { alive = false; };
  }, [dia.getTime()]);

  const theme = (lit && corToTheme(lit.cor)) || season;
  const ev = (() => { const e = lit?.leituras?.evangelho; return Array.isArray(e) ? e[0] : e; })();

  // acha a reflexão: porData[mm-dd] (se ref bate) senão porEvangelho[ref]
  let entrada = null;
  if (refl && ev) {
    const porData = refl.porData?.[mmdd];
    if (porData && refKey(porData.ref) === refKey(ev.referencia)) entrada = porData;
    else entrada = refl.porEvangelho?.[refKey(ev.referencia)] || null;
  }

  const fullDate = `${WD[dia.getDay()]}, ${dia.getDate()} de ${MOL[dia.getMonth()]}`;

  return (
    <>
      <TopBar title="Texto do dia" back={back} season={theme} />
      <div style={{ ...S.mast, borderColor: theme.color }}>
        <div style={S.mastEyebrow}><span>{fullDate.toUpperCase()}</span></div>
        <div style={{ ...S.mastTitle, color: theme.color }}>Evangelho do dia</div>
        {lit && <div style={S.mastLit}>{lit.liturgia}</div>}
      </div>

      {state === "loading" && <div style={S.empty}>Carregando o Evangelho…</div>}
      {state === "error" && (
        <div style={S.noteWarn}>
          Não consegui carregar o Evangelho agora (sem rede ou bloqueado neste preview).
          Publicado no GitHub, funciona normalmente.
        </div>
      )}

      {state === "ok" && ev && (
        <>
          <div style={S.sec}>
            <div style={S.secHead}><span style={{ ...S.secTitle, color: theme.color }}>Evangelho <span style={S.ref}>{ev.referencia}</span></span></div>
            {ev.titulo && <div style={S.readingTitle}>{ev.titulo}.</div>}
            <p style={S.pray}>{ev.texto}</p>
            <div style={S.resp}><b>PR:</b> Palavra da Salvação. &nbsp; <b>AS:</b> Glória a vós, Senhor!</div>
          </div>

          {/* chave adulto / criança */}
          <div style={S.ageRow}>
            {[["adulto", "Adulto"], ["crianca", "Criança"]].map(([k, label]) => (
              <button key={k} onClick={() => setIdade(k)}
                style={{ ...S.ageBtn, ...(idade === k ? { background: theme.color, color: "#FBF8F1", borderColor: theme.color } : {}) }}>
                {label}
              </button>
            ))}
          </div>

          {entrada ? (
            <div style={{ ...S.reflCard, borderColor: theme.color }}>
              <div style={{ ...S.eyebrow, color: theme.color, marginBottom: 8 }}>Reflexão</div>
              {idade === "adulto" ? (
                <p style={S.reflText}>{entrada.adulto}</p>
              ) : (
                <>
                  <p style={S.reflText}>{entrada.crianca}</p>
                  {entrada.pergunta && <p style={{ ...S.reflText, fontStyle: "italic", color: theme.color, marginTop: 8 }}>{entrada.pergunta}</p>}
                </>
              )}
            </div>
          ) : (
            <div style={S.noteWarn}>A reflexão deste dia ainda está sendo preparada. O Evangelho acima é o texto de hoje.</div>
          )}

          <button onClick={() => {
            const refl = entrada ? (idade === "crianca" ? entrada.crianca : entrada.adulto) : "";
            const partes = [`Evangelho do dia — ${ev.referencia}`];
            if (lit?.liturgia) partes.push(lit.liturgia);
            if (refl) partes.push("", refl);
            partes.push("", `Reze com o Angelus: ${APP_URL}`);
            const t = partes.join("\n");
            if (navigator.share) navigator.share({ text: t }).catch(() => {});
            else window.open("https://wa.me/?text=" + encodeURIComponent(t), "_blank");
          }} style={{ ...S.shareBtn, background: theme.color }}>
            Compartilhar o texto do dia
          </button>

          <footer style={S.footer}>Evangelho © CNBB (liturgia do dia) · reflexões próprias.</footer>
        </>
      )}
    </>
  );
}

/* ================================================================== *
 *  ORAÇÃO DO ANGELUS (Regina Caeli no Tempo Pascal)
 * ================================================================== */
function OracaoAngelus({ season, now, back }) {
  const pascoa = season.label === "Páscoa";
  const [qual, setQual] = useState(pascoa ? "regina" : "angelus");
  const P = qual === "regina" ? REGINA_OR : ANGELUS_OR;
  return (
    <>
      <TopBar title="Oração do Angelus" back={back} season={season} />
      <div style={{ ...S.mast, borderColor: season.color }}>
        <div style={S.mastEyebrow}><span>MANHÃ · MEIO-DIA · FIM DE TARDE</span></div>
        <div style={{ ...S.mastTitle, color: season.color }}>{P.nome}</div>
        {pascoa && <div style={S.mastLit}>No Tempo Pascal reza-se o Regina Caeli em lugar do Angelus.</div>}
      </div>
      <div style={{ ...S.reflCard, borderColor: season.color }}>
        {P.passos.map((p, i) => (
          <div key={i} style={{ marginBottom: 14 }}>
            <p style={S.vrLine}><b style={{ color: season.color }}>V.</b> {p.v}</p>
            <p style={S.vrLine}><b style={{ color: season.color }}>R.</b> {p.r}</p>
            {p.ave && <p style={{ ...S.vrAve, color: season.color }}>Ave-Maria…</p>}
          </div>
        ))}
        <p style={S.vrLine}><b style={{ color: season.color }}>Oremos.</b> {P.oremos}</p>
      </div>
      <details style={{ ...S.details, marginTop: 14 }}>
        <summary style={{ ...S.summary, color: season.color }}>Ave-Maria <span style={S.summaryHint}>texto completo</span></summary>
        <p style={{ ...S.pray, marginTop: 8 }}>{OR.aveMaria}</p>
      </details>
      {pascoa && (
        <button onClick={() => setQual(qual === "regina" ? "angelus" : "regina")} style={S.linkBtn}>
          Ver {qual === "regina" ? "o Angelus" : "o Regina Caeli"}
        </button>
      )}
      <footer style={S.footer}>Tradicionalmente rezado às 6h, ao meio-dia e às 18h, ao toque do sino.</footer>
    </>
  );
}

/* ================================================================== *
 *  LADAINHA DE NOSSA SENHORA
 * ================================================================== */
function Ladainha({ season, back }) {
  const cor = { color: "#B0883A", soft: "#F4ECD8" };
  useWakeLock(true);
  return (
    <>
      <TopBar title="Ladainha de Nossa Senhora" back={back} season={cor} />
      <div style={{ ...S.mast, borderColor: cor.color }}>
        <div style={S.mastEyebrow}><span>LADAINHA LAURETANA</span></div>
        <div style={{ ...S.mastTitle, color: cor.color }}>Ladainha de Nossa Senhora</div>
        <div style={S.mastLit}>A cada invocação, responde-se: “{LADAINHA.resposta}”</div>
      </div>

      {LADAINHA.abertura.map(([v, r], i) => (
        <p key={"a" + i} style={S.litLine}><span>{v}</span> <i style={{ color: "#8A8272" }}>{r}</i></p>
      ))}

      <div style={{ ...S.movement, background: cor.soft, color: cor.color, marginTop: 16 }}>Invocações</div>
      {LADAINHA.invocacoes.map((inv, i) => (
        <p key={"i" + i} style={S.litLine}><span>{inv},</span> <i style={{ color: cor.color }}>{LADAINHA.resposta}</i></p>
      ))}

      <div style={{ ...S.movement, background: cor.soft, color: cor.color, marginTop: 16 }}>Cordeiro de Deus</div>
      {LADAINHA.cordeiro.map(([v, r], i) => (
        <p key={"c" + i} style={S.litLine}><span>{v}</span> <i style={{ color: "#8A8272" }}>{r}</i></p>
      ))}

      <div style={{ ...S.reflCard, borderColor: cor.color, marginTop: 16 }}>
        <p style={S.vrLine}><b style={{ color: cor.color }}>V.</b> {LADAINHA.vr.v}</p>
        <p style={S.vrLine}><b style={{ color: cor.color }}>R.</b> {LADAINHA.vr.r}</p>
        <p style={{ ...S.vrLine, marginTop: 10 }}><b style={{ color: cor.color }}>Oremos.</b> {LADAINHA.oremos}</p>
      </div>
      <button onClick={back} style={{ ...S.modeCard, textAlign: "center", marginTop: 14 }}><span style={S.menuTitle}>Concluir</span></button>
    </>
  );
}

/* ================================================================== *
 *  VIA-SACRA — 14 estações
 * ================================================================== */
function TrailDots({ total, cur, cor }) {
  const perRow = Math.ceil(total / 2);
  const W = 340, H = 104, mx = 24, y1 = 30, y2 = 74;
  const gap = (W - 2 * mx) / (perRow - 1);
  const pos = (i) => (i < perRow
    ? { x: mx + i * gap, y: y1 }
    : { x: W - mx - (i - perRow) * gap, y: y2 });
  const segs = [];
  for (let i = 0; i < total - 1; i++) { segs.push({ a: pos(i), b: pos(i + 1), done: i < cur }); }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={S.trailSvg}>
      {segs.map((s, i) => (
        <line key={"l" + i} x1={s.a.x} y1={s.a.y} x2={s.b.x} y2={s.b.y}
          stroke={s.done ? cor.color : "#E4DCC9"} strokeWidth={s.done ? 4 : 3} strokeLinecap="round" />
      ))}
      {Array.from({ length: total }).map((_, i) => {
        const p = pos(i);
        const state = i < cur ? "done" : i === cur ? "cur" : "todo";
        const r = 7;
        return (
          <g key={"b" + i}>
            {state === "cur" && <circle cx={p.x} cy={p.y} r={r + 5} fill={cor.soft} />}
            <circle cx={p.x} cy={p.y} r={r}
              fill={state === "done" ? cor.color : state === "cur" ? "#FBF8F1" : "#F0EADC"}
              stroke={state === "todo" ? "#DDD3BE" : cor.color} strokeWidth={2} />
          </g>
        );
      })}
    </svg>
  );
}

function ViaSacra({ season, back }) {
  const cor = VS_COR;
  const [pos, setPos] = useState(0); // 0 abertura · 1..14 estações · 15 encerramento · 16 fim
  const last = VIASACRA.length + 2;  // 16
  useWakeLock(pos > 0 && pos < last);
  useEffect(() => { window.scrollTo(0, 0); }, [pos]);
  const next = () => setPos((x) => Math.min(x + 1, last));
  const prev = () => setPos((x) => Math.max(x - 1, 0));

  if (pos === last) {
    return (
      <>
        <TopBar title="Via-Sacra concluída" back={back} season={cor} />
        <div style={{ ...S.doneCard, borderColor: cor.color }}>
          <div style={{ ...S.cross, color: cor.color }}>{Ico.cross({ width: 30, height: 30 })}</div>
          <div style={S.doneTitle}>Via-Sacra concluída</div>
          <div style={S.doneText}>Que o caminho da Cruz nos ensine a amar como Jesus amou.</div>
        </div>
        <button onClick={() => setPos(0)} style={{ ...S.modeCard, textAlign: "center", marginTop: 12 }}><span style={S.menuTitle}>Rezar novamente</span></button>
        <button onClick={back} style={{ ...S.modeCard, textAlign: "center" }}><span style={S.menuTitle}>Voltar ao início</span></button>
      </>
    );
  }

  const est = pos >= 1 && pos <= VIASACRA.length ? VIASACRA[pos - 1] : null;
  return (
    <>
      <TopBar title="Via-Sacra" back={back} season={cor} />
      {est && (
        <>
          <div style={S.mistLabel}>
            <span style={{ color: cor.color, fontWeight: 700 }}>Estação {pos}</span> de {VIASACRA.length}
          </div>
          <TrailDots total={VIASACRA.length} cur={pos - 1} cor={cor} />
        </>
      )}
      <div onClick={next} style={{ ...S.prayerCard, borderColor: cor.color }}>
        {pos === 0 && (
          <>
            <div style={{ ...S.prayerLegend, color: cor.color }}>Abertura</div>
            <div style={{ ...S.prayerTitle, color: cor.color }}>Sinal da Cruz</div>
            <p style={S.prayerText}>{OR.sinal}</p>
            <p style={{ ...S.medRefl, marginTop: 12 }}>{VS_ABERTURA}</p>
          </>
        )}
        {est && (
          <>
            <div style={{ ...S.eyebrow, color: cor.color }}>{pos}ª estação</div>
            <div style={{ ...S.mistName, color: cor.color }}>{est.nome}</div>
            <div style={{ marginTop: 10 }}>
              <p style={S.vrLine}><b style={{ color: cor.color }}>V.</b> {VS_VERS.v}</p>
              <p style={S.vrLine}><b style={{ color: cor.color }}>R.</b> {VS_VERS.r}</p>
            </div>
            <div style={{ marginTop: 12 }}>
              <p style={S.medCena}>{est.cena}</p>
              <p style={S.medRefl}>{est.reflexao}</p>
              <div style={{ ...S.fruto, color: cor.color, borderColor: cor.color }}>Pai-Nosso · Ave-Maria · Glória</div>
            </div>
          </>
        )}
        {pos === VIASACRA.length + 1 && (
          <>
            <div style={{ ...S.prayerLegend, color: cor.color }}>Encerramento</div>
            <div style={{ ...S.prayerTitle, color: cor.color }}>Oração final</div>
            <p style={S.prayerText}>{VS_FINAL}</p>
            <p style={{ ...S.medHint }}>Pelas intenções do Santo Padre: Pai-Nosso, Ave-Maria e Glória.</p>
          </>
        )}
        <div style={S.tapHint}>toque para continuar {Ico.chev({ width: 14, height: 14, style: { verticalAlign: "middle" } })}</div>
      </div>
      <div style={S.tercoControls}>
        <button onClick={prev} disabled={pos === 0} style={{ ...S.ctrlBtn, opacity: pos === 0 ? 0.4 : 1 }}>Voltar</button>
        <button onClick={next} style={{ ...S.ctrlBtn, ...S.ctrlBtnMain, background: cor.color }}>Continuar</button>
      </div>
    </>
  );
}

/* --- TOPBAR -------------------------------------------------------- */
function TopBar({ title, back, season }) {
  return (
    <div style={S.topbar}>
      <button onClick={back} aria-label="Voltar" style={{ ...S.backBtn, color: season.color }}>{Ico.back()}</button>
      <div style={S.topTitle}>{title}</div>
      <div style={{ width: 20 }} />
    </div>
  );
}

/* --- CSS / TOKENS -------------------------------------------------- */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Marcellus&family=Spectral:ital,wght@0,300;0,400;0,500;0,600;1,400&display=swap');
* { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
button { font-family: inherit; cursor: pointer; border: none; background: none; }
a { text-decoration: none; }
details > summary { list-style: none; cursor: pointer; }
details > summary::-webkit-details-marker { display: none; }
`;
const serif = "'Spectral', Georgia, serif";
const display = "'Marcellus', 'Spectral', Georgia, serif";
const INK = "#2B2723", PARCH = "#F4EFE3", CARD = "#FBF8F1", LINE = "#E4DCC9";

const S = {
  root: { minHeight: "100%", background: PARCH, color: INK, fontFamily: serif, display: "flex", justifyContent: "center", WebkitFontSmoothing: "antialiased" },
  shell: { width: "100%", maxWidth: 440, padding: "24px 18px 42px", position: "relative" },
  wordmark: { fontFamily: display, fontSize: 34, letterSpacing: "0.34em", paddingLeft: "0.34em", color: INK },
  pill: { display: "inline-flex", alignItems: "center", gap: 7, fontSize: 13, letterSpacing: "0.04em", padding: "4px 12px", borderRadius: 999, marginTop: 14, fontWeight: 500 },
  dot: { width: 7, height: 7, borderRadius: 999, display: "inline-block" },
  date: { fontSize: 15, color: "#8A8272", marginTop: 9, fontStyle: "italic" },

  menuCard: { width: "100%", display: "flex", alignItems: "center", gap: 14, background: CARD, border: "1px solid " + LINE, borderRadius: 14, padding: "16px 15px", marginBottom: 11 },
  menuIcon: { width: 44, height: 44, borderRadius: 11, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  menuTitle: { display: "block", fontFamily: display, fontSize: 21, lineHeight: 1.15 },
  menuSub: { display: "block", fontSize: 14.5, color: "#8A8272", marginTop: 3 },

  topbar: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 },
  backBtn: { display: "flex", alignItems: "center", padding: 4 },
  topTitle: { fontFamily: display, fontSize: 22, letterSpacing: "0.02em" },
  eyebrow: { fontSize: 13, letterSpacing: "0.13em", textTransform: "uppercase", fontWeight: 600 },
  route: { color: "#FBF8F1", fontSize: 17, fontWeight: 600, padding: "12px 18px", borderRadius: 11, letterSpacing: "0.02em", width: "100%" },
  empty: { textAlign: "center", color: "#8A8272", fontStyle: "italic", padding: "26px 10px", fontSize: 16 },
  footer: { textAlign: "center", fontSize: 14, color: "#9A917E", marginTop: 18, lineHeight: 1.7, fontStyle: "italic" },
  noteWarn: { background: "#F6EEDD", border: "1px solid #E4D5B0", borderRadius: 12, padding: "13px 15px", fontSize: 15, color: "#7A6A45", lineHeight: 1.5, marginTop: 4 },

  /* terço */
  tercoIntro: { borderLeft: "5px solid", paddingLeft: 14, marginBottom: 20 },
  tercoIntroTitle: { fontFamily: display, fontSize: 28, lineHeight: 1.1, marginTop: 5 },
  tercoIntroSub: { fontSize: 15, color: "#8A8272", marginTop: 3, fontStyle: "italic" },
  modeCard: { width: "100%", display: "block", textAlign: "left", background: CARD, border: "1px solid " + LINE, borderRadius: 14, padding: "16px 16px", marginBottom: 11 },
  medRow: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "6px 4px", marginTop: 6 },
  medRowText: { fontSize: 17 },
  switch: { width: 46, height: 26, borderRadius: 999, padding: 3, display: "inline-flex", alignItems: "center", transition: "background .2s" },
  knob: { width: 20, height: 20, borderRadius: 999, background: "#FBF8F1", display: "block", transition: "transform .2s", boxShadow: "0 1px 3px rgba(0,0,0,.25)" },

  tercoTop: { display: "flex", alignItems: "center", gap: 12, marginBottom: 10 },
  progWrap: { flex: 1, height: 6, borderRadius: 99, background: "#E7DFCD", overflow: "hidden" },
  progBar: { height: "100%", borderRadius: 99, transition: "width .25s" },
  medToggle: { display: "inline-flex", alignItems: "center", gap: 6, fontSize: 14, padding: "6px 12px", borderRadius: 999, border: "1.5px solid", fontWeight: 600 },
  mistLabel: { fontSize: 15, color: "#6E6656", marginBottom: 6 },
  trailSvg: { width: "100%", height: "auto", display: "block", margin: "2px 0 10px" },

  prayerCard: { background: CARD, border: "1px solid " + LINE, borderLeft: "5px solid", borderRadius: 16, padding: "18px 18px", cursor: "pointer" },
  prayerLegend: { fontSize: 13, letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: 600, marginBottom: 4 },
  prayerTitle: { fontFamily: display, fontSize: 27, lineHeight: 1.1, marginBottom: 12 },
  prayerText: { fontSize: 21, lineHeight: 1.62, color: "#3A342D", margin: 0 },
  mistName: { fontFamily: display, fontSize: 26, lineHeight: 1.12, marginTop: 6 },
  medRef: { fontFamily: serif, fontSize: 15, fontStyle: "italic", color: "#9A917E", fontWeight: 400, letterSpacing: 0, textTransform: "none" },
  medCena: { fontSize: 19, lineHeight: 1.6, color: "#3A342D", margin: "0 0 10px" },
  medRefl: { fontSize: 19, lineHeight: 1.6, color: "#3A342D", margin: "0 0 12px" },
  fruto: { display: "inline-block", fontSize: 15, fontWeight: 600, border: "1.5px solid", borderRadius: 999, padding: "3px 12px" },
  medHint: { fontSize: 15, color: "#9A917E", fontStyle: "italic", marginTop: 12 },
  tapHint: { fontSize: 13, color: "#B4AA95", fontStyle: "italic", marginTop: 14, textAlign: "right" },
  tercoControls: { display: "flex", gap: 10, marginTop: 14 },
  ctrlBtn: { flex: 1, padding: "13px 0", borderRadius: 12, fontSize: 17, fontWeight: 600, background: CARD, border: "1px solid " + LINE, color: INK },
  ctrlBtnMain: { flex: 2, color: "#FBF8F1", border: "none" },

  doneCard: { background: CARD, border: "1px solid " + LINE, borderLeft: "5px solid", borderRadius: 16, padding: "26px 20px", textAlign: "center", marginBottom: 6 },
  cross: { display: "flex", justifyContent: "center", marginBottom: 10 },
  doneTitle: { fontFamily: display, fontSize: 26 },
  doneText: { fontSize: 17, color: "#6E6656", marginTop: 8, lineHeight: 1.55 },

  /* jornalzinho / texto */
  mast: { borderLeft: "5px solid", paddingLeft: 14, marginBottom: 18 },
  mastEyebrow: { display: "flex", gap: 10, flexWrap: "wrap", fontSize: 12.5, letterSpacing: "0.1em", color: "#9A917E", textTransform: "uppercase" },
  mastTitle: { fontFamily: display, fontSize: 30, lineHeight: 1.05, marginTop: 5 },
  mastLit: { fontSize: 18, color: INK, marginTop: 3, fontStyle: "italic" },
  movement: { fontFamily: display, fontSize: 16, letterSpacing: "0.14em", textTransform: "uppercase", padding: "7px 12px", borderRadius: 8, marginTop: 22, marginBottom: 14, fontWeight: 500 },
  sec: { marginBottom: 18 },
  secHead: { display: "flex", alignItems: "center", gap: 8, marginBottom: 7 },
  badge: { display: "inline-flex", alignItems: "center", justifyContent: "center", width: 20, height: 20, borderRadius: 5, color: "#FBF8F1", fontSize: 14, fontWeight: 700, flexShrink: 0, fontFamily: serif },
  secTitle: { fontFamily: display, fontSize: 21, letterSpacing: "0.01em" },
  ref: { fontFamily: serif, fontSize: 15.5, color: "#9A917E", fontStyle: "italic", letterSpacing: 0 },
  readingTitle: { fontSize: 17, fontStyle: "italic", color: "#6E6656", marginBottom: 6 },
  pray: { fontSize: 19, lineHeight: 1.6, margin: "0 0 7px", color: "#3A342D" },
  resp: { fontSize: 16, color: "#6E6656", marginTop: 4 },
  refrao: { borderLeft: "3px solid", paddingLeft: 11, fontStyle: "italic", fontSize: 19, margin: "0 0 10px", color: INK, fontWeight: 500 },
  details: { background: CARD, border: "1px solid " + LINE, borderRadius: 10, padding: "11px 13px", marginBottom: 18 },
  summary: { fontFamily: display, fontSize: 18, display: "flex", justifyContent: "space-between", alignItems: "center" },
  summaryHint: { fontFamily: serif, fontSize: 13, color: "#B4AA95", fontStyle: "italic", letterSpacing: 0, fontWeight: 400 },
  small: { fontSize: 14, color: "#9A917E", fontStyle: "italic", marginTop: 6 },

  ageRow: { display: "flex", gap: 8, marginBottom: 12 },
  ageBtn: { flex: 1, padding: "9px 0", borderRadius: 999, fontSize: 16, fontWeight: 600, background: CARD, border: "1.5px solid " + LINE, color: "#6E6656" },
  reflCard: { background: CARD, border: "1px solid " + LINE, borderLeft: "5px solid", borderRadius: 14, padding: "16px 16px" },
  reflText: { fontSize: 19, lineHeight: 1.6, color: "#3A342D", margin: 0 },

  /* oração do angelus / ladainha / via-sacra / extras */
  vrLine: { fontSize: 19, lineHeight: 1.55, color: "#3A342D", margin: "0 0 4px" },
  vrAve: { fontSize: 17, fontStyle: "italic", margin: "6px 0 0", fontWeight: 500 },
  litLine: { fontSize: 18, lineHeight: 1.55, color: "#3A342D", margin: "0 0 7px" },
  linkBtn: { display: "block", width: "100%", textAlign: "center", marginTop: 12, padding: "11px 0", borderRadius: 11, fontSize: 16, fontWeight: 600, background: CARD, border: "1px solid " + LINE, color: INK },
  shareBtn: { display: "block", width: "100%", textAlign: "center", marginTop: 14, padding: "13px 0", borderRadius: 12, fontSize: 17, fontWeight: 600, color: "#FBF8F1" },
  fontRow: { display: "flex", alignItems: "center", justifyContent: "space-between", background: CARD, border: "1px solid " + LINE, borderRadius: 12, padding: "10px 14px", marginTop: 4 },
  fontLabel: { fontSize: 15.5, color: "#6E6656" },
  fontBtn: { width: 46, height: 36, borderRadius: 9, background: PARCH, border: "1px solid " + LINE, fontSize: 16, fontWeight: 700, color: INK },
};

/* --- montagem + service worker (PWA) --- */
ReactDOM.createRoot(document.getElementById("root")).render(<AngelusApp />);
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => { navigator.serviceWorker.register("./sw.js").catch(() => {}); });
}
