import Link from "next/link";

import { HOTSPOTS_FLORIPA } from "@/data/hotspots";
import { FLORIPA_FISHDEX } from "@/data/fishdex";
import { REGULATION_RULES } from "@/data/regulations";

export function HomeDashboard() {
  return (
    <div className="module-grid module-grid-home">
      <div className="panel">
        <h2>Hub de pesca de Florianópolis</h2>
        <p className="muted">
          Painel inicial para concentrar mapa de pontos, FishDex, regras e previsão com pontuação de pesca.
        </p>

        <div className="stats-inline">
          <div>
            <strong>{HOTSPOTS_FLORIPA.length}</strong>
            <span>hotspots iniciais</span>
          </div>
          <div>
            <strong>{FLORIPA_FISHDEX.length}</strong>
            <span>espécies na FishDex</span>
          </div>
          <div>
            <strong>{REGULATION_RULES.length}</strong>
            <span>blocos de regras cadastrados</span>
          </div>
        </div>

        <div className="quick-links">
          <Link href="/mapa">Abrir mapa e heatmap de pesca</Link>
          <Link href="/equipamentos">Gerenciar equipamentos no estilo LighterPack</Link>
          <Link href="/especies">Abrir FishDex com dados de espécies</Link>
          <Link href="/legislacao">Ver manual de regras e legislação</Link>
          <Link href="/previsao">Consultar previsão e pontuação de pesca</Link>
        </div>
      </div>

      <div className="panel">
        <h3>Próximos passos</h3>
        <ul className="simple-list">
          <li>Adicionar marcações de captura no mapa com peixe, isca e observações.</li>
          <li>Manter a FishDex com enriquecimento automático da FishBase.</li>
          <li>Integrar previsão marinha em tempo real e calibrar pontuação por espécie.</li>
          <li>Mapear validações legais por espécie, tamanho mínimo e cota.</li>
        </ul>
      </div>
    </div>
  );
}
