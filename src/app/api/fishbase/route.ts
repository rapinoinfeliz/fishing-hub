import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const scientificName = request.nextUrl.searchParams.get("scientificName");
  if (!scientificName) {
    return NextResponse.json({ error: "O parâmetro scientificName é obrigatório." }, { status: 400 });
  }

  const [genus, species] = scientificName.trim().split(/\s+/);
  if (!genus || !species) {
    return NextResponse.json({ error: "Formato inválido. Use: Genus species." }, { status: 400 });
  }

  const summaryUrl = `https://www.fishbase.se/summary/${genus}-${species}.html`;

  try {
    const response = await fetch(summaryUrl, {
      headers: { "User-Agent": "FishnetHub/1.0" },
      cache: "no-store",
    });

    if (!response.ok) {
      return NextResponse.json({ error: "Não foi possível consultar a FishBase." }, { status: 502 });
    }

    const html = await response.text();
    const image = html.match(/<meta property="og:image" content="([^"]+)"/i)?.[1] ?? null;
    const maxLength = html.match(/Max length\s*:\s*([\d.,]+)/i)?.[1] ?? null;
    const trophic = html.match(/Trophic level[\s\S]*?:&nbsp;&nbsp;([\d.,]+)/i)?.[1] ?? null;
    const vulnerability = html.match(/vulnerability\s*\((\d+)\s*of\s*100\)/i)?.[1] ?? null;

    return NextResponse.json({
      scientificName,
      summaryUrl,
      image,
      maxLengthCm: maxLength ? Number(maxLength.replace(",", ".")) : null,
      trophicLevel: trophic ? Number(trophic.replace(",", ".")) : null,
      vulnerability100: vulnerability ? Number(vulnerability) : null,
    });
  } catch {
    return NextResponse.json({ error: "Erro ao consultar a FishBase." }, { status: 500 });
  }
}
