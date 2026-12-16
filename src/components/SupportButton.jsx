import React from "react";
import { useLocation } from "react-router-dom";
import WhatsAppIcon from "./icons/WhatsAppIcon";
import { linkSuporte } from "./navigation";
import { cx } from "../utils/cx";

export default function SupportButton() {
  const { pathname } = useLocation();

  // O link do orçamento é do prestador para o cliente dele: lá o suporte do UltraOrça não aparece.
  if (pathname.startsWith("/orcamento/")) return null;

  // Dentro do app o suporte mora no menu (trilho no desktop, gaveta no celular).
  if (pathname.startsWith("/app")) return null;

  // Nas landings o suporte está nas Dúvidas e no rodapé; o botão flutuante cobria o texto no celular.
  if (pathname === "/" || pathname === "/comecar") return null;

  return (
    <a
      href={linkSuporte()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Falar com o suporte do UltraOrça no WhatsApp"
      className={cx(
        "fixed bottom-5 right-5 z-fab items-center gap-2 rounded-full border border-surface/30 bg-ink text-surface shadow-raise transition-[background-color,transform] duration-fast ease-out hover:bg-ink/90 active:scale-[0.97]",
        "flex h-14 w-14 justify-center md:h-12 md:w-auto md:px-5"
      )}
    >
      <WhatsAppIcon size={24} />
      <span className="hidden text-label md:inline">Suporte</span>
    </a>
  );
}
