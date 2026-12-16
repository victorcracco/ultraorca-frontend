# Direção de arte: duas propostas

Etapa 3 do redesign. O ponto de partida é o [PRODUCT.md](../../PRODUCT.md) (verdade do produto). O estado atual está registrado no [DESIGN.md](../../DESIGN.md), que serve de anti-referência.

**Protótipos navegáveis** (abra com o servidor de desenvolvimento rodando, `npx vite --mode localsb`):

| Direção | Endereço local | Arquivo |
|---|---|---|
| A · Comprovante | `http://localhost:5173/docs/redesign/prototipos/a-comprovante.html` | [a-comprovante.html](prototipos/a-comprovante.html) |
| B · Talão | `http://localhost:5173/docs/redesign/prototipos/b-talao.html` | [b-talao.html](prototipos/b-talao.html) |

Cada protótipo tem duas telas de celular (390 × 844): **Novo orçamento** (do prestador) e **Link do orçamento** (do cliente final). No link, "Aceitar orçamento" mostra o estado aceito. Os dados são de exemplo.

## 1. Pesquisa: o mundo do público

**O que o produto faz:**
- **Mecanismo:** transforma o preço de um serviço num documento que o cliente aceita por link. Depois, esse documento vira recibo e caixa do mês, tudo pelo celular.
- **Cena:** o prestador no portão do cliente, ao meio-dia, com a mão suja e pressa. O cliente abre o link à noite, no sofá.
- **Universo cultural:** gráfica do bairro, loja de material de construção, WhatsApp, Pix, obra.

**O que fica de fora, porque é o lugar-comum:**
- **O padrão da categoria:** app SaaS azul com sidebar, cartões brancos e gradiente. É o app de hoje.
- **O oposto previsível:** "ferramenta profissional" escura com neon, ou "artesanal" creme com serifa.

Sete mundos que o público conhece de cor, do que mais ressoa para o que menos ressoa:

| # | Mundo | Por que ressoa | Como é |
|---|---|---|---|
| 1 | **Talão de orçamento da gráfica** | É o "antes do app" de todo prestador: o bloco numerado com vias e carbono. | Folha branca e vias coloridas, Nº em vermelho, campos impressos numa cor, preenchimento à caneta azul, carimbo PAGO. |
| 2 | **Boleto e documentos bancários** | Todo mundo já pagou um boleto; o formato passa seriedade. | Grade de células com rótulo pequeno no canto, números em destaque, linha digitável. |
| 3 | **Placa de obra** | Aparece na frente de toda obra e diz quem responde pelo serviço. | Painel chapado, campos emoldurados, letra legível de longe. |
| 4 | **Encarte de loja de material** | É onde o prestador vê preço todo dia. | Etiqueta de preço com centavos pequenos, vermelho e amarelo vivos. |
| 5 | **Comprovante de Pix e de transferência** | É a prova de que o dinheiro existe. O cliente e o prestador leem um por dia. | Faixa de status no topo, valor grande, linhas rótulo/valor, serrilha de papel. |
| 6 | **Adesivo da van e camiseta da firma** | É a identidade do prestador: nome grande e WhatsApp grande. | Painéis de duas cores, nome enorme, telefone em destaque. |
| 7 | **Sinalização de segurança (NR-26)** | Faz parte de toda obra. | Amarelo e preto, pictogramas. Risco de virar fantasia de canteiro. |

Os sete vêm de cinco famílias de material: papelaria, documento bancário, sinalização, impresso de varejo e tela de banco.

**Sorteio:** o Impeccable (`concept-seed --scope direction --mode operate`, referência `seed:fa77060497fced59`) sorteou o **nº 5, Comprovante**, como direção principal. Ele também deu seis "desafiantes" do catálogo dele.

A minha preferência é o **nº 1, Talão**. Ela entra como segunda direção, com o risco declarado: é a leitura mais literal de "orçamento".

**Desafiantes avaliados:**

| Desafiante | Veredito | O que a direção A ganhou dele |
|---|---|---|
| Horário de bolso aéreo em lâminas inclinadas | recusado | O status fica sempre numa célula fixa; a hierarquia vem do peso, não do tamanho. |
| Capa de disco com código de cores | recusado | O Nº é o identificador principal em todo lugar. |
| Página de referência com trilho central | recusado | O documento usa só três valores e fios de 1 px. |
| Feed vertical de vídeo | recusado | A ação principal fica presa embaixo, no alcance do polegar. |
| Mostruário interativo de fonte | recusado | Sem enfeite: superfícies chapadas. |
| Carteira de bilhete aéreo com cupons carbonados | competitivo, fica na reserva | Mapeia bem o ciclo orçamento → aceite → pagamento → recibo, mas o mundo é estranho ao público. |

## 2. Direção A · Comprovante

**Ideia:** cada orçamento é um comprovante, como o do Pix. O total aparece grande, o status fica numa faixa de cor fixa no topo e os itens vêm numa folha com serrilha. O cliente reconhece na hora o formato do "dinheiro de verdade".

**Paleta:**

| Nome | Cor | Papel |
|---|---|---|
| Tinta | `#0f1b17` | texto, ícones e barra do topo do app |
| Papel | `#ffffff` | folhas, campos, documento |
| Balcão | `#e8ecea` | fundo do app, onde as folhas ficam |
| Verde-nota | `#0a6b47` | ação principal (Enviar no WhatsApp, Aceitar) e aceito/pago |
| Âmbar-espera | `#a15c00` | aguardando resposta, pendente |
| Vermelho-estorno | `#b3261e` | recusado, erro, excluir |

**Letra:** Atkinson Hyperlegible Next (texto e interface) e Atkinson Hyperlegible Mono (valores, Nº e datas).
- O Braille Institute desenhou a família para quem enxerga com dificuldade: as letras que se confundem (I, l, 1, 0, O) têm formas diferentes.
- Isso combina com quem lê no sol e com o cliente mais velho.
- Na mono, a hierarquia dos números fica igual à de um recibo.
- Pacotes: `@fontsource-variable/atkinson-hyperlegible-next` e `-mono`.

**Como o layout funciona:**
- Barra escura no topo com o Nº.
- Faixa de status logo abaixo, sempre no mesmo lugar.
- Campos grandes, com rótulo real.
- Itens numa folha de comprovante com serrilha e fios tracejados.
- As opções avançadas ficam recolhidas ("Como o documento sai").
- Barra do polegar embaixo: total + Enviar no WhatsApp + "Outras formas de enviar".
- No link do cliente: marca do prestador no topo, faixa de status, documento, ações presas embaixo.

**Movimento assinatura:** a faixa de status do comprovante muda de cor quando o estado muda: âmbar → verde ao aceitar, e verde com "Pago" ao registrar o pagamento.

**Risco:** se a faixa e a serrilha ficarem tímidas, vira só mais um app cinza com botão verde.

## 3. Direção B · Talão

**Ideia:** o app funciona como o talão da gráfica.
- O que é **impresso** (rótulos, fios, títulos) sai em verde de gráfica.
- O que **você escreveu** aparece em azul de caneta.
- O Nº vem em vermelho.
- A barra do app é a 2ª via amarela, a do prestador. O cliente recebe a 1ª via, branca.
- Aceite e pagamento viram carimbo no documento.

**Paleta:**

| Nome | Cor | Papel |
|---|---|---|
| Papel | `#ffffff` | fundo, folhas, documento do cliente |
| Via amarela | `#ffe15a` | barra do topo do app (a 2ª via), item selecionado |
| Tinta | `#1c1b17` | texto corrido |
| Verde-gráfica | `#14613f` | rótulos, fios, títulos, carimbo ACEITO/PAGO, sucesso |
| Caneta azul | `#1f3a9c` | o que o usuário digitou, ação principal, links |
| Carimbo vermelho | `#b42318` | Nº do talão, recusado, erro |

**Letra:** Archivo, numa família só, variável em peso e largura.
- Rótulos "impressos" em largura condensada (82%).
- Texto e valores em largura normal.
- Algarismos tabulares nos valores.
- É da Omnibus-Type, fundição de Buenos Aires, feita para impresso e tela.
- Pacote: `@fontsource-variable/archivo` (com `wdth.css`).

**Como o layout funciona:**
- Barra amarela com Nº vermelho.
- Seções com título verde sublinhado por um fio grosso.
- Tabela de verdade (Qtd · Descrição · Valor) com fios verdes; os valores digitados ficam em azul.
- As opções avançadas ficam recolhidas.
- Barra do polegar embaixo, com o total em azul caneta.
- No link do cliente: marca do prestador, cabeçalho "Orçamento Nº", dados Cliente/Data/Vale até e a caixa do Total, como no talão.

**Movimento assinatura:** o carimbo. Ao aceitar, "ACEITO" com data e hora aparece carimbado no documento. Na lista de orçamentos, "PAGO" faz o mesmo papel do selo 💰 de hoje.

**Risco:** é a leitura mais literal de "orçamento". Se exagerar no papel (textura, letra de mão, folha pautada), vira fantasia de papelaria. Por isso a regra: nada de textura nem fonte manuscrita; o "papel" está só na cor e nos fios.

## 4. Revisão contra o "jeito de IA"

| Padrão rejeitado | A · Comprovante | B · Talão |
|---|---|---|
| Sidebar ou dashboard de template | Sem sidebar no celular. No desktop será avaliado na fundação (etapa 4.1), sem grade de cartões de métrica. | Igual. |
| Cartões idênticos, mesma sombra cinza e raio | Sem sombra nos cartões. Folha, campo e botão têm raios diferentes de propósito (4, 10 e 12 px). | Sem cartões: seções com fio verde e tabela. |
| Gradiente decorativo | Nenhum. | Nenhum. |
| Etiqueta em caixa alta espaçada acima de título | Nenhuma. Rótulos em frase normal, 15 px. | Nenhuma. Os rótulos são condensados, mas em frase normal. Caixa alta só no carimbo, que é um estado e não uma etiqueta. |
| Uma palavra do título em outra cor | Nenhuma. | Nenhuma. A cor muda por papel (impresso × escrito), nunca no meio de um título. |
| Creme + serifa + terracota / preto + verde ácido | Fundo cinza-esverdeado frio, sem serifa; o verde é escuro, de nota. | Branco puro e amarelo vivo (não é creme), sem serifa. |
| Emoji como ícone | Ícones lucide (traço 2 px) e o glifo do WhatsApp. | Igual. |
| "→" no fim do botão | Nenhum. | Nenhum. |

**Contraste** (WCAG 2.1; AAA pede 7:1):

| Par | A | B |
|---|---|---|
| Texto principal | 17,7:1 | 17,2:1 |
| Texto secundário | 8,2:1 | 7,8:1 |
| Botão principal (branco sobre a cor) | 6,6:1 (AA) | 9,8:1 |
| Faixas de status | âmbar 5,2:1; vermelho 6,5:1 | carimbo vermelho sobre amarelo 5,1:1 |

O texto principal fica em AAA nas duas direções.

**Pendência nas duas:** a borda dos campos no protótipo fica abaixo de 3:1 (1,6 em A e 1,9 em B). Na implementação ela escurece até pelo menos 3:1 (WCAG 1.4.11).

## 5. O que acontece depois da escolha

1. Este DESIGN.md (estado antigo) vai para `docs/redesign/DESIGN-antes.md`.
2. O DESIGN.md novo nasce com os tokens da direção escolhida.
3. A fundação (etapa 4.1) leva esses tokens para o app:
   - variáveis CSS em `global.css` + `theme.extend` no Tailwind;
   - fontes via @fontsource;
   - ícones `lucide-react`, importados um a um.
