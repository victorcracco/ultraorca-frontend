/**
 * UltraOrça — conteúdo do Instagram (@ultraorcabr)
 *
 * Tudo que vai pro ar sai daqui. Para mudar um texto, edite este arquivo e
 * rode `node carousels/plan.cjs` para gerar o calendário de novo.
 *
 * Regras do conteúdo:
 *  - Nada de estatística inventada. Exemplo com número é marcado como exemplo.
 *  - Preço e recursos têm que bater com o app: grátis = 5 orçamentos/mês com
 *    selo no PDF; Pro = R$ 19,90/mês, ilimitado e sem selo.
 */

// Fotos grátis do Pexels (licença Pexels: uso comercial liberado, sem
// atribuição obrigatória). Só o número da foto: a URL é montada em templates.
// Se a foto não carregar, o post sai com o fundo azul padrão (não quebra).
const PHOTOS = {
  eletricista: 9679179,   // técnico mexendo em quadro de disjuntores
  pedreiro: 39325789,     // mão assentando tijolo
  encanador: 6419128,     // encanador instalando conexões
  pintor: 7218001,        // pintor com rolo em parede branca
  marceneiro: 6790088,    // carpinteiro com plaina na oficina
  soldador: 13296054,     // solda com faíscas
  vidraceiro: 5691516,    // instalação de janela
  jardineiro: 5027602,    // jardineiro aparando planta
  mecanico: 8985703,      // mecânico de macacão no motor
  obra: 18503948,         // trabalhador de capacete na obra
  celular: 10923553,      // trabalhador na obra olhando o celular
  ferramentas: 5484718,   // ferramentas de carpintaria na bancada
};

// Datas comemorativas. `feed: true` = também vira post no feed.
// Datas de profissões conferidas em calendarr.com/brasil/dia-das-profissoes.
const DATES = [
  { md: '01-01', title: 'Feliz ano novo!', name: 'Ano novo', text: 'Que o ano venha com agenda cheia e orçamento aceito. Obrigado por estar com a gente.', photo: null, feed: false },
  { md: '01-08', title: 'Feliz dia, fotógrafos!', name: 'Dia do Fotógrafo', text: 'Quem registra o momento dos outros merece ser lembrado hoje.', photo: null, feed: false },
  { md: '01-18', title: 'Feliz dia, manicures!', name: 'Dia da Manicure', text: 'Capricho em cada detalhe. Hoje a homenagem é de vocês.', photo: null, feed: false },
  { md: '01-19', title: 'Feliz dia, cabeleireiros!', name: 'Dia do Cabeleireiro', text: 'Autoestima também é serviço. Parabéns a quem faz isso todo dia.', photo: null, feed: false },
  { md: '03-19', title: 'Feliz dia, carpinteiros e marceneiros!', name: 'Dia do Carpinteiro e do Marceneiro', text: 'Medida certa, madeira certa e acabamento caprichado. Parabéns a quem faz isso com as mãos.', photo: 'marceneiro', feed: true, tags: '#marceneiro #carpinteiro #marcenaria #moveisplanejados' },
  { md: '04-23', title: 'Feliz dia, serralheiros!', name: 'Dia do Serralheiro', text: 'Portão, grade, estrutura: tudo passa pela mão do serralheiro. Parabéns!', photo: 'soldador', feed: true, tags: '#serralheiro #serralheria #portao #estruturametalica' },
  { md: '04-27', title: 'Feliz dia, domésticas e diaristas!', name: 'Dia da Empregada Doméstica', text: 'Casa em ordem é um trabalho que pouca gente vê. Hoje a gente vê e agradece.', photo: null, feed: false },
  { md: '05-01', title: 'Feliz Dia do Trabalhador!', name: 'Dia do Trabalhador', text: 'Hoje o dia é de quem acorda cedo e faz o país funcionar. Descansa, que você merece.', photo: 'obra', feed: true, tags: '#diadotrabalhador #autonomo #prestadordeservicos #trabalho' },
  { md: '05-18', title: 'Feliz dia, vidraceiros!', name: 'Dia dos Vidraceiros', text: 'Trabalho de precisão de milímetro. Parabéns a quem instala com cuidado.', photo: 'vidraceiro', feed: true, tags: '#vidraceiro #vidracaria #box #janela' },
  { md: '05-25', title: 'Feliz dia, costureiras!', name: 'Dia da Costureira', text: 'Ajuste, conserto, roupa nova: tudo passa pelas mãos de vocês. Parabéns!', photo: null, feed: false },
  { md: '07-25', title: 'Feliz dia, motoristas!', name: 'Dia do Motorista', text: 'Parabéns a quem passa o dia na estrada pra tudo chegar no lugar.', photo: null, feed: false },
  { md: '09-15', title: 'Hoje é Dia do Cliente', name: 'Dia do Cliente', text: 'Que tal mandar uma mensagem de agradecimento pra quem já te contratou? Cliente lembrado volta.', photo: 'celular', feed: false },
  { md: '09-23', title: 'Feliz dia, soldadores!', name: 'Dia do Soldador', text: 'Faísca, precisão e muita segurança. Parabéns a todos os soldadores.', photo: 'soldador', feed: true, tags: '#soldador #solda #serralheria #metalurgia' },
  { md: '09-27', title: 'Feliz dia, encanadores!', name: 'Dia do Encanador', text: 'Vazamento resolvido, família tranquila. Hoje é o dia de quem encara o serviço que ninguém quer.', photo: 'encanador', feed: true, tags: '#encanador #hidraulica #bombeirohidraulico #vazamento' },
  { md: '10-17', title: 'Feliz dia, eletricistas!', name: 'Dia do Eletricista', text: 'Quem mexe com energia não pode errar. Parabéns a quem deixa tudo funcionando com segurança.', photo: 'eletricista', feed: true, tags: '#eletricista #eletricistaresidencial #instalacaoeletrica #eletrica' },
  { md: '10-18', title: 'Feliz dia, pintores!', name: 'Dia do Pintor', text: 'Parede bem pintada muda a casa inteira. Parabéns a quem faz com capricho.', photo: 'pintor', feed: true, tags: '#pintor #pintura #pintorresidencial #reforma' },
  { md: '10-26', title: 'Feliz dia a quem constrói!', name: 'Dia do Trabalhador da Construção Civil', text: 'Cada obra de pé tem o trabalho de muita gente. Hoje a homenagem é pra vocês.', photo: 'obra', feed: true, tags: '#construcaocivil #obra #pedreiro #reforma' },
  { md: '11-05', title: 'Feliz dia, técnicos em eletrônica!', name: 'Dia do Técnico em Eletrônica', text: 'Conserto que parecia impossível? O técnico resolve. Parabéns!', photo: null, feed: false },
  { md: '12-11', title: 'Feliz dia, engenheiros!', name: 'Dia do Engenheiro', text: 'Cálculo certo, obra segura. Parabéns a quem assina o projeto.', photo: null, feed: false },
  { md: '12-13', title: 'Feliz dia, pedreiros!', name: 'Dia do Pedreiro', text: 'Toda casa começa na mão de um pedreiro. Hoje a homenagem é de vocês.', photo: 'pedreiro', feed: true, tags: '#pedreiro #construcao #obra #alvenaria' },
  { md: '12-15', title: 'Feliz dia, jardineiros e arquitetos!', name: 'Dia do Jardineiro e do Arquiteto', text: 'Parabéns a quem projeta a casa e a quem cuida do jardim dela.', photo: 'jardineiro', feed: true, tags: '#jardineiro #jardinagem #paisagismo #arquitetura' },
  { md: '12-20', title: 'Feliz dia, mecânicos!', name: 'Dia do Mecânico', text: 'Carro parado é dor de cabeça. Mecânico bom é quem resolve. Parabéns!', photo: 'mecanico', feed: true, tags: '#mecanico #mecanicaautomotiva #oficina #autocenter' },
  { md: '12-25', title: 'Feliz Natal!', name: 'Natal', text: 'Obrigado por confiar no UltraOrça. Boas festas pra você e sua família.', photo: null, feed: false },
];

// Segunda: dica de preço
const TIPS_PRICE = [
  ['Material não é lucro.', 'Cobre o material à parte e a sua mão de obra separada. O cliente vê o que está pagando e você não trabalha de graça.'],
  ['Deslocamento é custo.', 'Combustível, tempo no trânsito e estacionamento também saem do seu bolso. Coloque no preço.'],
  ['Visita técnica tem valor.', 'Se for cobrar, avise antes. E diga que o valor é abatido se o serviço for fechado.'],
  ['Arredondar pra baixo é desconto.', 'R$ 487 virou R$ 450? Você deu quase 8% de desconto que ninguém pediu.'],
  ['Peça entrada antes de começar.', 'Uma parte adiantada cobre o material e protege você do cliente que desiste no meio.'],
  ['Escreva o que não está incluso.', 'Exemplo: "material por conta do cliente" ou "não inclui massa corrida". Evita briga no final.'],
  ['Todo orçamento precisa de validade.', 'Material sobe. Com "válido por 15 dias" você não fica preso a um preço antigo.'],
  ['Você sabe quanto vale sua hora?', 'Some as contas do mês e divida pelas horas que você trabalha de verdade. Esse é o mínimo que dá pra cobrar.'],
  ['Desconto no Pix tem limite.', 'Decida antes quanto pode dar à vista. Decidir na hora, com o cliente na frente, sai caro.'],
  ['Deixe margem para imprevisto.', 'Parede torta, cano velho, peça que falta. Uma reserva no preço evita prejuízo no fim do serviço.'],
  ['Detalhe cada item.', 'Com cada item no papel, o cliente negocia um item. Não o valor do seu trabalho inteiro.'],
  ['Hora extra é hora cobrada.', 'Noite, domingo e feriado custam mais pra você. Deixe isso escrito no orçamento.'],
  ['Reveja seus preços a cada 6 meses.', 'Material, combustível e ferramenta sobem. Se o seu preço fica parado, o seu lucro cai.'],
  ['Taxa da maquininha entra no preço.', 'Se vai aceitar cartão, considere a taxa. Ou combine um valor diferente para o Pix.'],
];

// Quinta: dica de cliente e organização
const TIPS_CLIENT = [
  ['Responda rápido.', 'Nem que seja pra marcar a visita. Um "amanhã às 9h eu passo aí" já segura o cliente.'],
  ['Foto de antes e depois.', 'Tire foto antes de começar e quando terminar. Vira portfólio e prova do que foi feito.'],
  ['Mande o orçamento no mesmo dia.', 'Com a visita fresca na cabeça você erra menos, e o cliente ainda está animado.'],
  ['Prazo combinado por escrito.', '"Começo dia 10, termino dia 14." Com prazo escrito, o cliente não precisa ligar todo dia.'],
  ['Cliente que sumiu pode voltar.', 'Uma mensagem educada depois de 2 ou 3 dias reabre muita conversa.'],
  ['Peça indicação na hora certa.', 'Logo depois que o cliente elogiar o serviço. É quando ele mais quer ajudar.'],
  ['Explique por áudio, mande por escrito.', 'O valor tem que estar num documento que o cliente consiga reler e mostrar pra família.'],
  ['Guarde o contato de todo cliente.', 'Quem já contratou uma vez é o cliente mais fácil de fechar de novo.'],
  ['Deixe o local limpo.', 'Recolher o entulho e varrer no fim do dia é o que o cliente mais lembra e comenta.'],
  ['Avise quando for atrasar.', 'Atraso avisado é imprevisto. Atraso sem aviso faz o cliente perder a confiança.'],
  ['Recibo passa confiança.', 'Entregar recibo quando recebe mostra que você trabalha sério, mesmo sendo autônomo.'],
  ['Explique o porquê do preço.', 'Cliente que entende o trabalho envolvido discute menos o valor.'],
  ['Volte a falar depois de 30 dias.', 'Um "ficou tudo certo com o serviço?" lembra o cliente de você e puxa indicação.'],
  ['Camiseta com seu nome já ajuda.', 'O vizinho do cliente vê, anota o telefone e vira o próximo serviço.'],
];

// Terça: recurso do app. Passos são uma sequência de verdade.
const FEATURES = [
  { title: 'Orçamento em PDF pelo celular', steps: ['Coloque o nome do cliente', 'Adicione os itens e os valores', 'Baixe o PDF ou mande no WhatsApp'] },
  { title: 'O cliente aceita pelo link', steps: ['Gere o link do orçamento', 'Mande pro cliente no WhatsApp', 'Receba o aviso quando ele aceitar'] },
  { title: 'Recibo em PDF', steps: ['Abra o orçamento que o cliente pagou', 'Toque em "Registrar pagamento"', 'Gere o recibo com o valor por extenso'] },
  { title: 'Meu Caixa', steps: ['Veja quanto entrou no mês', 'Veja quanto ainda falta receber', 'Baixe o relatório do mês em PDF'] },
  { title: 'Calculadora de preço', steps: ['Coloque o material e as horas', 'Escolha sua margem de lucro', 'Mande o preço sugerido pro orçamento'] },
  { title: 'Seus clientes salvos', steps: ['Todo orçamento já salva o cliente', 'Veja o histórico de cada um', 'Chame no WhatsApp com um toque'] },
  { title: 'Sua logo no orçamento', steps: ['Abra "Meus dados"', 'Envie sua logo e seus dados', 'Todo PDF sai com a sua marca'] },
  { title: '4 modelos de PDF', steps: ['Escolha o modelo que combina com você', 'Escolha a cor', 'O mesmo orçamento com outra cara'] },
  { title: 'Serviços já cadastrados', steps: ['Cadastre seus serviços e preços', 'No orçamento, toque para adicionar', 'Pare de digitar a mesma coisa toda vez'] },
  { title: 'Comece pelo plano grátis', steps: ['Crie sua conta sem cartão', 'Faça até 5 orçamentos por mês', 'Precisou de mais? Pro por R$ 19,90'] },
  { title: 'Use como aplicativo', steps: ['Abra ultraorca.com.br no celular', 'Toque em "Adicionar à tela inicial"', 'Pronto: o UltraOrça vira um ícone'] },
];

// Sexta: pergunta (a resposta vem pelo direct)
const QUESTIONS = [
  ['Qual serviço você mais faz?', ['Elétrica', 'Hidráulica', 'Pintura', 'Outro: me conta']],
  ['Você cobra visita técnica?', ['Sempre', 'Só se não fechar', 'Nunca']],
  ['Como seus clientes mais pagam?', ['Pix', 'Dinheiro', 'Cartão']],
  ['Quanto tempo você leva pra mandar um orçamento?', ['No mesmo dia', '1 a 2 dias', 'Mais que isso']],
  ['Você pede entrada antes de começar?', ['Sempre', 'Depende do serviço', 'Nunca pedi']],
  ['O que mais te atrapalha hoje?', ['Achar cliente', 'Cobrar o preço certo', 'Receber em dia']],
  ['Você já tem MEI?', ['Já tenho', 'Ainda não', 'Estou pensando']],
  ['De onde vem a maioria dos seus clientes?', ['Indicação', 'Redes sociais', 'Outro lugar']],
  ['Você anota o que gasta de material?', ['Anoto tudo', 'Mais ou menos', 'Não anoto']],
  ['Sobre o que você quer mais dica aqui?', ['Preço', 'Clientes', 'Organização']],
];

// Domingo: frase curta
const QUOTES = [
  'Serviço bem feito é o melhor cartão de visita.',
  'Organizar a semana no domingo deixa a segunda mais leve.',
  'Cobrar o justo não é ser caro. É conseguir continuar trabalhando.',
  'O cliente paga melhor pelo que ele entende. Explique o seu trabalho.',
  'Prazo cumprido vale mais do que preço baixo.',
  'Seu nome vai junto em todo serviço que você entrega.',
  'Ferramenta boa se paga. Organização também.',
  'Todo profissional grande começou fazendo serviço pequeno bem feito.',
  'Dia de descanso também faz parte do trabalho.',
  'Capricho no acabamento é o que o cliente mostra pras visitas.',
  'Anotar o que entra e o que sai é o primeiro passo pra sobrar dinheiro.',
  'Cada orçamento enviado é mais uma chance de fechar.',
];

// Quarta e sábado: stories antigos (slides/stories.html), na ordem.
const CLASSIC_STORIES = 30;

// Terça no feed: carrosséis (slides/carouselN.html), na ordem do calendário antigo.
const CAROUSELS = [
  { id: 'carousel11', title: 'Checklist antes de mandar o orçamento', caption: "Salva esse post.\n\nAntes de mandar qualquer orçamento, confere se tem esses 6 itens. Muita gente pula pelo menos 3 deles — e aí fica difícil de fechar.\n\nQual item você mais esquecia? Comenta aqui embaixo 👇\n\n#orcamento #eletricista #pintor #encanador #prestadordeservicos #dicas #negocio #autonomo #marceneiro #pedreiro" },
  { id: 'carousel3', title: 'A fórmula para cobrar certo sua mão de obra', caption: "Chega de cobrar no feeling e perder dinheiro.\n\nEssa fórmula tem 4 componentes — e muita gente esquece pelo menos 2 deles.\n\nSalva esse carrossel para usar quando precisar calcular. 💾\n\n#precificacao #maodeobra #prestadordeservicos #autonomo #eletricista #pintor #encanador #empreendedorismo #negocio #dicas" },
  { id: 'carousel9', title: 'Quanto vale a sua hora?', caption: "Você sabe exatamente quanto vale 1 hora do seu trabalho?\n\nSe a resposta for 'mais ou menos' — esse carrossel é pra você.\n\nNo último slide tem uma tabela pra você preencher com os seus números. 👇\n\n#valorhora #precificacao #eletricista #encanador #pintor #marceneiro #autonomo #prestadordeservicos #financas #negocio" },
  { id: 'carousel1', title: 'Para de mandar preço assim no WhatsApp', caption: "Quantos clientes você perdeu por mandar preço no WhatsApp sem formatação?\n\nO orçamento que você envia é a primeira impressão que o cliente tem da sua empresa. Antes de ver seu trabalho, ele vê o papel.\n\nCom o UltraOrça você gera o orçamento em PDF direto do celular. Grátis: 5 orçamentos por mês. Link na bio.\n\n#eletricista #encanador #pintor #prestadordeservicos #autonomo #orcamento #dicas #pequenaempresa #empreendedorismo" },
  { id: 'carousel2', title: '7 erros que fazem você perder clientes', caption: "Quase todo autônomo já cometeu algum desses erros.\n\nVocê comete quantos? Comenta o número aqui embaixo 👇\n\nSalva esse carrossel — vale reler antes de mandar o próximo orçamento.\n\n#prestadordeservicos #eletricista #pintor #encanador #autonomo #orcamento #dicasdenegocio #empreendedor #negocio" },
  { id: 'carousel7', title: '5 frases do cliente — e o que realmente significam', caption: "Todo prestador já ouviu essas frases.\n\nNem todo mundo sabe o que está por trás de cada uma delas.\n\nQual você ouve mais? Comenta aqui 👇\n\n#prestadordeservicos #eletricista #pintor #encanador #autonomo #clientedificil #vendas #negocio #dicas" },
  { id: 'carousel4', title: 'Quanto você perdeu esse mês?', caption: "Pouca gente para pra calcular esse número.\n\nE quando calcula, assusta.\n\nUm cliente a mais por semana, fechado porque seu orçamento parece profissional — quanto isso representa por mês?\n\n#prestadordeservicos #autonomo #empreendedorismo #dinheiro #negocio #eletricista #pintor #encanador #financas" },
  { id: 'carousel5', title: 'O cliente pediu desconto? Faça isso.', caption: "Não o que você normalmente faz.\n\nQuem cede imediatamente perde a credibilidade — não só o dinheiro.\n\nTem uma resposta certa. E ela não é baixar o preço.\n\n#negociacao #prestadordeservicos #autonomo #vendas #eletricista #pintor #encanador #dicasdenegocio #empreendedor" },
  { id: 'carousel8', title: 'Como fechar o serviço na primeira visita', caption: "5 passos que separam quem fecha na hora de quem fica esperando o cliente 'pensar'.\n\nSalva pra lembrar antes da próxima visita.\n\n#vendas #prestadordeservicos #autonomo #eletricista #pintor #encanador #negocio #empreendedorismo #dicas" },
  { id: 'carousel6', title: 'Você cobra pelo trabalho ou pela insegurança?', caption: "Muito autônomo cobra baseado no medo de perder o cliente — não no valor real do serviço.\n\nVocê se identifica com algum desses sintomas?\n\n#mentalidade #prestadordeservicos #autonomo #precificacao #empreendedorismo #eletricista #pintor #encanador #negocio" },
  { id: 'carousel15', title: 'De autônomo para empresa de verdade', caption: "4 mudanças que separam quem trabalha por diária de quem constrói um negócio.\n\nNão é sobre ter CNPJ. É sobre como você pensa e se apresenta.\n\nQual dessas mudanças você ainda precisa fazer? Comenta 👇\n\n#mentalidade #empreendedorismo #autonomo #prestadordeservicos #negocio #eletricista #pintor #crescimento" },
  { id: 'carousel14', title: 'Como cobrar visita técnica sem perder o cliente', caption: "Essa é uma das maiores dúvidas do autônomo.\n\nA resposta depende de como você apresenta — não do valor.\n\nNo slide 3 tem a conta pra calcular o valor da sua visita. 👇\n\n#visitatecnica #prestadordeservicos #autonomo #eletricista #encanador #arCondicionado #negocio #dicas" },
  { id: 'carousel10', title: 'O cliente sumiu depois do orçamento', caption: "Não é o fim. Existe uma sequência certa para recuperar esse cliente sem parecer desesperado.\n\nScripts prontos nos slides 4 e 5 — copia e usa hoje mesmo. 📲\n\n#followup #prestadordeservicos #autonomo #vendas #eletricista #pintor #encanador #clientes #negocio" },
  { id: 'carousel12', title: 'Seu cliente aceita o orçamento por link', caption: "Chega de ficar esperando o cliente responder no WhatsApp.\n\nCom o UltraOrça o cliente acessa o orçamento pelo link, vê o PDF completo e clica 'Aceitar' — você recebe a notificação na hora.\n\nGrátis: 5 orçamentos por mês. Link na bio 👆\n\n#ultraorca #prestadordeservicos #autonomo #orcamento #eletricista #pintor #encanador #tecnologia #negocio" },
  { id: 'carousel13', title: 'Grátis ou Pro: qual plano é pra você', caption: 'Dá pra começar sem pagar nada.\n\nNo plano grátis você faz 5 orçamentos por mês com todos os recursos: PDF com sua logo, link de aceite, recibo e controle do caixa.\n\nPrecisou de mais? O Pro custa R$ 19,90 por mês, libera orçamentos ilimitados e tira o selo do PDF. Sem fidelidade.\n\nLink na bio 👆' },
];

const HASHTAG_SETS = [
  '#prestadordeservicos #autonomo #orcamento #eletricista #pintor #encanador #pedreiro',
  '#autonomo #mei #orcamentos #reforma #construcao #marceneiro #serralheiro',
  '#prestadordeservicos #empreendedorismo #dicas #obra #manutencao #instalacao',
];

const CTAS = [
  'Faça seu orçamento em PDF grátis: link na bio.',
  'Teste grátis: 5 orçamentos por mês, sem cartão. Link na bio.',
  'Salva esse post pra usar depois. 💾',
];

module.exports = {
  PHOTOS, DATES, TIPS_PRICE, TIPS_CLIENT, FEATURES, QUESTIONS, QUOTES,
  CLASSIC_STORIES, CAROUSELS, HASHTAG_SETS, CTAS,
};
