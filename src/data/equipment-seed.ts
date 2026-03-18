import { EquipmentItem } from "@/types/domain";

export const EQUIPMENT_SEED: EquipmentItem[] = [
  {
    id: "vara-1",
    name: "Vara 6'6 média",
    category: "Vara",
    kind: "BASE",
    quantity: 1,
    weightGrams: 180,
    estimatedCostBRL: 420,
    notes: "Conjunto principal para pesca costeira",
  },
  {
    id: "molinete-1",
    name: "Molinete 3000",
    category: "Carretilha/Molinete",
    kind: "BASE",
    quantity: 1,
    weightGrams: 260,
    estimatedCostBRL: 690,
  },
  {
    id: "linha-1",
    name: "Linha multifilamento 20lb",
    category: "Linha",
    kind: "CONSUMIVEL",
    quantity: 1,
    weightGrams: 40,
    estimatedCostBRL: 120,
  },
  {
    id: "isca-1",
    name: "Soft shad 9cm",
    category: "Isca",
    kind: "CONSUMIVEL",
    quantity: 6,
    weightGrams: 48,
    estimatedCostBRL: 75,
  },
];
