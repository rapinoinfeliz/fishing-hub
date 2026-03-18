"use client";

import { useEffect, useMemo, useState } from "react";

import { ForecastSnapshot } from "@/types/domain";

function scoreLabel(score: number) {
  if (score >= 80) return { text: "Excelente", className: "good" };
  if (score >= 65) return { text: "Boa", className: "medium" };
  if (score >= 45) return { text: "Regular", className: "warn" };
  return { text: "Fraca", className: "bad" };
}

export function ForecastHub() {
  const [snapshot, setSnapshot] = useState<ForecastSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadForecast() {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/forecast", { cache: "no-store" });
      if (!response.ok) {
        throw new Error("Falha ao consultar a previsão.");
      }
      const data = (await response.json()) as ForecastSnapshot;
      setSnapshot(data);
    } catch {
      setError("Não foi possível atualizar a previsão neste momento.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadForecast();
  }, []);

  const scoreMeta = useMemo(
    () => scoreLabel(snapshot?.fishingScore ?? 0),
    [snapshot?.fishingScore],
  );

  return (
    <div className="module-grid module-grid-forecast">
      <div className="panel">
        <div className="panel-head">
          <h2>Previsão e pontuação de pesca</h2>
          <div className="form-actions">
            <button type="button" className="button-muted" onClick={() => void loadForecast()} disabled={loading}>
              {loading ? "Atualizando..." : "Atualizar"}
            </button>
          </div>
        </div>

        {error ? <p className="error-text">{error}</p> : null}

        <div className="score-box">
          <span>Pontuação atual</span>
          <strong className={scoreMeta.className}>{snapshot?.fishingScore ?? "--"}</strong>
          <p>{scoreMeta.text}</p>
        </div>

        <div className="table-wrapper">
          <table>
            <tbody>
              <tr>
                <th>Pressão atmosférica</th>
                <td>{snapshot ? `${snapshot.pressureHpa} hPa` : "--"}</td>
              </tr>
              <tr>
                <th>Vento</th>
                <td>
                  {snapshot ? `${snapshot.windKmh} km/h (${snapshot.windDirectionDeg}°)` : "--"}
                </td>
              </tr>
              <tr>
                <th>Onda</th>
                <td>{snapshot ? `${snapshot.waveHeightM} m / ${snapshot.wavePeriodS} s` : "--"}</td>
              </tr>
              <tr>
                <th>Temperatura da água</th>
                <td>{snapshot ? `${snapshot.seaTemperatureC} °C` : "--"}</td>
              </tr>
              <tr>
                <th>Maré estimada</th>
                <td>
                  {snapshot ? `${snapshot.tideHeightM} m (${snapshot.tideTrend})` : "--"}
                </td>
              </tr>
              <tr>
                <th>Iluminação lunar</th>
                <td>{snapshot ? `${Math.round(snapshot.moonIllumination * 100)}%` : "--"}</td>
              </tr>
              <tr>
                <th>Atualizado em</th>
                <td>{snapshot ? new Date(snapshot.timestamp).toLocaleString("pt-BR") : "--"}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <aside className="panel panel-aside">
        <h3>Leitura rápida</h3>
        <ul className="simple-list">
          <li>A pontuação combina pressão, vento, ondulação, maré e lua.</li>
          <li>Use como apoio, não como única base de decisão.</li>
          <li>Cruze a pontuação com o comportamento da espécie na FishDex.</li>
          <li>Registre capturas para calibrar o modelo localmente.</li>
        </ul>
      </aside>
    </div>
  );
}
