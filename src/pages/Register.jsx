import React, { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { supabase } from "../services/supabase";
import ReCAPTCHA from "react-google-recaptcha";
import { useToast } from "../components/Toast";
import { ImagePlus } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import Button from "../components/Button";
import Input from "../components/Input";

const RECAPTCHA_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY;

export default function Register() {
  const navigate = useNavigate();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);

  const [captchaToken, setCaptchaToken] = useState(RECAPTCHA_KEY ? null : "bypass");
  const captchaRef = useRef(null);

  // Estado para a Logo
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);

  // Novos campos adicionados no estado
  const [formData, setFormData] = useState({
    personalName: "", // Nome da Pessoa (Dono)
    companyName: "",  // Nome da Empresa (Vai no PDF)
    address: "",      // Endereço (Vai no PDF)
    whatsapp: "",
    email: "",
    password: "",
    confirmPassword: "" // Campo de validação
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // M9 FIX: revoga a URL anterior antes de criar uma nova (evita memory leak)
      if (logoPreview) URL.revokeObjectURL(logoPreview);
      setLogoFile(file);
      setLogoPreview(URL.createObjectURL(file));
    }
  };

  // M9 FIX: revoga a ObjectURL ao desmontar o componente
  useEffect(() => {
    return () => {
      if (logoPreview && logoPreview.startsWith('blob:')) {
        URL.revokeObjectURL(logoPreview);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRegister = async (e) => {
    e.preventDefault();

    if (RECAPTCHA_KEY && !captchaToken) {
      toast.error("Marque “Não sou um robô” para continuar.");
      return;
    }

    // Mesma regra da troca de senha: 8 caracteres e pelo menos um número
    if (formData.password.length < 8) {
      toast.error("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }
    if (!/\d/.test(formData.password)) {
      toast.error("A senha precisa ter pelo menos um número.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      toast.error("As duas senhas estão diferentes. Digite de novo.");
      return;
    }

    setLoading(true);

    try {
      // 2. Cria o usuário no Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          ...(RECAPTCHA_KEY ? { captchaToken } : {}),
          // Salvamos tudo no metadata para facilitar
          data: {
            full_name: formData.personalName,   // Nome do usuário
            company_name: formData.companyName, // Nome da empresa
            address: formData.address,          // Endereço
            whatsapp: formData.whatsapp,
            avatar_url: null
          },
        },
      });

      if (authError) throw authError;

      const userId = authData.user?.id;

      // 3. Upload da Logo (se houver)
      if (userId && logoFile) {
        const fileExt = logoFile.name.split('.').pop();
        const fileName = `${userId}/logo.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('company-logos')
          .upload(fileName, logoFile);

        if (!uploadError) {
          const { data: { publicUrl } } = supabase.storage
            .from('company-logos')
            .getPublicUrl(fileName);

          // Atualiza o usuário e o perfil (o PDF lê a logo do perfil)
          await supabase.auth.updateUser({
            data: { avatar_url: publicUrl }
          });
          await supabase.from('profiles').update({ logo_url: publicUrl }).eq('id', userId);
        }
      }

      navigate("/app/new-budget");

    } catch (error) {
      console.error("Erro no cadastro:", error);
      toast.error(error.message || "Não deu para criar a conta. Tente de novo.");

      if (captchaRef.current) captchaRef.current.reset();
      setCaptchaToken(RECAPTCHA_KEY ? null : "bypass");

    } finally {
      setLoading(false);
    }
  };

  const senhaFraca = formData.password.length > 0 && (formData.password.length < 8 || !/\d/.test(formData.password));
  const senhasDiferentes = formData.confirmPassword.length > 0 && formData.password !== formData.confirmPassword;

  return (
    <AuthLayout
      title="Criar conta grátis"
      description="Com estes dados, seus orçamentos já saem com o nome da sua empresa."
      aside={{ titulo: "Seu primeiro orçamento sai em um minuto.", texto: "Grátis para começar: 5 orçamentos novos por mês, com PDF e link para o cliente aceitar." }}
      footer={
        <>
          Já tem conta?{" "}
          <Link to="/login" className="font-bold text-ink underline underline-offset-4">
            Entrar
          </Link>
        </>
      }
    >
      <Helmet>
        <title>Criar conta | UltraOrça</title>
      </Helmet>

      <form onSubmit={handleRegister} className="space-y-6">
        <fieldset className="space-y-4">
          <legend className="mb-3 text-title text-ink">Você e sua empresa</legend>
          <Input
            label="Seu nome"
            name="personalName"
            required
            autoComplete="name"
            value={formData.personalName}
            onChange={handleChange}
            placeholder="Ex: João Silva"
          />
          <Input
            label="Nome da empresa"
            name="companyName"
            required
            autoComplete="organization"
            value={formData.companyName}
            onChange={handleChange}
            placeholder="Ex: Silva Elétrica"
            hint="Aparece no topo do orçamento. Pode ser o seu nome."
          />
          <Input
            label="WhatsApp"
            name="whatsapp"
            type="tel"
            inputMode="tel"
            required
            autoComplete="tel"
            value={formData.whatsapp}
            onChange={handleChange}
            placeholder="(00) 00000-0000"
          />
          <Input
            label="Endereço"
            optional
            name="address"
            autoComplete="street-address"
            value={formData.address}
            onChange={handleChange}
            placeholder="Rua, número, bairro e cidade"
          />
          <div>
            <p className="mb-1.5 text-label text-ink">
              Logo <span className="font-normal text-ink-soft">(opcional)</span>
            </p>
            <div className="flex items-center gap-3">
              <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-field border-[1.5px] border-dashed border-line-strong bg-surface">
                {logoPreview ? (
                  <img src={logoPreview} alt="Prévia da logo" className="h-full w-full object-contain" />
                ) : (
                  <ImagePlus size={24} strokeWidth={1.75} aria-hidden="true" className="text-ink-soft" />
                )}
              </span>
              <input id="logo-cadastro" type="file" accept="image/*" className="peer sr-only" onChange={handleLogoChange} />
              <label
                htmlFor="logo-cadastro"
                className="inline-flex min-h-touch cursor-pointer items-center rounded-control border-[1.5px] border-ink px-4 text-label text-ink hover:bg-ink/5 peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink"
              >
                {logoPreview ? "Trocar imagem" : "Carregar imagem"}
              </label>
            </div>
          </div>
        </fieldset>

        <div className="border-t border-line pt-6">
        <fieldset className="space-y-4">
          <legend className="mb-3 text-title text-ink">Seu acesso</legend>
          <Input
            label="E-mail"
            name="email"
            type="email"
            inputMode="email"
            required
            autoComplete="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="seu@email.com"
          />
          <Input
            label="Senha"
            name="password"
            type={mostrarSenha ? "text" : "password"}
            required
            minLength={8}
            autoComplete="new-password"
            value={formData.password}
            onChange={handleChange}
            hint="Pelo menos 8 caracteres e 1 número."
            error={senhaFraca ? "Use pelo menos 8 caracteres e 1 número." : undefined}
          />
          <Input
            label="Repita a senha"
            name="confirmPassword"
            type={mostrarSenha ? "text" : "password"}
            required
            autoComplete="new-password"
            value={formData.confirmPassword}
            onChange={handleChange}
            error={senhasDiferentes ? "As duas senhas estão diferentes." : undefined}
          />
          <label className="inline-flex min-h-touch cursor-pointer items-center gap-2 text-label text-ink">
            <input type="checkbox" className="h-5 w-5 accent-ink" checked={mostrarSenha} onChange={(e) => setMostrarSenha(e.target.checked)} />
            Mostrar senhas
          </label>
        </fieldset>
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

        <div>
          <Button type="submit" size="lg" block loading={loading} disabled={!captchaToken}>
            {loading ? "Criando sua conta…" : "Criar minha conta"}
          </Button>
          {!captchaToken && !loading && (
            <p className="mt-2 text-center text-caption text-ink-soft">Marque “Não sou um robô” para continuar.</p>
          )}
          <p className="mt-3 text-center text-caption text-ink-soft">
            Leia os{" "}
            <Link to="/terms" className="underline underline-offset-2">Termos de uso</Link> e a{" "}
            <Link to="/privacy" className="underline underline-offset-2">Política de privacidade</Link>.
          </p>
        </div>
      </form>
    </AuthLayout>
  );
}
