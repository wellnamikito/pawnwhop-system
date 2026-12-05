/**
 * Formats a calendar value received from the API without converting it through
 * UTC. API dates are ISO calendar strings (`YYYY-MM-DD`), not timestamps, so
 * constructing a Date from them would move some values by a day in browsers.
 */
export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";

  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (match) return `${match[3]}-${match[2]}-${match[1]}`;

  return value;
}

export function formatNumber(value: number | string | null | undefined, maximumFractionDigits = 2): string {
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";

  return number.toLocaleString("ru-RU", { maximumFractionDigits });
}

export function isDateField(key: string): boolean {
  return /(^|_)(date|birthdate|hiredate|issuedate|returndate|reportdate|datefrom|dateto)$/i.test(
    key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`),
  );
}
