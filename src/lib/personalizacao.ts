import { z } from "zod";

const planoSchema = z.object({
  nome: z.string().trim().min(1).max(60),
  preco: z.number().finite().min(0).max(100000),
  beneficios: z.array(z.string().trim().min(1).max(120)).min(1).max(10),
});

export const personalizacaoSchema = z.object({
  basico: planoSchema,
  pro: planoSchema,
  selo: z.string().trim().max(40),
  promocao: z.object({ titulo: z.string().trim().min(1).max(80), texto: z.string().trim().max(2000) }),
});

export type Personalizacao = z.infer<typeof personalizacaoSchema>;
export const personalizacaoPadrao: Personalizacao = {
  basico: { nome: "Plano básico", preco: 80, beneficios: ["Até 2 cortes", "Barba"] },
  pro: { nome: "Plano Pro", preco: 120, beneficios: ["Até 3 cortes", "Até 2 barbas", "Acabamento"] },
  selo: "Mais escolhido",
  promocao: { titulo: "Promoções e anúncios", texto: "Ofertas e novidades da barbearia aparecem aqui." },
};

export function lerPersonalizacao(valor: unknown): Personalizacao {
  const resultado = personalizacaoSchema.safeParse(valor);
  return resultado.success ? resultado.data : personalizacaoPadrao;
}