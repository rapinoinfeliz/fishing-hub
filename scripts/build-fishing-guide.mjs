#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";

const PROJECT_ROOT = process.cwd();
const FISHDEX_FILE = path.join(PROJECT_ROOT, "src/data/fishdex-data.json");
const OUT_FILE = path.join(PROJECT_ROOT, "src/data/fishing-guide.json");

const KNOWN_HIGH_CONFIDENCE_GENERA = new Set([
  "Centropomus",
  "Cynoscion",
  "Micropogonias",
  "Menticirrhus",
  "Umbrina",
  "Caranx",
  "Trachinotus",
  "Scomberomorus",
  "Pomatomus",
  "Sphyraena",
  "Epinephelus",
  "Mycteroperca",
  "Hyporthodus",
  "Paralichthys",
  "Mugil",
  "Genidens",
  "Lutjanus",
]);

const HARD_SPECIES_GENERA = new Set([
  "Hippocampus",
  "Cookeolus",
  "Ogcocephalus",
  "Narcine",
  "Gymnura",
  "Pseudobatos",
  "Zapteryx",
]);

const GENUS_TAXON_HINTS = {
  Achirus: {
    family: "Achiridae",
    hint: "Pleuronectiforme de fundo, associado a substratos macios e estratégia discreta.",
  },
  Albula: {
    family: "Albulidae",
    hint: "Nadador costeiro veloz, com alimentação em fundo raso e canais arenosos.",
  },
  Anchoa: {
    family: "Engraulidae",
    hint: "Pequeno clupeiforme de cardume, forrageando em meia-água e superfície.",
  },
  Anchovia: {
    family: "Engraulidae",
    hint: "Engraulídeo de cardume com uso de estuários e água costeira aberta.",
  },
  Caranx: {
    family: "Carangidae",
    hint: "Predador costeiro de alta mobilidade, normalmente ativo na coluna d'água.",
  },
  Centropomus: {
    family: "Centropomidae",
    hint: "Predador estuarino de emboscada, muito ligado a estruturas e correntes.",
  },
  Cynoscion: {
    family: "Sciaenidae",
    hint: "Sciaenídeo costeiro que caça próximo ao fundo em praias e canais.",
  },
  Epinephelus: {
    family: "Epinephelidae",
    hint: "Serrânido de estrutura, com territorialidade e ataques curtos de emboscada.",
  },
  Genidens: {
    family: "Ariidae",
    hint: "Bagre marinho tolerante à água salobra, com forrageio no fundo.",
  },
  Hyporthodus: {
    family: "Epinephelidae",
    hint: "Predador de recife profundo, dependente de estrutura de fundo.",
  },
  Lutjanus: {
    family: "Lutjanidae",
    hint: "Predador recifal costeiro com dieta majoritariamente carnívora.",
  },
  Micropogonias: {
    family: "Sciaenidae",
    hint: "Sciaenídeo demersal de canais e fundos arenosos-lodosos.",
  },
  Mugil: {
    family: "Mugilidae",
    hint: "Peixe de cardume costeiro/estuarino, alimentação oportunista e abordagem fina.",
  },
  Mycteroperca: {
    family: "Epinephelidae",
    hint: "Garoupa de fundo e estrutura, com comportamento de emboscada.",
  },
  Paralichthys: {
    family: "Paralichthyidae",
    hint: "Linguado de fundo arenoso com ataque por surpresa junto ao substrato.",
  },
  Pomatomus: {
    family: "Pomatomidae",
    hint: "Predador pelágico de cardumes, com deslocamento rápido e ataques agressivos.",
  },
  Scomberomorus: {
    family: "Scombridae",
    hint: "Predador veloz de água aberta, dependente de peixes-isca e correntes.",
  },
  Sphyraena: {
    family: "Sphyraenidae",
    hint: "Predador alongado de emboscada em meia-água e superfície.",
  },
  Trachinotus: {
    family: "Carangidae",
    hint: "Carangídeo costeiro de praias e arrebentação, com caça visual ativa.",
  },
  Trichiurus: {
    family: "Trichiuridae",
    hint: "Predador alongado de coluna d'água com resposta forte a estímulos rápidos.",
  },
  Umbrina: {
    family: "Sciaenidae",
    hint: "Sciaenídeo de fundo costeiro, forrageando em canais e valas arenosas.",
  },
};

function dedupe(values) {
  return [...new Set(values)];
}

function genusOf(scientificName) {
  return scientificName.split(" ")[0] ?? "";
}

function speciesIn(scientificName, regex) {
  return regex.test(scientificName);
}

function averageDepth(entry) {
  const min = entry.usualDepthMinM ?? entry.depthRangeMinM;
  const max = entry.usualDepthMaxM ?? entry.depthRangeMaxM;
  if (min === null && max === null) return null;
  if (min !== null && max !== null) return (min + max) / 2;
  return min ?? max;
}

function formatNumberPt(value, digits = 1) {
  return value.toFixed(digits).replace(".", ",");
}

function inferTaxonomicInference(species) {
  const genus = genusOf(species);
  const hint = GENUS_TAXON_HINTS[genus];
  if (hint) {
    return `${genus} (${hint.family}): ${hint.hint}`;
  }

  return `${genus}: inferência por padrão ecológico e morfológico de espécies marinhas costeiras relacionadas.`;
}

function inferHabitat(entry) {
  const result = [];
  const tags = entry.habitatTagsPt ?? [];

  if (tags.some((tag) => /recife/i.test(tag))) result.push("recife / rochoso");
  if (tags.some((tag) => /Demersal|fundo/i.test(tag))) result.push("fundo arenoso");
  if (tags.some((tag) => /salobra/i.test(tag))) result.push("estuário / manguezal", "água doce / salobra");
  if (tags.some((tag) => /Pelágico/i.test(tag) || /Pelagico/i.test(tag))) {
    result.push("pelágico / água aberta");
  }
  if (tags.some((tag) => /doce/i.test(tag))) result.push("água doce / salobra");

  if (result.length === 0) {
    const depth = averageDepth(entry);
    if (depth !== null && depth > 25) result.push("recife / rochoso");
    else result.push("fundo arenoso");
  }

  return dedupe(result);
}

function inferWaterColumn(entry, habitat) {
  const depth = averageDepth(entry);

  if (habitat.includes("pelágico / água aberta")) {
    if (depth !== null && depth <= 8) return "superfície";
    return "meia-água";
  }

  if (
    habitat.includes("fundo arenoso") ||
    speciesIn(
      entry.scientificName,
      /^(Paralichthys|Citharichthys|Achirus|Etropus|Symphurus|Trinectes|Oncopterus|Catathyridium|Gymnachirus) /,
    )
  ) {
    return "fundo";
  }

  if (depth !== null && depth >= 20) return "fundo";
  if (depth !== null && depth <= 6) return "superfície";
  return "meia-água";
}

function inferDiet(entry) {
  const result = [];
  const items = new Set(entry.dietItemsPt ?? []);

  if (items.has("Peixes")) result.push("piscívoro (ictiófago)");
  if (items.has("Camarões") || items.has("Crustáceos") || items.has("Camaroes") || items.has("Crustaceos")) {
    result.push("consumidor de crustáceos");
  }
  if (items.has("Detrito orgânico") || items.has("Detrito organico")) result.push("detritívoro");
  if (items.has("Plâncton") || items.has("Plankton") || items.has("Algas")) result.push("planctívoro");
  if (items.has("Moluscos") || items.has("Vermes") || items.has("Cefalópodes") || items.has("Cefalopodes")) {
    result.push("onívoro");
  }

  if (result.length === 0) {
    const trophic = entry.trophicLevel;
    if (trophic === null) result.push("onívoro");
    else if (trophic >= 3.9) result.push("piscívoro (ictiófago)");
    else if (trophic >= 3.0) result.push("consumidor de crustáceos");
    else if (trophic < 2.7) result.push("planctívoro");
    else result.push("onívoro");
  }

  return dedupe(result);
}

function inferMorphologySignals(entry) {
  const signals = [];
  const sci = entry.scientificName;

  if (speciesIn(sci, /^(Paralichthys|Citharichthys|Achirus|Etropus|Symphurus|Trinectes|Oncopterus|Catathyridium|Gymnachirus) /)) {
    signals.push("corpo achatado");
  }
  if (speciesIn(sci, /^(Trichiurus|Sphyraena|Strongylura|Ophichthus|Gymnothorax|Fistularia|Thyrsitops|Urophycis|Synodus) /)) {
    signals.push("corpo alongado");
  }
  if (speciesIn(sci, /^(Caranx|Trachinotus|Selene|Sardinella|Brevoortia|Harengula|Opisthonema|Anchoa|Anchovia|Chloroscombrus|Pellona) /)) {
    signals.push("corpo comprimido");
  }
  if (
    speciesIn(
      sci,
      /^(Centropomus|Epinephelus|Mycteroperca|Hyporthodus|Cynoscion|Scomberomorus|Pomatomus|Sphyraena|Lutjanus|Elops|Lobotes) /,
    )
  ) {
    signals.push("boca grande");
  }

  if (signals.length === 0) {
    if ((entry.maxLengthCm ?? 0) >= 70 || (entry.trophicLevel ?? 0) >= 3.8) signals.push("boca grande");
    else signals.push("corpo comprimido");
  }

  return dedupe(signals);
}

function inferBehavior(morphologySignals, diet, waterColumn, habitat) {
  if (morphologySignals.includes("corpo achatado")) return "morador de fundo";
  if (
    diet.includes("piscívoro (ictiófago)") &&
    (morphologySignals.includes("corpo alongado") || morphologySignals.includes("boca grande"))
  ) {
    return "predador de emboscada";
  }
  if (morphologySignals.includes("corpo comprimido") && (waterColumn !== "fundo" || habitat.includes("pelágico / água aberta"))) {
    return "espécie de cardume";
  }
  return "forrageador oportunista";
}

function inferActivityPattern(behavior, habitat, waterColumn) {
  if (behavior === "predador de emboscada" && habitat.includes("estuário / manguezal")) return "crepuscular";
  if (waterColumn === "fundo" && behavior !== "espécie de cardume") return "noturno";
  if (behavior === "espécie de cardume" || habitat.includes("pelágico / água aberta")) return "diurno";
  return "crepuscular";
}

function inferNaturalBait(diet) {
  const result = [];

  if (diet.includes("piscívoro (ictiófago)")) result.push("peixe-isca pequeno", "tira de sardinha");
  if (diet.includes("consumidor de crustáceos")) result.push("camarão vivo", "camarão limpo");
  if (diet.includes("onívoro")) result.push("tira de lula");
  if (diet.includes("planctívoro")) result.push("massa de pão", "ceva fina");
  if (diet.includes("detritívoro")) result.push("massa fermentada", "pasta orgânica");

  if (result.length === 0) result.push("camarão vivo");
  return dedupe(result).slice(0, 4);
}

function inferLures(diet, behavior, waterColumn) {
  const result = [];

  if (diet.includes("piscívoro (ictiófago)")) result.push("plug minnow", "jig metálico");
  if (diet.includes("consumidor de crustáceos")) result.push("soft de camarão", "grub em jig head");
  if (diet.includes("planctívoro")) result.push("micro jig", "colher pequena");
  if (behavior === "espécie de cardume") result.push("jig de arremesso pequeno");
  if (behavior === "predador de emboscada") result.push("jerkbait");
  if (waterColumn === "fundo") result.push("jig de fundo");

  if (result.length === 0) result.push("soft grub");
  return dedupe(result).slice(0, 4);
}

function inferTechnique(waterColumn, habitat, behavior, scientificName) {
  if (speciesIn(scientificName, /^(Scomberomorus|Pomatomus|Sphyraena|Thyrsitops|Trichiurus|Caranx|Trachinotus) /)) {
    return "arremesso / corrico";
  }
  if (waterColumn === "fundo" && habitat.includes("recife / rochoso")) return "vertical / fundo";
  if (waterColumn === "fundo") return "fundo";
  if (behavior === "predador de emboscada") return "arremesso";
  return "arremesso / vertical";
}

function inferRetrieval(behavior, diet, waterColumn) {
  if (behavior === "predador de emboscada") return "lento com pausas";
  if (diet.includes("piscívoro (ictiófago)") && waterColumn !== "fundo") return "rápido e errático";
  if (waterColumn === "fundo") return "lento ou estático";
  if (behavior === "espécie de cardume") return "rápido e contínuo";
  return "lento";
}

function inferEnvironment(habitat) {
  const result = [];

  if (habitat.includes("recife / rochoso")) result.push("costão rochoso", "estrutura recifal");
  if (habitat.includes("fundo arenoso")) result.push("zona de arrebentação", "canais de areia");
  if (habitat.includes("estuário / manguezal")) result.push("borda de manguezal", "boca de rio");
  if (habitat.includes("pelágico / água aberta")) result.push("água aberta com cardume", "linhas de corrente");
  if (habitat.includes("água doce / salobra")) result.push("laguna salobra", "estuário interno");

  if (result.length === 0) result.push("estrutura costeira");
  return dedupe(result).slice(0, 4);
}

function buildFishbaseBasis(entry) {
  const basis = [];

  if (entry.maxLengthCm !== null) {
    basis.push(`FishBase: comprimento máximo ${formatNumberPt(entry.maxLengthCm, 1)} cm.`);
  }
  if (entry.trophicLevel !== null) {
    basis.push(`FishBase: nível trófico ${formatNumberPt(entry.trophicLevel, 1)}.`);
  }
  if (entry.vulnerability100 !== null) {
    basis.push(`FishBase: vulnerabilidade ${Math.round(entry.vulnerability100)}/100.`);
  }
  if (entry.resiliencePt) {
    basis.push(`FishBase: resiliência ${entry.resiliencePt.toLowerCase()}.`);
  }

  const dMin = entry.depthRangeMinM;
  const dMax = entry.depthRangeMaxM;
  if (dMin !== null || dMax !== null) {
    basis.push(`FishBase: profundidade ${dMin ?? "?"}-${dMax ?? "?"} m.`);
  }

  const uMin = entry.usualDepthMinM;
  const uMax = entry.usualDepthMaxM;
  if (uMin !== null || uMax !== null) {
    basis.push(`FishBase: profundidade usual ${uMin ?? "?"}-${uMax ?? "?"} m.`);
  }

  if (entry.fishingImportancePt) {
    basis.push(`FishBase: ${entry.fishingImportancePt}`);
  }

  if (basis.length === 0) {
    basis.push("FishBase: dados ecológicos gerais disponíveis para inferência.");
  }

  return dedupe(basis).slice(0, 6);
}

function inferConfidence(entry, genus, diet, habitat, fishbaseBasis) {
  const dataScore =
    (entry.maxLengthCm !== null ? 1 : 0) +
    (entry.trophicLevel !== null ? 1 : 0) +
    (entry.vulnerability100 !== null ? 1 : 0) +
    (entry.resiliencePt ? 1 : 0) +
    ((entry.depthRangeMinM !== null || entry.depthRangeMaxM !== null) ? 1 : 0) +
    ((entry.dietItemsPt?.length ?? 0) > 0 ? 1 : 0) +
    ((entry.habitatTagsPt?.length ?? 0) > 0 ? 1 : 0);

  if (KNOWN_HIGH_CONFIDENCE_GENERA.has(genus) && dataScore >= 4 && fishbaseBasis.length >= 4) return "alta";
  if (dataScore <= 2 || diet.length === 0 || habitat.length === 0) return "baixa";
  return "média";
}

function inferDifficulty(behavior, waterColumn, confidence, scientificName) {
  if (HARD_SPECIES_GENERA.has(genusOf(scientificName))) return "difícil";
  if (confidence === "baixa") return "difícil";
  if (behavior === "espécie de cardume" && waterColumn !== "fundo") return "fácil";
  if (waterColumn === "fundo") return "média";
  return "média";
}

function buildEntry(entry) {
  const species = entry.scientificName;
  const commonName = entry.commonNamePt || species;
  const genus = genusOf(species);

  const taxonomicInference = inferTaxonomicInference(species);
  const habitat = inferHabitat(entry);
  const waterColumn = inferWaterColumn(entry, habitat);
  const diet = inferDiet(entry);
  const morphologySignals = inferMorphologySignals(entry);
  const behavior = inferBehavior(morphologySignals, diet, waterColumn, habitat);
  const activityPattern = inferActivityPattern(behavior, habitat, waterColumn);

  const fishbaseBasis = buildFishbaseBasis(entry);
  const recommendedBait = inferNaturalBait(diet);
  const lures = inferLures(diet, behavior, waterColumn);
  const technique = inferTechnique(waterColumn, habitat, behavior, species);
  const retrieval = inferRetrieval(behavior, diet, waterColumn);
  const environment = inferEnvironment(habitat);
  const confidence = inferConfidence(entry, genus, diet, habitat, fishbaseBasis);
  const difficulty = inferDifficulty(behavior, waterColumn, confidence, species);

  return {
    species,
    common_name: commonName,
    taxonomic_inference: taxonomicInference,
    habitat,
    water_column: waterColumn,
    diet,
    morphology_signals: morphologySignals,
    behavior,
    activity_pattern: activityPattern,
    fishbase_basis: fishbaseBasis,
    recommended_bait: recommendedBait,
    lures,
    technique,
    retrieval,
    environment,
    difficulty,
    confidence,
  };
}

async function build() {
  const fishdex = JSON.parse(await fs.readFile(FISHDEX_FILE, "utf8"));
  const guide = fishdex.map((entry) => buildEntry(entry));
  await fs.writeFile(OUT_FILE, JSON.stringify(guide, null, 2) + "\n", "utf8");
  console.log(`Guia inferido gerado com ${guide.length} espécies.`);
  console.log(`Arquivo: ${OUT_FILE}`);
}

build().catch((error) => {
  console.error(error);
  process.exit(1);
});
