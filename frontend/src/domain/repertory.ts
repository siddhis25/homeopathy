import type { Consultation, Disease, Patient, Remedy, SelectedSymptom, Symptom } from "./types";

export interface RemedyScore {
  remedy: Remedy;
  /** Sum of grade × symptom weight. */
  score: number;
  /** Number of selected rubrics the remedy appears in. */
  coverage: number;
  /** Bonus from modality and pain-character agreement with the materia medica. */
  modalityMatch: number;
  /** 0–100, relative to the top-ranked remedy. */
  confidence: number;
  rubricHits: { symptomId: string; grade: number }[];
}

/** Mental and general rubrics carry more weight than particulars (Hahnemann/Kent hierarchy). */
const CATEGORY_WEIGHT: Record<Symptom["category"], number> = { mental: 1.5, general: 1.25, particular: 1 };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
const overlaps = (a: string[], b: string[]) => {
  const bn = b.map(norm);
  return a.filter((x) => bn.some((y) => y.includes(norm(x)) || norm(x).includes(y))).length;
};

/**
 * Repertorization by totality: rank remedies by rubric coverage first, then weighted grade sum,
 * with a small boost for agreement on modalities.
 */
export function repertorize(
  selected: SelectedSymptom[],
  symptoms: Map<string, Symptom>,
  remedies: Map<string, Remedy>,
  modalities: { better: string[]; worse: string[] } = { better: [], worse: [] },
): RemedyScore[] {
  const acc = new Map<string, Omit<RemedyScore, "confidence" | "remedy" | "modalityMatch">>();
  for (const sel of selected) {
    const rubric = symptoms.get(sel.symptomId);
    if (!rubric) continue;
    const weight = sel.intensity * CATEGORY_WEIGHT[rubric.category];
    for (const { remedyId, grade } of rubric.remedies) {
      const cur = acc.get(remedyId) ?? { score: 0, coverage: 0, rubricHits: [] };
      cur.score += grade * weight;
      cur.coverage += 1;
      cur.rubricHits.push({ symptomId: rubric.id, grade });
      acc.set(remedyId, cur);
    }
  }

  const ranked: RemedyScore[] = [];
  for (const [id, v] of acc) {
    const remedy = remedies.get(id);
    if (!remedy) continue;
    const modalityMatch = overlaps(modalities.better, remedy.better) + overlaps(modalities.worse, remedy.worse);
    ranked.push({ ...v, remedy, modalityMatch, score: v.score + modalityMatch * 1.5, confidence: 0 });
  }
  ranked.sort((a, b) => b.coverage - a.coverage || b.score - a.score);
  const top = ranked[0];
  if (top) {
    const max = top.coverage * 10 + top.score;
    for (const r of ranked) r.confidence = Math.round(((r.coverage * 10 + r.score) / max) * 100);
  }
  return ranked;
}

export interface ConditionMatch {
  disease: Disease;
  matched: number;
  ratio: number;
}

export function suggestConditions(selected: SelectedSymptom[], diseases: Disease[]): ConditionMatch[] {
  const ids = new Set(selected.map((s) => s.symptomId));
  return diseases
    .map((disease) => {
      const matched = disease.keySymptomIds.filter((id) => ids.has(id)).length;
      return { disease, matched, ratio: disease.keySymptomIds.length ? matched / disease.keySymptomIds.length : 0 };
    })
    .filter((m) => m.matched > 0)
    .sort((a, b) => b.matched - a.matched || b.ratio - a.ratio);
}

export interface PotencyAdvice {
  potency: string;
  repetition: string;
  rationale: string;
}

/** Heuristic potency guidance based on case type, susceptibility and the patient's vitality. */
export function suggestPotency(
  remedy: Remedy,
  ctx: { caseType: Consultation["caseType"]; confidence: number; mentalRubrics: number; patient?: Patient; ageYears?: number },
): PotencyAdvice[] {
  const has = (p: string) => remedy.potencies.includes(p);
  const elderly = (ctx.ageYears ?? 40) >= 70;
  const child = (ctx.ageYears ?? 40) < 5;
  const advice: PotencyAdvice[] = [];

  if (ctx.caseType === "acute") {
    advice.push({ potency: "30C", repetition: "Every 2–4 hours, reduce as improvement begins", rationale: "Acute presentation with a clear picture." });
    if (ctx.confidence >= 85 && has("200C") && !elderly && !child) {
      advice.push({ potency: "200C", repetition: "Single dose, repeat only if relapse", rationale: "High symptom similarity and intense state." });
    }
  } else {
    if (elderly || (ctx.patient?.chronicConditions.length ?? 0) >= 2) {
      advice.push({ potency: "LM1", repetition: "Once daily, succuss before each dose", rationale: "Advanced pathology or reduced vitality — gentle, adjustable dosing." });
    }
    if (ctx.mentalRubrics >= 2 && has("200C")) {
      advice.push({ potency: "200C", repetition: "Single dose, review in 3–4 weeks", rationale: "Strong mental/emotional picture in a chronic case." });
    }
    if (ctx.confidence >= 90 && has("1M") && !elderly) {
      advice.push({ potency: "1M", repetition: "Single dose, review in 6 weeks", rationale: "Constitutional similimum with high confidence." });
    }
    advice.push({ potency: "30C", repetition: "Once daily for 7 days, then review", rationale: "Safe starting potency when susceptibility is uncertain." });
  }
  if (child) advice.unshift({ potency: "30C", repetition: "In water, 1 tsp as needed", rationale: "Children respond quickly; prefer liquid doses." });

  const seen = new Set<string>();
  return advice.filter((a) => (seen.has(a.potency) ? false : (seen.add(a.potency), true))).slice(0, 3);
}
