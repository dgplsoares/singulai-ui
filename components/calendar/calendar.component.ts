import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { NgIconComponent, provideIcons } from '@ng-icons/core';
import { heroChevronLeft, heroChevronRight } from '@ng-icons/heroicons/outline';

import {
  CALENDAR_DEFAULT_LABELS,
  addCalendarMonths,
  calendarDateAsUtcNoon,
  calendarWeeks,
  type CalendarDay,
  type CalendarLabels,
} from './calendar.types';

interface CasaNaTela extends CalendarDay {
  enabled: boolean;
  selected: boolean;
  label: string;
}

/**
 * <ds-calendar>
 *
 * O calendário de UM mês, para escolher um dia: o nome do mês com as setas de anterior e próximo, os dias da semana e
 * as casas do mês. Só os dias em `enabledDates` são clicáveis (os de horário livre, num agendamento) e aparecem em
 * destaque; os demais ficam esmaecidos. O dia em `selected` fica marcado.
 *
 * É controlado: recebe `month` e `selected` e emite `monthChange` e `selectedChange`, sem mudar sozinho. Trabalha com
 * data CIVIL (`YYYY-MM-DD`) e não sabe de fuso — quem tem instantes converte antes.
 *
 * ⛔ **Só tokens** (`DEC-AGD-10`): cores, raios e espaços vêm de `var(--ds-*)`, e o que um tema quiser trocar sem
 *    tocar no componente está em propriedades próprias (`--ds-calendar-*`) — o portal do aluno as remapeia para os
 *    tokens do tema dele.
 *
 * LIGHTMODE-FIRST: zero `:host-context(.dark)`.
 *
 * @example
 * <ds-calendar
 *   [month]="mes()"
 *   [selected]="dia()"
 *   [enabledDates]="diasComHorario()"
 *   (monthChange)="mes.set($event)"
 *   (selectedChange)="dia.set($event)"
 * />
 */
@Component({
  selector: 'ds-calendar',
  standalone: true,
  imports: [NgIconComponent],
  providers: [provideIcons({ heroChevronLeft, heroChevronRight })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './calendar.component.html',
  styleUrl: './calendar.component.scss',
})
export class CalendarComponent {
  /** O mês mostrado, `YYYY-MM`. */
  readonly month = input.required<string>();

  /** O dia marcado, `YYYY-MM-DD`, ou `null`. */
  readonly selected = input<string | null>(null);

  /** Os dias que podem ser escolhidos (`YYYY-MM-DD`). `null` = todos os dias do mês. */
  readonly enabledDates = input<readonly string[] | null>(null);

  /** O primeiro mês navegável (`YYYY-MM`); a seta de anterior some antes dele. `null` = sem limite. */
  readonly minMonth = input<string | null>(null);

  /** O último mês navegável (`YYYY-MM`). `null` = sem limite. */
  readonly maxMonth = input<string | null>(null);

  /** O primeiro dia da semana: `0` = domingo (padrão), `1` = segunda. */
  readonly weekStartsOn = input<0 | 1>(0);

  /** O idioma dos nomes do mês e dos dias (`Intl`). */
  readonly locale = input<string>('pt-BR');

  /** Desabilita os dias e as setas. */
  readonly disabled = input<boolean>(false);

  /** Os textos que mudam (os demais ficam no padrão em português). */
  readonly labels = input<Partial<CalendarLabels>>({});

  /** O dia clicado, `YYYY-MM-DD`. */
  readonly selectedChange = output<string>();

  /** O mês pedido pelas setas, `YYYY-MM`. */
  readonly monthChange = output<string>();

  protected readonly textos = computed<CalendarLabels>(() => ({ ...CALENDAR_DEFAULT_LABELS, ...this.labels() }));

  protected readonly titulo = computed(() => {
    const data = calendarDateAsUtcNoon(`${this.month()}-01`);
    if (Number.isNaN(data.getTime())) return '';
    const texto = new Intl.DateTimeFormat(this.locale(), { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(data);
    return texto.charAt(0).toLocaleUpperCase(this.locale()) + texto.slice(1);
  });

  /** As iniciais dos dias da semana, na ordem de `weekStartsOn` (`D S T Q Q S S`). */
  protected readonly diasDaSemana = computed(() => {
    const curto = new Intl.DateTimeFormat(this.locale(), { weekday: 'narrow', timeZone: 'UTC' });
    const longo = new Intl.DateTimeFormat(this.locale(), { weekday: 'long', timeZone: 'UTC' });
    // 2023-01-01 foi um domingo.
    return Array.from({ length: 7 }, (_, i) => {
      const data = new Date(Date.UTC(2023, 0, 1 + ((i + this.weekStartsOn()) % 7), 12));
      return { curto: curto.format(data).toLocaleUpperCase(this.locale()), longo: longo.format(data) };
    });
  });

  protected readonly semanas = computed<CasaNaTela[][]>(() => {
    const habilitados = this.enabledDates();
    const conjunto = habilitados ? new Set(habilitados) : null;
    const selecionado = this.selected();
    const desligado = this.disabled();
    const rotulo = new Intl.DateTimeFormat(this.locale(), {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
    });
    return calendarWeeks(this.month(), this.weekStartsOn()).map((semana) =>
      semana.map((casa) => ({
        ...casa,
        enabled: casa.inMonth && !desligado && (conjunto ? conjunto.has(casa.date) : true),
        selected: casa.inMonth && casa.date === selecionado,
        label: rotulo.format(calendarDateAsUtcNoon(casa.date)),
      })),
    );
  });

  protected readonly podeVoltar = computed(() => {
    const min = this.minMonth();
    return !this.disabled() && (!min || this.month() > min);
  });

  protected readonly podeAvancar = computed(() => {
    const max = this.maxMonth();
    return !this.disabled() && (!max || this.month() < max);
  });

  protected navegar(delta: number): void {
    if (delta < 0 ? !this.podeVoltar() : !this.podeAvancar()) return;
    this.monthChange.emit(addCalendarMonths(this.month(), delta));
  }

  protected escolher(casa: CasaNaTela): void {
    if (!casa.enabled) return;
    this.selectedChange.emit(casa.date);
  }
}
