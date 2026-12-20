import React from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";

export default function Privacy() {
  const APP_NAME = "UltraOrça";
  const CONTACT_EMAIL = "contato@devstarter.com.br";
  const LAST_UPDATE = "19 de dezembro de 2026";

  return (
    <div className="min-h-dvh bg-canvas px-4 py-8 font-sans text-ink sm:px-6 sm:py-12">
      <Helmet>
        <title>Política de Privacidade | {APP_NAME}</title>
      </Helmet>

      <div className="panel mx-auto max-w-3xl px-5 py-8 sm:px-10">
        <div className="mb-8 border-b border-line pb-5">
          <Link to="/" className="inline-flex min-h-touch items-center rounded-field text-label text-ink underline underline-offset-4">Voltar para o início</Link>
          <h1 className="mt-3 text-heading text-ink md:text-display">Política de Privacidade</h1>
          <p className="mt-1 text-caption text-ink-soft">Em conformidade com a LGPD · Última atualização: {LAST_UPDATE}</p>
        </div>

        <div className="max-w-[68ch] space-y-4 text-body leading-relaxed text-ink [&_a]:font-semibold [&_a]:underline [&_a]:underline-offset-2 [&_strong]:font-bold">
          <p>
            Esta política descreve como o <strong>{APP_NAME}</strong>, mantido pela <strong>DevStarter</strong>, trata os seus dados pessoais.
            Para qualquer assunto sobre seus dados, escreva para <strong>{CONTACT_EMAIL}</strong>.
          </p>

          <h3 className="pt-4 text-title text-ink">1. Dados que coletamos</h3>
          <ul className="list-disc space-y-2 pl-6 marker:text-ink-soft">
            <li><strong>Cadastro:</strong> seu nome, e-mail, WhatsApp, nome e endereço da empresa e, se você enviar, logo e CNPJ. Esses dados aparecem nos seus orçamentos.</li>
            <li><strong>Seus clientes:</strong> os dados que você coloca nos orçamentos (nome e endereço do cliente, itens e valores) ficam guardados no seu histórico. Nós não entramos em contato com seus clientes.</li>
            <li><strong>No seu navegador:</strong> guardamos a sessão de login e o rascunho do orçamento em andamento, para você não perder o que digitou.</li>
          </ul>

          <h3 className="pt-4 text-title text-ink">2. Para que usamos</h3>
          <p>
            Para manter sua conta, gerar seus orçamentos e links, enviar e-mails de acesso (como a redefinição de senha) e prestar suporte.
            Não vendemos seus dados e não os usamos para anúncios. Se você assinar o Pro, seu e-mail e o identificador da sua conta são enviados ao Mercado Pago, que processa o pagamento; os dados de cartão e do pagamento ficam só com o Mercado Pago.
          </p>

          <h3 className="pt-4 text-title text-ink">3. Quem pode ver</h3>
          <p>
            Seus orçamentos ficam visíveis só para você, com o seu login. Quando você gera o link de um orçamento, quem tiver esse link vê aquele orçamento e os dados da empresa exibidos nele.
          </p>

          <h3 className="pt-4 text-title text-ink">4. Com quem compartilhamos</h3>
          <ul className="list-disc space-y-2 pl-6 marker:text-ink-soft">
            <li><strong>Supabase:</strong> banco de dados, login e armazenamento das logos, em servidores nos Estados Unidos.</li>
            <li><strong>Vercel:</strong> hospedagem do site.</li>
            <li><strong>Google reCAPTCHA:</strong> verificação contra robôs na tela de cadastro.</li>
          </ul>

          <h3 className="pt-4 text-title text-ink">5. Seus direitos e exclusão</h3>
          <p>
            Você pode pedir acesso, correção, exportação ou exclusão completa da sua conta e de todos os orçamentos a qualquer momento, pelo e-mail <strong>{CONTACT_EMAIL}</strong>.
            Mantemos os dados enquanto a conta existir.
          </p>
        </div>
      </div>
    </div>
  );
}
