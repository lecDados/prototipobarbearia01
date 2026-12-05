export type PlanoAssinatura = "Básico" | "Pro";

export type Assinante = {
  id: string;
  nome: string;
  plano: PlanoAssinatura;
  valorMensal: number;
};

export const PRECOS_PLANO: Record<PlanoAssinatura, number> = {
  Básico: 80,
  Pro: 120,
};

export const assinantesPadrao: Assinante[] = [
  { id: "ass-1", nome: "Rafael Mendes", plano: "Pro", valorMensal: 120 },
  { id: "ass-2", nome: "Lucas Ferreira", plano: "Básico", valorMensal: 80 },
  { id: "ass-3", nome: "Bruno Costa", plano: "Básico", valorMensal: 80 },
];

const STORAGE_KEY = "blackstudio:assinantes";

export function lerAssinantes(): Assinante[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return assinantesPadrao;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return assinantesPadrao;
    return parsed.filter(
      (item): item is Assinante =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as Assinante).id === "string" &&
        typeof (item as Assinante).nome === "string" &&
        ((item as Assinante).plano === "Básico" || (item as Assinante).plano === "Pro") &&
        typeof (item as Assinante).valorMensal === "number" &&
        Number.isFinite((item as Assinante).valorMensal) &&
        (item as Assinante).valorMensal >= 0,
    );
  } catch {
    return assinantesPadrao;
  }
}

export function salvarAssinantes(lista: Assinante[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
  window.dispatchEvent(new Event("assinantes:changed"));
}

export function resumoAssinantes(lista: Assinante[]) {
  const totalMensal = lista.reduce((soma, item) => soma + item.valorMensal, 0);
  return { quantidade: lista.length, totalMensal };
}