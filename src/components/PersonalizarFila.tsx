import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Save, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { salvarPersonalizacao } from "@/lib/fila-painel.functions";
import { personalizacaoSchema, type Personalizacao } from "@/lib/personalizacao";

export function PersonalizarFila({ valor, onSaved }: { valor: Personalizacao; onSaved: () => void }) {
  const salvar = useServerFn(salvarPersonalizacao);
  const [aberto, setAberto] = useState(false);
  const [draft, setDraft] = useState(valor);
  const [basico, setBasico] = useState("");
  const [pro, setPro] = useState("");
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState("");
  const [salvo, setSalvo] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const beneficios = (texto: string) => texto.split("\n").map((linha) => linha.trim()).filter(Boolean);
    const parsed = personalizacaoSchema.safeParse({ ...draft,
      basico: { ...draft.basico, beneficios: beneficios(basico) },
      pro: { ...draft.pro, beneficios: beneficios(pro) },
    });
    if (!parsed.success) { setErro("Confira os campos e inclua pelo menos um benefício em cada plano."); return; }
    setBusy(true); setErro("");
    try {
      await salvar({ data: parsed.data });
      onSaved(); setSalvo(true); setAberto(false);
    } catch { setErro("Não foi possível salvar. Suas alterações foram mantidas; tente novamente."); }
    finally { setBusy(false); }
  }

  return <>
    <Button variant="outline" onClick={() => {
      setDraft(structuredClone(valor)); setBasico(valor.basico.beneficios.join("\n")); setPro(valor.pro.beneficios.join("\n"));
      setErro(""); setSalvo(false); setAberto(true);
    }}><SlidersHorizontal size={16} /> Personalizar</Button>
    {salvo && <span role="status" className="text-sm text-success">Alterações salvas no painel do cliente.</span>}
    <Dialog open={aberto} onOpenChange={(open) => { if (!busy) setAberto(open); }}>
      <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>Personalizar</DialogTitle><DialogDescription>Planos mensais e promoções</DialogDescription></DialogHeader>
        <form onSubmit={submit} className="space-y-6">
          <div className="grid gap-6 sm:grid-cols-2">
            {(["basico", "pro"] as const).map((tipo) => <fieldset key={tipo} className="min-w-0 space-y-3" disabled={busy}>
              <legend className="mb-3 font-semibold">{tipo === "pro" ? "Plano Pro" : "Plano básico"}</legend>
              <div className="space-y-1.5"><Label htmlFor={`${tipo}-nome`}>Nome do plano</Label><Input id={`${tipo}-nome`} required maxLength={60} value={draft[tipo].nome} onChange={(e) => setDraft({ ...draft, [tipo]: { ...draft[tipo], nome: e.target.value } })} /></div>
              <div className="space-y-1.5"><Label htmlFor={`${tipo}-preco`}>Preço mensal (R$)</Label><Input id={`${tipo}-preco`} required type="number" min={0} max={100000} step="0.01" value={draft[tipo].preco} onChange={(e) => setDraft({ ...draft, [tipo]: { ...draft[tipo], preco: e.target.valueAsNumber } })} /></div>
              <div className="space-y-1.5"><Label htmlFor={`${tipo}-beneficios`}>Benefícios (um por linha)</Label><Textarea id={`${tipo}-beneficios`} required rows={4} maxLength={1210} value={tipo === "pro" ? pro : basico} onChange={(e) => tipo === "pro" ? setPro(e.target.value) : setBasico(e.target.value)} /></div>
            </fieldset>)}
          </div>
          <div className="space-y-1.5"><Label htmlFor="selo-pro">Selo do plano Pro</Label><Input id="selo-pro" disabled={busy} maxLength={40} value={draft.selo} onChange={(e) => setDraft({ ...draft, selo: e.target.value })} /></div>
          <fieldset disabled={busy} className="space-y-3 border-t border-border pt-4">
            <legend className="font-semibold">Promoções e anúncios</legend>
            <div className="space-y-1.5"><Label htmlFor="promocao-titulo">Título da promoção</Label><Input id="promocao-titulo" required maxLength={80} value={draft.promocao.titulo} onChange={(e) => setDraft({ ...draft, promocao: { ...draft.promocao, titulo: e.target.value } })} /></div>
            <div className="space-y-1.5"><Label htmlFor="promocao-texto">Texto da promoção</Label><Textarea id="promocao-texto" rows={4} maxLength={2000} value={draft.promocao.texto} onChange={(e) => setDraft({ ...draft, promocao: { ...draft.promocao, texto: e.target.value } })} /></div>
          </fieldset>
          {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" disabled={busy} onClick={() => setAberto(false)}>Cancelar</Button><Button disabled={busy} type="submit"><Save size={16} />{busy ? "Salvando…" : "Salvar alterações"}</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  </>;
}