# Company Congelado — v2 (três universos)

web · cliente · 2026-11-02 · Link Click · PH & Cri.Criador

## O que é
Uma página, três marcas: Eletrônicos (Congelado Tech, estilo Apple/Liquid Glass), Roupas (minimal claro, ref. Pinterest) e Perfumes (Congelado Scent, boutique noturna). A aba troca paleta, fonte, layout, movimento e som. Lista de consulta única junta itens das três e abre o WhatsApp com tudo escrito.

v2.0 = união com a v1 (`projetos/company-congelado/`, outra ferramenta): bordô `#3B0B20` nos perfumes, Scandal no pedestal, intenções, ficha de produto (`#roupas/produto/<id>`), filtros da arara, Invictus, contato em vidro. No ar: https://phlinkclick.shop/projetos/company-congelado-v2/ · pacote: `Downloads/pjto/Company-Congelado-v2.0.zip`. GSAP fica em `lib/` para a pasta funcionar sozinha.

## Como abrir
Atualização de 04/11/2026: novos itens, galerias com detalhes e três fotos com fundo tratado. Catálogo complementar em `catalogo-novos.js`, preservando os recortes e IDs existentes. [Seleção e tratamento](docs/FOTOS-2026-11-04.md) · [Progresso](docs/PROGRESSO.md).

Atualização de 09/11/2026: fotos mais limpas nos iPhones, AirPods Max, carregador, 1 Million Black, Invictus Elixir, Le Male Elixir e a prateleira **Brand Collection** (`#scent-brand`, 25 ml). Dados em `catalogo-novos-1109.js`. [Detalhes](docs/FOTOS-2026-11-09.md).

`node C:\2CEREBRO\.claude\skills\peaga-teste\scripts\serve.mjs . 5177` na raiz do site → `http://localhost:5177/projetos/company-congelado-v2/` (`?intro=1` força a abertura, `?intro=0` pula; `#eletronicos`, `#roupas`, `#perfumes`, `#lista`).

## WhatsApp com link do produto (para hospedar em qualquer site)
A mensagem da lista sai separada por vitrine (*Roupas*, *Perfumes*, *Eletrônicos*) e cada item leva o link da própria ficha, ex. `…/#perfumes/produto/s-goodgirl`. O dono toca no link e a página abre direto naquele produto. O botão "Quero saber mais" da ficha também manda o link.

O endereço é **automático**: usa o site onde a página estiver aberta. Na phlinkclick.shop aponta pra lá; no site do Cris aponta pro site do Cris, sem editar nada. Só se precisar forçar outro endereço: preencher `<meta name="cc-site" content="https://…/">` no `index.html`. Aberta direto do arquivo (file://), a mensagem sai sem link.

Pacote para o Cris hospedar: `Downloads/pjto/Company-Congelado-v2.3.zip` (09/11/2026), só com as imagens usadas pela página.

## Arquivos
| Arquivo | O quê |
|---|---|
| `index.html` | estrutura dos três painéis, dock de abas, lista (`<dialog>`), abertura |
| `cc.css` | tokens por `html[data-world]` + composição isolada de cada painel |
| `cc.js` | catálogo, rotas por hash, cortina da troca, revelações por mundo, palco das roupas, lente, fumaça e borrifada, lista, abertura |
| `sfx-vidro.js` | som sintetizado (motor da skill peaga-som) |
| `lib/` | liquid-glass.js + components.js (MIT, skill liquid-glass-web) |
| `img/` | recortes `cut-*` (rembg isnet-general-use) e fotos 720 px WebP |

## Skills usadas
peaga, peaga-coleta, peaga-assets, peaga-layout, peaga-motion, peaga-som, peaga-teste, liquid-glass-web, peagafullcreative
