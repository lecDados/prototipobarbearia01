import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { tempoEstimado, useFilaRealtime } from "@/lib/fila";
import { BadgeCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilaEspera } from "@/components/FilaEspera";
import { chaveProgresso, identidadeFila } from "@/lib/fila-identidade";
import { Checkbox } from "@/components/ui/checkbox";
import { diaSaoPaulo, horaReserva, reservaDisponivel, type HorarioFila } from "@/lib/fila-horarios";
import { entradaComServico } from "@/lib/fila-servico";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const VAPID_PUBLIC_KEY = "BJ62bt7R0fGk0hZvV_fdeEyVAF1metoTQ4YrZYv3QxnWv-m6Nhzf43-HnZ8TV1wT54hVJSl8QsGUF09LzIfN5Fw";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const rawData = window.atob(base64);
  return Uint8Array.from(Array.from(rawData).map((char) => char.charCodeAt(0)));
}

export const Route = createFileRoute("/fila_/$codigo")({
  head: () => ({
    meta: [
      { title: "Fila online · Black Studio" },
      { name: "description", content: "Entre na fila da barbearia e acompanhe sua vez em tempo real." },
      { property: "og:title", content: "Fila online · Black Studio" },
      { property: "og:description", content: "Entre na fila da barbearia e acompanhe sua vez em tempo real." },
      { name: "robots", content: "noindex" },
      { name: "google", content: "notranslate" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  ssr: false,
  component: FilaPublica,
  errorComponent: () => <Tela><p className="text-sm">Não foi possível abrir a fila. Reabra o link recebido.</p></Tela>,
  notFoundComponent: () => <Tela><p className="text-sm">Fila não encontrada. Confira o link recebido.</p></Tela>,
});

type Dados = {
  nome: string;
  aberta: boolean;
  minutos: number;
  clientes: { id: string; nome: string; status: string }[];
};
type Minha = { id: string; token: string };

function FilaPublica() {
  const { codigo } = Route.useParams();
  const chave = `fila:${codigo}`;
  const [dados, setDados] = useState<Dados | null | undefined>(undefined);
  const [minha, setMinha] = useState<Minha | null>(null);
  const [nome, setNome] = useState("");
  const [whats, setWhats] = useState("");
  const [servico, setServico] = useState("");
  const [servicos, setServicos] = useState<string[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [identificada, setIdentificada] = useState(false);
  const [agendar, setAgendar] = useState(false);
  const [dia, setDia] = useState(diaSaoPaulo);
  const [inicio, setInicio] = useState("");
  const [horarios, setHorarios] = useState<HorarioFila[]>([]);
  const [carregandoHorarios, setCarregandoHorarios] = useState(false);
  const [reserva, setReserva] = useState<{ inicio: string; status: string } | null>(null);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushAtivo, setPushAtivo] = useState(false);
  const [pushMensagem, setPushMensagem] = useState<string | null>(null);

  const carregarHorarios = useCallback(async () => {
    setCarregandoHorarios(true);
    try {
      const { data, error } = await supabase.rpc("horarios_fila", { _slug: codigo, _dia: dia });
      if (error) throw error;
      setHorarios((data as HorarioFila[] | null) ?? []);
    } catch { setHorarios([]); setErro("Não foi possível consultar os horários. Tente novamente."); }
    finally { setCarregandoHorarios(false); }
  }, [codigo, dia]);
  useEffect(() => { setInicio(""); if (agendar) void carregarHorarios(); }, [agendar, carregarHorarios]);
  useEffect(() => {
    if (!agendar) return;
    const timer = setInterval(carregarHorarios, 10000);
    return () => clearInterval(timer);
  }, [agendar, carregarHorarios]);

  useEffect(() => {
    let ativa = true;
    setIdentificada(false);
    setMinha(null);
    setReserva(null);
    async function restaurar() {
      try {
        const entrada = identidadeFila(JSON.parse(localStorage.getItem(chave) ?? "null"));
        if (entrada) {
          const { data, error } = await supabase.rpc("fila_cliente", { _slug: codigo, _id: entrada.id, _token: entrada.token });
          if (error) throw error;
          if (ativa && data) {
            const { data: agendamento, error: erroReserva } = await supabase.rpc("fila_agendamento_cliente", { _slug: codigo, _id: entrada.id, _token: entrada.token });
            if (erroReserva) throw erroReserva;
            if (ativa) { setReserva(agendamento as { inicio: string; status: string } | null); setMinha(entrada); }
          }
          else if (!data) localStorage.removeItem(chave);
        }
      } catch { if (ativa) setErro("Não foi possível recuperar sua entrada. Reabra o link para tentar novamente."); }
      finally { if (ativa) setIdentificada(true); }
    }
    void restaurar();
    return () => { ativa = false; };
  }, [chave, codigo]);

  // carrega os serviços cadastrados da barbearia deste link
  useEffect(() => {
    (supabase as any)
      .rpc("servicos_fila", { _slug: codigo })
      .then(({ data, error }: any) => {
        if (error) { setErro("Não foi possível carregar os serviços."); return; }
        setServicos(
          ((data ?? []) as { name: string }[])
            .map((s) => s.name)
            .filter((n) => n && n.trim() !== ""),
        );
      });
  }, [codigo]);

  const carregar = useCallback(async () => {
    const { data } = await supabase.rpc("fila_publica", { _slug: codigo });
    setDados((data as Dados | null) ?? null);
  }, [codigo]);

  useEffect(() => {
    carregar();
  }, [carregar]);
  useFilaRealtime(codigo, carregar);

  const minhaPos = minha && dados ? dados.clientes.findIndex((c) => c.id === minha.id) : -1;
  // Saiu da lista (concluído/cancelado): limpa o estado local
  useEffect(() => {
    if (minha && dados && minhaPos === -1 && !reserva) {
      localStorage.removeItem(chave);
      localStorage.removeItem(`${chaveProgresso(codigo, minha.id)}:tempo`);
      setMinha(null);
    }
  }, [minha, dados, minhaPos, chave, codigo, reserva]);

  useEffect(() => {
    if (!minha || !reserva) return;
    const timer = setInterval(async () => {
      const { data, error } = await supabase.rpc("fila_agendamento_cliente", { _slug: codigo, _id: minha.id, _token: minha.token });
      if (!error) setReserva(data as { inicio: string; status: string } | null);
    }, 10000);
    return () => clearInterval(timer);
  }, [minha, reserva, codigo]);

  async function entrar(e: FormEvent) {
    e.preventDefault();
    if (!servico) { setErro("Selecione um serviço."); return; }
    if (agendar && !reservaDisponivel(horarios, inicio)) { setErro("Escolha um horário disponível."); return; }
    setBusy(true);
    setErro(null);
    const entrada = entradaComServico(codigo, nome, whats, servico);
    const { data, error } = agendar
      ? await supabase.rpc("reservar_fila", { ...entrada, _inicio: inicio })
      : await supabase.rpc("entrar_fila", entrada);
    if (error) { setErro(error.message); if (agendar) { setInicio(""); await carregarHorarios(); } }
    else {
      const m = identidadeFila(data);
      if (!m) {
        setErro("Não foi possível confirmar sua entrada.");
        setBusy(false);
        return;
      }
      localStorage.setItem(chave, JSON.stringify(m));
      if (agendar) setReserva({ inicio, status: "aguardando" });
      await carregar();
      setMinha(m);
    }
    setBusy(false);
  }

  async function ativarNotificacoes() {
    if (!minha) return;

    setPushBusy(true);
    setPushMensagem(null);

    try {
      if (
        !("serviceWorker" in navigator) ||
