import { useEffect, useState } from "react";
import { ArrowUpRight, Nfc, Star } from "lucide-react";
import googleG from "@/assets/google-g.png.asset.json";
import {
  distribuicaoAvaliacoes,
  formatarMedia,
  mediaAvaliacoes,
  percentualFaixa,
  totalAvaliacoes,
} from "@/lib/avaliacoes";
import { cn } from "@/lib/utils";

const CORES_FAIXA: Record<number, string> = {
  5: "bg-rating-5",
  4: "bg-rating-4",
  3: "bg-rating-3",
  2: "bg-rating-2",
  1: "bg-rating-1",
};

/** Cinco estrelas com preenchimento parcial exato (4,8 => 96% da quinta). */
function EstrelasParciais({ nota, total = 5 }: { nota: number; total?: number }) {
  const preenchido = Math.max(0, Math.min(100, (nota / total) * 100));
  return (
    <span className="relative inline-flex" aria-hidden="true">
      <span className="flex gap-[3px]">
        {Array.from({ length: total }, (_, i) => (
          <Star key={i} size={13} className="shrink-0 text-muted-foreground/35" />
        ))}
      </span>
      <span
        className="absolute inset-0 flex gap-[3px]"
        style={{ clipPath: `inset(0 ${100 - preenchido}% 0 0)` }}
      >
        {Array.from({ length: total }, (_, i) => (
          <Star key={i} size={13} className="shrink-0 fill-star text-star" />
        ))}
      </span>
    </span>
  );
}

export function GoogleRatingCard() {
  const media = mediaAvaliacoes(distribuicaoAvaliacoes);
  const total = totalAvaliacoes(distribuicaoAvaliacoes);
  const [cresceu, setCresceu] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setCresceu(true));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <a
      href="https://business.google.com"
      target="_blank"
      rel="noreferrer"
      className="glass-strong relative block overflow-hidden rounded-lg border border-border p-3 shadow-soft transition hover:border-star/45 active:scale-[0.99]"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 -left-8 h-24 w-24 rounded-full bg-star/10 blur-2xl"
      />

      <div className="relative flex items-center gap-2">
        <img
          src={googleG.url}
          alt="Google"
          className="h-6 w-6 shrink-0 rounded-md bg-background object-contain p-0.5"
        />
        <p className="min-w-0 truncate text-xs font-semibold">Google Meu Negócio</p>
        <ArrowUpRight
          size={15}
          className="ml-auto shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
      </div>

      <div className="relative mt-3 flex items-end justify-between gap-2">
        <span className="text-glow-star text-3xl font-semibold leading-none tracking-tight text-star">
          {formatarMedia(media)}
        </span>
        <EstrelasParciais nota={media} />
      </div>
      <p className="relative mt-1.5 text-[11px] text-muted-foreground">
        {total} avaliações no Google
      </p>

      <ul
        className="relative mt-2.5 space-y-1.5"
        aria-label="Distribuição das avaliações por estrelas"
      >
        {distribuicaoAvaliacoes.map((faixa) => {
          const largura = cresceu ? percentualFaixa(faixa.quantidade, total) : 0;
          return (
            <li key={faixa.estrelas} className="flex items-center gap-1.5">
              <span className="w-2 shrink-0 text-[10px] font-medium tabular-nums text-muted-foreground">
                {faixa.estrelas}
              </span>
              <Star size={9} className="shrink-0 fill-star text-star/60" aria-hidden="true" />
              <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-rating-track">
                <span
                  className={cn(
                    "block h-full rounded-full transition-[width] duration-700 ease-out motion-reduce:transition-none",
                    CORES_FAIXA[faixa.estrelas],
                  )}
                  style={{ width: `${largura}%` }}
                />
              </span>
              <span className="w-6 shrink-0 text-right text-[10px] tabular-nums text-muted-foreground">
                {faixa.quantidade}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="relative mt-3 flex items-center gap-1.5 border-t border-border pt-2.5">
        <Nfc size={12} className="shrink-0 text-star" aria-hidden="true" />
        <span className="text-[10px] font-medium text-muted-foreground">Aproxime e avalie</span>
        <span className="ml-auto text-[10px] font-semibold text-star">Avaliar</span>
      </div>
    </a>
  );
}
