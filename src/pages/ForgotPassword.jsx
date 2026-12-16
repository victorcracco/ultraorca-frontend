import { useState, useRef } from "react";
import { supabase } from "../services/supabase";
import { Link } from "react-router-dom";
import ReCAPTCHA from "react-google-recaptcha";
import { useToast } from "../components/Toast";
import { Helmet } from "react-helmet-async";
import { MailCheck } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import Button from "../components/Button";
import Input from "../components/Input";

const RECAPTCHA_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY;

const ERROR_MESSAGES = {
  "User not found": "Não achamos uma conta com esse e-mail.",
  "Email rate limit exceeded": "Muitas tentativas. Aguarde alguns minutos.",
  "For security purposes, you can only request this once every 60 seconds":
    "Aguarde 60 segundos antes de solicitar novamente.",
};

export default function ForgotPassword() {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [enviadoPara, setEnviadoPara] = useState("");
  const [captchaToken, setCaptchaToken] = useState(RECAPTCHA_KEY ? null : "bypass");
  const captchaRef = useRef(null);

  const handleReset = async (e) => {
    e.preventDefault();

    if (RECAPTCHA_KEY && !captchaToken) {
      toast.error("Marque “Não sou um robô” para continuar.");
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/update-password`,
      ...(RECAPTCHA_KEY ? { captchaToken } : {}),
    });

    setLoading(false);

    if (captchaRef.current) captchaRef.current.reset();
    setCaptchaToken(RECAPTCHA_KEY ? null : "bypass");

    if (error) {
      const friendlyMsg = ERROR_MESSAGES[error.message] || "Não deu para enviar o link. Tente de novo.";
      toast.error(friendlyMsg);
    } else {
      toast.success("Se este e-mail estiver cadastrado, você receberá o link em instantes.");
      setEnviadoPara(email);
      setEmail("");
    }
  };

  return (
    <AuthLayout
      title="Recuperar a senha"
      description="Digite o e-mail da sua conta. Vamos mandar um link para você criar uma senha nova."
      back={{ to: "/login", label: "Voltar para o login" }}
      aside={{ titulo: "Acontece. Em dois minutos você está de volta." }}
    >
      <Helmet>
        <title>Recuperar a senha | UltraOrça</title>
      </Helmet>

      {enviadoPara && (
        <div role="status" className="mb-6 flex items-start gap-3 rounded-control bg-accent-soft p-4 text-ink">
          <MailCheck size={22} strokeWidth={2} aria-hidden="true" className="mt-0.5 shrink-0 text-accent" />
          <p className="text-body">
            Se <strong className="break-all font-bold">{enviadoPara}</strong> tiver conta, o link chega em instantes. Confira também a
            caixa de spam.
          </p>
        </div>
      )}

      <form onSubmit={handleReset} className="space-y-5">
        <Input
          label="E-mail"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          placeholder="seu@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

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
          {loading ? "Enviando…" : enviadoPara ? "Enviar de novo" : "Enviar link"}
        </Button>
        {!captchaToken && !loading && (
          <p className="text-center text-caption text-ink-soft">Marque “Não sou um robô” para continuar.</p>
        )}
      </form>

      <p className="mt-6 text-center text-body text-ink-soft">
        Lembrou?{" "}
        <Link to="/login" className="font-bold text-ink underline underline-offset-4">
          Entrar
        </Link>
      </p>
    </AuthLayout>
  );
}
