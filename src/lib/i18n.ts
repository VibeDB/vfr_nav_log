/**
 * UI copy. French is the default. User-entered flight data is never translated.
 *
 * Printed column mapping (FR → EN):
 *   Z vol → Alt          flight altitude
 *   Z sécu → MSA         minimum safe altitude
 *   Dist. → Dist.
 *   Nm Rest. → Nm left   distance still to run
 *   RM → MT              magnetic track
 *   TSV → TAS time       time at TAS, no wind
 *   TE → ETE             estimated time en route, wind applied
 *   HE → ETA             estimated time of arrival (pilot's column)
 *   HR → ATA             actual time of arrival (pilot's column)
 *   Xmax stays Xmax      max drift angle
 * Fuel-box words Trip / Cont. / Alt / Reserv / Extra / Next / Sum stay as in
 * the Excel form; they were already English abbreviations.
 */
import type { FlightWarning } from './calc';

export type Lang = 'fr' | 'en';

export const fr = {
  title: 'Log de nav VFR',
  print: 'Imprimer',
  loadExample: "Charger l'exemple",
  newFlight: 'Nouveau vol',
  exportJson: 'Exporter JSON',
  importJson: 'Importer JSON',
  tas: 'TAS',
  tasUnit: 'Unité TAS',
  tasUnitLabel: 'Unité de la TAS',
  flow: 'Conso',
  cont: 'Cont.',
  contLabel: 'Contingence (%)',
  twoUp: 'Imprimer 2 exemplaires côte à côte (à découper)',
  hint: "Cliquer dans une case de la feuille pour la modifier. Tab / Entrée : Z vol, Z sécu, Dist., RM de chaque branche, puis les TSV, les reports (case AD juste après chacun), les observations, puis Cont., Alt, Reserv, Extra et Next. Maj+Tab revient en arrière. Échap : quitter. Cases calculées (cap, Nm rest., TSV, TE, totaux, Xmax, Trip, Cont., Sum) en lecture seule. Vent : direction d'où il vient, même référence que la RM (magnétique) ; vitesse toujours en kt ; vide = pas de vent. Unité de la TAS : kt ou km/h (1 kt = 1.852 km/h) ; changer l'unité convertit la TAS déjà saisie, pas le vent. Cont. = le pourcentage saisi (0–100, défaut 10) du temps de trajet.",
  confirmReplace: 'Remplacer le vol en cours ?',
  confirmNew: 'Effacer le vol en cours (avion et carburant conservés) ?',
  exported: 'Vol exporté.',
  imported: 'Importé : {name}',
  importError: 'Import impossible : fichier JSON invalide.',
  disclaimer:
    "Aide à la préparation uniquement. Recouper systématiquement les valeurs avec l'E6B / la navigation à l'estime et valider avec ton instructeur. Les données restent dans ce navigateur.",
  langGroup: 'Langue',
  langFr: 'FR',
  langEn: 'EN',
  zVol: 'Z vol',
  zSecu: 'Z sécu',
  dist: 'Dist.',
  nmRest: 'Nm Rest.',
  rm: 'RM',
  tsv: 'TSV',
  te: 'TE',
  he: 'HE',
  hr: 'HR',
  report: 'Report',
  obs: 'Observations',
  total: 'Total',
  block: 'Bloc',
  wind: 'Vw',
  xmax: 'Xmax',
  turningPoint: 'Point tournant',
  diversion: 'Déroutement',
  fuel: 'Fuel',
  comments: 'Commentaires',
  point1: 'Top',
  point2: 'Cap / Recalage gyro',
  point3: 'Axe / Altitude',
  point4: 'Météo / Moteur',
  point5: 'Estimée / Essence',
  point6: 'Radio / Radio nav.',
  div1: 'Top / Position',
  div2: 'Cap approximatif / Vent',
  div3: 'Axe',
  div4: 'Altitude (MTO, zone, relief)',
  div5: 'Radio / Radio nav.',
  div6: 'Estimée / Essence / CS',
  div7: 'VAC terrain, FPL',
  fuelTrip: 'Trip:',
  fuelCont: 'Cont.:',
  fuelAlt: 'Alt:',
  fuelReserve: 'Reserv:',
  fuelExtra: 'Extra:',
  fuelNext: 'Next:',
  fuelSum: 'Sum=',
  departure: 'Départ',
  legName: 'Branche {n}',
  ariaZvol: '{name} : Z vol (ft)',
  ariaDist: '{name} : distance (Nm)',
  ariaRm: '{name} : RM, route magnétique (°)',
  ariaZsecu: '{name} : Z sécu (ft)',
  ariaTsv: '{name} : TSV',
  ariaReportDep: 'Départ : report (nom, fréquences)',
  ariaReportArr: "Branche {n} : report d'arrivée (nom, fréquences)",
  ariaObsDep: 'Départ : observations',
  ariaObsArr: 'Branche {n} : observations',
  hintReport: 'Nom, fréquences…',
  hintObs: 'Observations…',
  ad: 'AD',
  adTitle: 'Aérodrome',
  ariaAd: '{name} : aérodrome',
  windDir: 'Vent : direction (°)',
  windSpeed: 'Vent : vitesse (kt)',
  fuelMinutes: 'Carburant : {label} (minutes)',
  insertAfter: 'Insérer une branche après la branche {n}',
  removeLeg: 'Supprimer la branche {n}',
  addLeg: '+ Ajouter une branche ({n}/{max})',
  warnTas: 'TAS manquante ou invalide.',
  warnWindSpeed: 'Vitesse du vent négative.',
  warnWindDir: 'Direction du vent manquante (vent ignoré).',
  warnDist: 'Branche {n} : distance invalide.',
  warnRm: 'Branche {n} : RM manquante (cap et TE non calculés).',
  warnCross: 'Branche {n} : vent travers ≥ TAS, route impossible.',
  warnGs: 'Branche {n} : vitesse sol ≤ 0, route impossible.',
  warnFlow: 'Consommation manquante ou invalide.',
} as const;

type Shape<T> = T extends string ? string : { [K in keyof T]: Shape<T[K]> };

export type Messages = Shape<typeof fr>;

export const en: Messages = {
  title: 'VFR nav log',
  print: 'Print',
  loadExample: 'Load example',
  newFlight: 'New flight',
  exportJson: 'Export JSON',
  importJson: 'Import JSON',
  tas: 'TAS',
  tasUnit: 'TAS unit',
  tasUnitLabel: 'TAS unit',
  flow: 'Flow',
  cont: 'Cont.',
  contLabel: 'Contingency (%)',
  twoUp: 'Print 2 copies side by side (to cut)',
  hint: 'Click a cell on the sheet to edit it. Tab / Enter: Alt, MSA, Dist. and MT for each leg, then every TAS time, the reports (AD checkbox right after each), the observations, then Cont., Alt, Reserve, Extra and Next. Shift+Tab goes backward. Esc leaves the cell. Calculated cells (heading, Nm left, TAS time, ETE, totals, Xmax, Trip, Cont., Sum) are read-only. Wind: the direction it comes from, same reference as MT (magnetic); speed always in kt; empty = no wind. TAS unit: kt or km/h (1 kt = 1.852 km/h); changing the unit converts the TAS already entered, not the wind. Cont. = the entered percentage (0–100, default 10) of the trip time.',
  confirmReplace: 'Replace the current flight?',
  confirmNew: 'Clear the current flight (aircraft and fuel are kept)?',
  exported: 'Flight exported.',
  imported: 'Imported: {name}',
  importError: 'Import failed: invalid JSON file.',
  disclaimer:
    'Planning aid only. Cross-check every value with an E6B / dead reckoning and confirm with your instructor. Data stays in this browser.',
  langGroup: 'Language',
  langFr: 'FR',
  langEn: 'EN',
  zVol: 'Alt',
  zSecu: 'MSA',
  dist: 'Dist.',
  nmRest: 'Nm left',
  rm: 'MT',
  tsv: 'TAS time',
  te: 'ETE',
  he: 'ETA',
  hr: 'ATA',
  report: 'Report',
  obs: 'Observations',
  total: 'Total',
  block: 'Block',
  wind: 'Wind',
  xmax: 'Xmax',
  turningPoint: 'Turning point',
  diversion: 'Diversion',
  fuel: 'Fuel',
  comments: 'Comments',
  point1: 'Top',
  point2: 'Hdg / Gyro align',
  point3: 'Track / Altitude',
  point4: 'Weather / Engine',
  point5: 'ETA / Fuel',
  point6: 'Radio / Nav',
  div1: 'Top / Position',
  div2: 'Approx. hdg / Wind',
  div3: 'Track',
  div4: 'Altitude (WX, area, terrain)',
  div5: 'Radio / Nav',
  div6: 'ETA / Fuel / CS',
  div7: 'VAC chart, FPL',
  fuelTrip: 'Trip:',
  fuelCont: 'Cont.:',
  fuelAlt: 'Alt:',
  fuelReserve: 'Reserv:',
  fuelExtra: 'Extra:',
  fuelNext: 'Next:',
  fuelSum: 'Sum=',
  departure: 'Departure',
  legName: 'Leg {n}',
  ariaZvol: '{name}: altitude (ft)',
  ariaDist: '{name}: distance (Nm)',
  ariaRm: '{name}: MT, magnetic track (°)',
  ariaZsecu: '{name}: MSA (ft)',
  ariaTsv: '{name}: TAS time',
  ariaReportDep: 'Departure: report (name, frequencies)',
  ariaReportArr: 'Leg {n}: arrival report (name, frequencies)',
  ariaObsDep: 'Departure: observations',
  ariaObsArr: 'Leg {n}: observations',
  hintReport: 'Name, frequencies…',
  hintObs: 'Observations…',
  ad: 'AD',
  adTitle: 'Aerodrome',
  ariaAd: '{name}: aerodrome',
  windDir: 'Wind: direction (°)',
  windSpeed: 'Wind: speed (kt)',
  fuelMinutes: 'Fuel: {label} (minutes)',
  insertAfter: 'Insert a leg after leg {n}',
  removeLeg: 'Delete leg {n}',
  addLeg: '+ Add a leg ({n}/{max})',
  warnTas: 'TAS missing or invalid.',
  warnWindSpeed: 'Negative wind speed.',
  warnWindDir: 'Wind direction missing (wind ignored).',
  warnDist: 'Leg {n}: invalid distance.',
  warnRm: 'Leg {n}: MT missing (heading and ETE not computed).',
  warnCross: 'Leg {n}: crosswind ≥ TAS, route impossible.',
  warnGs: 'Leg {n}: groundspeed ≤ 0, route impossible.',
  warnFlow: 'Fuel flow missing or invalid.',
};

export const dictionaries: Record<Lang, Messages> = { fr, en };

const LANG_KEY = 'vfr_nav_log:lang';

export function loadLang(): Lang {
  try {
    return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'fr';
  } catch {
    return 'fr';
  }
}

export function saveLang(lang: Lang) {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    /* private mode */
  }
}

export function formatMsg(
  template: string,
  vars: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    vars[key] === undefined ? `{${key}}` : String(vars[key]),
  );
}

export function formatWarning(m: Messages, w: FlightWarning): string {
  switch (w.code) {
    case 'tas':
      return m.warnTas;
    case 'windSpeed':
      return m.warnWindSpeed;
    case 'windDir':
      return m.warnWindDir;
    case 'flow':
      return m.warnFlow;
    case 'dist':
      return formatMsg(m.warnDist, { n: w.leg });
    case 'rm':
      return formatMsg(m.warnRm, { n: w.leg });
    case 'crosswind':
      return formatMsg(m.warnCross, { n: w.leg });
    case 'gs':
      return formatMsg(m.warnGs, { n: w.leg });
  }
}
