/**
 * Tipos públicos do `<ds-weekly-availability>` — o editor da semana de disponibilidade.
 *
 * Uma faixa é um intervalo de horário de parede (`HH:mm`) num dia da semana (`0` = domingo … `6` = sábado, a mesma
 * convenção de `Date.getDay()`). O componente não sabe de fuso: ele edita a semana; quem a grava diz em que fuso ela vale.
 */
export interface WeeklyAvailabilityRule {
  /** `0` = domingo … `6` = sábado. */
  weekday: number;
  /** Início, `HH:mm`. */
  start: string;
  /** Fim, `HH:mm`, depois do início. */
  end: string;
}

/** Os textos do componente. Todos têm padrão em português; troque os que precisar. */
export interface WeeklyAvailabilityLabels {
  /** Os 7 nomes, indexados por `weekday` (`0` = domingo). */
  days: readonly string[];
  add: string;
  remove: string;
  unavailable: string;
  /** O separador entre início e fim ("até"). */
  to: string;
  start: string;
  end: string;
  errorInverted: string;
  errorOverlap: string;
  errorInvalid: string;
  ariaLabel: string;
}

export const WEEKLY_AVAILABILITY_DEFAULT_LABELS: WeeklyAvailabilityLabels = {
  days: ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'],
  add: 'Adicionar faixa',
  remove: 'Remover faixa',
  unavailable: 'Indisponível',
  to: 'até',
  start: 'Início',
  end: 'Fim',
  errorInverted: 'O fim vem antes do início.',
  errorOverlap: 'Faixas sobrepostas neste dia.',
  errorInvalid: 'Hora inválida.',
  ariaLabel: 'Disponibilidade semanal',
};

const HORA = /^([01]\d|2[0-3]):([0-5]\d)$/;

/**
 * Os problemas da semana, por dia: hora inválida, fim antes do início, faixas sobrepostas. Faixas que só se TOCAM
 * (`09:00–12:00` e `12:00–14:00`) são válidas. Devolve só os dias com problema.
 *
 * É pura e exportada para que a tela decida se pode salvar sem precisar ler o estado do componente.
 */
export function weeklyAvailabilityErrors(
  rules: readonly WeeklyAvailabilityRule[],
  labels: Pick<WeeklyAvailabilityLabels, 'errorInverted' | 'errorOverlap' | 'errorInvalid'> = WEEKLY_AVAILABILITY_DEFAULT_LABELS,
): Map<number, string> {
  const erros = new Map<number, string>();
  const porDia = new Map<number, WeeklyAvailabilityRule[]>();
  for (const r of rules) porDia.set(r.weekday, [...(porDia.get(r.weekday) ?? []), r]);

  for (const [dia, faixas] of porDia) {
    if (faixas.some((f) => !HORA.test(f.start) || !HORA.test(f.end))) {
      erros.set(dia, labels.errorInvalid);
      continue;
    }
    if (faixas.some((f) => f.start >= f.end)) {
      erros.set(dia, labels.errorInverted);
      continue;
    }
    const ordenadas = [...faixas].sort((a, b) => a.start.localeCompare(b.start));
    for (let i = 1; i < ordenadas.length; i++) {
      if (ordenadas[i].start < ordenadas[i - 1].end) {
        erros.set(dia, labels.errorOverlap);
        break;
      }
    }
  }
  return erros;
}
