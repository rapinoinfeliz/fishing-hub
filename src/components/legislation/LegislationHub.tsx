import { REGULATION_RULES } from "@/data/regulations";

export function LegislationHub() {
  return (
    <div className="module-grid module-grid-legislation">
      <div className="panel">
        <h2>Manual de regras e legislação</h2>
        <p className="muted">
          Estruture aqui todas as regras de tamanho mínimo, espécies permitidas e cotas por pescador.
          Sempre confirme as normas mais recentes antes de pescar.
        </p>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Escopo</th>
                <th>Regra</th>
                <th>Aplicação</th>
                <th>Fonte</th>
                <th>Revisão</th>
              </tr>
            </thead>
            <tbody>
              {REGULATION_RULES.map((rule) => (
                <tr key={rule.id}>
                  <td>{rule.scope}</td>
                  <td>
                    <strong>{rule.title}</strong>
                    <p className="table-note">{rule.notes}</p>
                  </td>
                  <td>{rule.appliesTo}</td>
                  <td>
                    <a href={rule.sourceUrl} target="_blank" rel="noreferrer">
                      {rule.source}
                    </a>
                  </td>
                  <td>{rule.lastReviewedAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <aside className="panel panel-aside">
        <h3>Checklist rápido</h3>
        <ul className="simple-list">
          <li>Verificar espécie permitida para captura.</li>
          <li>Confirmar tamanho mínimo legal da espécie.</li>
          <li>Respeitar cota individual e período de defeso.</li>
          <li>Evitar captura em área restrita/UC sem autorização.</li>
        </ul>
      </aside>
    </div>
  );
}
