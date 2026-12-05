import { useEffect, useState } from "react";
import {
  PRECOS_PLANO,
  lerAssinantes,
  resumoAssinantes,
  salvarAssinantes,
  type Assinante,
  type PlanoAssinatura,
} from "@/lib/assinantes";

export function useAssinantes() {
  const [assinantes, setAssinantes] = useState<Assinante[]>([]);
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    const carregar = () => {
      setAssinantes(lerAssinantes());
      setPronto(true);
    };
    carregar();
    window.addEventListener("assinantes:changed", carregar);
    window.addEventListener("storage", carregar);
    return () => {
      window.removeEventListener("assinantes:changed", carregar);
      window.removeEventListener("storage", carregar);
    };
  }, []);

  const adicionar = (nome: string, plano: PlanoAssinatura) => {
    const limpo = nome.trim();
    if (!limpo) return false;
    const novo: Assinante = {
      id: `ass-${Date.now()}`,
      nome: limpo,
      plano,
      valorMensal: PRECOS_PLANO[plano],
    };
    const proxima = [novo, ...assinantes];
    setAssinantes(proxima);
    salvarAssinantes(proxima);
    return true;
  };

  const remover = (id: string) => {
    const proxima = assinantes.filter((item) => item.id !== id);
    setAssinantes(proxima);
    salvarAssinantes(proxima);
  };

  const resumo = resumoAssinantes(assinantes);

  return { assinantes, pronto, resumo, adicionar, remover };
}