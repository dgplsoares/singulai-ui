/**
 * `ds-calendar` — os tipos e a aritmética de datas de CALENDÁRIO, sem fuso.
 *
 * ⚠️ Tudo aqui é data civil (`YYYY-MM-DD`) e mês civil (`YYYY-MM`). Nenhuma conta passa por `new Date(string)` no
 *    fuso local: as contas usam `Date.UTC`, para que *"o dia 31"* seja o dia 31 em qualquer navegador. Quem tem
 *    instantes (um horário com fuso) converte para a data civil ANTES de entregar ao componente.
 */

/** Os textos que mudam (os demais ficam no padrão em português). */
export interface CalendarLabels {
  previousMonth: string;
  nextMonth: string;
}

export const CALENDAR_DEFAULT_LABELS: CalendarLabels = {
  previousMonth: 'Mês anterior',
  nextMonth: 'Próximo mês',
};

export interface CalendarDay {
  /** `YYYY-MM-DD`. */
  date: string;
  day: number;
  /** Do mês mostrado (os dias de fora não aparecem, mas ocupam a casa). */
  inMonth: boolean;
}

const MES = /^(\d{4})-(\d{2})$/;
const DATA = /^(\d{4})-(\d{2})-(\d{2})$/;

const doisDigitos = (n: number) => String(n).padStart(2, '0');

/** O mês civil de uma data civil (`2026-12-18` → `2026-12`). */
export function calendarMonthOf(date: string): string {
  return date.slice(0, 7);
}

/** Soma meses a um mês civil (`2026-12`, +1 → `2027-01`). */
export function addCalendarMonths(month: string, delta: number): string {
  const m = MES.exec(month);
  if (!m) return month;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${doisDigitos(d.getUTCMonth() + 1)}`;
}

/**
 * As casas do mês: semanas completas de 7, começando em `weekStartsOn` (`0` domingo, `1` segunda). As casas antes do
 * dia 1 e depois do último dia vêm com `inMonth: false`.
 */
export function calendarWeeks(month: string, weekStartsOn: 0 | 1 = 0): CalendarDay[][] {
  const m = MES.exec(month);
  if (!m) return [];
  const ano = Number(m[1]);
  const mes = Number(m[2]) - 1;
  const primeiro = new Date(Date.UTC(ano, mes, 1));
  const diasNoMes = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
  const recuo = (primeiro.getUTCDay() - weekStartsOn + 7) % 7;

  const casas: CalendarDay[] = [];
  const total = Math.ceil((recuo + diasNoMes) / 7) * 7;
  for (let i = 0; i < total; i++) {
    const d = new Date(Date.UTC(ano, mes, 1 - recuo + i));
    casas.push({
      date: `${d.getUTCFullYear()}-${doisDigitos(d.getUTCMonth() + 1)}-${doisDigitos(d.getUTCDate())}`,
      day: d.getUTCDate(),
      inMonth: d.getUTCMonth() === mes,
    });
  }
  const semanas: CalendarDay[][] = [];
  for (let i = 0; i < casas.length; i += 7) semanas.push(casas.slice(i, i + 7));
  return semanas;
}

/** `true` quando a string é uma data civil válida (`2026-02-30` não é). */
export function isCalendarDate(date: string): boolean {
  const m = DATA.exec(date);
  if (!m) return false;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.getUTCDate() === Number(m[3]) && d.getUTCMonth() === Number(m[2]) - 1;
}

/** O meio-dia UTC da data civil — o instante seguro para formatar só a data com `timeZone: 'UTC'`. */
export function calendarDateAsUtcNoon(date: string): Date {
  const m = DATA.exec(date);
  return m ? new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12)) : new Date(NaN);
}
