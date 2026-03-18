import { FishingHotspot } from "@/types/domain";

export const HOTSPOTS_FLORIPA: FishingHotspot[] = [
  {
    id: "canasvieiras-costao",
    name: "Costão de Canasvieiras",
    position: { lat: -27.4356, lng: -48.4532 },
    intensity: 0.76,
    zone: "Norte",
    typicalSpecies: ["Robalo", "Pampo", "Corvina"],
  },
  {
    id: "barra-lagoa-canal",
    name: "Canal da Barra da Lagoa",
    position: { lat: -27.5766, lng: -48.4263 },
    intensity: 0.83,
    zone: "Leste",
    typicalSpecies: ["Robalo", "Tainha", "Bagre"],
  },
  {
    id: "ribeirao-sul",
    name: "Costão do Ribeirão da Ilha",
    position: { lat: -27.7235, lng: -48.5599 },
    intensity: 0.69,
    zone: "Sul",
    typicalSpecies: ["Anchova", "Xareu", "Corvina"],
  },
  {
    id: "beira-mar-norte",
    name: "Beira-Mar Norte (pontos de pier)",
    position: { lat: -27.5891, lng: -48.5484 },
    intensity: 0.58,
    zone: "Continente",
    typicalSpecies: ["Corvina", "Bagre", "Pescada"],
  },
];
