import wakoImg from "@/assets/wako.png";
import "./WakoAssistant.css";

type WakoAssistantProps = {
  /** Texto da bolha. */
  mensagem?: string;
  /** Nome exibido acima da bolha. */
  nome?: string;
  /** "start" alinha o nome ao começo do texto (como na referência); "center" centraliza sobre a bolha. */
  alinhamentoNome?: "start" | "center";
    /** Anima a entrada da bolha (gota que se estica). Padrão: ligado. */
  animado?: boolean;
  className?: string;
};

export function WakoAssistant({
  mensagem = "Oi, eu sou o Wako, seu assistente pessoal.",
  nome = "Wako",
  alinhamentoNome = "start",
  animado = true,
  className = "",
}: WakoAssistantProps) {
  return (
      <div className={`wako ${className}`.trim()} data-name-align={alinhamentoNome} data-animado={animado}>
      <div className="wako__row">
        <div className="wako__avatar">
          <img src={wakoImg} alt={nome} draggable={false} />
        </div>
        <div className="wako__content">
          <p className="wako__name">{nome}</p>
          <div className="wako__bubble">
            <p className="wako__text">{mensagem}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
