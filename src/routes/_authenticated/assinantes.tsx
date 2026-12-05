import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CircleDollarSign, Crown, Trash2, Users } from "lucide-react";
import { AppShell, PageHeader, Panel, StatCard, pageHead } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAssinantes } from "@/hooks/use-assinantes";
import { PRECOS_PLANO, type PlanoAssinatura } from "@/lib/assinantes";
import { formatBRL } from "@/lib/financeiro";

export const Route = createFileRoute("/_authenticated/assinantes")({
  head: () => pageHead("Assinantes", "Acompanhe os clientes com planos mensais ativos e o valor previsto a receber."),
  component: AssinantesPage,
});

function AssinantesPage() {
  const { assinantes, pronto, resumo, adicionar, remover } = useAssinantes();
  const [nome, setNome] = useState("");
  const [plano, setPlano] = useState<PlanoAssinatura>("Básico");
  const [erro, setErro] = useState("");

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) {
      setErro("Informe o nome do assinante.");
      return;
    }
    adicionar(nome, plano);
    setNome("");
    setErro("");
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl">
        <PageHeader eyebrow="Planos mensais" title="Assinantes" />

        <section className="mt-8 grid gap-4 sm:grid-cols-2">
          <StatCard
            color="income"
            item={{
              label: "Assinantes ativos",
              value: pronto ? String(resumo.quantidade) : "—",
              note: resumo.quantidade === 1 ? "usuário" : "usuários",
              icon: Users,
              tone: "text-chart-3",
              fill: "bg-chart-3/15",
            }}
          />
          <StatCard
            color="earnings"
            item={{
              label: "A receber nos próximos meses",
              value: pronto ? formatBRL(resumo.totalMensal) : "—",
              note: "por mês",
              icon: CircleDollarSign,
              tone: "text-success",
              fill: "bg-success/15",
            }}
          />
        </section>

        <Panel eyebrow="Novo assinante" title="Cadastrar assinatura" className="mt-6">
          <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-[1fr_180px_auto] sm:items-end">
            <div>
              <Label htmlFor="assinante-nome">Nome do cliente</Label>
              <Input
                id="assinante-nome"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: João Silva"
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="assinante-plano">Plano</Label>
              <select
                id="assinante-plano"
                value={plano}
                onChange={(e) => setPlano(e.target.value as PlanoAssinatura)}
                className="mt-1.5 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="Básico">Básico ({formatBRL(PRECOS_PLANO.Básico)}/mês)</option>
                <option value="Pro">Pro ({formatBRL(PRECOS_PLANO.Pro)}/mês)</option>
              </select>
            </div>
            <Button type="submit">Adicionar</Button>
          </form>
          {erro && <p role="alert" className="mt-2 text-sm text-destructive">{erro}</p>}
        </Panel>

        <Panel eyebrow="Lista" title="Clientes assinantes" className="mt-6">
          {assinantes.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">Nenhum assinante cadastrado.</p>
          ) : (
            <div className="divide-y divide-border">
              {assinantes.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{item.nome}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Crown size={13} aria-hidden="true" />
                      Plano {item.plano} · {formatBRL(item.valorMensal)}/mês
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remover ${item.nome}`}
                    onClick={() => remover(item.id)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </AppShell>
  );
}