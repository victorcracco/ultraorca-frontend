import React from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { TriangleAlert } from "lucide-react";

export default function Terms() {
  const APP_NAME = "UltraOrça";
  const CONTACT_EMAIL = "contato@devstarter.com.br";
  const LAST_UPDATE = "19 de dezembro de 2026";

  return (
    <div className="min-h-dvh bg-canvas px-4 py-8 font-sans text-ink sm:px-6 sm:py-12">
      <Helmet>
        <title>Termos de Uso | {APP_NAME}</title>
      </Helmet>

      <div className="panel mx-auto max-w-3xl px-5 py-8 sm:px-10">
        <div className="mb-8 border-b border-line pb-5">
          <Link to="/" className="inline-flex min-h-touch items-center rounded-field text-label text-ink underline underline-offset-4">Voltar para o início</Link>
          <h1 className="mt-3 text-heading text-ink md:text-display">Termos de Uso</h1>
          <p className="mt-1 text-caption text-ink-soft">Última atualização: {LAST_UPDATE}</p>
        </div>

        <div className="max-w-[68ch] space-y-4 text-body leading-relaxed text-ink [&_a]:font-semibold [&_a]:underline [&_a]:underline-offset-2 [&_strong]:font-bold">
          <p>
            Bem-vindo ao <strong>{APP_NAME}</strong>, mantido pela <strong>DevStarter</strong>. Ao acessar e utilizar o sistema (hospedado em ultraorca.com.br), você concorda com os termos abaixo.
          </p>

          <h3 className="pt-4 text-title text-ink">1. O Serviço</h3>
          <p>
            O {APP_NAME} é uma ferramenta para criar, editar e exportar orçamentos em PDF e compartilhá-los por link.
            Ela foi feita para autônomos e pequenas empresas apresentarem propostas comerciais com mais profissionalismo.
          </p>

          <h3 className="pt-4 text-title text-ink">2. Planos e pagamento</h3>
          <p>
            O plano Grátis permite criar até 5 orçamentos novos por mês, sem cadastro de cartão, e exibe o selo "Feito com UltraOrça" no PDF e no link.
            O plano Pro custa R$ 19,90 por mês no cartão ou no Pix (30 dias), ou R$ 199 no Pix por 12 meses. Ele libera orçamentos ilimitados e remove o selo.
          </p>
          <p>
            Os pagamentos são processados pelo Mercado Pago, e o Pro é liberado assim que o pagamento é confirmado.
            No cartão de crédito a cobrança é mensal e automática. Você pode cancelar a qualquer momento na página "Meu Plano": não há multa nem fidelidade, novas cobranças deixam de ser geradas e o Pro continua até o fim do período já pago.
            No Pix o pagamento é avulso e não renova sozinho: o Pro vale pelo período pago (30 dias ou 12 meses) e você renova quando quiser.
            Mudanças de preço serão avisadas com pelo menos 30 dias de antecedência.
          </p>

          <h3 className="pt-4 text-title text-ink">3. Responsabilidades</h3>
          <p>
            O usuário é inteiramente responsável pelos dados inseridos nos orçamentos.
            O {APP_NAME} não se responsabiliza por erros de digitação, cálculos incorretos inseridos manualmente ou acordos comerciais realizados entre o usuário e seus clientes.
          </p>
          <p className="flex gap-3 rounded-control border border-warning/40 bg-warning-soft p-4 text-body text-warning-ink">
            <TriangleAlert size={22} strokeWidth={2} aria-hidden="true" className="mt-0.5 shrink-0" />
            <span>
              <strong>Importante:</strong> Os documentos gerados são orçamentos comerciais e <strong>não substituem Nota Fiscal</strong> ou documentos tributários oficiais.
            </span>
          </p>

          <h3 className="pt-4 text-title text-ink">4. Link público</h3>
          <p>
            Ao gerar o link de um orçamento, qualquer pessoa com esse link pode ver o orçamento, os dados da sua empresa exibidos nele e aceitá-lo ou recusá-lo.
            Envie o link apenas para quem deve recebê-lo.
          </p>

          <h3 className="pt-4 text-title text-ink">5. Propriedade Intelectual</h3>
          <p>
            O código, o design e a marca {APP_NAME} pertencem à DevStarter. Os dados dos seus orçamentos (textos e valores) pertencem a você.
          </p>

          <h3 className="pt-4 text-title text-ink">6. Disponibilidade</h3>
          <p>
            O {APP_NAME} é oferecido sem garantia de disponibilidade contínua. Podem ocorrer interrupções por manutenção, falhas de provedores ou eventos de força maior.
            Recomendamos guardar uma cópia em PDF dos orçamentos importantes.
          </p>

          <h3 className="pt-4 text-title text-ink">7. Encerramento da conta</h3>
          <p>
            Você pode pedir a exclusão da sua conta e dos seus orçamentos a qualquer momento pelo e-mail abaixo.
          </p>

          <h3 className="pt-4 text-title text-ink">8. Foro</h3>
          <p>
            Fica eleito o foro da comarca de Bauru/SP para dirimir quaisquer dúvidas oriundas destes termos, ressalvado o direito do consumidor de propor ação no foro do seu domicílio.
          </p>

          <h3 className="pt-4 text-title text-ink">9. Contato</h3>
          <p>
            Dúvidas? Fale conosco: <strong>{CONTACT_EMAIL}</strong>.
          </p>
        </div>
      </div>
    </div>
  );
}
