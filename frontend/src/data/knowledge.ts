import type { EntityRef, KnowledgeEntry } from "@/domain/types";
import { base, SEED_EPOCH } from "./base";

const entry = (
  id: string,
  title: string,
  parentId: string | null,
  kind: KnowledgeEntry["kind"],
  opts: Partial<Pick<KnowledgeEntry, "content" | "tags" | "references" | "doctorNotes" | "icon">> & { links?: EntityRef[] } = {},
): KnowledgeEntry => ({
  ...base(id),
  title,
  parentId,
  kind,
  icon: opts.icon,
  content: opts.content ?? "",
  tags: opts.tags ?? [],
  references: opts.references ?? [],
  links: opts.links ?? [],
  doctorNotes: opts.doctorNotes ?? "",
  versions: [{ at: SEED_EPOCH, author: "HomeoGuide", summary: "Initial reference entry" }],
});

const r = (id: string): EntityRef => ({ kind: "remedy", id });
const dz = (id: string): EntityRef => ({ kind: "disease", id });
const sy = (id: string): EntityRef => ({ kind: "symptom", id });

export const KNOWLEDGE: KnowledgeEntry[] = [
  entry("kb-principles", "Principles", null, "folder", { icon: "📐" }),
  entry("kb-case-taking", "Case taking", "kb-principles", "article", {
    tags: ["method", "consultation"],
    references: ["Hahnemann — Organon of Medicine, §83–104"],
    links: [],
    content: `# Case taking

A complete case records the **totality of symptoms** — mental, general and particular — together with what makes each better or worse.

## Structure of the interview
- Let the patient narrate without interruption first.
- Record the chief complaint with **location, sensation, modalities and concomitants** (LSMC).
- Explore generals: thermal state, thirst, appetite, cravings, sleep, perspiration.
- Explore the mind: fears, temperament, reaction to consolation, recent emotional stressors.

## What carries most weight
1. Strange, rare and peculiar symptoms (§153)
2. Mental and emotional symptoms
3. Physical generals
4. Particulars with clear modalities`,
  }),
  entry("kb-potency", "Potency selection", "kb-principles", "article", {
    tags: ["potency", "posology"],
    references: ["Kent — Lectures on Homoeopathic Philosophy, Lecture 35", "Hahnemann — Organon, §246–248 (LM scale)"],
    content: `# Potency selection

Potency is chosen by **susceptibility**: how strongly the patient's symptoms match the remedy and how much vitality they have.

## General guide
- **Acute, clear picture, strong vitality** → 30C, repeated as needed; 200C for intense states.
- **Chronic, constitutional prescription** → 200C or 1M single dose, or LM potencies daily.
- **Weak vitality, elderly, advanced pathology** → low potencies (6C, 12C) or LM1.
- **Sensitive patients** → LM scale lets you adjust dose finely.

## Repetition
Repeat only when improvement stalls. A clear aggravation followed by improvement is a good sign — wait.`,
  }),
  entry("kb-remedy-relations", "Remedy relationships", "kb-principles", "article", {
    tags: ["relationships"],
    references: ["Gibson Miller — Relationship of Remedies"],
    links: [r("sulph"), r("calc"), r("lyc"), r("nat-m"), r("ign")],
    content: `# Remedy relationships

Some remedies follow each other well (**complementary**), while others interfere (**inimical**).

## Classic sequences
- Sulphur → Calcarea → Lycopodium
- Ignatia (acute grief) → Natrum muriaticum (chronic grief)
- Belladonna (acute) → Calcarea (constitutional)
- Arnica (fresh injury) → Rhus tox / Ruta (tendons and ligaments)`,
  }),
  entry("kb-acute", "Acute prescribing", null, "folder", { icon: "⚡" }),
  entry("kb-fever-protocol", "Fever: differentiating the big four", "kb-acute", "article", {
    tags: ["fever", "acute", "children"],
    links: [r("acon"), r("bell"), r("gels"), r("bry"), dz("influenza")],
    references: ["Boericke — Pocket Manual", "Morrison — Desktop Guide"],
    content: `# Fever: differentiating the big four

| Remedy | Onset | Thirst | Mind |
|---|---|---|---|
| Aconite | Sudden, after cold wind | Great, cold water | Fear, restlessness |
| Belladonna | Sudden, violent | Absent | Delirium, flushed |
| Gelsemium | Slow, over days | Absent | Dull, drowsy, wants quiet |
| Bryonia | Slow | Large quantities | Irritable, wants to be left alone |

**Red flags:** fever over 3 days, neck stiffness, rash that does not blanch, breathlessness — refer immediately.`,
  }),
  entry("kb-injuries", "Injuries and first aid", "kb-acute", "article", {
    tags: ["first aid", "injury"],
    links: [r("arn"), r("hyper"), r("led"), r("ruta"), r("calen"), dz("sprain")],
    content: `# Injuries and first aid

- **Arnica** — first remedy after any blunt trauma, bruising or shock.
- **Hypericum** — injuries to nerve-rich areas: fingers, toes, coccyx.
- **Ledum** — puncture wounds and insect bites that feel cold.
- **Ruta** — tendons, periosteum and eye strain.
- **Calendula Q** — external application on open wounds.`,
  }),
  entry("kb-chronic", "Chronic & constitutional", null, "folder", { icon: "🌿" }),
  entry("kb-polychrests", "Polychrest comparison", "kb-chronic", "article", {
    tags: ["constitutional", "comparison"],
    links: [r("sulph"), r("calc"), r("lyc"), r("puls"), r("sep"), r("nat-m"), r("phos")],
    content: `# Polychrest comparison

## Thermal state
- **Hot:** Sulphur, Pulsatilla, Lachesis, Apis
- **Chilly:** Calcarea, Silicea, Hepar, Arsenicum, Nux vomica, Sepia

## Reaction to consolation
- **Better:** Pulsatilla, Phosphorus
- **Worse:** Natrum muriaticum, Ignatia, Sepia`,
  }),
  entry("kb-digestive", "Digestive complaints", "kb-chronic", "article", {
    tags: ["digestive"],
    links: [r("lyc"), r("nux-v"), r("puls"), dz("dyspepsia"), dz("ibs"), sy("stomach-bloating")],
    content: `# Digestive complaints

**Lycopodium** — bloating after a few mouthfuls, worse 4–8 pm, craves sweets.
**Nux vomica** — over-indulgence, ineffectual urging, chilly and irritable.
**Pulsatilla** — rich fatty food disagrees, thirstless, better open air.`,
    doctorNotes: "In my practice Lyc 200 works best given in the morning. Review diet diary at follow-up.",
  }),
  entry("kb-clinic", "Clinic protocols", null, "folder", { icon: "🏥" }),
  entry("kb-followup", "Follow-up assessment", "kb-clinic", "article", {
    tags: ["follow-up", "method"],
    references: ["Kent — Lectures on Homoeopathic Philosophy, Lecture 35 (Prognosis after the remedy)"],
    content: `# Follow-up assessment

Ask at every follow-up:
1. How are you **overall** — energy, mood, sleep?
2. What happened to the chief complaint?
3. Any old symptoms returning? (Hering's law — a good sign)
4. Any new symptoms?

**Decide:** wait, repeat, change potency, or re-take the case.`,
  }),
];
