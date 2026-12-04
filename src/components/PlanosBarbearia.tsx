import { Check, Megaphone, Sparkles } from "lucide-react";
import { personalizacaoPadrao, type Personalizacao } from "@/lib/personalizacao";

// Card de planos mensais: um cartão externo com dois cartões internos.
// O Pro recebe destaque (fundo em degradê próprio, borda luminosa e selo).
export function PlanosMensaisCard({ conteudo = personalizacaoPadrao }: { conteudo?: Personalizacao }) {
  return (
    <section aria-labelledby="planos-titulo" className="mt-6">
      <div className="rounded-2xl bg-card p-4 shadow-soft sm:p-5">
        <h2 id="planos-titulo" className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Planos mensais
        </h2>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <article className="flex flex-col rounded-xl border border-border bg-background p-4">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Mensal</p>
            <p className="mt-1 break-words text-sm font-semibold">{conteudo.basico.nome}</p>
            <p className="mt-3 text-3xl font-semibold tabular-nums">
              {conteudo.basico.preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: Number.isInteger(conteudo.basico.preco) ? 0 : 2 })}<span className="ml-1 text-sm font-normal text-muted-foreground">/mês</span>
            </p>
            <ul className="mt-4 space-y-2 text-sm">
              {conteudo.basico.beneficios.map((beneficio, i) => <li key={i} className="flex items-start gap-2 break-words">
                <Check size={16} className="mt-0.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="min-w-0 break-words">{beneficio}</span>
              </li>)}
            </ul>
          </article>

          <article className="bg-gradient-pro relative flex flex-col overflow-hidden rounded-xl border border-pro-border p-4 shadow-glow">
            {conteudo.selo && <span className="mb-3 inline-flex w-fit items-center gap-1.5 rounded-full border border-pro-border bg-pro-foreground/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-pro-foreground">
              <Sparkles size={12} aria-hidden="true" />
              <span className="min-w-0 break-words">{conteudo.selo}</span>
            </span>}
            <p className="text-[11px] font-semibold uppercase tracking-widest text-pro-foreground/70">Mensal</p>
            <p className="mt-1 break-words text-sm font-semibold text-pro-foreground">{conteudo.pro.nome}</p>
            <p className="mt-3 text-3xl font-semibold tabular-nums text-pro-foreground">
              {conteudo.pro.preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: Number.isInteger(conteudo.pro.preco) ? 0 : 2 })}<span className="ml-1 text-sm font-normal opacity-70">/mês</span>
            </p>
            <ul className="mt-4 space-y-2 text-sm text-pro-foreground/90">
              {conteudo.pro.beneficios.map((beneficio, i) => <li key={i} className="flex items-start gap-2">
                <Check size={16} className="mt-0.5 shrink-0 text-star" aria-hidden="true" />
                <span className="min-w-0 break-words">{beneficio}</span>
              </li>)}
            </ul>
          </article>
        </div>
      </div>
    </section>
  );
}

// Card de promoções e anúncios, logo abaixo dos planos.
export function PromocoesCard({ conteudo = personalizacaoPadrao }: { conteudo?: Personalizacao }) {
  return (
    <section aria-labelledby="promocoes-titulo" className="mt-4">
      <div className="rounded-2xl bg-card p-5 shadow-soft">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/12 text-accent">
            <Megaphone size={18} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 id="promocoes-titulo" className="break-words text-sm font-semibold">
              {conteudo.promocao.titulo}
            </h2>
            <p className="mt-0.5 whitespace-pre-wrap break-words text-xs text-muted-foreground">{conteudo.promocao.texto}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
