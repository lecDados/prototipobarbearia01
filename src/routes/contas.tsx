import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CircleAlert, CircleCheck, Clock3, Plus, Trash2, X } from "lucide-react";
import { AppShell, PageHeader, PrimaryButton, pageHead } from "@/components/AppShell";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/contas")({
  head: () => pageHead("Contas", "Contas a pagar e a receber da barbearia."),
  component: Contas,
});

type Status = "pendente" | "vencendo" | "paga";

type Bill = {
  id: string;
  name: string;
  due_date: string; // AAAA-MM-DD
  amount: number;
  status: Status;
};

const statusLabel: Record<Status, string> = {
  pendente: "Pendente",
  vencendo: "Vencendo",
  paga: "Paga",
};

const statusClass: Record<Status, string> = {
  pendente: "bg-secondary text-secondary-foreground",
  vencendo: "bg-chart-1/15 text-chart-1",
  paga: "bg-success/15 text-success",
};

const months = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

const formatDate = (d: string) => `${d.slice(8, 10)} ${months[Number(d.slice(5, 7)) - 1]}`;

const money = (v: number) =>
  Number(v).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

const plural = (n: number) => `${n} ${n === 1 ? "conta" : "contas"}`;

const emptyForm = { name: "", due_date: "", amount: "", status: "pendente" as Status };

const inputClass =
  "w-full rounded-lg border border-border bg-background/60 px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/30";

// a tabela nova ainda não está nos tipos gerados, por isso o "as any"
const db = supabase as any;

function Contas() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    db.from("contas")
      .select("*")
      .order("due_date")
      .then(({ data, error }: any) => {
        if (error) return alert("Erro ao carregar: " + error.message);
        setBills((data ?? []) as Bill[]);
      });
  }, []);

  const addBill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.due_date || form.amount === "") return;
    const { data, error } = await db
      .from("contas")
      .insert({
        name: form.name.trim(),
        due_date: form.due_date,
        amount: Number(form.amount),
        status: form.status,
      })
      .select()
      .single();
    if (error) return alert("Erro ao salvar: " + error.message);
    setBills((b) => [...b, data as Bill].sort((x, y) => x.due_date.localeCompare(y.due_date)));
    setForm(emptyForm);
    setOpen(false);
  };

  const removeBill = async (id: string) => {
    const { data, error } = await db.from("contas").delete().eq("id", id).select();
    if (error) return alert("Erro ao excluir: " + error.message);
    if (!data || data.length === 0) return alert("Nada foi apagado no banco.");
    setBills((b) => b.filter((x) => x.id !== id));
  };

  const toPay = bills.filter((b) => b.status !== "paga");
  const due = bills.filter((b) => b.status === "vencendo");
  const paid = bills.filter((b) => b.status === "paga");
  const sum = (list: Bill[]) => list.reduce((t, b) => t + Number(b.amount), 0);

  const monthName = new Date().toLocaleDateString("pt-BR", { month: "long" });

  const cards = [
    { label: "A pagar", value: money(sum(toPay)), note: plural(toPay.length), Icon: Clock3, box: "bg-secondary text-primary", delay: 100 },
    { label: "Vencendo", value: money(sum(due)), note: plural(due.length), Icon: CircleAlert, box: "bg-chart-1/15 text-chart-1", delay: 170 },
    { label: "Pagas no mês", value: money(sum(paid)), note: plural(paid.length), Icon: CircleCheck, box: "bg-success/15 text-success", delay: 240 },
    { label: "A receber", value: "R$ 1.150", note: "clientes", Icon: Clock3, box: "bg-accent/20 text-chart-3", delay: 310 },
  ];

  return (
    <AppShell>
      <div className="mx-auto max-w-7xl">
        <PageHeader
          eyebrow="Financeiro"
          title="Contas"
          action={
            <PrimaryButton onClick={() => setOpen(true)}>
              <Plus size={16} className="mr-1" />Nova conta
            </PrimaryButton>
          }
        />

        <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((c) => (
            <article key={c.label} className="glass-panel animate-float-in rounded-lg border border-border p-5 shadow-soft" style={{ animationDelay: `${c.delay}ms` }}>
              <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${c.box}`}>
                <c.Icon size={19} />
              </div>
              <p className="mt-6 text-sm text-muted-foreground">{c.label}</p>
              <div className="mt-1 flex items-end justify-between gap-2">
                <strong className="text-2xl font-semibold">{c.value}</strong>
                <span className="text-xs font-medium text-muted-foreground">{c.note}</span>
              </div>
            </article>
          ))}
        </section>

        <div className="animate-float-in rounded-lg border p-5 shadow-soft sm:p-6 glass-panel border-border mt-5">
          <p className="text-xs font-semibold uppercase text-muted-foreground">{monthName}</p>
          <h2 className="mt-1 text-xl font-semibold">Todas as contas</h2>
          <div className="mt-5">
            {bills.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Nenhuma conta cadastrada. Clique em "Nova conta" para adicionar.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {bills.map((b) => (
                  <div key={b.id} className="grid grid-cols-[1fr_auto_auto] items-center gap-3 py-3.5 sm:grid-cols-[1fr_6rem_7rem_6rem_2.5rem]">
                    <p className="text-sm font-semibold">{b.name}</p>
                    <span className="hidden text-sm text-muted-foreground sm:block">{formatDate(b.due_date)}</span>
                    <strong className="text-sm">{money(b.amount)}</strong>
                    <span className={`hidden w-fit rounded-full px-3 py-1 text-xs font-medium sm:block ${statusClass[b.status]}`}>
                      {statusLabel[b.status]}
                    </span>
                    <button
                      type="button"
                      aria-label={`Excluir ${b.name}`}
                      title={`Excluir ${b.name}`}
                      onClick={() => removeBill(b.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 p-4 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <form
            onSubmit={addBill}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel animate-float-in w-full max-w-md rounded-xl border border-border p-6 shadow-soft"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Nova conta</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Fechar" className="rounded-full p-1.5 text-muted-foreground hover:bg-muted">
                <X size={16} />
              </button>
            </div>
            <div className="mt-5 space-y-3">
              <input required placeholder="Descrição (ex.: Energia elétrica)" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className={inputClass} maxLength={80} />
              <input required type="date" value={form.due_date} onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value }))} className={inputClass} />
              <input required type="number" min="0" step="0.01" placeholder="Valor (R$)" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} className={inputClass} />
              <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as Status }))} className={inputClass}>
                <option value="pendente">Pendente</option>
                <option value="vencendo">Vencendo</option>
                <option value="paga">Paga</option>
              </select>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-muted">
                Cancelar
              </button>
              <PrimaryButton type="submit">Salvar</PrimaryButton>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
