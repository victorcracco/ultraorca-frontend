import React, { useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { supabase } from "../services/supabase";
import ReCAPTCHA from "react-google-recaptcha";
import { useToast } from "../components/Toast";
import AuthLayout from "../components/AuthLayout";
import Button from "../components/Button";
import Input from "../components/Input";
import { AlertCircle } from "lucide-react";

const RECAPTCHA_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY;

export default function Login() {
  const navigate = useNavigate();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);

  // Se não há chave configurada, captcha é ignorado (dev/sem chave)
  const [captchaToken, setCaptchaToken] = useState(RECAPTCHA_KEY ? null : "bypass");
  const captchaRef = useRef(null);

  const handleLogin = async (e) => {
    e.preventDefault();

    if (RECAPTCHA_KEY && !captchaToken) {
      toast.error("Marque “Não sou um robô” para continuar.");
      return;
    }

    setLoading(true);
    setLoginError("");

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
        options: RECAPTCHA_KEY ? { captchaToken } : undefined,
      });

      if (error) throw error;
      navigate("/app");

    } catch (error) {
      console.error("Erro login:", error);
      const msg = "E-mail ou senha não conferem. Confira e tente de novo.";
      setLoginError(msg); // aviso no próprio formulário (role="alert"), sem toast repetido

      if (captchaRef.current) captchaRef.current.reset();
      setCaptchaToken(RECAPTCHA_KEY ? null : "bypass");

    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Entrar"
      description="Acesse seus orçamentos, clientes e o seu caixa."
      aside={{ titulo: "Seus orçamentos esperando por você.", texto: "Veja quem aceitou, registre pagamentos e mande o próximo." }}
      footer={
        <>
          Ainda não tem conta?{" "}
          <Link to="/register" className="font-bold text-ink underline underline-offset-4">
            Criar conta grátis
          </Link>
        </>
      }
    >
      <Helmet>
        <title>Entrar | UltraOrça</title>
      </Helmet>

      <form onSubmit={handleLogin} className="space-y-5">
        {loginError && (
          <p role="alert" className="flex items-start gap-2 rounded-control bg-danger-soft px-4 py-3 text-body font-semibold text-danger-strong">
            <AlertCircle size={20} strokeWidth={2.25} aria-hidden="true" className="mt-0.5 shrink-0" />
            {loginError}
          </p>
        )}

        <Input
          label="E-mail"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          placeholder="seu@email.com"
          value={email}
          onChange={(e) => { setEmail(e.target.value); setLoginError(""); }}
        />

        <div>
          <Input
            label="Senha"
            type={mostrarSenha ? "text" : "password"}
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setLoginError(""); }}
          />
          <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4">
            <label className="inline-flex min-h-touch cursor-pointer items-center gap-2 text-label text-ink">
              <input type="checkbox" className="h-5 w-5 accent-ink" checked={mostrarSenha} onChange={(e) => setMostrarSenha(e.target.checked)} />
              Mostrar senha
            </label>
            <Link to="/forgot-password" className="inline-flex min-h-touch items-center text-label text-ink underline underline-offset-4">
              Esqueci a senha
            </Link>
          </div>
        </div>

        {/* ReCAPTCHA — só renderiza se a chave estiver configurada */}
        {RECAPTCHA_KEY && (
          <div className="flex justify-center">
            <ReCAPTCHA
              ref={captchaRef}
              sitekey={RECAPTCHA_KEY}
              onChange={(token) => setCaptchaToken(token)}
            />
          </div>
        )}

        <Button type="submit" size="lg" block loading={loading} disabled={!captchaToken}>
          {loading ? "Entrando…" : "Entrar"}
        </Button>
        {!captchaToken && !loading && (
          <p className="text-center text-caption text-ink-soft">Marque “Não sou um robô” para continuar.</p>
        )}
      </form>
    </AuthLayout>
  );
}
