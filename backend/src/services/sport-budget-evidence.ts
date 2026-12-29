import { quantitativeHypotheses } from "./sport-quantitative-bands.ts";

type Evidence = Readonly<{
  url: string;
  pmid?: number;
  doi?: string;
  population: string;
  context: string;
  supportedDose: string;
  limitations: string;
}>;

const sources = quantitativeHypotheses.sources;

export const sportBudgetEvidence = {
  acsm: {
    url: sources.acsm, pmid: 41843416, doi: "10.1249/mss.0000000000003897",
    population: "Adultos sanos ≥18 años; 137 revisiones de ensayos, >30 000 participantes y 6–52 semanas.",
    context: "Entrenamiento de resistencia; fuerza voluntaria, hipertrofia y función.",
    supportedDose: "Fuerza favorecida con ≥80 % 1RM, 2–3 series y ≥2 sesiones/semana; hipertrofia favorecida con volúmenes ≥10 series/semana en las comparaciones.",
    limitations: "No establece una dosis individual, un techo de seguridad ni dosis para cada fase o perfil V2.",
  },
  pelland: {
    url: "https://pubmed.ncbi.nlm.nih.gov/41343037/", pmid: 41343037, doi: "10.1007/s40279-025-02344-w",
    population: "67 estudios, 2058 participantes, 79,1 % hombres y media de edad 25,16 años.",
    context: "Metarregresión de series y frecuencia para fuerza e hipertrofia según especificidad de la medición.",
    supportedDose: "Gradiente positivo con rendimientos decrecientes; frecuencia con asociación más consistente para fuerza que para hipertrofia. No identifica un intervalo individual universal.",
    limitations: "El mejor ajuste fraccional (0,5 para series indirectas) es del modelo; no estima un crédito fijo por músculo ni exige subir volumen al añadir jornadas.",
  },
  loads: {
    url: sources.loads, pmid: 25853914,
    population: "Hombres jóvenes entrenados en resistencia.",
    context: "Ensayo de cargas para fuerza máxima e hipertrofia, con series al fallo.",
    supportedDose: "Comparó 8–12 y 25–35 repeticiones; hubo hipertrofia en ambos grupos y mayor mejora en sentadilla 1RM con carga alta.",
    limitations: "No valida una ventana óptima de 15–20, el fallo obligatorio ni todas las combinaciones de las bandas.",
  },
  rests: {
    url: sources.rests, pmid: 26605807,
    population: "21 hombres entrenados, durante ocho semanas.",
    context: "Pausa entre series en resistencia para fuerza y tamaño muscular.",
    supportedDose: "Comparó 60 y 180 s; 180 s favoreció fuerza y algunas medidas de tamaño en ese protocolo.",
    limitations: "No valida todos los descansos F.2 ni establece una pausa universal.",
  },
  rir: {
    url: "https://doi.org/10.1519/JSC.0000000000001049", doi: "10.1519/JSC.0000000000001049",
    population: "Levantadores experimentados y novatos en sentadilla.",
    context: "Escala de esfuerzo percibido basada en repeticiones en reserva.",
    supportedDose: "Evalúa la relación entre RIR-RPE e intensidad; no establece una dosis semanal ni un RPE óptimo.",
    limitations: "La estimación requiere calibración y no equivale a kg, RPE observado ni competencia.",
  },
} as const satisfies Record<string, Evidence>;

export type SportBudgetEvidenceId = keyof typeof sportBudgetEvidence;
