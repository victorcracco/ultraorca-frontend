---
version: 1
slug: "src-pages-newbudget-jsx"
primary_target: "src/pages/NewBudget.jsx"
related_targets: ["src/pages/PublicBudget.jsx","src/components/Layout.jsx"]
---

# Surface brief: app do prestador + link do orçamento

Scope: app autenticado (/app/*) e página pública /orcamento/:id. Mode: operate. Audience e restrições: ver PRODUCT.md. Proof: só o produto (sem depoimentos nem números inventados).

## Direction contract

THESIS: Cada orçamento é um comprovante, como o do Pix: o total é o número grande, o status mora numa faixa fixa no topo e os itens numa folha serrilhada. Recusa o app SaaS azul de cartões brancos com sidebar e gradiente.

OWN-WORLD: Fundo Balcão cinza-esverdeado frio, folhas Papel brancas sem sombra, Tinta quase preta, uma cor por estado (Verde-nota para ação principal e aceito/pago, Âmbar-espera, Vermelho-estorno). Atkinson Hyperlegible Next na interface, Atkinson Hyperlegible Mono em valores, Nº e datas. Folha com serrilha, fios tracejados entre linhas, faixa de status chapada. Ícones lucide de traço 2 px.

STORY: O prestador cria o orçamento em poucos toques, vê o total o tempo todo e envia no WhatsApp; o cliente abre um documento sério com a marca do prestador, entende o total e aceita com um botão óbvio; depois o prestador marca como pago e gera o recibo.

FIRST VIEWPORT: Barra Tinta com título e Nº em mono; faixa de status logo abaixo; conteúdo em coluna única com campos de 52 px; barra do polegar presa embaixo com Total em mono 28 px e o botão principal Verde-nota de 56 px. No link do cliente: marca do prestador no topo, faixa de status, documento, ações presas embaixo.

FORM: Grounded direction 5 of 7 (Comprovante de Pix), seed: seed:fa77060497fced59. Raises: status em célula fixa (timetable), Nº como identificador (Saville), três valores no documento (centre rail), ação no alcance do polegar (feed vertical), sem enfeite (specimen).

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
