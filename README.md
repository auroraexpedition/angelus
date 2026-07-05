# Angelus

PWA (site com cara de app) — companheiro católico de oração, da Igreja
Católica Apostólica Romana. 100% estático: roda no GitHub Pages, sem servidor.
Funciona offline; só o **jornalzinho** e o **texto do dia** buscam a liturgia
oficial ao vivo (e ficam em cache para uso posterior).

## Seções

- **Oração do Angelus** — a oração que dá nome ao app (manhã, meio-dia e
  fim de tarde). No Tempo Pascal, mostra automaticamente o **Regina Caeli**.
- **Terço & Rosário** — trilha de contas, uma oração por vez (um toque avança).
  Reconhece o dia da semana e abre no conjunto de mistérios certo
  (Gozosos seg/sáb, Dolorosos ter/sex, Gloriosos qua/dom, Luminosos qui).
  Dois modos: **Terço** (5 dezenas do dia) e **Rosário** (os 4 conjuntos,
  20 dezenas). Orações completas. Botão de **meditação on/off**, trocável
  durante a reza. Encerra com Salve-Rainha + oração final e oferece a
  **Ladainha de Nossa Senhora**. **Retoma de onde parou** (posição salva no
  aparelho) e mantém a **tela acesa** durante a reza (Wake Lock).
- **Via-Sacra** — as 14 estações do caminho da Cruz, com versículo
  tradicional e meditações próprias, na mesma trilha do terço.
- **Jornalzinho** — a liturgia do dia (antífonas, orações, leituras, salmo,
  evangelho), buscada da API pública `liturgia.up.railway.app`. Textos
  litúrgicos © CNBB. Glória e Credo aparecem apenas nos dias em que se rezam.
- **Texto do dia** — o Evangelho do dia + uma **reflexão própria**, com chave
  **adulto / criança**, e botão de **compartilhar** (WhatsApp) com o link do app.

Na tela inicial há ainda o ajuste de **tamanho da letra (A− / A+)**,
lembrado pelo aparelho.

## Reflexões (reflexoes-ano-a.json)

Ancoradas na **referência do Evangelho**, não na data — assim casam sempre com
o Evangelho que a Igreja lê no dia, em qualquer ano. Estrutura em duas camadas:

- `porData["MM-DD"]` — dias de santo (data fixa), usados só se a referência do
  Evangelho do dia bater com a do registro; senão, cai na camada abaixo.
- `porEvangelho["ref normalizada"]` — dias comuns e domingos (ref sem espaços,
  minúscula: `Mt 10, 16-23` → `mt10,16-23`).

Cobertura atual: **julho/2026 (05 a 31)**, Ano A. As demais datas mostram o
Evangelho normalmente, com um aviso de “reflexão em breve”, e a cobertura vai
crescendo até cobrir o ano.

## Publicar (GitHub Pages)

Suba todos os arquivos desta pasta no repositório e ative o Pages
(Deploy from branch, `main` / `root`). Arquivos: `index.html`, `app.js`,
`manifest.json`, `sw.js`, `reflexoes-ano-a.json`, `icon.svg`, `icon-192.png`,
`icon-512.png`, `apple-touch-icon.png`.

Ao atualizar as reflexões ou o código, suba os arquivos novos e incremente o
`CACHE` em `sw.js` (ex.: `angelus-v1` → `angelus-v2`) para o celular pegar a
versão nova.
