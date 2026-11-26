import type { BodyPart, RubricRemedy, Symptom } from "@/domain/types";
import { base } from "./base";

/** Parse "acon:3 bell:2" into graded rubric remedies. */
const grades = (spec: string): RubricRemedy[] =>
  spec
    .trim()
    .split(/\s+/)
    .map((pair) => {
      const [remedyId = "", g = "1"] = pair.split(":");
      return { remedyId, grade: Math.min(3, Math.max(1, Number(g))) as 1 | 2 | 3 };
    });

const s = (id: string, name: string, bodyPart: BodyPart, category: Symptom["category"], subSymptoms: string[], spec: string, tags: string[] = []): Symptom => ({
  ...base(id),
  name,
  bodyPart,
  category,
  subSymptoms,
  remedies: grades(spec),
  tags,
});

/**
 * Repertory rubrics (abridged). Grades follow the classical convention:
 * 3 = strongly confirmed, 2 = frequently confirmed, 1 = occasionally noted.
 */
export const SYMPTOMS: Symptom[] = [
  // Mind
  s("mind-anxiety-health", "Anxiety about health", "mind", "mental", ["At night", "When alone", "With restlessness"], "ars:3 calc:2 phos:2 nux-v:1 lyc:1"),
  s("mind-fear-death", "Fear of death", "mind", "mental", ["Sudden, intense", "When alone", "During fever"], "acon:3 ars:3 phos:2 gels:1"),
  s("mind-grief", "Ailments from grief", "mind", "mental", ["Silent grief", "Recent loss", "Long-standing"], "ign:3 nat-m:3 phos:1 puls:1 lach:1"),
  s("mind-irritability", "Irritability", "mind", "mental", ["In the morning", "From pain", "With impatience"], "nux-v:3 cham:3 bry:2 hep:2 sep:2 lyc:2"),
  s("mind-weeping-consolation", "Weeping, better for consolation", "mind", "mental", ["Weeps easily", "When telling symptoms"], "puls:3 phos:2"),
  s("mind-consolation-agg", "Consolation aggravates", "mind", "mental", ["Wants to be alone"], "nat-m:3 ign:2 sep:2"),
  s("mind-anticipation", "Anticipatory anxiety", "mind", "mental", ["Before exams", "Before public speaking", "With diarrhoea"], "gels:3 lyc:3 sil:2 ars:1"),
  s("mind-restlessness", "Restlessness", "mind", "mental", ["At night", "Must change position", "Anxious"], "ars:3 rhus-t:3 acon:3 cham:2 merc:1"),
  s("mind-indifference-family", "Indifference to family", "mind", "mental", ["To loved ones", "With irritability"], "sep:3 phos:1"),
  s("mind-fear-alone", "Fear of being alone", "mind", "mental", ["In the evening", "In the dark"], "phos:3 ars:3 lyc:2"),
  // Head
  s("head-throbbing", "Headache, throbbing", "head", "particular", ["Forehead", "Temples", "With flushed face"], "bell:3 nat-m:3 lach:1 phos:1"),
  s("head-sun", "Headache from the sun", "head", "particular", ["Sunrise to sunset", "After exposure to heat"], "nat-m:3 bell:2 lach:1 gels:1"),
  s("head-occiput", "Headache, occipital with heaviness", "head", "particular", ["Extends to forehead", "With drowsiness"], "gels:3 nux-v:2 sil:2"),
  s("head-motion-agg", "Headache worse from motion", "head", "particular", ["Even moving the eyes"], "bry:3 bell:2"),
  s("head-overindulgence", "Headache after over-indulgence", "head", "particular", ["After alcohol", "After coffee", "After late nights"], "nux-v:3 puls:1"),
  // Eyes / Ears / Nose
  s("eyes-strain", "Eye strain from fine work", "eyes", "particular", ["Reading", "Screen use", "Sewing"], "ruta:3 nat-m:1"),
  s("ears-pain-otitis", "Ear pain, acute otitis", "ears", "particular", ["Throbbing", "Right-sided", "At night"], "bell:3 cham:3 hep:2 merc:2 puls:2"),
  s("nose-coryza-bland", "Coryza with thick bland discharge", "nose", "particular", ["Yellow-green", "Better open air"], "puls:3 merc:1"),
  s("nose-sneezing", "Sneezing with watery coryza", "nose", "particular", ["Morning", "Open air"], "ars:2 nux-v:2 nat-m:1"),
  // Mouth / Throat
  s("mouth-salivation", "Profuse salivation, metallic taste", "mouth", "particular", ["Worse at night"], "merc:3"),
  s("throat-sore-left", "Sore throat, left-sided", "throat", "particular", ["Extends to right", "Worse empty swallowing"], "lach:3 merc:1"),
  s("throat-splinter", "Sore throat, splinter-like pain", "throat", "particular", ["On swallowing", "Extends to ear"], "hep:3 nat-m:1"),
  s("throat-lump", "Sensation of a lump in throat", "throat", "particular", ["From emotions", "Better swallowing"], "ign:3 lach:2"),
  // Chest / Respiration
  s("cough-dry-motion", "Dry cough, worse motion", "chest", "particular", ["Holds chest", "Stitching pain"], "bry:3 phos:2"),
  s("cough-croupy", "Barking, croupy cough", "respiration", "particular", ["Like a saw through wood", "At night"], "spong:3 hep:2 acon:2"),
  s("resp-asthma-midnight", "Asthma, worse after midnight", "respiration", "particular", ["Must sit up", "With anxiety"], "ars:3 sulph:1"),
  s("chest-tightness", "Tightness of chest with hoarseness", "chest", "particular", ["Evening", "Lying on left side"], "phos:3 spong:1"),
  // Stomach / Abdomen
  s("stomach-bloating", "Flatulence and bloating", "stomach", "particular", ["After a few mouthfuls", "Evening 4–8 pm"], "lyc:3 nux-v:2 sulph:1"),
  s("stomach-overeating", "Indigestion after rich food", "stomach", "particular", ["Fatty food", "Heaviness like a stone"], "puls:3 nux-v:3 bry:1"),
  s("stomach-thirst-small", "Thirst for small sips frequently", "stomach", "general", [], "ars:3"),
  s("stomach-thirst-large", "Thirst for large quantities", "stomach", "general", ["At long intervals", "Cold water"], "bry:3 phos:2 acon:2 nat-m:2 sulph:2"),
  s("stomach-thirstless", "Thirstlessness", "stomach", "general", ["During fever"], "puls:3 apis:3 gels:3"),
  s("stomach-vomiting-food", "Vomiting with burning", "stomach", "particular", ["After eating", "With weakness"], "ars:3 phos:2 nux-v:2"),
  s("abdomen-colic-bending", "Colic, better bending double", "abdomen", "particular", ["Cutting", "Cramping", "From anger"], "coloc:3 mag-p:3 cham:1"),
  s("rectum-ineffectual-urging", "Constipation with ineffectual urging", "rectum", "particular", ["Feeling of incomplete evacuation"], "nux-v:3 lyc:2 sep:2 sil:2"),
  // Urinary / Female
  s("urinary-burning", "Burning urination with urging", "urinary", "particular", ["Before, during and after", "Drop by drop"], "canth:3 apis:2 merc:1"),
  s("female-dysmenorrhoea", "Painful menses, cramping", "female", "particular", ["Better warmth", "Better bending double"], "mag-p:3 coloc:2 cham:2 puls:2"),
  s("female-bearing-down", "Bearing-down sensation in pelvis", "female", "particular", ["Must cross legs"], "sep:3 lach:1"),
  s("female-menopause-flushes", "Hot flushes at menopause", "female", "particular", ["Worse after sleep", "Intolerance of tight clothing"], "lach:3 sep:2 sulph:2"),
  // Back / Extremities
  s("back-stiff-first-motion", "Back stiffness worse on first motion", "back", "particular", ["Better continued motion", "Worse damp weather"], "rhus-t:3 calc:1"),
  s("ext-joint-pain-motion", "Joint pain worse from motion", "extremities", "particular", ["Better rest and pressure", "Hot swollen joints"], "bry:3 led:1"),
  s("ext-sprain", "Sprains and strains", "extremities", "particular", ["Of tendons", "From lifting"], "rhus-t:3 ruta:3 arn:2"),
  s("ext-bruised-soreness", "Bruised soreness after injury", "extremities", "particular", ["As if beaten", "After overexertion"], "arn:3 ruta:2 hyper:1"),
  s("ext-nerve-injury", "Nerve injury, shooting pains", "extremities", "particular", ["Fingers and toes", "Coccyx"], "hyper:3 arn:1"),
  s("ext-sciatica", "Sciatica with cramping pain", "extremities", "particular", ["Better pressure", "Better warmth"], "coloc:3 mag-p:2 rhus-t:2"),
  s("ext-puncture", "Puncture wounds and bites", "extremities", "particular", ["Cold and swollen"], "led:3 hyper:2 apis:1"),
  s("ext-sweaty-feet", "Offensive sweaty feet", "extremities", "particular", ["Cold feet"], "sil:3 calc:2 lyc:1"),
  // Skin
  s("skin-itching-warmth", "Itching worse from warmth and washing", "skin", "particular", ["Worse warmth of bed", "Burning after scratching"], "sulph:3 merc:1 rhus-t:1"),
  s("skin-warts", "Warts", "skin", "particular", ["Fig-like", "Bleed easily"], "thuja:3 calc:1 sep:1 nat-m:1"),
  s("skin-suppuration", "Tendency to suppuration", "skin", "particular", ["Slow healing", "Abscess"], "hep:3 sil:3 merc:2 calen:1"),
  s("skin-swelling-stinging", "Rosy swelling with stinging", "skin", "particular", ["Better cold applications"], "apis:3 led:1"),
  s("skin-burns", "Burns and scalds", "skin", "particular", ["With blistering"], "canth:3 ars:1 calen:1"),
  s("skin-vesicular", "Vesicular eruptions with itching", "skin", "particular", ["Better hot water"], "rhus-t:3 sulph:1"),
  // Sleep / Fever / Generals
  s("sleep-waking-2am", "Waking around 2–3 am", "sleep", "general", ["Cannot sleep again", "With thoughts of business"], "nux-v:3 ars:2 calc:1"),
  s("sleep-after-agg", "Complaints worse after sleep", "sleep", "general", ["On waking"], "lach:3 apis:1"),
  s("fever-sudden-high", "Sudden high fever", "fever", "general", ["After chill", "With restlessness"], "acon:3 bell:3"),
  s("fever-chills-back", "Fever with chills up and down the back", "fever", "general", ["With heaviness and drowsiness"], "gels:3"),
  s("gen-chilly", "Chilly, sensitive to cold", "generals", "general", ["Wants to be wrapped up"], "hep:3 ars:3 nux-v:3 sil:3 calc:2 sep:2"),
  s("gen-hot", "Hot patient, worse warm room", "generals", "general", ["Kicks off covers"], "puls:3 sulph:3 apis:2 lach:2 lyc:1"),
  s("gen-craving-salt", "Craving for salt", "generals", "general", [], "nat-m:3 phos:2"),
  s("gen-craving-sweets", "Craving for sweets", "generals", "general", [], "lyc:3 sulph:2"),
  s("gen-right-sided", "Right-sided complaints", "generals", "general", ["Right to left"], "lyc:3 bell:2 mag-p:1"),
  s("gen-left-sided", "Left-sided complaints", "generals", "general", ["Left to right"], "lach:3 thuja:1"),
  s("gen-prostration", "Great prostration, out of proportion", "generals", "general", [], "ars:3 gels:2"),
  s("gen-trauma", "Ailments from injury", "generals", "general", ["Recent", "Old injury"], "arn:3 hyper:2 ruta:2 led:1"),
];
