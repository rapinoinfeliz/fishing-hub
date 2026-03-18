export type Coordinates = {
  lat: number;
  lng: number;
};

export type FishingHotspot = {
  id: string;
  name: string;
  position: Coordinates;
  intensity: number;
  zone: "Norte" | "Leste" | "Sul" | "Continente";
  typicalSpecies: string[];
};

export type CatchPin = {
  id: string;
  position: Coordinates;
  fishName: string;
  bait: string;
  description: string;
  weightKg?: number;
  createdAt: string;
};

export type EquipmentKind = "BASE" | "CONSUMIVEL";

export type EquipmentItem = {
  id: string;
  name: string;
  category: "Vara" | "Carretilha/Molinete" | "Linha" | "Isca" | "Acessório";
  kind: EquipmentKind;
  quantity: number;
  weightGrams: number;
  estimatedCostBRL: number;
  notes?: string;
};

export type FishDexEntry = {
  id: string;
  scientificName: string;
  fishbaseScientificName: string;
  commonNamePt: string;
  commonNamesPt: string[];
  imageUrl: string;
  fishbaseUrl: string;
  speccode: string | null;
  habitatTagsPt: string[];
  climateZonePt: string | null;
  maxLengthCm: number | null;
  trophicLevel: number | null;
  vulnerability100: number | null;
  resiliencePt: string | null;
  distributionPt: string | null;
  environmentPt: string | null;
  iucnStatusPt: string | null;
  depthRangeMinM: number | null;
  depthRangeMaxM: number | null;
  usualDepthMinM: number | null;
  usualDepthMaxM: number | null;
  feedingStrategyPt: string | null;
  dietItemsPt: string[];
  reproductionPt: string | null;
  fishingImportancePt: string | null;
  biologySummaryPt: string | null;
  fishingTipsPt: string[];
  dataStatus: "ok" | "parcial";
  sourceNote: string | null;
};

export type FishingGuideEntry = {
  species: string;
  common_name: string;
  taxonomic_inference: string;
  habitat: string[];
  water_column: "superfície" | "meia-água" | "fundo";
  diet: string[];
  morphology_signals: string[];
  behavior: string;
  activity_pattern: "diurno" | "noturno" | "crepuscular";
  fishbase_basis: string[];
  recommended_bait: string[];
  lures: string[];
  technique: string;
  retrieval: string;
  environment: string[];
  difficulty: "fácil" | "média" | "difícil";
  confidence: "alta" | "média" | "baixa";
};

export type RegulationRule = {
  id: string;
  scope: "Federal" | "Estadual/SC" | "Local";
  title: string;
  appliesTo: string;
  minSizeCm?: number;
  maxSizeCm?: number;
  maxPerPerson?: number;
  closedSeason?: string;
  source: string;
  sourceUrl: string;
  lastReviewedAt: string;
  notes: string;
};

export type ForecastSnapshot = {
  timestamp: string;
  pressureHpa: number;
  windKmh: number;
  windDirectionDeg: number;
  waveHeightM: number;
  wavePeriodS: number;
  seaTemperatureC: number;
  tideHeightM: number;
  tideTrend: "subindo" | "descendo" | "estável";
  moonIllumination: number;
  fishingScore: number;
};
