// Dates « métier » : tout se raisonne en jours calendaires à Paris.
// Un jour est représenté par sa clé AAAA-MM-JJ, et stocké en base comme une date (@db.Date) à minuit UTC.

export const TIME_ZONE = "Europe/Paris";

const dayKeyFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Clé AAAA-MM-JJ du jour à Paris pour un instant donné. */
export function parisDayKey(instant: Date): string {
  return dayKeyFormatter.format(instant);
}

/** Date à stocker dans une colonne @db.Date pour une clé AAAA-MM-JJ. */
export function dateFromDayKey(key: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) throw new Error(`Clé de jour invalide : ${key}`);
  return new Date(`${key}T00:00:00.000Z`);
}

/** Clé AAAA-MM-JJ d'une colonne @db.Date (lue à minuit UTC). */
export function dayKeyFromDbDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Nombre de jours entiers entre deux clés (b - a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((dateFromDayKey(b).getTime() - dateFromDayKey(a).getTime()) / 86_400_000);
}

/** Ajoute n jours à une clé. */
export function addDays(key: string, n: number): string {
  return dayKeyFromDbDate(new Date(dateFromDayKey(key).getTime() + n * 86_400_000));
}

/** Les 5 jours ouvrés (lundi → vendredi) de la semaine qui contient ce jour. */
export function workWeek(key: string): string[] {
  const weekday = dateFromDayKey(key).getUTCDay(); // 0 = dimanche
  const fromMonday = (weekday + 6) % 7;
  const monday = addDays(key, -fromMonday);
  return [0, 1, 2, 3, 4].map((i) => addDays(monday, i));
}

const longFormatter = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
});

const shortFormatter = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
});

/** « mercredi 23 décembre » */
export function formatDayLong(key: string): string {
  return longFormatter.format(dateFromDayKey(key));
}

/** « 23 déc. » */
export function formatDayShort(key: string): string {
  return shortFormatter.format(dateFromDayKey(key));
}

const partsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Heure de Paris « AAAA-MM-JJTHH:MM » (champ datetime-local) → instant réel. */
export function parisLocalToDate(local: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) {
    throw new Error(`Date et heure invalides : ${local}`);
  }
  const asUtc = new Date(`${local}:00.000Z`);
  // Décalage de Paris à cet instant (1 h l'hiver, 2 h l'été).
  const p = Object.fromEntries(partsFormatter.formatToParts(asUtc).map((x) => [x.type, x.value]));
  const parisAsUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
  return new Date(asUtc.getTime() - (parisAsUtc - asUtc.getTime()));
}

const timeFormatter = new Intl.DateTimeFormat("fr-FR", {
  timeZone: TIME_ZONE,
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});

/** « jeudi 24 décembre à 14:00 » */
export function formatInstant(instant: Date): string {
  return timeFormatter.format(instant);
}
