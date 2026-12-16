import { useState, useEffect } from "react";
import { supabase } from "../services/supabase";
import { useNavigate } from "react-router-dom";
import { useToast } from "../components/Toast";
import { Helmet } from "react-helmet-async";
import AuthLayout from "../components/AuthLayout";
import Button from "../components/Button";
import Input from "../components/Input";

export default function UpdatePassword() {
  const toast = useToast();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) navigate("/");
    });
  }, [navigate]);

  const isWeak = password.length > 0 && (password.length < 8 || !/\d/.test(password));
  const mismatch = confirm.length > 0 && password !== confirm;

  const handleUpdate = async (e) => {
    e.preventDefault();

    if (password.length < 8) {
      toast.error("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }
    if (!/\d/.test(password)) {
      toast.error("A senha precisa ter pelo menos um número.");
      return;
    }
    if (password !== confirm) {
      toast.error("As duas senhas estão diferentes. Digite de novo.");
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      toast.error("Não deu para salvar a senha nova: " + error.message);
    } else {
      toast.success("Senha nova salva.");
      navigate("/app");
    }
    setLoading(false);
  };

  return (
    <AuthLayout
      title="Criar senha nova"
      description="Escolha uma senha que você lembre. Ela vale a partir de agora."
      back={null}
      aside={{ titulo: "Pronto para voltar aos seus orçamentos." }}
    >
      <Helmet>
        <title>Senha nova | UltraOrça</title>
      </Helmet>

      <form onSubmit={handleUpdate} className="space-y-5">
        <Input
          label="Senha nova"
          type={mostrarSenha ? "text" : "password"}
          required
          minLength={8}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          hint="Pelo menos 8 caracteres e 1 número."
          error={isWeak ? "Use pelo menos 8 caracteres e 1 número." : undefined}
        />
        <Input
          label="Repita a senha nova"
          type={mostrarSenha ? "text" : "password"}
          required
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={mismatch ? "As duas senhas estão diferentes." : undefined}
        />
        <label className="inline-flex min-h-touch cursor-pointer items-center gap-2 text-label text-ink">
          <input type="checkbox" className="h-5 w-5 accent-ink" checked={mostrarSenha} onChange={(e) => setMostrarSenha(e.target.checked)} />
          Mostrar senhas
        </label>
        <Button type="submit" size="lg" block loading={loading} disabled={isWeak || mismatch}>
          {loading ? "Salvando…" : "Salvar senha nova"}
        </Button>
      </form>
    </AuthLayout>
  );
}
