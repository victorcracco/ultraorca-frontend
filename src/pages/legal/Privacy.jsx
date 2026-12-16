import React from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";

export default function Privacy() {
  const APP_NAME = "UltraOrça";
  const CONTACT_EMAIL = "contato@devstarter.com.br";
  const LAST_UPDATE = "3 de novembro de 2026";

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <Helmet>
        <title>Política de Privacidade | {APP_NAME}</title>
      </Helmet>

      <div className="max-w-3xl mx-auto bg-white p-8 rounded-xl shadow-sm border border-gray-200">
        <div className="mb-6 border-b pb-4">
          <Link to="/" className="text-blue-600 text-sm hover:underline">← Voltar para o início</Link>
          <h1 className="text-3xl font-bold text-gray-900 mt-2">Política de Privacidade</h1>
          <p className="text-gray-500 text-sm">Em conformidade com a LGPD · Última atualização: {LAST_UPDATE}</p>
        </div>

        <div className="prose prose-blue max-w-none text-gray-700 space-y-4">
          <p>
            Esta política descreve como o <strong>{APP_NAME}</strong>, mantido pela <strong>DevStarter</strong>, trata os seus dados pessoais.
            Para qualquer assunto sobre seus dados, escreva para <strong>{CONTACT_EMAIL}</strong>.
          </p>

          <h3 className="text-xl font-semibold text-gray-800 mt-6">1. Dados que coletamos</h3>
          <ul className="list-disc pl-5 space-y-2">
            <li><strong>Cadastro:</strong> seu nome, e-mail, WhatsApp, nome e endereço da empresa e, se você enviar, logo e CNPJ. Esses dados aparecem nos seus orçamentos.</li>
            <li><strong>Seus clientes:</strong> os dados que você coloca nos orçamentos (nome e endereço do cliente, itens e valores) ficam guardados no seu histórico. Nós não entramos em contato com seus clientes.</li>
            <li><strong>No seu navegador:</strong> guardamos a sessão de login e o rascunho do orçamento em andamento, para você não perder o que digitou.</li>
          </ul>

          <h3 className="text-xl font-semibold text-gray-800 mt-6">2. Para que usamos</h3>
          <p>
            Para manter sua conta, gerar seus orçamentos e links, enviar e-mails de acesso (como a redefinição de senha) e prestar suporte.
            Não vendemos seus dados e não os usamos para anúncios. Se você assinar o Pro, nome, CPF e e-mail são enviados ao Asaas, que processa o pagamento; os dados de cartão ficam só com o Asaas.
          </p>

          <h3 className="text-xl font-semibold text-gray-800 mt-6">3. Quem pode ver</h3>
          <p>
            Seus orçamentos ficam visíveis só para você, com o seu login. Quando você gera o link de um orçamento, quem tiver esse link vê aquele orçamento e os dados da empresa exibidos nele.
          </p>

          <h3 className="text-xl font-semibold text-gray-800 mt-6">4. Com quem compartilhamos</h3>
          <ul className="list-disc pl-5 space-y-2">
            <li><strong>Supabase:</strong> banco de dados, login e armazenamento das logos, em servidores nos Estados Unidos.</li>
            <li><strong>Vercel:</strong> hospedagem do site.</li>
            <li><strong>Google reCAPTCHA:</strong> verificação contra robôs na tela de cadastro.</li>
          </ul>

          <h3 className="text-xl font-semibold text-gray-800 mt-6">5. Seus direitos e exclusão</h3>
          <p>
            Você pode pedir acesso, correção, exportação ou exclusão completa da sua conta e de todos os orçamentos a qualquer momento, pelo e-mail <strong>{CONTACT_EMAIL}</strong>.
            Mantemos os dados enquanto a conta existir.
          </p>
        </div>
      </div>
    </div>
  );
}
