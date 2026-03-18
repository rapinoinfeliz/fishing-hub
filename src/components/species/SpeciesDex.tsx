"use client";

import { useId, useMemo, useState } from "react";
import { CircleHelp } from "lucide-react";
import Image from "next/image";

import { FLORIPA_FISHDEX } from "@/data/fishdex";
import { FLORIPA_FISHING_GUIDE } from "@/data/fishing-guide";
import { FishDexEntry, FishingGuideEntry } from "@/types/domain";

type TooltipLabelProps = {
  label: string;
  tooltip: string;
};

function TooltipLabel({ label, tooltip }: TooltipLabelProps) {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();

  return (
    <span className="tooltip-label">
      {label}
      <span className="tooltip-wrap">
        <button
          type="button"
          className="tooltip-trigger"
          aria-label={`${label}: explicação`}
          aria-expanded={open}
          aria-describedby={open ? tooltipId : undefined}
          onMouseEnter={() => setOpen(true)}
          onMouseLeave={() => setOpen(false)}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onClick={() => setOpen((current) => !current)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setOpen(false);
            }
          }}
        >
          <CircleHelp size={14} />
        </button>
        <span id={tooltipId} role="tooltip" className={`tooltip-content ${open ? "visible" : ""}`}>
          {tooltip}
        </span>
      </span>
    </span>
  );
}

function dataStatusText(item: FishDexEntry) {
  return item.dataStatus === "ok" ? "dados completos" : "dados parciais";
}

function formatDepthRange(item: FishDexEntry) {
  const hasMainDepth = item.depthRangeMinM !== null || item.depthRangeMaxM !== null;
  const hasUsualDepth = item.usualDepthMinM !== null || item.usualDepthMaxM !== null;

  if (!hasMainDepth && !hasUsualDepth) {
    return "Não informado";
  }

  const mainDepth = hasMainDepth ? `${item.depthRangeMinM ?? "?"} - ${item.depthRangeMaxM ?? "?"} m` : null;
  const usualDepth = hasUsualDepth
    ? `mais comum: ${item.usualDepthMinM ?? "?"} - ${item.usualDepthMaxM ?? "?"} m`
    : null;

  if (mainDepth && usualDepth) {
    return `${mainDepth} (${usualDepth})`;
  }

  return mainDepth ?? usualDepth ?? "Não informado";
}

type TrophicInsight = {
  label: string;
  whatItMeans: string;
  fishingUse: string;
};

function getTrophicInsight(value: number | null): TrophicInsight | null {
  if (value === null) return null;

  if (value < 2.2) {
    return {
      label: "Base da cadeia",
      whatItMeans: "Espécie próxima da base alimentar (algas, detrito e plâncton).",
      fishingUse: "Costuma responder melhor a apresentação natural e menos agressiva, com foco em alimento pequeno.",
    };
  }

  if (value < 2.9) {
    return {
      label: "Onívoro de base",
      whatItMeans: "Combina itens vegetais e pequenos invertebrados.",
      fishingUse: "Iscas naturais menores e trabalho lento tendem a ser mais consistentes.",
    };
  }

  if (value < 3.6) {
    return {
      label: "Predador intermediário",
      whatItMeans: "Caça invertebrados e pequenos peixes com frequência.",
      fishingUse: "Camarão, soft baits e jigs leves em meia-água e fundo costumam funcionar bem.",
    };
  }

  if (value < 4.2) {
    return {
      label: "Mesopredador forte",
      whatItMeans: "Predação mais marcada, incluindo peixes na dieta.",
      fishingUse: "Iscas que imitam peixe e pontos de estrutura aumentam a chance de ataque.",
    };
  }

  return {
    label: "Predador de topo",
    whatItMeans: "Nível alto na cadeia alimentar, com comportamento mais predatório.",
    fishingUse: "Priorize leitura de água e janelas de atividade (maré e luz), com artificiais maiores ou isca viva.",
  };
}

function listOrFallback(items: string[]) {
  return items.length > 0 ? items.join(", ") : "Não informado";
}

function InferenceCard({ title, content }: { title: string; content: string }) {
  return (
    <article className="inference-item">
      <h5>{title}</h5>
      <p>{content}</p>
    </article>
  );
}

function inferenceContent(guide: FishingGuideEntry) {
  return [
    { title: "Inferência taxonômica", content: guide.taxonomic_inference },
    { title: "Habitat provável", content: guide.habitat.join(", ") },
    { title: "Posição na coluna d'água", content: guide.water_column },
    { title: "Comportamento alimentar", content: guide.diet.join(", ") },
    { title: "Sinais morfológicos", content: guide.morphology_signals.join(", ") },
    { title: "Padrão de atividade", content: guide.activity_pattern },
    { title: "Comportamento inferido", content: guide.behavior },
    { title: "Isca natural recomendada", content: guide.recommended_bait.join(", ") },
    { title: "Isca artificial recomendada", content: guide.lures.join(", ") },
    { title: "Técnica sugerida", content: guide.technique },
    { title: "Estilo de recolhimento", content: guide.retrieval },
    { title: "Ambiente ideal", content: guide.environment.join(", ") },
    { title: "Dificuldade", content: guide.difficulty },
    { title: "Confiança da inferência", content: guide.confidence },
  ];
}

export function SpeciesDex() {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>(FLORIPA_FISHDEX[0]?.id ?? "");

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return FLORIPA_FISHDEX;

    return FLORIPA_FISHDEX.filter((entry) =>
      `${entry.commonNamePt} ${entry.scientificName} ${entry.commonNamesPt.join(" ")}`.toLowerCase().includes(normalizedQuery),
    );
  }, [query]);

  const selected = useMemo<FishDexEntry | undefined>(
    () => FLORIPA_FISHDEX.find((entry) => entry.id === selectedId) ?? filtered[0],
    [filtered, selectedId],
  );

  const completeCount = FLORIPA_FISHDEX.filter((item) => item.dataStatus === "ok").length;
  const trophicInsight = getTrophicInsight(selected?.trophicLevel ?? null);
  const selectedGuide = useMemo(
    () => (selected ? FLORIPA_FISHING_GUIDE.find((item) => item.species === selected.scientificName) : undefined),
    [selected],
  );

  return (
    <div className="module-grid module-grid-species">
      <div className="panel">
        <div className="panel-head">
          <h2>FishDex de Florianópolis</h2>
          <input
            placeholder="Buscar por nome popular ou científico"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>

        <div className="stats-inline">
          <div>
            <strong>{FLORIPA_FISHDEX.length}</strong>
            <span>espécies carregadas</span>
          </div>
          <div>
            <strong>{completeCount}</strong>
            <span>espécies com enriquecimento completo</span>
          </div>
          <div>
            <strong>{FLORIPA_FISHDEX.length - completeCount}</strong>
            <span>espécies com dados parciais</span>
          </div>
        </div>

        <div className="species-table">
          {filtered.map((entry) => (
            <button
              key={entry.id}
              type="button"
              className={`species-row-card ${selected?.id === entry.id ? "selected" : ""}`}
              onClick={() => setSelectedId(entry.id)}
            >
              <Image
                src={entry.imageUrl}
                alt={`Imagem de ${entry.commonNamePt}`}
                width={84}
                height={56}
                unoptimized={entry.imageUrl.startsWith("http://") || entry.imageUrl.startsWith("https://")}
              />
              <div>
                <strong>{entry.commonNamePt}</strong>
                <p>{entry.scientificName}</p>
              </div>
              <span className={`status-badge ${entry.dataStatus}`}>{dataStatusText(entry)}</span>
            </button>
          ))}
        </div>
      </div>

      <aside className="panel panel-aside">
        {selected ? (
          <>
            <div className="species-hero">
              <Image
                src={selected.imageUrl}
                alt={`Imagem de ${selected.commonNamePt}`}
                width={150}
                height={108}
                unoptimized={selected.imageUrl.startsWith("http://") || selected.imageUrl.startsWith("https://")}
              />
              <div>
                <h3>{selected.commonNamePt}</h3>
                <p className="latin-name">{selected.scientificName}</p>
                <p className="muted">
                  FishBase: {selected.fishbaseScientificName}
                  {selected.sourceNote ? ` - ${selected.sourceNote}` : ""}
                </p>
              </div>
            </div>

            <dl className="data-list">
              <div>
                <dt>
                  <TooltipLabel
                    label="Comprimento máximo"
                    tooltip="Maior comprimento reportado para a espécie na FishBase, em centímetros."
                  />
                </dt>
                <dd>{selected.maxLengthCm ? `${selected.maxLengthCm} cm` : "Não informado"}</dd>
              </div>
              <div>
                <dt>
                  <TooltipLabel
                    label="Nível trófico"
                    tooltip="Interpretação prática da posição da espécie na cadeia alimentar para orientar isca e abordagem."
                  />
                </dt>
                <dd>
                  {selected.trophicLevel !== null && trophicInsight ? (
                    <div className="trophic-insight">
                      <strong>
                        {selected.trophicLevel.toFixed(1)} - {trophicInsight.label}
                      </strong>
                      <p>{trophicInsight.whatItMeans}</p>
                      <p>{trophicInsight.fishingUse}</p>
                    </div>
                  ) : (
                    "Não informado"
                  )}
                </dd>
              </div>
              <div>
                <dt>
                  <TooltipLabel
                    label="Faixa de profundidade"
                    tooltip="Profundidade em que a espécie é registrada na FishBase. Ajuda a escolher ponto e abordagem."
                  />
                </dt>
                <dd>{formatDepthRange(selected)}</dd>
              </div>
              <div>
                <dt>
                  <TooltipLabel
                    label="Vulnerabilidade pesqueira"
                    tooltip="Índice da FishBase (0-100) que estima a suscetibilidade da espécie à pressão de pesca."
                  />
                </dt>
                <dd>{selected.vulnerability100 !== null ? `${selected.vulnerability100}/100` : "Não informado"}</dd>
              </div>
              <div>
                <dt>
                  <TooltipLabel
                    label="Resiliência"
                    tooltip="Velocidade esperada de recuperação populacional após redução por pesca ou impacto ambiental."
                  />
                </dt>
                <dd>{selected.resiliencePt ?? "Não informado"}</dd>
              </div>
              <div>
                <dt>
                  <TooltipLabel
                    label="Importância pesqueira"
                    tooltip="Como a FishBase classifica o interesse comercial/esportivo da espécie."
                  />
                </dt>
                <dd>{selected.fishingImportancePt ?? "Não informado"}</dd>
              </div>
              <div>
                <dt>
                  <TooltipLabel
                    label="Nomes populares (PT)"
                    tooltip="Nomes vernaculares em português cadastrados na FishBase."
                  />
                </dt>
                <dd>{listOrFallback(selected.commonNamesPt)}</dd>
              </div>
              <div>
                <dt>
                  <TooltipLabel
                    label="Biologia útil"
                    tooltip="Resumo de comportamento, alimentação e ecologia da espécie em linguagem prática para pescadores."
                  />
                </dt>
                <dd>{selected.biologySummaryPt ?? "Não informado"}</dd>
              </div>
            </dl>

            {selectedGuide ? (
              <div className="playbook-card">
                <h4>Guia inferido para pesca</h4>
                <p className="muted">
                  Inferência padronizada usando taxonomia, habitat, morfologia e sinais ecológicos da FishBase.
                </p>

                <div className="inference-grid">
                  {inferenceContent(selectedGuide).map((item) => (
                    <InferenceCard key={item.title} title={item.title} content={item.content} />
                  ))}
                </div>
              </div>
            ) : null}

            <a href={selected.fishbaseUrl} target="_blank" rel="noreferrer" className="external-link">
              Abrir ficha completa na FishBase
            </a>
          </>
        ) : (
          <p className="muted">Nenhuma espécie encontrada.</p>
        )}
      </aside>
    </div>
  );
}
