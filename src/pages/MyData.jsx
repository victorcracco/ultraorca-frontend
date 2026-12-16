import { useState, useEffect } from "react";
import { ImagePlus, LoaderCircle, Check } from "lucide-react";
import { supabase } from "../services/supabase";
import { useToast } from "../components/Toast";
import Header from "../components/Header";
import Button from "../components/Button";
import Input from "../components/Input";

export default function MyData() {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);

  // Estado para os campos separados
  const [formData, setFormData] = useState({
    company_name: "",
    cnpj: "",
    phone: "",
    cep: "",
    street: "",
    number: "",
    neighborhood: "",
    city: "",
    state: "",
    logo_url: null
  });

  const [previewUrl, setPreviewUrl] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);

    // 1. Tenta carregar do Supabase (Prioridade)
    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (profile) {
        setFormData({
          company_name: profile.company_name || user.user_metadata?.company_name || "",
          cnpj: profile.cnpj || "",
          phone: profile.phone || user.user_metadata?.whatsapp || "",
          cep: profile.cep || "",
          street: profile.street || "",
          number: profile.number || "",
          neighborhood: profile.neighborhood || "",
          city: profile.city || "",
          state: profile.state || "",
          logo_url: profile.logo_url || user.user_metadata?.avatar_url || null
        });
        setPreviewUrl(profile.logo_url || user.user_metadata?.avatar_url || null);
      } else {
        // Perfil ainda não existe — usa dados do cadastro
        setFormData(prev => ({
          ...prev,
          company_name: user.user_metadata?.company_name || "",
          phone: user.user_metadata?.whatsapp || "",
          logo_url: user.user_metadata?.avatar_url || null,
        }));
        setPreviewUrl(user.user_metadata?.avatar_url || null);
      }
    } else {
      // 2. Fallback: LocalStorage
      const localData = localStorage.getItem("orcasimples_dados_granulares");
      if (localData) {
        const parsed = JSON.parse(localData);
        setFormData(parsed);
        setPreviewUrl(parsed.logo_url);
      }
    }
    setLoading(false);
  }

  // --- BUSCA CEP (ViaCEP) ---
  const handleCepBlur = async (e) => {
    const cep = e.target.value.replace(/\D/g, '');

    if (cep.length === 8) {
      setCepLoading(true);
      try {
        const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
        const data = await response.json();

        if (!data.erro) {
          setFormData(prev => ({
            ...prev,
            street: data.logradouro,
            neighborhood: data.bairro,
            city: data.localidade,
            state: data.uf
          }));
          // Foca no número após carregar
          document.getElementById("numberInput").focus();
        } else {
          toast.warning("Não achamos esse CEP. Preencha o endereço à mão.");
        }
      } catch (error) {
        console.error("Erro ao buscar CEP:", error);
      } finally {
        setCepLoading(false);
      }
    }
  };

  // --- VALIDAÇÃO CNPJ ---
  const validateCNPJ = (cnpj) => {
    const c = cnpj.replace(/\D/g, '');
    if (c.length !== 14) return false;
    if (/^(\d)\1{13}$/.test(c)) return false;
    const calc = (weights) => {
      let sum = 0;
      for (let i = 0; i < weights.length; i++) sum += parseInt(c[i]) * weights[i];
      const r = sum % 11;
      return r < 2 ? 0 : 11 - r;
    };
    const d1 = calc([5,4,3,2,9,8,7,6,5,4,3,2]);
    if (d1 !== parseInt(c[12])) return false;
    const d2 = calc([6,5,4,3,2,9,8,7,6,5,4,3,2]);
    return d2 === parseInt(c[13]);
  };

  // --- MÁSCARAS ---
  const formatCNPJ = (v) => v.replace(/\D/g, '').replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2').substr(0, 18);
  const formatPhone = (v) => v.replace(/\D/g, '').replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2').substr(0, 15);
  const formatCEP = (v) => v.replace(/\D/g, '').replace(/^(\d{5})(\d)/, '$1-$2').substr(0, 9);

  const handleChange = (e) => {
    const { name, value } = e.target;
    let formattedValue = value;

    if (name === 'cnpj') formattedValue = formatCNPJ(value);
    if (name === 'phone') formattedValue = formatPhone(value);
    if (name === 'cep') formattedValue = formatCEP(value);

    setFormData(prev => ({ ...prev, [name]: formattedValue }));
  };

  // --- C5 / M9 FIX: Upload da logo para Supabase Storage (não base64) + revogar ObjectURL ---
  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Mostra preview local imediatamente
    const objectUrl = URL.createObjectURL(file);
    if (previewUrl && previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(objectUrl);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const ext = file.name.split('.').pop();
      const path = `${user.id}/logo.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('company-logos')
        .upload(path, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('company-logos')
        .getPublicUrl(path);

      // Atualiza o estado com a URL pública permanente (não base64)
      setFormData(prev => ({ ...prev, logo_url: publicUrl }));
      // Atualiza o preview para a URL pública (libera o blob da memória)
      URL.revokeObjectURL(objectUrl);
      setPreviewUrl(publicUrl);
    } catch (error) {
      console.error('Erro ao fazer upload da logo:', error);
      toast.error("Não deu para enviar a imagem. Tente de novo com um arquivo PNG ou JPG.");
      // Mantém o preview local em caso de erro
    }
  };

  // M9 FIX: garante limpeza do blob ao desmontar
  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- SALVAR ---
  const handleSave = async () => {
    if (!formData.company_name.trim()) {
      toast.error("Preencha o nome da empresa: ele aparece no topo de todo orçamento.");
      return;
    }
    if (formData.cnpj && !validateCNPJ(formData.cnpj)) {
      toast.error("Confira o CNPJ: os números não batem. Se não tiver, deixe em branco.");
      return;
    }

    setLoading(true);

    try {
      // 1. Monta o Endereço Completo (String única para o PDF ler facilmente)
      const fullAddress = `${formData.street}, ${formData.number}${formData.neighborhood ? ` - ${formData.neighborhood}` : ''} - ${formData.city}/${formData.state} - CEP: ${formData.cep}`;

      // 2. Prepara dados
      const profileData = {
        company_name: formData.company_name,
        cnpj: formData.cnpj,
        phone: formData.phone,
        // Dados granulares (para reabrir o form)
        cep: formData.cep,
        street: formData.street,
        number: formData.number,
        neighborhood: formData.neighborhood,
        city: formData.city,
        state: formData.state,
        // Endereço completo (para o PDF)
        address: fullAddress,
        logo_url: formData.logo_url,
        updated_at: new Date()
      };

      // 3. Salva no Supabase
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { error } = await supabase.from('profiles').upsert({ id: user.id, ...profileData });
        if (error) throw error;
      }

      // 4. Salva no LocalStorage (Backup e Offline)
      localStorage.setItem("orcasimples_dados_granulares", JSON.stringify(formData));

      // Salva formato legado para o PDF
      localStorage.setItem("orcasimples_dados", JSON.stringify({
        ...profileData,
        nomeEmpresa: formData.company_name,
        telefone: formData.phone,
        logo: formData.logo_url
      }));

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
      toast.success("Dados salvos. Os próximos orçamentos já saem com eles.");

    } catch (error) {
      console.error("Erro ao salvar:", error);
      toast.error("Não deu para salvar. Confira a internet e tente de novo.");
    } finally {
      setLoading(false);
    }
  };

  const enderecoPrevia = [
    [formData.street, formData.number].filter(Boolean).join(", "),
    formData.neighborhood,
    [formData.city, formData.state].filter(Boolean).join("/"),
  ]
    .filter(Boolean)
    .join(" - ");

  return (
    <div className="space-y-6">
      <Header title="Dados da empresa" description="Aparecem no topo de todo orçamento, no PDF e no link." />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
        {/* Logo e prévia (no celular, depois dos campos) */}
        <div className="order-2 space-y-4 lg:sticky lg:top-6 lg:order-none lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <section aria-labelledby="titulo-logo" className="panel p-5">
            <h2 id="titulo-logo" className="text-title text-ink">Sua logo</h2>
            <div className="mt-4 grid h-36 w-full place-items-center lg:aspect-[4/3] lg:h-auto overflow-hidden rounded-control border-[1.5px] border-dashed border-line-strong bg-canvas">
              {previewUrl ? (
                <img src={previewUrl} alt="Logo da empresa" className="h-full w-full object-contain p-3" />
              ) : (
                <ImagePlus size={40} strokeWidth={1.5} aria-hidden="true" className="text-ink-soft" />
              )}
            </div>
            <input id="logo-upload" type="file" accept="image/*" onChange={handleLogoUpload} className="peer sr-only" />
            <label
              htmlFor="logo-upload"
              className="mt-3 flex min-h-control cursor-pointer items-center justify-center gap-2 rounded-control border-[1.5px] border-ink bg-surface px-4 text-label text-ink transition-colors duration-fast hover:bg-ink/5 peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink"
            >
              <ImagePlus size={20} strokeWidth={2} aria-hidden="true" />
              {previewUrl ? "Trocar imagem" : "Carregar imagem"}
            </label>
            <p className="mt-2 text-caption text-ink-soft">PNG ou JPG. Fundo transparente fica melhor.</p>
          </section>

          <section aria-label="Prévia do topo do orçamento" className="slip bg-surface px-4 py-4">
            <p className="mb-3 text-caption text-ink-soft">Assim aparece no orçamento</p>
            <div className="flex items-start gap-3">
              {previewUrl && <img src={previewUrl} alt="" className="h-11 w-11 shrink-0 rounded-field object-contain" />}
              <div className="min-w-0">
                <p className="break-words text-body font-bold text-ink">{formData.company_name || "Nome da sua empresa"}</p>
                {formData.cnpj && <p className="num text-caption text-ink-soft">CNPJ {formData.cnpj}</p>}
                {formData.phone && <p className="num text-caption text-ink-soft">{formData.phone}</p>}
                {enderecoPrevia && <p className="text-caption text-ink-soft">{enderecoPrevia}</p>}
              </div>
            </div>
          </section>
        </div>

        {/* Formulário */}
        <form
          id="form-dados"
          className="order-1 space-y-6 lg:order-none lg:col-start-2 lg:row-start-1"
          onSubmit={(e) => {
            e.preventDefault();
            handleSave();
          }}
        >
          <section aria-labelledby="titulo-empresa" className="panel space-y-4 p-5">
            <h2 id="titulo-empresa" className="text-title text-ink">Empresa</h2>
            <Input
              label="Nome da empresa"
              name="company_name"
              autoComplete="organization"
              value={formData.company_name}
              onChange={handleChange}
              placeholder="Ex: Soluções Elétricas"
              hint="Pode ser o seu nome, se você trabalha por conta."
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="CNPJ"
                optional
                name="cnpj"
                inputMode="numeric"
                inputClassName="num"
                maxLength={18}
                value={formData.cnpj}
                onChange={handleChange}
                placeholder="00.000.000/0000-00"
              />
              <Input
                label="WhatsApp ou telefone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                inputClassName="num"
                maxLength={15}
                value={formData.phone}
                onChange={handleChange}
                placeholder="(00) 00000-0000"
              />
            </div>
          </section>

          <section aria-labelledby="titulo-endereco" className="panel space-y-4 p-5">
            <h2 id="titulo-endereco" className="text-title text-ink">Endereço</h2>
            <div className="grid grid-cols-[minmax(0,1fr)_5.5rem] gap-4 sm:grid-cols-[11rem_minmax(0,1fr)_5.5rem]">
              <Input
                label="CEP"
                name="cep"
                inputMode="numeric"
                autoComplete="postal-code"
                inputClassName="num"
                maxLength={9}
                value={formData.cep}
                onChange={handleChange}
                onBlur={handleCepBlur}
                placeholder="00000-000"
                hint={cepLoading ? "Buscando o endereço…" : "Preenche o resto sozinho."}
                suffix={cepLoading ? <LoaderCircle size={20} className="animate-spin" aria-hidden="true" /> : null}
                className="col-span-2 sm:col-span-1"
              />
              <Input label="Cidade" name="city" autoComplete="address-level2" value={formData.city} onChange={handleChange} />
              <Input label="UF" name="state" autoComplete="address-level1" maxLength={2} value={formData.state} onChange={handleChange} inputClassName="uppercase" />
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)_6.5rem] gap-4">
              <Input label="Rua" name="street" autoComplete="address-line1" value={formData.street} onChange={handleChange} placeholder="Nome da rua" />
              <Input id="numberInput" label="Número" name="number" inputMode="numeric" inputClassName="num" value={formData.number} onChange={handleChange} placeholder="123" />
            </div>
            <Input label="Bairro" name="neighborhood" value={formData.neighborhood} onChange={handleChange} />
          </section>

        </form>

        <Button
          type="submit"
          form="form-dados"
          size="lg"
          block
          loading={loading}
          icon={saveSuccess ? Check : undefined}
          className="order-3 lg:order-none lg:col-start-2 lg:row-start-2"
        >
          {loading ? "Salvando…" : saveSuccess ? "Dados salvos" : "Salvar alterações"}
        </Button>
      </div>
    </div>
  );
}
