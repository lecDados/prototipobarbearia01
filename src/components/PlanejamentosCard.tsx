import { useEffect, useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatBRL, valorLancamento } from "@/lib/financeiro";

type Planejamento = { id: string; nome: string; meta: number; guardado: number };

const STORAGE_KEY = "blackstudio:planejamentos";
const exemplo: Planejamento[] = [{ id: "plan-exemplo", nome: "Equipamentos", meta: 5000, guardado: 1850 }];

function lerPlanejamentos(): Planejamento[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return exemplo;
    const lista: unknown = JSON.parse(raw);
    if (!Array.isArray(lista)) return exemplo;
    return lista.filter(
      (p): p is Planejamento =>
        typeof p?.id === "string" && typeof p?.nome === "string" && typeof p?.meta === "number" && typeof p?.guardado === "number",
    );
  } catch {
    return exemplo;
  }
}

export function PlanejamentosCard() {
  const [itens, setItens] = useState<Planejamento[]>(exemplo);
  const [carregado, setCarregado] = useState(false);
  const [aberto, setAberto] = useState(false);
  const [nome, setNome] = useState("");
  const [meta, setMeta] = useState("");
  const [guardado, setGuardado] = useState("");
  const [erro, setErro] = useState("");

  useEffect(() => {
    setItens(lerPlanejamentos());
    setCarregado(true);
  }, []);

  useEffect(() => {
    if (!carregado) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(itens));
    } catch {
      /* sem armazenamento: o card continua funcionando só nesta sessão */
    }
  }, [itens, carregado]);

  function abrirFormulario() {
    setNome("");
    setMeta("");
    setGuardado("");
    setErro("");
    setAberto(true);
  }

  function salvar(evento: FormEvent) {
    evento.preventDefault();
    const nomeLimpo = nome.trim();
    const valorMeta = valorLancamento(meta);
    const valorGuardado = guardado.trim() === "" ? 0 : Number(guardado.trim().replace(",", "."));
    if (nomeLimpo.length < 2 || nomeLimpo.length > 40) return setErro("Dê um nome de 2 a 40 letras.");
    if (valorMeta === null) return setErro("Informe um valor de meta maior que zero.");
    if (!Number.isFinite(valorGuardado) || valorGuardado < 0) return setErro("O valor já guardado não pode ser negativo.");
    setItens((atual) => [...atual, { id: crypto.randomUUID(), nome: nomeLimpo, meta: valorMeta, guardado: Math.round(valorGuardado * 100) / 100 }]);
    setAberto(false);
  }

  return (
    <aside className="bg-gradient-brand flex min-h-72 flex-col rounded-lg p-6 text-primary-foreground shadow-glow">
      <h2 className="text-xl font-semibold">Planejamentos</h2>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={abrirFormulario}
          aria-label="Adicionar planejamento"
          className="flex aspect-square flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-brand-card-foreground/40 bg-brand-chip text-brand-card-foreground transition hover:border-brand-card-foreground/70 active:scale-[0.97]"
        >
          <Plus size={28} />
          <span className="text-xs font-medium">Novo</span>
        </button>

        {itens.map((item) => {
          const percentual = Math.min(100, Math.round((item.guardado / item.meta) * 100));
          return (
            <article key={item.id} className="flex aspect-square flex-col justify-between rounded-lg border border-brand-edge bg-brand-chip p-3">
              <div className="flex items-start justify-between gap-1">
                <h3 className="min-w-0 break-words text-sm font-semibold leading-tight">{item.nome}</h3>
                <button
                  type="button"
                  onClick={() => setItens((atual) => atual.filter((p) => p.id !== item.id))}
                  aria-label={`Apagar planejamento ${item.nome}`}
                  className="-mr-1 -mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-brand-card-muted transition hover:bg-brand-chip hover:text-brand-card-foreground"
                >
                  <Trash2 size={15} />
                </button>
              </div>
              <div>
                <p className="text-[11px] text-brand-card-muted">Meta {formatBRL(item.meta)}</p>
                <p className="mt-0.5 break-words text-sm font-semibold">{formatBRL(item.guardado)}</p>
                <div
                  role="progressbar"
                  aria-valuenow={percentual}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${item.nome}: ${percentual}% da meta`}
                  className="mt-2 h-1.5 overflow-hidden rounded-full bg-brand-chip"
                >
                  <div className="h-full rounded-full bg-brand-card-foreground" style={{ width: `${percentual}%` }} />
                </div>
                <p className="mt-1 text-[11px] text-brand-card-muted">
                  {percentual >= 100 ? "Meta concluída" : `Faltam ${formatBRL(item.meta - item.guardado)}`}
                </p>
              </div>
            </article>
          );
        })}
      </div>

      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Novo planejamento</DialogTitle>
            <DialogDescription>Defina o nome, o valor da meta e quanto já foi guardado.</DialogDescription>
          </DialogHeader>
          <form onSubmit={salvar} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="plan-nome">Nome</Label>
              <Input id="plan-nome" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Equipamentos" maxLength={40} autoFocus />
            </div>
            <div className="space-y-2">
              <Label htmlFor="plan-meta">Valor da meta (R$)</Label>
              <Input id="plan-meta" inputMode="decimal" value={meta} onChange={(e) => setMeta(e.target.value)} placeholder="5000" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="plan-guardado">Já guardado (R$)</Label>
              <Input id="plan-guardado" inputMode="decimal" value={guardado} onChange={(e) => setGuardado(e.target.value)} placeholder="0" />
            </div>
            {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
            <Button type="submit" className="w-full">Adicionar</Button>
          </form>
        </DialogContent>
      </Dialog>
    </aside>
  );
}
