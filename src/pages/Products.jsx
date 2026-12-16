import React, { useState, useEffect, useCallback } from "react";
import { Plus, Trash2, Package, Wrench } from "lucide-react";
import { supabase } from "../services/supabase";
import { useToast } from "../components/Toast";
import ConfirmModal from "../components/ConfirmModal";
import Header from "../components/Header";
import Button, { IconButton } from "../components/Button";
import Input from "../components/Input";
import EmptyState from "../components/EmptyState";
import { money } from "../utils/format";
import { cx } from "../utils/cx";

const TIPOS = [
  { valor: "service", nome: "Serviço", icon: Wrench },
  { valor: "product", nome: "Produto", icon: Package },
];

/**
 * C1 FIX: Produtos agora são salvos no Supabase (tabela `products`),
 * não no localStorage. Garante persistência entre dispositivos e
 * isolamento por usuário via RLS.
 *
 * SQL para criar a tabela no Supabase:
 * CREATE TABLE products (
 *   id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 *   user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
 *   name TEXT NOT NULL,
 *   price NUMERIC(12, 2) NOT NULL DEFAULT 0,
 *   type TEXT NOT NULL DEFAULT 'service' CHECK (type IN ('service', 'product')),
 *   created_at TIMESTAMPTZ DEFAULT now()
 * );
 * ALTER TABLE products ENABLE ROW LEVEL SECURITY;
 * CREATE POLICY "users_own_products" ON products
 *   FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
 */
export default function Products() {
  const toast = useToast();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  // Estados do Formulário
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [type, setType] = useState("service");
  const [confirmDelete, setConfirmDelete] = useState(null); // { id, nome } ou { bulk: true }

  // Seleção em massa
  const [selectedIds, setSelectedIds] = useState([]);

  // --- FETCH ---
  const loadProducts = useCallback(async () => {
    setLoading(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (!error) setProducts(data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const showFeedback = (msg, type = "success") => {
    if (type === "error") toast.error(msg);
    else toast.success(msg);
  };

  // --- ADD ---
  async function addProduct(e) {
    e.preventDefault();
    if (!name.trim() || !price) return;

    const numericPrice = parseFloat(price);
    if (isNaN(numericPrice) || numericPrice < 0) {
      showFeedback("Confira o valor: use só números, como 150 ou 150,50.", "error");
      return;
    }

    setSaving(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from("products")
      .insert([{ user_id: user.id, name: name.trim(), price: numericPrice, type }])
      .select()
      .single();

    if (error) {
      showFeedback("Não deu para salvar o item. Tente de novo.", "error");
    } else {
      setProducts((prev) => [data, ...prev]);
      setName("");
      setPrice("");
      setType("service");
      showFeedback("Item adicionado.");
    }
    setSaving(false);
  }

  // --- REMOVE ---
  async function removeProduct(id) {
    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", id);

    if (!error) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      setSelectedIds((prev) => prev.filter((sid) => sid !== id));
    } else {
      showFeedback("Não deu para excluir o item. Tente de novo.", "error");
    }
  }

  // --- BULK DELETE ---
  const handleSelectAll = (e) => {
    setSelectedIds(e.target.checked ? products.map((p) => p.id) : []);
  };

  const handleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((sid) => sid !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = async () => {
    const { error } = await supabase
      .from("products")
      .delete()
      .in("id", selectedIds);

    if (!error) {
      setProducts((prev) => prev.filter((p) => !selectedIds.includes(p.id)));
      setSelectedIds([]);
      showFeedback(`${selectedIds.length} itens excluídos.`);
    } else {
      showFeedback("Não deu para excluir os itens. Tente de novo.", "error");
    }
  };

  // Exclusão sempre com confirmação (um item ou vários)
  const executeDelete = async () => {
    const alvo = confirmDelete;
    setConfirmDelete(null);
    if (alvo?.bulk) await handleBulkDelete();
    else if (alvo?.id) await removeProduct(alvo.id);
  };

  const allSelected = products.length > 0 && selectedIds.length === products.length;

  return (
    <div className="space-y-6">
      <ConfirmModal
        open={!!confirmDelete}
        message={
          confirmDelete?.bulk
            ? `Excluir ${selectedIds.length} itens do catálogo? Os orçamentos já feitos não mudam.`
            : `Excluir “${confirmDelete?.nome || "este item"}” do catálogo? Os orçamentos já feitos não mudam.`
        }
        confirmLabel="Excluir"
        danger
        onConfirm={executeDelete}
        onCancel={() => setConfirmDelete(null)}
      />

      <Header
        title="Produtos e serviços"
        description="Cadastre o que você mais faz e vende. No orçamento, é só escolher da lista."
      />

      {/* Adicionar */}
      <form onSubmit={addProduct} aria-labelledby="titulo-novo-item" className="panel space-y-4 p-5">
        <h2 id="titulo-novo-item" className="text-title text-ink">Adicionar item</h2>
        <fieldset>
          <legend className="mb-2 text-label text-ink">Tipo</legend>
          <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
            {TIPOS.map((t) => {
              const Icone = t.icon;
              const marcado = type === t.valor;
              return (
                <label
                  key={t.valor}
                  className={cx(
                    "flex min-h-touch cursor-pointer items-center justify-center gap-2 rounded-control border-[1.5px] px-3 text-label transition-colors duration-fast has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink",
                    marcado ? "border-ink bg-ink text-surface" : "border-line-strong text-ink hover:border-ink"
                  )}
                >
                  <input
                    type="radio"
                    name="tipo-item"
                    value={t.valor}
                    checked={marcado}
                    onChange={() => setType(t.valor)}
                    className="sr-only"
                  />
                  <Icone size={20} strokeWidth={2} aria-hidden="true" />
                  {t.nome}
                </label>
              );
            })}
          </div>
        </fieldset>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_12rem] lg:grid-cols-[minmax(0,1fr)_12rem_auto] lg:items-end">
          <Input
            label="Descrição"
            required
            placeholder={type === "product" ? "Ex: Disjuntor bipolar 40A" : "Ex: Instalação de chuveiro"}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            label="Valor"
            prefix="R$"
            type="number"
            required
            step="0.01"
            min="0"
            inputMode="decimal"
            inputClassName="num"
            placeholder="0,00"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
          <Button type="submit" icon={Plus} loading={saving} className="sm:col-span-2 lg:col-span-1">
            {saving ? "Salvando…" : "Adicionar"}
          </Button>
        </div>
      </form>

      {/* Lista */}
      {loading ? (
        <div className="space-y-3" role="status" aria-label="Carregando o catálogo">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-16 rounded-control" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <EmptyState icon={Package} title="Nenhum item cadastrado">
          Adicione acima os serviços e produtos que você mais usa. Depois é só escolher na hora de criar o orçamento.
        </EmptyState>
      ) : (
        <section aria-labelledby="titulo-catalogo" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="titulo-catalogo" className="text-title text-ink">
              Seu catálogo <span className="num text-body font-normal text-ink-soft">({products.length})</span>
            </h2>
            <label className="inline-flex min-h-touch cursor-pointer items-center gap-2 rounded-field px-2 text-label text-ink hover:bg-ink/5">
              <input type="checkbox" className="h-5 w-5 cursor-pointer accent-ink" onChange={handleSelectAll} checked={allSelected} />
              Selecionar todos
            </label>
          </div>

          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 rounded-control bg-ink py-2 pl-4 pr-2 text-surface on-dark">
              <span className="num flex-1 text-label">
                {selectedIds.length} selecionado{selectedIds.length !== 1 ? "s" : ""}
              </span>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="min-h-touch rounded-field px-3 text-label underline underline-offset-4 hover:bg-surface/10"
              >
                Limpar seleção
              </button>
              <Button variant="danger" size="sm" icon={Trash2} onClick={() => setConfirmDelete({ bulk: true })}>
                Excluir
              </Button>
            </div>
          )}

          <ul className="panel divide-y divide-line overflow-hidden">
            {products.map((product) => {
              const tipo = TIPOS.find((t) => t.valor === product.type) || TIPOS[0];
              const Icone = tipo.icon;
              const marcado = selectedIds.includes(product.id);
              return (
                <li key={product.id} className={cx("flex items-center gap-1 pr-1", marcado && "bg-canvas")}>
                  <label className="grid h-full min-h-[4rem] w-12 shrink-0 cursor-pointer place-items-center has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:-outline-offset-4 has-[:focus-visible]:outline-ink">
                    <input
                      type="checkbox"
                      className="h-5 w-5 cursor-pointer accent-ink"
                      checked={marcado}
                      onChange={() => handleSelectOne(product.id)}
                      aria-label={`Selecionar ${product.name}`}
                    />
                  </label>
                  <span className="hidden h-10 w-10 shrink-0 place-items-center rounded-field bg-canvas text-ink sm:grid" aria-hidden="true">
                    <Icone size={20} strokeWidth={2} />
                  </span>
                  <span className="min-w-0 flex-1 px-2 py-2.5">
                    <span className="block break-words text-body font-bold text-ink">{product.name}</span>
                    <span className="block text-caption text-ink-soft">{tipo.nome}</span>
                  </span>
                  <span className="num shrink-0 px-1 text-body font-bold text-ink">{money(product.price)}</span>
                  <IconButton
                    icon={Trash2}
                    label={`Excluir ${product.name}`}
                    size={20}
                    tone="danger"
                    onClick={() => setConfirmDelete({ id: product.id, nome: product.name })}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
