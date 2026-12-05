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
  xLink: 'X',
  sidebarLabel: 'Commandes',
  sectionAircraft: 'Avion',
  sectionRoute: 'Route',
  sectionNavlog: 'Navlog',
  print: 'Imprimer',
  routePlot: 'Tracé de route',
  close: 'Fermer',
  plotGap:
    'Branche {rows} : distance ou RM manquante entre deux branches valides.',
  plotGaps:
    'Branches {rows} : distance ou RM manquante entre deux branches valides.',
  newFlight: 'Nouveau vol',
  exportJson: 'Exporter',
  importJson: 'Importer',
  tas: 'TAS',
  tasUnit: 'Unité TAS',
  tasUnitLabel: 'Unité de la TAS',
  flow: 'Conso',
  flowUnitLabel: 'Unité de la consommation',
  cont: 'Cont.',
  contLabel: 'Contingence (%)',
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
  fuel: 'Fuel',
  comments: 'Commentaires',
  point1: 'Top',
  point2: 'Cap / Recalage gyro',
  point3: 'Axe / Altitude',
  point4: 'Météo / Moteur',
  point5: 'Estimée / Essence',
  point6: 'Radio / Radio nav.',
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
  ctr: 'CTR',
  ctrTitle: 'Espace aérien contrôlé',
  ariaCtr: '{name} : espace aérien contrôlé',
  reportActions: 'Actions du report',
  moreActions: "Plus d'actions",
  windDir: 'Vent : direction (°)',
  windSpeed: 'Vent : vitesse (kt)',
  blocOut: 'Bloc : départ',
  blocIn: 'Bloc : arrivée',
  ariaComments: 'Commentaires',
  hintComments: 'Commentaires…',
  fuelMinutes: 'Carburant : {label} (minutes)',
  insertAfter: 'Insérer une branche après la branche {n}',
  removeLeg: 'Supprimer la branche {n}',
  addLeg: '+ Ajouter une branche ({n}/{max})',
  warnTas: 'TAS manquante ou invalide.',
  warnWindSpeed: 'Vitesse du vent négative.',
  warnWindDir: 'Direction du vent manquante (vent ignoré).',
  warnDist: 'Branche {n} : distance invalide.',
  warnRm: 'Branche {n} : RM manquante (cap et TE non calculés).',
  warnRmRange: 'Branche {n} : RM supérieur à 360 (cap et TE non calculés).',
  warnCross: 'Branche {n} : vent travers ≥ TAS, route impossible.',
  warnGs: 'Branche {n} : vitesse sol ≤ 0, route impossible.',
  warnFlow: 'Consommation manquante ou invalide.',
  warnContingency: 'Contingence invalide (0–100) : le calcul utilise 0 %.',
} as const;

type Shape<T> = T extends string ? string : { [K in keyof T]: Shape<T[K]> };

export type Messages = Shape<typeof fr>;

export const en: Messages = {
  title: 'VFR nav log',
  xLink: 'X',
  sidebarLabel: 'Controls',
  sectionAircraft: 'Aircraft',
  sectionRoute: 'Route',
  sectionNavlog: 'Navlog',
  print: 'Print',
  routePlot: 'Route plot',
  close: 'Close',
  plotGap: 'Leg {rows}: distance or RM missing between two valid legs.',
  plotGaps: 'Legs {rows}: distance or RM missing between two valid legs.',
  newFlight: 'New flight',
  exportJson: 'Export',
  importJson: 'Import',
  tas: 'TAS',
  tasUnit: 'TAS unit',
  tasUnitLabel: 'TAS unit',
  flow: 'Flow',
  flowUnitLabel: 'Fuel flow unit',
  cont: 'Cont.',
  contLabel: 'Contingency (%)',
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
  fuel: 'Fuel',
  comments: 'Comments',
  point1: 'Top',
  point2: 'Hdg / Gyro align',
  point3: 'Track / Altitude',
  point4: 'Weather / Engine',
  point5: 'ETA / Fuel',
  point6: 'Radio / Nav',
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
  ctr: 'CTR',
  ctrTitle: 'Controlled airspace',
  ariaCtr: '{name}: controlled airspace',
  reportActions: 'Report actions',
  moreActions: 'More actions',
  windDir: 'Wind: direction (°)',
  windSpeed: 'Wind: speed (kt)',
  blocOut: 'Block: off',
  blocIn: 'Block: on',
  ariaComments: 'Comments',
  hintComments: 'Comments…',
  fuelMinutes: 'Fuel: {label} (minutes)',
  insertAfter: 'Insert a leg after leg {n}',
  removeLeg: 'Delete leg {n}',
  addLeg: '+ Add a leg ({n}/{max})',
  warnTas: 'TAS missing or invalid.',
  warnWindSpeed: 'Negative wind speed.',
  warnWindDir: 'Wind direction missing (wind ignored).',
  warnDist: 'Leg {n}: invalid distance.',
  warnRm: 'Leg {n}: MT missing (heading and ETE not computed).',
  warnRmRange: 'Leg {n}: MT above 360 (heading and ETE not computed).',
  warnCross: 'Leg {n}: crosswind ≥ TAS, route impossible.',
  warnGs: 'Leg {n}: groundspeed ≤ 0, route impossible.',
  warnFlow: 'Fuel flow missing or invalid.',
  warnContingency: 'Contingency invalid (0–100); the calculation uses 0%.',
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
    case 'rmRange':
      return formatMsg(m.warnRmRange, { n: w.leg });
    case 'crosswind':
      return formatMsg(m.warnCross, { n: w.leg });
    case 'gs':
      return formatMsg(m.warnGs, { n: w.leg });
    case 'contingency':
      return m.warnContingency;
  }
}
