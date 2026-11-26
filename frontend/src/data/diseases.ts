import type { Disease } from "@/domain/types";
import { base } from "./base";

const d = (id: string, name: string, system: string, icd: string, description: string, keySymptomIds: string[], remedyIds: string[], redFlags: string[], tags: string[] = []): Disease => ({
  ...base(id),
  name,
  system,
  icd,
  description,
  keySymptomIds,
  remedyIds,
  redFlags,
  tags,
});

/** Common presentations with associated rubrics. Red flags indicate when to refer. */
export const DISEASES: Disease[] = [
  d("influenza", "Influenza", "Respiratory", "J11", "Acute viral infection with fever, myalgia and prostration.", ["fever-chills-back", "gen-prostration", "fever-sudden-high", "head-occiput", "stomach-thirstless"], ["gels", "bry", "ars", "acon", "rhus-t"], ["Breathlessness or SpO₂ < 94%", "Chest pain", "Confusion", "Persistent high fever > 3 days"], ["acute", "fever"]),
  d("urti", "Upper respiratory tract infection", "Respiratory", "J06.9", "Common cold and pharyngitis presentations.", ["nose-coryza-bland", "nose-sneezing", "throat-sore-left", "throat-splinter"], ["puls", "ars", "nux-v", "merc", "hep", "lach"], ["Difficulty swallowing saliva", "Stridor"], ["acute"]),
  d("croup", "Croup (laryngotracheitis)", "Respiratory", "J05.0", "Barking cough with inspiratory stridor in children.", ["cough-croupy", "fever-sudden-high", "mind-fear-death"], ["acon", "spong", "hep"], ["Stridor at rest", "Cyanosis", "Drooling"], ["children"]),
  d("asthma", "Bronchial asthma", "Respiratory", "J45", "Episodic airway obstruction with wheeze and breathlessness.", ["resp-asthma-midnight", "chest-tightness", "mind-anxiety-health", "gen-chilly"], ["ars", "phos", "spong", "nux-v"], ["Silent chest", "Unable to speak full sentences"], ["chronic"]),
  d("migraine", "Migraine", "Neurological", "G43", "Recurrent throbbing headaches, often with photophobia.", ["head-throbbing", "head-sun", "head-motion-agg", "mind-consolation-agg"], ["bell", "nat-m", "gels", "bry", "nux-v"], ["Thunderclap onset", "Focal neurological deficit", "Neck stiffness with fever"], ["chronic", "headache"]),
  d("tension-headache", "Tension-type headache", "Neurological", "G44.2", "Band-like occipital or bilateral headache.", ["head-occiput", "head-overindulgence", "mind-anticipation"], ["gels", "nux-v", "sil"], [], ["headache"]),
  d("dyspepsia", "Functional dyspepsia", "Digestive", "K30", "Upper abdominal discomfort, bloating and early satiety.", ["stomach-bloating", "stomach-overeating", "rectum-ineffectual-urging", "gen-craving-sweets"], ["lyc", "nux-v", "puls", "ars"], ["Weight loss", "Dysphagia", "Melaena"], ["digestive"]),
  d("gastroenteritis", "Acute gastroenteritis", "Digestive", "A09", "Vomiting and diarrhoea, often food-related.", ["stomach-vomiting-food", "stomach-thirst-small", "gen-prostration", "mind-restlessness"], ["ars", "phos", "nux-v"], ["Signs of dehydration", "Blood in stool", "Infants and elderly"], ["acute"]),
  d("ibs", "Irritable bowel syndrome", "Digestive", "K58", "Recurrent abdominal pain with altered bowel habit.", ["abdomen-colic-bending", "stomach-bloating", "mind-anticipation"], ["coloc", "lyc", "nux-v", "gels"], ["Nocturnal symptoms", "Rectal bleeding"], ["chronic"]),
  d("uti", "Cystitis (lower UTI)", "Urinary", "N30", "Burning, frequency and urgency of urination.", ["urinary-burning"], ["canth", "apis", "merc"], ["Fever with loin pain", "Pregnancy", "Haematuria"], ["acute"]),
  d("dysmenorrhoea", "Primary dysmenorrhoea", "Gynaecological", "N94.4", "Cramping lower abdominal pain with menses.", ["female-dysmenorrhoea", "abdomen-colic-bending", "mind-weeping-consolation"], ["mag-p", "coloc", "cham", "puls"], ["Heavy bleeding", "Pain outside menses"], ["women"]),
  d("menopause", "Menopausal syndrome", "Gynaecological", "N95.1", "Vasomotor and mood symptoms of the climacteric.", ["female-menopause-flushes", "sleep-after-agg", "gen-hot", "mind-indifference-family"], ["lach", "sep", "sulph"], ["Post-menopausal bleeding"], ["women"]),
  d("osteoarthritis", "Osteoarthritis", "Musculoskeletal", "M19", "Degenerative joint pain and stiffness.", ["back-stiff-first-motion", "ext-joint-pain-motion", "gen-chilly"], ["rhus-t", "bry", "calc", "ruta"], ["Hot, red single joint with fever"], ["chronic"]),
  d("sprain", "Soft-tissue injury / sprain", "Musculoskeletal", "S93.4", "Ligament or tendon strain after trauma.", ["ext-sprain", "ext-bruised-soreness", "gen-trauma"], ["arn", "rhus-t", "ruta"], ["Inability to bear weight", "Deformity"], ["injury"]),
  d("sciatica", "Sciatica", "Musculoskeletal", "M54.3", "Radiating neuropathic pain along the sciatic nerve.", ["ext-sciatica", "ext-nerve-injury"], ["coloc", "mag-p", "rhus-t", "hyper"], ["Saddle anaesthesia", "Bladder or bowel dysfunction"], ["neuralgia"]),
  d("eczema", "Atopic eczema", "Dermatological", "L20", "Chronic itchy inflammatory skin condition.", ["skin-itching-warmth", "skin-vesicular", "gen-hot"], ["sulph", "rhus-t", "calc", "ars"], ["Widespread infection", "Eczema herpeticum"], ["skin", "chronic"]),
  d("warts", "Verruca / warts", "Dermatological", "B07", "Benign viral skin growths.", ["skin-warts"], ["thuja", "calc", "nat-m"], ["Rapidly changing lesion"], ["skin"]),
  d("abscess", "Abscess / boil", "Dermatological", "L02", "Localised collection of pus.", ["skin-suppuration", "throat-splinter", "gen-chilly"], ["hep", "sil", "merc", "bell"], ["Spreading cellulitis", "Systemic sepsis"], ["acute"]),
  d("anxiety", "Generalised anxiety", "Mental health", "F41.1", "Persistent excessive worry with somatic symptoms.", ["mind-anxiety-health", "mind-anticipation", "mind-fear-alone", "mind-restlessness", "sleep-waking-2am"], ["ars", "gels", "lyc", "phos", "acon"], ["Suicidal ideation", "Panic with chest pain"], ["mental"]),
  d("grief-reaction", "Grief reaction", "Mental health", "F43.2", "Adjustment disorder following bereavement or loss.", ["mind-grief", "throat-lump", "mind-consolation-agg"], ["ign", "nat-m", "phos"], ["Suicidal ideation", "Inability to function > 6 months"], ["mental"]),
  d("otitis-media", "Acute otitis media", "ENT", "H66", "Middle ear infection with earache and fever.", ["ears-pain-otitis", "fever-sudden-high", "mind-irritability"], ["bell", "cham", "hep", "puls", "merc"], ["Mastoid swelling", "Facial weakness"], ["children", "acute"]),
];
