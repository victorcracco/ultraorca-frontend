import React, { Suspense, useState, useEffect, useRef } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Menu, X, LogOut, Shield, LifeBuoy, LoaderCircle } from "lucide-react";
import { supabase } from "../services/supabase";
import NotificationBell from "./NotificationBell";
import BrandMark from "./icons/BrandMark";
import { IconButton } from "./Button";
import { NAV_GRUPOS, linkSuporte } from "./navigation";
import { cx } from "../utils/cx";

function Marca({ className }) {
  return (
    <span className={cx("flex items-center gap-2.5", className)}>
      <BrandMark size={26} paper="rgb(var(--c-surface))" ink="rgb(var(--c-ink))" />
      <span className="text-title font-extrabold tracking-tight text-surface">UltraOrça</span>
    </span>
  );
}

const itemClass = ({ isActive }) =>
  cx(
    "flex min-h-touch items-center gap-3 rounded-field px-3 text-body font-semibold transition-colors duration-fast ease-out",
    isActive ? "bg-surface text-ink" : "text-surface/85 hover:bg-surface/10 hover:text-surface"
  );

export default function Layout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const drawerRef = useRef(null);
  const menuButtonRef = useRef(null);

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location]);

  // Menu do celular: Esc fecha e o foco vai para dentro dele
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    drawerRef.current?.querySelector("a, button")?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") setIsMobileMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const botao = menuButtonRef.current;
    return () => {
      document.removeEventListener("keydown", onKey);
      botao?.focus();
    };
  }, [isMobileMenuOpen]);

  // Verifica se é Admin consultando a coluna is_admin no banco
  useEffect(() => {
    let isMounted = true;
    async function checkAdmin() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const { data: profile } = await supabase
          .from('profiles')
          .select('is_admin')
          .eq('id', user.id)
          .single();
        if (isMounted) setIsAdmin(profile?.is_admin === true);
      } catch { /* silencioso */ }
    }
    checkAdmin();
    return () => { isMounted = false; };
  }, []);

  // M8: Logout real do Supabase
  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  const navContent = (comSino) => (
    <>
      <nav aria-label="Menu principal" className="flex-1 overflow-y-auto px-3 py-4">
        {NAV_GRUPOS.map((grupo) => (
          <div key={grupo.titulo} className="mb-5">
            <p className="mb-1.5 px-3 text-caption text-surface/70">{grupo.titulo}</p>
            <ul className="space-y-0.5">
              {grupo.itens.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.path}>
                    <NavLink to={item.path} end={item.exact} className={itemClass}>
                      <Icon size={22} strokeWidth={2} aria-hidden="true" className="shrink-0" />
                      {item.nome}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

        {isAdmin && (
          <NavLink to="/app/admin" className={itemClass}>
            <Shield size={22} strokeWidth={2} aria-hidden="true" className="shrink-0" />
            Admin
          </NavLink>
        )}
      </nav>

      <div className="space-y-0.5 border-t border-surface/15 px-3 py-3">
        {comSino && (
          <div className="flex min-h-touch items-center gap-1 pr-3">
            <NotificationBell dropUp tone="dark" align="left" />
            <span className="text-body font-semibold text-surface/85">Notificações</span>
          </div>
        )}
        <a
          href={linkSuporte()}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-touch items-center gap-3 rounded-field px-3 text-body font-semibold text-surface/85 hover:bg-surface/10 hover:text-surface"
        >
          <LifeBuoy size={22} strokeWidth={2} aria-hidden="true" className="shrink-0" />
          Falar com o suporte
        </a>
        <button
          type="button"
          onClick={handleLogout}
          className="flex min-h-touch w-full items-center gap-3 rounded-field px-3 text-body font-semibold text-surface/85 hover:bg-surface/10 hover:text-surface"
        >
          <LogOut size={22} strokeWidth={2} aria-hidden="true" className="shrink-0" />
          Sair
        </button>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-canvas font-sans text-ink">
      {/* Primeiro Tab: pula o menu e vai direto para a tela */}
      <a
        href="#conteudo-app"
        className="sr-only rounded-control bg-ink px-4 py-3 font-bold text-surface focus:not-sr-only focus:fixed focus:left-4 focus:top-2 focus:z-toast"
      >
        Pular para o conteúdo
      </a>
      {/* TRILHO LATERAL (desktop) */}
      <aside className="on-dark fixed z-header hidden h-full w-64 flex-col bg-ink md:flex">
        <div className="flex h-[4.5rem] items-center px-6">
          <Marca />
        </div>
        {navContent(true)}
      </aside>

      {/* MENU DO CELULAR (gaveta) */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-drawer bg-ink/50 animate-fade-in md:hidden" onClick={() => setIsMobileMenuOpen(false)} aria-hidden="true" />
      )}
      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className={cx(
          "on-dark fixed left-0 top-0 z-drawer flex h-full w-[min(20rem,86vw)] flex-col bg-ink transition-[transform,visibility] duration-slow ease-out md:hidden",
          isMobileMenuOpen ? "translate-x-0" : "invisible -translate-x-full"
        )}
      >
        <div className="flex h-[3.75rem] items-center justify-between pl-5 pr-2">
          <Marca />
          <IconButton icon={X} label="Fechar menu" tone="dark" onClick={() => setIsMobileMenuOpen(false)} />
        </div>
        {navContent(false)}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col md:ml-64">
        {/* BARRA DO APP (celular) */}
        <header className="on-dark sticky top-0 z-header flex h-[3.75rem] items-center gap-1 bg-ink px-2 md:hidden">
          <IconButton
            ref={menuButtonRef}
            icon={Menu}
            label="Abrir menu"
            tone="dark"
            onClick={() => setIsMobileMenuOpen(true)}
            aria-expanded={isMobileMenuOpen}
          />
          <Marca className="flex-1" />
          <NotificationBell tone="dark" align="right" />
        </header>

        {/* CONTEÚDO */}
        <main id="conteudo-app" tabIndex={-1} className="w-full flex-1 px-4 pt-5 pb-nav focus:outline-none md:px-10 md:pb-12 md:pt-9">
          <div className="mx-auto w-full max-w-[70rem]">
            {/* A moldura fica na tela enquanto a página seguinte carrega */}
            <Suspense
              fallback={
                <div className="flex h-[50vh] items-center justify-center text-ink-soft" role="status" aria-label="Carregando">
                  <LoaderCircle size={32} strokeWidth={2} className="animate-spin" aria-hidden="true" />
                </div>
              }
            >
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}
