import React from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";

export default function Terms() {
  const APP_NAME = "UltraOrça";
  const CONTACT_EMAIL = "contato@devstarter.com.br";
  const LAST_UPDATE = "3 de novembro de 2026";

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <Helmet>
        <title>Termos de Uso | {APP_NAME}</title>
      </Helmet>

      <div className="max-w-3xl mx-auto bg-white p-8 rounded-xl shadow-sm border border-gray-200">
        <div className="mb-6 border-b pb-4">
          <Link to="/" className="text-blue-600 text-sm hover:underline">← Voltar para o início</Link>
          <h1 className="text-3xl font-bold text-gray-900 mt-2">Termos de Uso</h1>
          <p className="text-gray-500 text-sm">Última atualização: {LAST_UPDATE}</p>
        </div>

        <div className="prose prose-blue max-w-none text-gray-700 space-y-4">
          <p>
            Bem-vindo ao <strong>{APP_NAME}</strong>, mantido pela <strong>DevStarter</strong>. Ao acessar e utilizar o sistema (hospedado em ultraorca.com.br), você concorda com os termos abaixo.
          </p>

          <h3 className="text-xl font-semibold text-gray-800 mt-6">1. O Serviço</h3>
          <p>
            O {APP_NAME} é uma ferramenta para criar, editar e exportar orçamentos em PDF e compartilhá-los por link.
            Ela foi feita para autônomos e pequenas empresas apresentarem propostas comerciais com mais profissionalismo.
          </p>

          <h3 className="text-xl font-semibold text-gray-800 mt-6">2. Planos e pagamento</h3>
          <p>
            O plano Grátis permite criar até 5 orçamentos novos por mês, sem cadastro de cartão, e exibe o selo "Feito com UltraOrça" no PDF e no link.
            O plano Pro custa R$ 19,90 por mês, libera orçamentos ilimitados e remove o selo.
          </p>
          <p>
            O Pro é cobrado mensalmente pelo Asaas, via Pix ou cartão de crédito, e é liberado assim que o pagamento é confirmado.
            Você pode cancelar a qualquer momento na página "Meu Plano": não há multa nem fidelidade, novas cobranças deixam de ser geradas e o Pro continua até o fim do período já pago.
            Mudanças de preço serão avisadas com pelo menos 30 dias de antecedência.
          </p>

          <h3 className="text-xl font-semibold text-gray-800 mt-6">3. Responsabilidades</h3>
          <p>
            O usuário é inteiramente responsável pelos dados inseridos nos orçamentos.
            O {APP_NAME} não se responsabiliza por erros de digitação, cálculos incorretos inseridos manualmente ou acordos comerciais realizados entre o usuário e seus clientes.
          </p>
          <p className="bg-yellow-50 p-3 border-l-4 border-yellow-400 text-sm">
            <strong>Importante:</strong> Os documentos gerados são orçamentos comerciais e <strong>não substituem Nota Fiscal</strong> ou documentos tributários oficiais.
          </p>

          <h3 className="text-xl font-semibold text-gray-800 mt-6">4. Link público</h3>
          <p>
            Ao gerar o link de um orçamento, qualquer pessoa com esse link pode ver o orçamento, os dados da sua empresa exibidos nele e aceitá-lo ou recusá-lo.
            Envie o link apenas para quem deve recebê-lo.
          </p>

          <h3 className="text-xl font-semibold text-gray-800 mt-6">5. Propriedade Intelectual</h3>
          <p>
            O código, o design e a marca {APP_NAME} pertencem à DevStarter. Os dados dos seus orçamentos (textos e valores) pertencem a você.
          </p>

          <h3 className="text-xl font-semibold text-gray-800 mt-6">6. Disponibilidade</h3>
          <p>
            O {APP_NAME} é oferecido sem garantia de disponibilidade contínua. Podem ocorrer interrupções por manutenção, falhas de provedores ou eventos de força maior.
            Recomendamos guardar uma cópia em PDF dos orçamentos importantes.
          </p>

          <h3 className="text-xl font-semibold text-gray-800 mt-6">7. Encerramento da conta</h3>
          <p>
            Você pode pedir a exclusão da sua conta e dos seus orçamentos a qualquer momento pelo e-mail abaixo.
          </p>

          <h3 className="text-xl font-semibold text-gray-800 mt-6">8. Foro</h3>
          <p>
            Fica eleito o foro da comarca de Bauru/SP para dirimir quaisquer dúvidas oriundas destes termos, ressalvado o direito do consumidor de propor ação no foro do seu domicílio.
          </p>

          <h3 className="text-xl font-semibold text-gray-800 mt-6">9. Contato</h3>
          <p>
            Dúvidas? Fale conosco: <strong>{CONTACT_EMAIL}</strong>.
          </p>
        </div>
      </div>
    </div>
  );
}
