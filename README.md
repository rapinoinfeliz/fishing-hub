# Fishnet Hub

Hub inicial de pesca para Florianopolis com foco em:

- mapa/heatmap de pontos de pesca e pins colaborativos de captura
- cadastro de equipamentos no estilo lighterpack
- FishDex de especies com enriquecimento da FishBase
- manual de legislacao e regras de pesca
- previsao meteo-maritima com score de pesca

## Rodando localmente

```bash
npm install
npm run dev
```

## Rotas

- `/` visao geral
- `/mapa` mapa e pins
- `/equipamentos` inventario de tralha
- `/especies` FishDex
- `/legislacao` regras e checklist legal
- `/previsao` previsao + score

## Gerar FishDex a partir do PDF

O script abaixo le o `ictiofauna 1.pdf` (Downloads por padrao), consulta FishBase e regenera `src/data/fishdex-data.json`.

```bash
npm run build:fishdex
# ou
node scripts/build-fishdex-from-pdf.mjs "/caminho/ictiofauna 1.pdf"
```

Observacoes:

- `Mugil sp` e excluido automaticamente.
- `Astrocopus y-graecum` e mapeado para `Astroscopus ygraecum` na FishBase.
