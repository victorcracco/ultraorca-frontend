import React from "react";
import { Helmet } from "react-helmet-async";
import {
  SiteHeader,
  Hero,
  StepsSection,
  ComparisonSection,
  PricingSection,
  ClosingFooter,
} from "../components/landing/LandingParts";

// Página dos anúncios ("/comecar"): uma ação só (criar a conta), sem menu.
export default function LandingPageAds() {
  return (
    <div className="bg-canvas font-sans text-ink">
      <Helmet>
        <title>UltraOrça — Orçamentos Profissionais em PDF para Prestadores de Serviço</title>
        <meta
          name="description"
          content="Crie orçamentos profissionais em PDF com logo, itens e total em menos de 1 minuto. Mande o link direto no WhatsApp. Comece grátis, sem cartão."
        />
      </Helmet>

      <SiteHeader minimal />
      <main id="conteudo">
        <Hero
          title="Orçamento com sua logo, pelo celular"
          lead="Para eletricista, pintor, encanador e quem mais cobra por serviço. Monte, mande no WhatsApp e o cliente aceita pelo link."
          comoFunciona={false}
        />
        <ComparisonSection />
        <StepsSection />
        <PricingSection />
      </main>
      <ClosingFooter source="comecar" />
    </div>
  );
}
