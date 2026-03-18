"use client";

import { useMemo, useState } from "react";

import { EQUIPMENT_SEED } from "@/data/equipment-seed";
import { EquipmentItem } from "@/types/domain";

const EMPTY_FORM = {
  name: "",
  category: "Vara" as EquipmentItem["category"],
  kind: "BASE" as EquipmentItem["kind"],
  quantity: "1",
  weightGrams: "0",
  estimatedCostBRL: "0",
  notes: "",
};

function kindLabel(kind: EquipmentItem["kind"]) {
  return kind === "BASE" ? "Base" : "Consumível";
}

export function EquipmentHub() {
  const [items, setItems] = useState<EquipmentItem[]>(EQUIPMENT_SEED);
  const [form, setForm] = useState(EMPTY_FORM);

  const totalWeight = useMemo(
    () => items.reduce((sum, item) => sum + item.weightGrams * item.quantity, 0),
    [items],
  );
  const totalCost = useMemo(
    () => items.reduce((sum, item) => sum + item.estimatedCostBRL * item.quantity, 0),
    [items],
  );

  function handleAdd(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const quantity = Number(form.quantity);
    const weightGrams = Number(form.weightGrams);
    const estimatedCostBRL = Number(form.estimatedCostBRL);
    if (![quantity, weightGrams, estimatedCostBRL].every(Number.isFinite)) {
      return;
    }

    const newItem: EquipmentItem = {
      id: crypto.randomUUID(),
      name: form.name,
      category: form.category,
      kind: form.kind,
      quantity,
      weightGrams,
      estimatedCostBRL,
      notes: form.notes || undefined,
    };

    setItems((current) => [...current, newItem]);
    setForm(EMPTY_FORM);
  }

  function removeItem(id: string) {
    setItems((current) => current.filter((item) => item.id !== id));
  }

  return (
    <div className="module-grid module-grid-equipment">
      <div className="panel">
        <h2>Cadastro de equipamentos (estilo LighterPack)</h2>

        <div className="stats-inline">
          <div>
            <strong>{items.length}</strong>
            <span>itens cadastrados</span>
          </div>
          <div>
            <strong>{(totalWeight / 1000).toFixed(2)} kg</strong>
            <span>peso total</span>
          </div>
          <div>
            <strong>R$ {totalCost.toFixed(2)}</strong>
            <span>custo estimado</span>
          </div>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Categoria</th>
                <th>Tipo</th>
                <th>Qtd</th>
                <th>Peso</th>
                <th>Custo</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.name}</strong>
                    {item.notes ? <p className="table-note">{item.notes}</p> : null}
                  </td>
                  <td>{item.category}</td>
                  <td>{kindLabel(item.kind)}</td>
                  <td>{item.quantity}</td>
                  <td>{item.weightGrams} g</td>
                  <td>R$ {item.estimatedCostBRL.toFixed(2)}</td>
                  <td>
                    <button type="button" className="button-link-danger" onClick={() => removeItem(item.id)}>
                      Remover
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <aside className="panel panel-aside">
        <h3>Novo equipamento</h3>
        <form className="simple-form" onSubmit={handleAdd}>
          <label>
            Nome
            <input
              required
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
            />
          </label>

          <label>
            Categoria
            <select
              value={form.category}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  category: event.target.value as EquipmentItem["category"],
                }))
              }
            >
              <option>Vara</option>
              <option>Carretilha/Molinete</option>
              <option>Linha</option>
              <option>Isca</option>
              <option>Acessório</option>
            </select>
          </label>

          <label>
            Tipo
            <select
              value={form.kind}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  kind: event.target.value as EquipmentItem["kind"],
                }))
              }
            >
              <option value="BASE">BASE</option>
              <option value="CONSUMIVEL">Consumível</option>
            </select>
          </label>

          <label>
            Quantidade
            <input
              type="number"
              min={1}
              value={form.quantity}
              onChange={(event) => setForm((current) => ({ ...current, quantity: event.target.value }))}
            />
          </label>

          <label>
            Peso (g)
            <input
              type="number"
              min={0}
              value={form.weightGrams}
              onChange={(event) => setForm((current) => ({ ...current, weightGrams: event.target.value }))}
            />
          </label>

          <label>
            Custo unitário (R$)
            <input
              type="number"
              min={0}
              step="0.01"
              value={form.estimatedCostBRL}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  estimatedCostBRL: event.target.value,
                }))
              }
            />
          </label>

          <label>
            Notas
            <textarea
              rows={3}
              value={form.notes}
              onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
            />
          </label>

          <button type="submit">Adicionar item</button>
        </form>
      </aside>
    </div>
  );
}
