import { Link } from "react-router-dom";
import Button from "../components/Button";
import BrandMark from "../components/icons/BrandMark";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas px-5 py-5 font-sans text-ink">
      <Link to="/" className="inline-flex min-h-touch items-center gap-2 self-start rounded-field text-title font-extrabold text-ink">
        <BrandMark size={26} paper="rgb(var(--c-ink))" ink="rgb(var(--c-surface))" />
        UltraOrça
      </Link>

      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
        <div className="slip bg-surface px-6 py-7 text-center">
          <p className="num text-caption text-ink-soft">Erro 404</p>
          <h1 className="mt-2 text-heading text-ink">Página não encontrada</h1>
          <p className="mt-2 text-body text-ink-soft">O endereço que você abriu não existe ou foi removido.</p>
          <div className="mt-6 space-y-3">
            <Button to="/app" block>
              Ir para o início do app
            </Button>
            <Button to="/" variant="secondary" block>
              Ir para o site
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
