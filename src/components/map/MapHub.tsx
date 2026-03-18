"use client";

import { useMemo, useState } from "react";

import { HOTSPOTS_FLORIPA } from "@/data/hotspots";
import { CatchPin } from "@/types/domain";

function heatLevel(intensity: number) {
  if (intensity >= 0.8) return "Alta";
  if (intensity >= 0.65) return "Média";
  return "Moderada";
}

export function MapHub() {
  const [pins, setPins] = useState<CatchPin[]>([]);
  const [form, setForm] = useState({
    lat: "",
    lng: "",
    fishName: "",
    bait: "",
    description: "",
    weightKg: "",
  });

  const averageLat = useMemo(() => {
    const source = pins.length > 0 ? pins.map((p) => p.position.lat) : HOTSPOTS_FLORIPA.map((h) => h.position.lat);
    return source.reduce((sum, value) => sum + value, 0) / source.length;
  }, [pins]);

  const averageLng = useMemo(() => {
    const source = pins.length > 0 ? pins.map((p) => p.position.lng) : HOTSPOTS_FLORIPA.map((h) => h.position.lng);
    return source.reduce((sum, value) => sum + value, 0) / source.length;
  }, [pins]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const lat = Number(form.lat);
    const lng = Number(form.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return;
    }

    const newPin: CatchPin = {
      id: crypto.randomUUID(),
      position: { lat, lng },
      fishName: form.fishName || "Não informado",
      bait: form.bait || "Não informada",
      description: form.description || "",
      weightKg: form.weightKg ? Number(form.weightKg) : undefined,
      createdAt: new Date().toISOString(),
    };

    setPins((current) => [newPin, ...current]);
    setForm({ lat: "", lng: "", fishName: "", bait: "", description: "", weightKg: "" });
  }

  return (
    <div className="module-grid module-grid-map">
      <div className="panel panel-map">
        <h2>Heatmap de pontos prováveis de pesca</h2>
        <p className="muted">
          Centro estimado: {averageLat.toFixed(4)}, {averageLng.toFixed(4)} (use para calibrar o viewport no mapa real).
        </p>

        <div className="map-canvas map-placeholder">
          <div>
            <strong>Mapa inicial (MVP)</strong>
            <p>Pronto para integrar Leaflet/Mapbox com camada de calor e marcacoes colaborativas.</p>
          </div>
        </div>

        <div className="list-block">
          <h3>Hotspots sugeridos</h3>
          <ul>
            {HOTSPOTS_FLORIPA.map((spot) => (
              <li key={spot.id}>
                <strong>{spot.name}</strong> - zona {spot.zone} - intensidade {heatLevel(spot.intensity)} - espécies: {spot.typicalSpecies.join(", ")}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <aside className="panel panel-aside">
        <h3>Adicionar marcação de captura</h3>
        <form className="simple-form" onSubmit={handleSubmit}>
          <label>
            Latitude
            <input
              value={form.lat}
              onChange={(event) => setForm((current) => ({ ...current, lat: event.target.value }))}
              placeholder="-27.59"
            />
          </label>

          <label>
            Longitude
            <input
              value={form.lng}
              onChange={(event) => setForm((current) => ({ ...current, lng: event.target.value }))}
              placeholder="-48.54"
            />
          </label>

          <label>
            Peixe capturado
            <input
              value={form.fishName}
              onChange={(event) => setForm((current) => ({ ...current, fishName: event.target.value }))}
              placeholder="Robalo"
            />
          </label>

          <label>
            Isca
            <input
              value={form.bait}
              onChange={(event) => setForm((current) => ({ ...current, bait: event.target.value }))}
              placeholder="Camarão artificial"
            />
          </label>

          <label>
            Peso (kg)
            <input
              value={form.weightKg}
              onChange={(event) => setForm((current) => ({ ...current, weightKg: event.target.value }))}
              placeholder="1.8"
            />
          </label>

          <label>
            Observação
            <textarea
              rows={3}
              value={form.description}
              onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
              placeholder="Horário, maré e condições da captura"
            />
          </label>

          <button type="submit">Salvar marcação</button>
        </form>

        <div className="list-block">
          <h3>Marcações registradas</h3>
          {pins.length === 0 ? (
            <p className="muted">Ainda sem marcações.</p>
          ) : (
            <ul>
              {pins.map((pin) => (
                <li key={pin.id}>
                  <strong>{pin.fishName}</strong> ({pin.position.lat.toFixed(4)}, {pin.position.lng.toFixed(4)}) - {pin.bait}
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
