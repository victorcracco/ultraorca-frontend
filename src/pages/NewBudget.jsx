import { useState, useEffect } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import {
  Plus, Calculator, Trash2, ChevronDown, FileDown, MessageSquareText, Save, Copy, Check,
  ExternalLink, History, Lock, RotateCcw, TriangleAlert, LoaderCircle, CircleCheck,
} from "lucide-react";
import ProductSelector from "../components/ProductSelector";
import Header from "../components/Header";
import Button from "../components/Button";
import { IconButton } from "../components/Button";
import Input, { Select } from "../components/Input";
import Sheet from "../components/Sheet";
import WhatsAppIcon from "../components/icons/WhatsAppIcon";
import { money } from "../utils/format";
import { cx } from "../utils/cx";
import { supabase } from "../services/supabase";
import { saveBudget, getBudgetById, toggleBudgetPublic, getMyPlan, isFreeLimitError, FREE_MONTHLY_LIMIT } from "../services/budgetService";
import { useToast } from "../components/Toast";
import ConfirmModal from "../components/ConfirmModal";
import PriceCalculator from "../components/PriceCalculator";
import { ensureClient, searchClients, whatsappLink } from "../services/clientService";

export default function NewBudget() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const editId = searchParams.get("id");
  const [confirmModal, setConfirmModal] = useState({ open: false, message: "", onConfirm: null, confirmLabel: "Confirmar" });

  // --- ESTADOS DO ORÇAMENTO ---
  const [budgetId, setBudgetId] = useState(null);
  const [displayId, setDisplayId] = useState(null);

  const [client, setClient] = useState("");
  const [clientAddress, setClientAddress] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientSuggestions, setClientSuggestions] = useState([]);
  const [showCalculator, setShowCalculator] = useState(false);
  const [items, setItems] = useState([]);
  const [products, setProducts] = useState([]);

  // --- CONFIGURAÇÕES VISUAIS ---
  const [layout, setLayout] = useState("modern");
  const [primaryColor, setPrimaryColor] = useState("#2563eb");
  const [validityDays, setValidityDays] = useState("15");

  // --- ESTADOS DE CONTROLE ---
  const [companyData, setCompanyData] = useState(null);
  const [saveFeedback, setSaveFeedback] = useState("");

  // --- ESTADOS DE CARREGAMENTO ---
  const [loadingSave, setLoadingSave] = useState(false);
  const [loadingPDF, setLoadingPDF] = useState(false);
  const [loadingLink, setLoadingLink] = useState(false);
  const [publicLink, setPublicLink] = useState(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const [isVerifying, setIsVerifying] = useState(true);

  const [draftRestored, setDraftRestored] = useState(false);

  // --- APRESENTAÇÃO ---
  const [showDocOptions, setShowDocOptions] = useState(false); // "Como o documento sai" começa fechado
  const [linkSheetOpen, setLinkSheetOpen] = useState(false);
  const [lastAddedId, setLastAddedId] = useState(null); // foca o item manual recém-criado

  // --- PLANO: grátis tem até 5 orçamentos novos por mês ---
  const [plan, setPlan] = useState(null);
  const [limitReached, setLimitReached] = useState(false);
  const isPro = !!plan?.is_pro;

  const refreshPlan = async () => {
    const myPlan = await getMyPlan();
    setPlan(myPlan);
    return myPlan;
  };

  // Vincula o orçamento ao cadastro do cliente (cria o cliente se for novo).
  const withClient = async (data) => {
    try {
      const clientId = await ensureClient({ name: client, phone: clientPhone, address: clientAddress });
      return { ...data, clientId };
    } catch {
      return data;
    }
  };

  const handleClientChange = async (value) => {
    setClient(value);
    if (value.trim().length < 2) {
      setClientSuggestions([]);
      return;
    }
    const found = await searchClients(value);
    setClientSuggestions(found.filter((c) => c.name.toLowerCase() !== value.trim().toLowerCase()));
  };

  const pickClient = (c) => {
    setClient(c.name);
    if (c.phone) setClientPhone(c.phone);
    if (c.address) setClientAddress(c.address);
    setClientSuggestions([]);
  };

  const handleLimitError = () => {
    setLimitReached(true);
    toast.warning(`Você usou os ${FREE_MONTHLY_LIMIT} orçamentos grátis deste mês. Assine o Pro para continuar.`);
  };

  const colorOptions = [
    { name: "Azul", value: "#2563eb" },
    { name: "Índigo", value: "#4f46e5" },
    { name: "Verde", value: "#16a34a" },
    { name: "Esmeralda", value: "#059669" },
    { name: "Vermelho", value: "#dc2626" },
    { name: "Laranja", value: "#ea580c" },
    { name: "Preto", value: "#111827" },
    { name: "Cinza", value: "#4b5563" },
  ];

  // ==================================================================================
  // 1. CARREGAMENTO INICIAL
  // ==================================================================================
  useEffect(() => {
    async function initializePage() {
      setIsVerifying(true);

      try {
        // A. Carrega o perfil da empresa
        const profileResult = await supabase.auth.getUser().then(({ data: { user } }) => {
          if (!user) return null;
          return supabase.from("profiles").select("*").eq("id", user.id).single()
            .then(({ data }) => data);
        });

        if (profileResult) {
          setCompanyData(profileResult);
          if (profileResult.primary_color) setPrimaryColor(profileResult.primary_color);
        } else {
          // Fallback: LocalStorage
          const savedData = localStorage.getItem("orcasimples_dados");
          if (savedData) {
            try {
              const parsed = JSON.parse(savedData);
              setCompanyData(parsed);
              if (parsed.corPadrao) setPrimaryColor(parsed.corPadrao);
              if (parsed.validadePadrao) setValidityDays(parsed.validadePadrao);
            } catch { /* dado salvo inválido: ignora */ }
          }
        }

        // B. Plano e uso do mês
        const myPlan = await refreshPlan();
        if (!editId && !myPlan.is_pro && myPlan.used_this_month >= myPlan.free_limit) {
          setLimitReached(true);
        }

        // C. Novo orçamento: tenta recuperar rascunho
        if (!editId) {
          const draft = localStorage.getItem("budget_draft");
          if (draft) {
            try {
              const parsedDraft = JSON.parse(draft);
              if (parsedDraft.client || parsedDraft.items?.length > 0) {
                setClient(parsedDraft.client || "");
                setClientAddress(parsedDraft.clientAddress || "");
                setItems(parsedDraft.items || []);
                if (parsedDraft.primaryColor) setPrimaryColor(parsedDraft.primaryColor);
                setDraftRestored(true);
              }
            } catch { /* dado salvo inválido: ignora */ }
          }
        }

        // E. Se for Edição, carrega dados do banco
        if (editId) {
          const savedBudget = await getBudgetById(editId);
          if (savedBudget) {
            setBudgetId(savedBudget.id);
            setDisplayId(savedBudget.display_id);
            setClient(savedBudget.client_name);
            setClientAddress(savedBudget.client_address || "");
            if (savedBudget.client_id) {
              supabase.from("clients").select("phone").eq("id", savedBudget.client_id).maybeSingle()
                .then(({ data }) => { if (data?.phone) setClientPhone(data.phone); });
            }
            setItems(savedBudget.items || []);
            if (savedBudget.primary_color) setPrimaryColor(savedBudget.primary_color);
            if (savedBudget.validity_days) setValidityDays(String(savedBudget.validity_days));
          }
        }

      } catch (error) {
        console.error("Erro na inicialização:", error);
      } finally {
        setIsVerifying(false); // Libera a tela
      }
    }

    initializePage();
  }, [editId]);

  // Carrega produtos do Supabase (C1 FIX: não usa mais localStorage)
  useEffect(() => {
    async function loadProducts() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from("products")
        .select("id, name, price, type")
        .eq("user_id", user.id)
        .order("name", { ascending: true });
      setProducts(data || []);
    }
    loadProducts();
  }, []);



  // ==================================================================================
  // 2. AUTO-SAVE (Rascunho)
  // ==================================================================================
  useEffect(() => {
    if (!editId && !budgetId && !isVerifying) {
      const draftData = { client, clientAddress, items, primaryColor };
      if (client || items.length > 0) {
        localStorage.setItem("budget_draft", JSON.stringify(draftData));
      }
    }
  }, [client, clientAddress, items, primaryColor, editId, budgetId, isVerifying]);

  // ==================================================================================
  // 3. FUNÇÕES AUXILIARES E DE ITENS
  // ==================================================================================

  const handleClearForm = () => {
    const confirmMsg = editId ? "Sair da edição e criar novo?" : "Limpar todos os campos?";
    setConfirmModal({
      open: true,
      message: confirmMsg,
      confirmLabel: editId ? "Criar novo" : "Limpar",
      onConfirm: () => {
        setClient("");
        setClientAddress("");
        setClientPhone("");
        setItems([]);
        setBudgetId(null);
        setDisplayId(null);
        setSaveFeedback("");
        localStorage.removeItem("budget_draft");
        navigate("/app/new-budget", { replace: true });
        setConfirmModal({ open: false, message: "", onConfirm: null, confirmLabel: "Confirmar" });
      }
    });
  };


  function addEmptyItem() {
    const id = crypto.randomUUID();
    setItems([...items, { id, description: "", quantity: 1, price: "" }]);
    setLastAddedId(id);
  }

  function updateItem(id, field, value) {
    setItems(items.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
  }

  function removeItem(id) {
    setItems(items.filter((item) => item.id !== id));
  }

  const handleProductSelect = (product) => {
    setItems([...items, { id: crypto.randomUUID(), description: product.name, quantity: 1, price: product.price }]);
  };

  const total = items.reduce((sum, item) => {
    return sum + ((Number(item.quantity) || 0) * (Number(item.price) || 0));
  }, 0);

  // --- VALIDAÇÃO ---
  const validateForm = () => {
    if (!client.trim()) { toast.error("Preencha o nome do cliente."); return false; }
    if (items.length === 0) { toast.error("Adicione pelo menos um item."); return false; }
    if (items.some(i => !i.description.trim())) { toast.error("Preencha a descrição de todos os itens."); return false; }
    if (items.some(i => i.price === "" || i.price === null || i.price === undefined)) { toast.error("Preencha o valor de todos os itens."); return false; }
    if (items.some(i => Number(i.price) < 0)) { toast.error("O valor dos itens não pode ser negativo."); return false; }
    if (items.some(i => Number(i.quantity) <= 0)) { toast.error("A quantidade dos itens deve ser maior que zero."); return false; }
    return true;
  };

  // ==================================================================================
  // 4. AÇÕES (PDF, ZAP, SALVAR)
  // ==================================================================================

  const handleShareWhatsApp = () => {
    if (!validateForm()) return;

    let empresaNome = companyData?.company_name || companyData?.nomeEmpresa || "Sua Empresa";
    // Fallback de segurança
    if (empresaNome === "Sua Empresa") {
      try { const sn = localStorage.getItem("orcasimples_dados"); if (sn) empresaNome = JSON.parse(sn).company_name || "Sua Empresa"; } catch { /* dado salvo inválido: ignora */ }
    }

    let message = `*ORÇAMENTO - ${empresaNome}*\n`;
    message += `-------------------------\n`;
    message += `👤 *Cliente:* ${client}\n`;
    if (displayId) message += `🔖 *Nº:* #${displayId}\n`;
    message += `-------------------------\n\n`;

    items.forEach(item => {
      const itemTotal = (Number(item.quantity) || 1) * (Number(item.price) || 0);
      message += `▪️ ${item.quantity}x ${item.description}\n`;
      message += `   R$ ${itemTotal.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}\n`;
    });

    message += `\n-------------------------\n`;
    message += `💰 *TOTAL: ${total.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}*\n`;
    message += `-------------------------\n`;
    message += `📅 Validade: ${validityDays} dias.\n`;
    message += `_Gerado via UltraOrça_`;

    window.open(whatsappLink(clientPhone, message), '_blank');
  };

  // Salva, publica e devolve o link (ou null se deu errado).
  const handleGenerateLink = async ({ quiet = false } = {}) => {
    if (!validateForm()) return null;
    setLoadingLink(true);
    try {
      // Salva primeiro se ainda não foi salvo
      let id = budgetId || editId;
      if (!id) {
        id = await saveBudget(await withClient({ client, clientAddress, items, total, layout, primaryColor, validityDays, status: "pending" }));
        setBudgetId(id);
        localStorage.removeItem("budget_draft");
      } else {
        await saveBudget(await withClient({ id, client, clientAddress, items, total, layout, primaryColor, validityDays }));
        localStorage.removeItem("budget_draft");
      }
      await toggleBudgetPublic(id, true);
      const link = `${window.location.origin}/orcamento/${id}`;
      setPublicLink(link);
      if (!quiet) toast.success("Link gerado e orçamento salvo!");
      refreshPlan();
      return link;
    } catch (error) {
      if (isFreeLimitError(error)) handleLimitError();
      else toast.error("Não deu para gerar o link. Confira a internet e tente de novo.");
      return null;
    } finally {
      setLoadingLink(false);
    }
  };

  // Botão principal: salva, gera o link e mostra a folha com o envio.
  const handleSendWhatsApp = async () => {
    const link = await handleGenerateLink({ quiet: true });
    if (link) setLinkSheetOpen(true);
  };

  // Com o WhatsApp do cliente, abre a conversa dele; sem o número, o WhatsApp pede o contato.
  const openLinkInWhatsApp = () => {
    if (!publicLink) return;
    const text = `Olá, ${client}! Segue o link do seu orçamento para análise:\n${publicLink}\n\nPelo link você pode aceitar ou recusar a proposta.`;
    window.open(whatsappLink(clientPhone, text), "_blank");
  };

  const handleCopyLink = async () => {
    if (!publicLink) return;
    try {
      await navigator.clipboard.writeText(publicLink);
    } catch { /* área de transferência indisponível */ }
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 3000);
  };

  const handleGeneratePDF = async () => {
    if (!validateForm()) return;
    setLoadingPDF(true);
    // Yield to event loop so React re-renders the spinner before blocking the main thread
    await new Promise(resolve => setTimeout(resolve, 50));
    try {
      let currentDisplayId = displayId;

      // Salva antes de gerar: um orçamento novo conta no limite do plano grátis.
      if (!budgetId && !editId) {
        try {
          const newId = await saveBudget(await withClient({ client, clientAddress, items, total, layout, primaryColor, validityDays }));
          setBudgetId(newId);
          localStorage.removeItem("budget_draft");
          const saved = await getBudgetById(newId);
          if (saved?.display_id) {
            setDisplayId(saved.display_id);
            currentDisplayId = saved.display_id;
          }
          refreshPlan();
        } catch (error) {
          if (isFreeLimitError(error)) {
            handleLimitError();
            return;
          }
          // Outros erros: o PDF sai mesmo assim, como antes
        }
      } else {
        try {
          await saveBudget(await withClient({ id: budgetId || editId, client, clientAddress, items, total, layout, primaryColor, validityDays }));
          localStorage.removeItem("budget_draft");
        } catch {
          // silencioso — o PDF é gerado mesmo assim
        }
      }

      // jsPDF só é baixado quando a pessoa gera o primeiro PDF
      const { generateBudgetPDF } = await import("../utils/generateBudgetPDF");
      await generateBudgetPDF({
        client, clientAddress, items, total, layout, primaryColor,
        companyData, validityDays, displayId: currentDisplayId || null,
        isPro,
      });
      toast.success("PDF gerado com sucesso!");
    } catch (error) {
      console.error("Erro PDF:", error);
      toast.error("Não deu para gerar o PDF. Confira os itens e tente de novo.");
    } finally {
      setLoadingPDF(false);
    }
  };

  const handleSaveBudget = async () => {
    if (!validateForm()) return;

    setLoadingSave(true);
    try {
      const budgetData = { id: budgetId || editId, client, clientAddress, items, total, layout, primaryColor, validityDays };

      const newId = await saveBudget(await withClient(budgetData));
      setBudgetId(newId);
      localStorage.removeItem("budget_draft");

      setSaveFeedback("Salvo com sucesso!");
      setTimeout(() => setSaveFeedback(""), 3000);

      if (!displayId) {
        const updated = await getBudgetById(newId);
        if (updated) setDisplayId(updated.display_id);
      }

    } catch (error) {
      console.error("Erro save:", error);
      if (isFreeLimitError(error)) handleLimitError();
      else toast.error("Não deu para salvar. Confira a internet e tente de novo.");
    } finally {
      setLoadingSave(false);
    }
  };

  // ==================================================================================
  // 5. RENDERIZAÇÃO
  // ==================================================================================

  const LAYOUTS = [
    { value: "modern", nome: "Moderno" },
    { value: "executive", nome: "Executivo" },
    { value: "minimal", nome: "Clean" },
    { value: "classic", nome: "Clássico" },
  ];
  const layoutNome = LAYOUTS.find((l) => l.value === layout)?.nome || "Moderno";
  const isEditing = !!(editId || budgetId);
  const showLimit = limitReached && !editId && !budgetId;
  const missingCompany = !companyData?.nomeEmpresa && !companyData?.company_name;

  // Tela de carregamento inicial (evita mostrar a tela errada)
  if (isVerifying) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-3 text-ink-soft" role="status">
        <LoaderCircle size={32} strokeWidth={2} className="animate-spin" aria-hidden="true" />
        <span className="text-label">Abrindo o orçamento…</span>
      </div>
    );
  }

  const sendLabel = "Enviar no WhatsApp";

  // Ações de envio (desktop na coluna da direita; celular no fim da página)
  const outrasFormas = (
    <div className="space-y-3">
      <p className="text-label text-ink">Outras formas de enviar</p>
      <Button variant="secondary" block icon={FileDown} loading={loadingPDF} onClick={handleGeneratePDF}>
        {loadingPDF ? "Gerando PDF…" : "Gerar PDF"}
      </Button>
      <Button variant="secondary" block icon={MessageSquareText} onClick={handleShareWhatsApp}>
        Enviar como texto no WhatsApp
      </Button>
      <Button variant="ghost" block icon={Save} loading={loadingSave} onClick={handleSaveBudget}>
        {isEditing ? "Salvar alterações" : "Salvar sem enviar"}
      </Button>
      {saveFeedback && (
        <p role="status" className="flex items-center justify-center gap-2 text-label text-accent">
          <CircleCheck size={20} strokeWidth={2.25} aria-hidden="true" />
          {saveFeedback}
        </p>
      )}
    </div>
  );

  const limitCard = (
    <div className="panel border-warning/40 px-5 py-6 text-center">
      <span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-control bg-warning-soft text-warning-ink">
        <Lock size={28} strokeWidth={2} aria-hidden="true" />
      </span>
      <h3 className="text-title text-ink">Limite do plano grátis</h3>
      <p className="mt-2 text-body text-ink-soft">
        Você já criou {FREE_MONTHLY_LIMIT} orçamentos este mês. Com o Pro, por R$ 19,90/mês, você cria quantos quiser e o PDF sai sem o selo do UltraOrça.
      </p>
      <Button to="/app/subscription" size="lg" block className="mt-5">
        Assinar o Pro
      </Button>
      <p className="mt-3 text-caption text-ink-soft">Seus orçamentos antigos continuam disponíveis para editar e enviar.</p>
    </div>
  );

  return (
    <div className="pb-24 lg:pb-0">
      <ConfirmModal
        open={confirmModal.open}
        message={confirmModal.message}
        confirmLabel={confirmModal.confirmLabel}
        danger
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal({ open: false, message: "", onConfirm: null, confirmLabel: "Confirmar" })}
      />

      <Header
        back={{ to: "/app", label: "Início" }}
        title={
          <>
            {isEditing ? "Editar orçamento" : "Novo orçamento"}
            {displayId && <span className="num ml-3 align-middle text-title font-bold text-ink-soft">Nº {displayId}</span>}
          </>
        }
        actions={
          <Button variant="ghost" size="sm" icon={RotateCcw} onClick={handleClearForm}>
            {isEditing ? "Criar outro" : "Limpar tudo"}
          </Button>
        }
      />

      {/* Rascunho restaurado */}
      {draftRestored && (
        <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-control bg-warning-soft py-2 pl-4 pr-2 text-warning-ink">
          <span className="flex min-h-touch flex-1 items-center gap-2 text-body font-semibold">
            <History size={20} strokeWidth={2.25} aria-hidden="true" className="shrink-0" />
            Continuamos de onde você parou.
          </span>
          <button
            type="button"
            onClick={() => {
              setClient(""); setClientAddress(""); setItems([]);
              localStorage.removeItem("budget_draft");
              setDraftRestored(false);
            }}
            className="min-h-touch rounded-field px-3 text-label underline underline-offset-4 hover:bg-warning/10"
          >
            Começar do zero
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_24rem]">
        {/* --- FORMULÁRIO --- */}
        <div className="min-w-0 space-y-5">
          {/* 1. Cliente */}
          <section aria-labelledby="sec-cliente" className="panel p-5">
            <h2 id="sec-cliente" className="mb-4 text-title text-ink">Cliente</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="relative md:col-span-2">
                <Input
                  label="Nome do cliente"
                  placeholder="Ex: João da Silva"
                  value={client}
                  autoComplete="off"
                  role="combobox"
                  aria-autocomplete="list"
                  aria-controls="sugestoes-cliente"
                  aria-expanded={clientSuggestions.length > 0}
                  onChange={(e) => handleClientChange(e.target.value)}
                  onBlur={() => setTimeout(() => setClientSuggestions([]), 200)}
                />
                {clientSuggestions.length > 0 && (
                  <ul
                    id="sugestoes-cliente"
                    aria-label="Clientes já cadastrados"
                    className="absolute inset-x-0 top-full z-sticky mt-1 max-h-64 overflow-y-auto rounded-control border border-line bg-surface py-1 shadow-raise"
                  >
                    {clientSuggestions.map((c) => (
                      <li key={c.id}>
                        <button
                          type="button"
                          onMouseDown={() => pickClient(c)}
                          className="flex min-h-touch w-full items-baseline justify-between gap-3 px-4 py-2 text-left hover:bg-canvas"
                        >
                          <span className="text-body font-semibold text-ink">{c.name}</span>
                          {c.phone && <span className="num text-caption text-ink-soft">{c.phone}</span>}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <Input
                label="WhatsApp do cliente"
                optional
                hint="Com o número, o envio já abre a conversa com ele."
                placeholder="(14) 99999-9999"
                inputMode="tel"
                autoComplete="off"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
              />
              <Input
                label="Endereço"
                optional
                placeholder="Rua, número, bairro"
                value={clientAddress}
                onChange={(e) => setClientAddress(e.target.value)}
              />
            </div>
          </section>

          {/* 2. Itens */}
          <section aria-labelledby="sec-itens" className="panel p-5">
            <h2 id="sec-itens" className="mb-4 text-title text-ink">Itens</h2>
            <ProductSelector products={products} onSelect={handleProductSelect} />

            {items.length === 0 ? (
              <p className="mt-5 rounded-field border border-dashed border-line-strong px-4 py-6 text-center text-body text-ink-soft">
                Nenhum item ainda. Escolha um produto acima ou adicione um item.
              </p>
            ) : (
              <>
                <ol className="mt-5 divide-y divide-dashed divide-line-strong border-y border-dashed border-line-strong">
                  {items.map((item, index) => {
                    const lineTotal = (Number(item.quantity) || 0) * (Number(item.price) || 0);
                    const n = index + 1;
                    return (
                      <li key={item.id} className="space-y-3 py-4">
                        <div className="-mb-1 flex items-center justify-between">
                          <span className="text-label text-ink">Item {n}</span>
                          <IconButton icon={Trash2} label={`Remover item ${n}`} tone="danger" className="-mr-2" onClick={() => removeItem(item.id)} />
                        </div>
                        <Input
                          label="Descrição do serviço ou produto"
                          placeholder="Ex: Instalação elétrica"
                          value={item.description}
                          autoFocus={item.id === lastAddedId}
                          onChange={(e) => updateItem(item.id, "description", e.target.value)}
                        />
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[6rem_10rem_minmax(0,1fr)] sm:items-end">
                          <Input
                            label="Quantidade"
                            type="number"
                            inputMode="numeric"
                            min="1"
                            inputClassName="num text-center"
                            value={item.quantity}
                            onChange={(e) => updateItem(item.id, "quantity", e.target.value)}
                          />
                          <Input
                            label="Preço unitário"
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="0.01"
                            prefix="R$"
                            placeholder="0,00"
                            inputClassName="num text-right"
                            value={item.price}
                            onChange={(e) => updateItem(item.id, "price", e.target.value)}
                          />
                          <p className="col-span-2 flex items-baseline justify-between gap-3 sm:col-span-1 sm:flex-col sm:items-end sm:justify-end sm:gap-0 sm:pb-3">
                            <span className="text-caption text-ink-soft">Subtotal</span>
                            <span className={cx("num text-body font-bold", lineTotal > 0 ? "text-ink" : "text-ink-soft")}>
                              {lineTotal > 0 ? money(lineTotal) : "—"}
                            </span>
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </>
            )}

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Button variant="secondary" icon={Plus} onClick={addEmptyItem}>
                Adicionar item
              </Button>
              <Button variant="ghost" icon={Calculator} onClick={() => setShowCalculator(true)}>
                Calcular preço
              </Button>
            </div>
            {showCalculator && (
              <PriceCalculator
                onClose={() => setShowCalculator(false)}
                onAdd={({ description, price }) => {
                  setItems((prev) => [...prev, { id: crypto.randomUUID(), description, quantity: 1, price }]);
                  setShowCalculator(false);
                  toast.success("Item adicionado com o preço calculado.");
                }}
              />
            )}
          </section>

          {/* 3. Como o documento sai (fechado por padrão) */}
          {!showLimit && (
            <section className="panel">
              <button
                type="button"
                aria-expanded={showDocOptions}
                aria-controls="opcoes-documento"
                onClick={() => setShowDocOptions((v) => !v)}
                className="flex min-h-[4.5rem] w-full items-center gap-4 rounded-sheet px-5 text-left hover:bg-canvas/60"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-title text-ink">Como o documento sai</span>
                  <span className="mt-0.5 flex items-center gap-2 text-caption text-ink-soft">
                    <span className="inline-block h-3.5 w-3.5 shrink-0 rounded-full border border-line" style={{ backgroundColor: primaryColor }} aria-hidden="true" />
                    Modelo {layoutNome} · vale por {validityDays} dias
                  </span>
                </span>
                <ChevronDown
                  size={24}
                  strokeWidth={2}
                  aria-hidden="true"
                  className={cx("shrink-0 text-ink transition-transform duration-base ease-out", showDocOptions && "rotate-180")}
                />
              </button>

              {showDocOptions && (
                <div id="opcoes-documento" className="space-y-6 border-t border-line px-5 pb-6 pt-5">
                  <fieldset>
                    <legend className="mb-2 text-label text-ink">Modelo do PDF</legend>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {LAYOUTS.map((l) => (
                        <label
                          key={l.value}
                          className={cx(
                            "flex cursor-pointer flex-col gap-2 rounded-control border-[1.5px] p-3 transition-colors duration-fast has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-ink",
                            layout === l.value ? "border-ink bg-canvas" : "border-line hover:border-line-strong"
                          )}
                        >
                          <input type="radio" name="layout-pdf" value={l.value} checked={layout === l.value} onChange={() => setLayout(l.value)} className="sr-only" />
                          {/* Miniatura do cabeçalho de cada modelo */}
                          <span aria-hidden="true" className="flex h-7 flex-col justify-center gap-1">
                            {l.value === "modern" && <span className="h-2 w-full rounded-full" style={{ backgroundColor: primaryColor }} />}
                            {l.value === "executive" && <span className="h-5 w-full rounded-[3px] bg-ink" />}
                            {l.value === "minimal" && <span className="h-1.5 w-1/2 rounded-full bg-line-strong" />}
                            {l.value === "classic" && <span className="h-5 w-full border border-ink-soft" />}
                          </span>
                          <span className="flex items-center justify-between text-label text-ink">
                            {l.nome}
                            {layout === l.value && <Check size={18} strokeWidth={2.5} aria-hidden="true" />}
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  <fieldset>
                    <legend className="mb-2 text-label text-ink">Cor do documento</legend>
                    <div className="flex flex-wrap items-center gap-1">
                      {colorOptions.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          aria-label={c.name}
                          aria-pressed={primaryColor === c.value}
                          title={c.name}
                          onClick={() => setPrimaryColor(c.value)}
                          className="grid min-h-touch min-w-touch place-items-center rounded-full"
                        >
                          <span
                            className={cx(
                              "grid h-9 w-9 place-items-center rounded-full text-surface ring-offset-2 transition-shadow duration-fast",
                              primaryColor === c.value && "ring-[3px] ring-ink"
                            )}
                            style={{ backgroundColor: c.value }}
                          >
                            {primaryColor === c.value && <Check size={18} strokeWidth={3} aria-hidden="true" />}
                          </span>
                        </button>
                      ))}
                      <label
                        className="relative grid min-h-touch min-w-touch cursor-pointer place-items-center rounded-full has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-ink"
                        title="Outra cor"
                      >
                        <span className="grid h-9 w-9 place-items-center rounded-full border-[1.5px] border-dashed border-line-strong text-ink-soft">
                          <Plus size={18} strokeWidth={2.5} aria-hidden="true" />
                        </span>
                        <input
                          type="color"
                          aria-label="Escolher outra cor"
                          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                          value={primaryColor}
                          onChange={(e) => setPrimaryColor(e.target.value)}
                        />
                      </label>
                    </div>
                  </fieldset>

                  <Select label="Validade do orçamento" value={validityDays} onChange={(e) => setValidityDays(e.target.value)} className="max-w-xs">
                    <option value="7">7 dias</option>
                    <option value="15">15 dias</option>
                    <option value="30">30 dias</option>
                  </Select>
                </div>
              )}
            </section>
          )}
        </div>

        {/* --- COMPROVANTE E ENVIO --- */}
        <aside aria-label="Resumo e envio" className="space-y-5 lg:sticky lg:top-6">
          <div className="slip px-5 py-6">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-label text-ink-soft">Orçamento</span>
              <span className="num text-caption text-ink-soft">{displayId ? `Nº ${displayId}` : "Nº —"}</span>
            </div>
            <p className={cx("mt-1 text-title break-words", client.trim() ? "text-ink" : "text-ink-soft")}>
              {client.trim() || "Cliente sem nome"}
            </p>

            {items.length > 0 && (
              <ul className="mt-4 divide-y divide-dashed divide-line-strong border-t border-dashed border-line-strong">
                {items.map((item) => {
                  const lineTotal = (Number(item.quantity) || 0) * (Number(item.price) || 0);
                  return (
                    <li key={item.id} className="flex items-baseline justify-between gap-3 py-2">
                      <span className="min-w-0 text-body text-ink">
                        <span className="break-words">{item.description.trim() || "Item sem descrição"}</span>
                        {Number(item.quantity) > 1 && <span className="num text-caption text-ink-soft"> × {item.quantity}</span>}
                      </span>
                      <span className="num shrink-0 text-body text-ink">{money(lineTotal)}</span>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="mt-2 flex items-baseline justify-between gap-3 border-t-2 border-ink pt-3">
              <span className="text-title text-ink">Total</span>
              <span className="num text-amount-lg font-bold text-ink">{money(total)}</span>
            </div>
            <p className="mt-1 text-caption text-ink-soft">Vale por {validityDays} dias</p>
          </div>

          {!isPro && plan && !editId && !budgetId && !limitReached && (
            <p className="text-caption text-ink-soft">
              Plano grátis: <span className="num">{Math.min(plan.used_this_month, FREE_MONTHLY_LIMIT)}</span> de{" "}
              <span className="num">{FREE_MONTHLY_LIMIT}</span> orçamentos usados este mês.{" "}
              <Link to="/app/subscription" className="font-semibold text-ink underline underline-offset-4">
                Conhecer o Pro
              </Link>
            </p>
          )}

          {showLimit ? (
            limitCard
          ) : (
            <>
              <div className="hidden lg:block">
                <Button size="lg" block icon={WhatsAppIcon} loading={loadingLink} onClick={handleSendWhatsApp}>
                  {sendLabel}
                </Button>
                <p className="mt-2 text-caption text-ink-soft">O cliente recebe um link para ver o orçamento e aceitar.</p>
              </div>
              <div className="panel p-5 lg:border-0 lg:bg-transparent lg:p-0">{outrasFormas}</div>
            </>
          )}

          {missingCompany && (
            <p className="flex items-start gap-2 rounded-control bg-warning-soft px-4 py-3 text-body text-warning-ink">
              <TriangleAlert size={20} strokeWidth={2.25} aria-hidden="true" className="mt-0.5 shrink-0" />
              <span>
                O orçamento sai sem o nome da sua empresa.{" "}
                <Link to="/app/my-data" className="font-bold underline underline-offset-4">
                  Preencher dados da empresa
                </Link>
              </span>
            </p>
          )}
        </aside>
      </div>

      {/* --- BARRA DO POLEGAR (celular e tablet) --- */}
      <div className="fixed inset-x-0 bottom-0 z-sticky border-t border-line bg-surface px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 lg:hidden">
        <div className="mx-auto max-w-xl">
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <span className="text-label text-ink-soft">Total</span>
            <span className="num text-amount font-bold text-ink" aria-live="polite">
              {money(total)}
            </span>
          </div>
          {showLimit ? (
            <Button to="/app/subscription" size="lg" block>
              Assinar o Pro
            </Button>
          ) : (
            <Button size="lg" block icon={WhatsAppIcon} loading={loadingLink} onClick={handleSendWhatsApp}>
              {sendLabel}
            </Button>
          )}
        </div>
      </div>

      {/* --- LINK PRONTO --- */}
      <Sheet
        open={linkSheetOpen && !!publicLink}
        onClose={() => setLinkSheetOpen(false)}
        title="Link do orçamento pronto"
        description="O cliente abre o link, vê o orçamento e pode aceitar ou recusar."
        size="sm"
        footer={
          <Button size="lg" block icon={WhatsAppIcon} onClick={openLinkInWhatsApp}>
            {clientPhone.trim() ? `Abrir conversa com ${client.trim().split(" ")[0] || "o cliente"}` : "Escolher contato no WhatsApp"}
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center gap-2 rounded-field border-[1.5px] border-line-strong bg-canvas py-1.5 pl-3.5 pr-1.5">
            <p className="num min-w-0 flex-1 truncate text-caption text-ink">{publicLink}</p>
            <Button variant={linkCopied ? "ghost" : "dark"} size="sm" icon={linkCopied ? Check : Copy} onClick={handleCopyLink}>
              {linkCopied ? "Copiado" : "Copiar"}
            </Button>
          </div>
          <Button variant="text" href={publicLink || undefined} target="_blank" rel="noopener noreferrer" icon={ExternalLink}>
            Ver como o cliente vê
          </Button>
          {!clientPhone.trim() && (
            <p className="text-caption text-ink-soft">Dica: com o WhatsApp do cliente preenchido, o botão já abre a conversa dele.</p>
          )}
        </div>
      </Sheet>
    </div>
  );
}
