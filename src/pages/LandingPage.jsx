import React from "react";
import { Helmet } from "react-helmet-async";
import {
  SiteHeader,
  Hero,
  StepsSection,
  ComparisonSection,
  CaixaSection,
  PricingSection,
  FaqSection,
  ClosingFooter,
} from "../components/landing/LandingParts";

// Página inicial ("/"). É pré-renderizada no build (entry-server.jsx), então o
// render não pode tocar em window, document nem localStorage.
export default function LandingPage() {
  return (
    <div className="bg-canvas font-sans text-ink">
      <Helmet>
        <title>UltraOrça | Orçamentos Profissionais em Segundos</title>
        <meta
          name="description"
          content="Crie orçamentos profissionais em PDF com sua logo pelo celular e envie no WhatsApp. Comece grátis, sem cartão: 5 orçamentos por mês. Pro ilimitado por R$ 19,90."
        />
      </Helmet>

      <SiteHeader />
      <main id="conteudo">
        <Hero
          title="Orçamentos para prestador de serviço"
          lead="Monte o orçamento com a sua logo, mande no WhatsApp e veja quando o cliente aceita pelo link."
        />
        <StepsSection />
        <ComparisonSection />
        <CaixaSection />
        <PricingSection />
        <FaqSection />
      </main>
      <ClosingFooter />
    </div>
  );
}
