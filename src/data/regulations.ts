import { RegulationRule } from "@/types/domain";

export const REGULATION_RULES: RegulationRule[] = [
  {
    id: "federal-geral",
    scope: "Federal",
    title: "Regras gerais de pesca amadora",
    appliesTo: "Ambientes marinhos e estuarinos",
    source: "MPA/IBAMA - normas gerais",
    sourceUrl: "https://www.gov.br/mma/pt-br/assuntos/biodiversidade-e-biomas/fauna-e-flora/pesca",
    lastReviewedAt: "2026-03-18",
    notes:
      "Consulte sempre portarias vigentes e atualizações estaduais para tamanho mínimo, cotas e períodos de defeso.",
  },
  {
    id: "sc-defeso-tainha",
    scope: "Estadual/SC",
    title: "Defeso sazonal e ordenamento da tainha",
    appliesTo: "Litoral de Santa Catarina",
    source: "Normas estaduais e acordos de manejo",
    sourceUrl: "https://www.sc.gov.br/",
    lastReviewedAt: "2026-03-18",
    notes:
      "Respeite janelas de captura, petrechos permitidos e cotas definidas para a safra vigente.",
  },
  {
    id: "local-uc",
    scope: "Local",
    title: "Áreas com restrição local",
    appliesTo: "Entorno de unidades de conservação e maricultura",
    source: "Município/órgãos gestores",
    sourceUrl: "https://www.pmf.sc.gov.br/",
    lastReviewedAt: "2026-03-18",
    notes:
      "Antes de pescar, valide se o ponto está dentro de área com restrição de acesso, captura ou navegação.",
  },
];
