#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";

const PROJECT_ROOT = process.cwd();
const DEFAULT_PDF = "/Users/filiperonzani/Downloads/ictiofauna 1.pdf";
const PDF_PATH = process.argv[2] ?? DEFAULT_PDF;
const TMP_TXT = "/tmp/ictiofauna_fishdex_extract.txt";
const OUT_FILE = path.join(PROJECT_ROOT, "src/data/fishdex-data.json");

const EXCLUDED_SPECIES = new Set(["Mugil sp"]);

const NOISE_CANDIDATES = new Set([
  "Taxonomic classification",
  "Island of",
  "Estuarine use",
  "Trophic functional",
  "Conservation status",
  "Brazilian red",
  "List of",
  "Voucher number",
  "Ichthyofauna of",
  "Only two",
]);

const MANUAL_SPECIES = [
  "Eucinostomus lefroyi",
  "Orthopristis ruber",
  "Pomadasys corvinaeformis",
  "Stephanolepis hispidus",
  "Astrocopus y-graecum",
];

const FISHBASE_ALIAS = {
  "Eucinostomus lefroyi": "Ulaema lefroyi",
  "Orthopristis ruber": "Orthopristis rubra",
  "Pomadasys corvinaeformis": "Haemulopsis corvinaeformis",
  "Stephanolepis hispidus": "Stephanolepis hispida",
  "Astrocopus y-graecum": "Astroscopus ygraecum",
};

const PLACEHOLDER_IMAGE = "/images/fish-placeholder.svg";

function dedupe(values) {
  return [...new Set(values)];
}

function normalizeWhitespace(value) {
  return value.replace(/\s+/g, " ").trim();
}

function decodeHtml(value) {
  return value
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&deg;/g, "°")
    .replace(/&plusmn;/g, "±")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanApiResponse(raw) {
  const xmlStart = raw.indexOf("<?xml");
  if (xmlStart === -1) return raw;
  return raw.slice(xmlStart);
}

function toSlug(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function titleizeScientificName(name) {
  const [genus, species] = name.split(" ");
  if (!genus || !species) return name;
  if (species === "sp") return `${genus} sp.`;
  return `${genus} ${species}`;
}

function buildSummaryUrl(scientificName) {
  const [genus, species] = scientificName.split(" ");
  return `https://www.fishbase.se/summary/${genus}-${species}.html`;
}

function extractFirstMatch(text, regex) {
  const match = text.match(regex);
  if (!match) return undefined;
  return normalizeWhitespace(decodeHtml(match[1] ?? ""));
}

function parseNumber(value) {
  if (!value) return undefined;
  const number = Number(value.replace(",", "."));
  return Number.isFinite(number) ? number : undefined;
}

function parseNumberLoose(value) {
  if (!value) return undefined;
  const sanitized = value.replace(/[^\d.,-]/g, "").replace(",", ".");
  if (!sanitized || sanitized === "-" || sanitized === "?") return undefined;
  const number = Number(sanitized);
  return Number.isFinite(number) ? number : undefined;
}

function translateResilience(raw) {
  if (!raw) return undefined;
  const lower = raw.toLowerCase();
  if (lower.startsWith("very low")) return "Muito baixa";
  if (lower.startsWith("low")) return "Baixa";
  if (lower.startsWith("medium")) return "Média";
  if (lower.startsWith("high")) return "Alta";
  if (lower.startsWith("very high")) return "Muito alta";
  return raw;
}

function toHabitatTagsPt(environment) {
  if (!environment) return [];
  const lower = environment.toLowerCase();
  const tags = [];
  if (lower.includes("marine")) tags.push("Marinho");
  if (lower.includes("freshwater")) tags.push("Água doce");
  if (lower.includes("brackish")) tags.push("Água salobra");
  if (lower.includes("demersal")) tags.push("Demersal (fundo)");
  if (lower.includes("reef-associated")) tags.push("Associado a recifes");
  if (lower.includes("pelagic")) tags.push("Pelágico");
  return dedupe(tags);
}

function classifyClimate(environment) {
  if (!environment) return undefined;
  const lower = environment.toLowerCase();
  if (lower.includes("subtropical")) return "Subtropical";
  if (lower.includes("tropical")) return "Tropical";
  if (lower.includes("temperate")) return "Temperado";
  return undefined;
}

function extractXmlTag(block, tagName) {
  const regex = new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, "i");
  const match = block.match(regex);
  if (!match) return undefined;
  return normalizeWhitespace(decodeHtml(match[1] ?? ""));
}

function parseDepthRange(description, anchorRegex) {
  if (!description) return { min: undefined, max: undefined };
  const match = description.match(anchorRegex);
  if (!match) return { min: undefined, max: undefined };
  return {
    min: parseNumberLoose(match[1]),
    max: parseNumberLoose(match[2]),
  };
}

function extractDietItemsPt(text) {
  if (!text) return [];
  const source = text.toLowerCase();
  const rules = [
    { regex: /algae|seaweed|phytoplankton/, label: "Algas" },
    { regex: /crustacean|amphipod|copepod|mysid/, label: "Crustáceos" },
    { regex: /shrimp|prawn/, label: "Camarões" },
    { regex: /\bfish\b|\bfishes\b|\bpiscivor/, label: "Peixes" },
    { regex: /mollusc|bivalve|gastropod/, label: "Moluscos" },
    { regex: /cephalopod|squid|octopus|cuttlefish/, label: "Cefalópodes" },
    { regex: /invertebrate larva|larvae/, label: "Larvas de invertebrados" },
    { regex: /zooplankton|plankton/, label: "Plâncton" },
    { regex: /worm|polychaete|annelid/, label: "Vermes" },
    { regex: /detritus/, label: "Detrito orgânico" },
  ];

  const items = [];
  for (const rule of rules) {
    if (rule.regex.test(source)) items.push(rule.label);
  }
  return dedupe(items);
}

function extractBehaviorTagsPt(text) {
  if (!text) return [];
  const source = text.toLowerCase();
  const tags = [];
  if (/school|shoal|aggregation/.test(source)) tags.push("Forma cardumes");
  if (/reef|coral|rocky reef/.test(source)) tags.push("Associado a recifes/costões");
  if (/inshore|coastal|littoral/.test(source)) tags.push("Faixa costeira");
  if (/demersal|bottom|benthic/.test(source)) tags.push("Atua perto do fundo");
  if (/pelagic/.test(source)) tags.push("Explora coluna d'água");
  return dedupe(tags);
}

function translateImportanceValue(raw) {
  if (!raw) return undefined;
  const normalized = raw.trim().toLowerCase();
  const map = [
    { regex: /highly commercial/, pt: "alta relevância comercial" },
    { regex: /minor commercial/, pt: "baixa relevância comercial" },
    { regex: /commercial/, pt: "comercial" },
    { regex: /subsistence fisheries/, pt: "subsistência" },
    { regex: /of no interest/, pt: "sem interesse pesqueiro" },
    { regex: /sport fishing|game fish/, pt: "pesca esportiva" },
    { regex: /aquaculture/, pt: "aquicultura" },
    { regex: /public aquariums/, pt: "aquários públicos" },
    { regex: /display/, pt: "exibição" },
  ];

  for (const item of map) {
    if (item.regex.test(normalized)) return item.pt;
  }

  return raw.trim();
}

function extractFishingImportancePt(text) {
  if (!text) return undefined;
  const fisheriesRaw = extractFirstMatch(text, /fisheries:\s*([^;]+)/i);
  const aquariumRaw = extractFirstMatch(text, /aquarium:\s*([^;]+)/i);
  const parts = [];

  if (fisheriesRaw) parts.push(`Pesca: ${translateImportanceValue(fisheriesRaw)}`);
  if (aquariumRaw) parts.push(`Aquarismo: ${translateImportanceValue(aquariumRaw)}`);

  return parts.length > 0 ? `${parts.join("; ")}.` : undefined;
}

function buildBiologySummaryPt({ dietItemsPt, behaviorTagsPt, fishingImportancePt }) {
  const sentences = [];
  if (dietItemsPt.length > 0) {
    sentences.push(`Dieta relatada: ${dietItemsPt.join(", ").toLowerCase()}.`);
  }
  if (behaviorTagsPt.length > 0) {
    sentences.push(`Comportamento/habitat: ${behaviorTagsPt.join(", ").toLowerCase()}.`);
  }
  if (fishingImportancePt) {
    sentences.push(fishingImportancePt);
  }
  return sentences.length > 0 ? sentences.join(" ") : undefined;
}

function buildFishingTipsPt({ habitatTagsPt, depthRangeMinM, depthRangeMaxM, dietItemsPt, behaviorTagsPt }) {
  const tips = [];

  if (habitatTagsPt.some((tag) => /recifes|demersal|fundo/i.test(tag))) {
    tips.push("Procure estrutura (costões, lajes e fundo com relevo) e trabalhe o fundo.");
  }
  if (habitatTagsPt.some((tag) => /pelágico|pelagico/i.test(tag))) {
    tips.push("Busque atividade na meia-água/superfície e faça arremessos de cobertura.");
  }

  if (depthRangeMinM !== undefined || depthRangeMaxM !== undefined) {
    const min = depthRangeMinM ?? 0;
    const max = depthRangeMaxM ?? depthRangeMinM ?? 0;
    if (max <= 15) {
      tips.push("Faixa rasa: priorize maré correndo e bordas de pedra próximas da arrebentação.");
    } else if (min >= 20) {
      tips.push("Faixa mais funda: favoreça pontos de canal, quebra de laje e estrutura submersa.");
    }
  }

  if (dietItemsPt.includes("Camarões") || dietItemsPt.includes("Crustáceos")) {
    tips.push("Iscas de camarão (natural ou artificial) tendem a ser efetivas.");
  }
  if (dietItemsPt.includes("Peixes")) {
    tips.push("Jigs e plugs que imitam peixinhos podem aumentar a taxa de ataque.");
  }
  if (behaviorTagsPt.some((tag) => /cardumes/i.test(tag))) {
    tips.push("Ao localizar cardume ativo, faça sequência curta de arremessos no mesmo setor.");
  }

  return dedupe(tips).slice(0, 4);
}

function pickPopularNamePt(portugueseNames, englishNames, scientificName) {
  if (portugueseNames.length > 0) return portugueseNames[0];
  if (englishNames.length > 0) return englishNames[0];
  return scientificName;
}

async function fetchText(url) {
  const maxAttempts = 5;
  let lastError = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: {
          "User-Agent": "FishnetFishDexBuilder/1.0",
        },
      });
      return await response.text();
    } catch (error) {
      lastError = error;
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
      }
    }
  }

  throw lastError;
}

async function fetchComNames(scientificName) {
  const [genus, species] = scientificName.split(" ");
  const url =
    `https://www.fishbase.se/webservice/comnames/ComNamesXML.php?Genus=${encodeURIComponent(genus)}` +
    `&Species=${encodeURIComponent(species)}`;
  const xml = cleanApiResponse(await fetchText(url));

  const noRecord = xml.includes("no record(s) found");
  const speccodeMatch = xml.match(/<speccode>([^<]*)<\/speccode>/i);
  const speccode = speccodeMatch?.[1]?.trim();

  const names = [];
  for (const match of xml.matchAll(
    /<comname>([\s\S]*?)<\/comname>[\s\S]*?<language>([\s\S]*?)<\/language>/gi,
  )) {
    const name = normalizeWhitespace(decodeHtml(match[1] ?? ""));
    const language = normalizeWhitespace(decodeHtml(match[2] ?? ""));
    if (name) names.push({ name, language });
  }

  const portugueseNames = dedupe(
    names.filter((entry) => entry.language.toLowerCase() === "portuguese").map((entry) => entry.name),
  );
  const englishNames = dedupe(
    names.filter((entry) => entry.language.toLowerCase() === "english").map((entry) => entry.name),
  );

  return {
    noRecord,
    speccode: speccode || undefined,
    portugueseNames,
    englishNames,
  };
}

async function fetchSummary(scientificName) {
  const url = buildSummaryUrl(scientificName);
  const html = await fetchText(url);

  const unavailable = html.includes("Species name is not in the public version of FishBase");
  if (unavailable) {
    return { unavailable: true, summaryUrl: url };
  }

  const imageUrl = extractFirstMatch(html, /<meta property="og:image" content="([^"]+)"/i);
  const environment = extractFirstMatch(
    html,
    /Environment: milieu[\s\S]*?<div class="smallSpace">\s*<span>([\s\S]*?)<\/span>/i,
  );
  const resilienceRaw = extractFirstMatch(html, /Resilience[\s\S]*?:&nbsp;&nbsp;([^<]+)/i);

  const maxLengthCm = parseNumber(extractFirstMatch(html, /Max length\s*:\s*([\d.,]+)/i));
  const trophicLevel = parseNumber(
    extractFirstMatch(html, /Trophic level[\s\S]*?:&nbsp;&nbsp;([\d.,]+)/i),
  );
  const vulnerability = parseNumber(
    extractFirstMatch(html, /vulnerability\s*\((\d+)\s*of\s*100\)/i),
  );

  return {
    unavailable: false,
    summaryUrl: url,
    imageUrl,
    maxLengthCm,
    trophicLevel,
    vulnerability,
    resiliencePt: translateResilience(resilienceRaw),
    climateZonePt: classifyClimate(environment),
    habitatTagsPt: toHabitatTagsPt(environment),
    environmentPt: environment,
  };
}

async function fetchSummaryXml(speccode) {
  const url = `https://www.fishbase.se/webservice/summary/fb/showXML.php?identifier=FB-${encodeURIComponent(
    speccode,
  )}&ProviderDbase=03`;

  const xml = cleanApiResponse(await fetchText(url));
  if (!xml.includes("<taxon>")) {
    return { unavailable: true };
  }

  const objectBlocks = [...xml.matchAll(/<dataObject>([\s\S]*?)<\/dataObject>/gi)].map((match) => match[1]);
  const objects = objectBlocks.map((block) => ({
    identifier: extractXmlTag(block, "dc:identifier") ?? "",
    title: extractXmlTag(block, "dc:title") ?? "",
    description: extractXmlTag(block, "dc:description") ?? "",
  }));

  const getByIdentifier = (key) => objects.find((item) => item.identifier.includes(key));
  const getByTitle = (title) => objects.find((item) => item.title.toLowerCase() === title.toLowerCase());

  const trophicDescription = getByIdentifier("FB-TrophicStrategy-")?.description || "";
  const usesDescription =
    getByIdentifier("FB-Uses-")?.description || getByTitle("Importance")?.description || "";
  const habitatDescription =
    getByIdentifier("FB-Habitat-")?.description || getByTitle("Environment")?.description || "";

  const depthRange = parseDepthRange(habitatDescription, /depth range\s*([-\d.,?]+)\s*-\s*([-\d.,?]+)\s*m/i);
  const usualDepthRange = parseDepthRange(habitatDescription, /usually\s*([-\d.,?]+)\s*-\s*([-\d.,?]+)\s*m/i);

  const dietItemsPt = extractDietItemsPt(trophicDescription);
  const behaviorTagsPt = extractBehaviorTagsPt([trophicDescription, habitatDescription].join(" "));
  const fishingImportancePt = extractFishingImportancePt(usesDescription);

  return {
    unavailable: false,
    depthRangeMinM: depthRange.min,
    depthRangeMaxM: depthRange.max,
    usualDepthMinM: usualDepthRange.min,
    usualDepthMaxM: usualDepthRange.max,
    dietItemsPt,
    fishingImportancePt,
    biologySummaryPt: buildBiologySummaryPt({
      dietItemsPt,
      behaviorTagsPt,
      fishingImportancePt,
    }),
    fishingTipsPt: buildFishingTipsPt({
      habitatTagsPt: toHabitatTagsPt(habitatDescription),
      depthRangeMinM: depthRange.min,
      depthRangeMaxM: depthRange.max,
      dietItemsPt,
      behaviorTagsPt,
    }),
  };
}

function extractSpeciesFromPdfText(text) {
  const tableStart = text.indexOf("Table 1.");
  const discussionStart = text.indexOf("Discussion");

  const slice = text.slice(
    tableStart > -1 ? tableStart : 0,
    discussionStart > -1 ? discussionStart : text.length,
  );

  const regex = /\b([A-Z][a-z]+ (?:[a-z][a-z-]+|sp))\b/g;
  const species = new Set();
  let match;

  while ((match = regex.exec(slice))) {
    species.add(match[1]);
  }

  for (const manual of MANUAL_SPECIES) species.add(manual);
  for (const noise of NOISE_CANDIDATES) species.delete(noise);
  for (const excluded of EXCLUDED_SPECIES) species.delete(excluded);

  return [...species].sort((a, b) => a.localeCompare(b));
}

async function build() {
  execFileSync("pdftotext", [PDF_PATH, TMP_TXT], { stdio: "inherit" });
  const rawText = await fs.readFile(TMP_TXT, "utf8");

  const extractedSpecies = extractSpeciesFromPdfText(rawText);
  const results = [];

  for (let index = 0; index < extractedSpecies.length; index += 1) {
    const originalScientific = extractedSpecies[index];
    console.log(`[${index + 1}/${extractedSpecies.length}] ${originalScientific}`);
    const fishbaseScientificName = FISHBASE_ALIAS[originalScientific] ?? originalScientific;

    let comnames = {
      noRecord: true,
      speccode: undefined,
      portugueseNames: [],
      englishNames: [],
    };
    let summary = {
      unavailable: true,
      summaryUrl: buildSummaryUrl(fishbaseScientificName),
    };
    let summaryXml = { unavailable: true };

    try {
      comnames = await fetchComNames(fishbaseScientificName);
      summary = await fetchSummary(fishbaseScientificName);
      if (comnames.speccode) {
        summaryXml = await fetchSummaryXml(comnames.speccode);
      }
    } catch {
      // fallback parcial
    }

    const commonNamePt = pickPopularNamePt(
      comnames.portugueseNames,
      comnames.englishNames,
      titleizeScientificName(originalScientific),
    );

    results.push({
      id: toSlug(originalScientific),
      scientificName: titleizeScientificName(originalScientific),
      fishbaseScientificName: titleizeScientificName(fishbaseScientificName),
      commonNamePt,
      commonNamesPt: comnames.portugueseNames,
      imageUrl: summary.unavailable ? PLACEHOLDER_IMAGE : summary.imageUrl ?? PLACEHOLDER_IMAGE,
      fishbaseUrl: summary.summaryUrl,
      speccode: comnames.speccode ?? null,
      habitatTagsPt: summary.unavailable ? [] : summary.habitatTagsPt ?? [],
      climateZonePt: summary.unavailable ? null : summary.climateZonePt ?? null,
      maxLengthCm: summary.unavailable ? null : summary.maxLengthCm ?? null,
      trophicLevel: summary.unavailable ? null : summary.trophicLevel ?? null,
      vulnerability100: summary.unavailable ? null : summary.vulnerability ?? null,
      resiliencePt: summary.unavailable ? null : summary.resiliencePt ?? null,
      distributionPt: null,
      environmentPt: summary.unavailable ? null : summary.environmentPt ?? null,
      iucnStatusPt: null,
      depthRangeMinM: summaryXml.unavailable ? null : summaryXml.depthRangeMinM ?? null,
      depthRangeMaxM: summaryXml.unavailable ? null : summaryXml.depthRangeMaxM ?? null,
      usualDepthMinM: summaryXml.unavailable ? null : summaryXml.usualDepthMinM ?? null,
      usualDepthMaxM: summaryXml.unavailable ? null : summaryXml.usualDepthMaxM ?? null,
      feedingStrategyPt: null,
      dietItemsPt: summaryXml.unavailable ? [] : summaryXml.dietItemsPt ?? [],
      reproductionPt: null,
      fishingImportancePt: summaryXml.unavailable ? null : summaryXml.fishingImportancePt ?? null,
      biologySummaryPt: summaryXml.unavailable ? null : summaryXml.biologySummaryPt ?? null,
      fishingTipsPt: summaryXml.unavailable ? [] : summaryXml.fishingTipsPt ?? [],
      dataStatus: summary.unavailable || comnames.noRecord ? "parcial" : "ok",
      sourceNote:
        summary.unavailable || comnames.noRecord
          ? "Dados completos indisponíveis na consulta pública da FishBase para este táxon."
          : null,
    });
  }

  const sorted = results.sort((a, b) => a.scientificName.localeCompare(b.scientificName));
  await fs.writeFile(OUT_FILE, JSON.stringify(sorted, null, 2) + "\n", "utf8");

  const complete = sorted.filter((item) => item.dataStatus === "ok").length;
  const partial = sorted.length - complete;
  console.log(`FishDex gerado com ${sorted.length} espécies (${complete} completas, ${partial} parciais).`);
  console.log(`Arquivo: ${OUT_FILE}`);
}

build().catch((error) => {
  console.error(error);
  process.exit(1);
});
