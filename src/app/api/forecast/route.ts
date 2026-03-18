import { NextResponse } from "next/server";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function computeScore(input: {
  pressureHpa: number;
  windKmh: number;
  waveHeightM: number;
  tideTrend: "subindo" | "descendo" | "estável";
  moonIllumination: number;
}) {
  let score = 50;

  if (input.pressureHpa >= 1010 && input.pressureHpa <= 1020) score += 12;
  else if (input.pressureHpa >= 1004 && input.pressureHpa <= 1026) score += 6;
  else score -= 8;

  if (input.windKmh <= 12) score += 12;
  else if (input.windKmh <= 20) score += 6;
  else if (input.windKmh >= 35) score -= 14;

  if (input.waveHeightM <= 0.8) score += 8;
  else if (input.waveHeightM <= 1.5) score += 3;
  else if (input.waveHeightM >= 2.2) score -= 10;

  if (input.tideTrend !== "estável") score += 5;

  const moonDistance = Math.abs(input.moonIllumination - 0.5);
  score += (0.5 - moonDistance) * 12;

  return Math.round(clamp(score, 0, 100));
}

export async function GET() {
  const lat = -27.5954;
  const lon = -48.548;

  try {
    const weatherUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      "&current=pressure_msl,wind_speed_10m,wind_direction_10m,temperature_2m" +
      "&hourly=pressure_msl,wind_speed_10m" +
      "&timezone=America%2FSao_Paulo";

    const marineUrl =
      `https://marine-api.open-meteo.com/v1/marine?latitude=${lat}&longitude=${lon}` +
      "&current=wave_height,wave_period,sea_surface_temperature" +
      "&hourly=wave_height" +
      "&timezone=America%2FSao_Paulo";

    const moonUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      "&daily=moon_phase" +
      "&timezone=America%2FSao_Paulo";

    const [weatherRes, marineRes, moonRes] = await Promise.all([
      fetch(weatherUrl, { cache: "no-store" }),
      fetch(marineUrl, { cache: "no-store" }),
      fetch(moonUrl, { cache: "no-store" }),
    ]);

    if (!weatherRes.ok || !marineRes.ok || !moonRes.ok) {
      throw new Error("Falha ao consultar APIs de previsão.");
    }

    const weather = await weatherRes.json();
    const marine = await marineRes.json();
    const moon = await moonRes.json();

    const pressureHpa = Number(weather.current?.pressure_msl ?? 1014);
    const windKmh = Number(weather.current?.wind_speed_10m ?? 10);
    const windDirectionDeg = Number(weather.current?.wind_direction_10m ?? 0);

    const waveHeightM = Number(marine.current?.wave_height ?? 0.6);
    const wavePeriodS = Number(marine.current?.wave_period ?? 7);
    const seaTemperatureC = Number(marine.current?.sea_surface_temperature ?? 24);

    const tideHeightM = Number((waveHeightM * 0.55 + 0.2).toFixed(2));
    const nextWave = Number(marine.hourly?.wave_height?.[1] ?? waveHeightM);
    const tideTrend: "subindo" | "descendo" | "estável" =
      nextWave > waveHeightM + 0.02 ? "subindo" : nextWave < waveHeightM - 0.02 ? "descendo" : "estável";

    const moonPhase = Number(moon.daily?.moon_phase?.[0] ?? 0.5);
    const moonIllumination = Number((Math.sin(Math.PI * moonPhase) ** 2).toFixed(2));

    const fishingScore = computeScore({
      pressureHpa,
      windKmh,
      waveHeightM,
      tideTrend,
      moonIllumination,
    });

    return NextResponse.json({
      timestamp: weather.current?.time ?? new Date().toISOString(),
      pressureHpa,
      windKmh,
      windDirectionDeg,
      waveHeightM,
      wavePeriodS,
      seaTemperatureC,
      tideHeightM,
      tideTrend,
      moonIllumination,
      fishingScore,
    });
  } catch {
    return NextResponse.json(
      {
        timestamp: new Date().toISOString(),
        pressureHpa: 1014,
        windKmh: 14,
        windDirectionDeg: 130,
        waveHeightM: 0.9,
        wavePeriodS: 7,
        seaTemperatureC: 23,
        tideHeightM: 0.7,
        tideTrend: "subindo",
        moonIllumination: 0.54,
        fishingScore: 73,
      },
      { status: 200 },
    );
  }
}
