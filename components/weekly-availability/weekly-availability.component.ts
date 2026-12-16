import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { provideIcons } from '@ng-icons/core';
import { heroPlus, heroTrash } from '@ng-icons/heroicons/outline';

import { ButtonComponent } from '../button';
import { FormFieldComponent } from '../form-field';
import {
  WEEKLY_AVAILABILITY_DEFAULT_LABELS,
  weeklyAvailabilityErrors,
  type WeeklyAvailabilityLabels,
  type WeeklyAvailabilityRule,
} from './weekly-availability.types';

const MINUTOS_NO_DIA = 24 * 60;
const paraMinutos = (hora: string) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5));
const paraHora = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

interface FaixaNaTela {
  rule: WeeklyAvailabilityRule;
  /** A posição em `rules()`: é por ela que a edição volta ao array certo. */
  index: number;
}

/**
 * <ds-weekly-availability>
 *
 * O editor da semana de disponibilidade: os 7 dias, cada um com zero ou mais faixas de horário (`HH:mm` até `HH:mm`).
 * Dia sem faixa aparece como *Indisponível*. Adicionar põe uma faixa nova logo depois da última do dia (ou a faixa
 * padrão); remover tira a faixa. Faixas que se sobrepõem, ou com o fim antes do início, ficam marcadas no dia — a
 * regra é a de `weeklyAvailabilityErrors`, que a tela usa para decidir se pode salvar.
 *
 * É controlado: recebe `rules` e emite o array inteiro novo em `rulesChange` a cada edição. Não sabe de fuso.
 *
 * ⛔ **Só tokens** (`DEC-AGD-10`): cores, raios e espaços vêm de `var(--ds-*)`. O que o tema de quem usa quiser trocar
 *    sem tocar no componente está em propriedades próprias (`--ds-weekly-*`).
 *
 * LIGHTMODE-FIRST: zero `:host-context(.dark)`.
 *
 * @example
 * <ds-weekly-availability
 *   [rules]="semana()"
 *   (rulesChange)="semana.set($event)"
 * />
 */
@Component({
  selector: 'ds-weekly-availability',
  standalone: true,
  imports: [FormsModule, ButtonComponent, FormFieldComponent],
  providers: [provideIcons({ heroPlus, heroTrash })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './weekly-availability.component.html',
  styleUrl: './weekly-availability.component.scss',
})
export class WeeklyAvailabilityComponent {
  /** As faixas da semana. */
  readonly rules = input<readonly WeeklyAvailabilityRule[]>([]);

  /** Desabilita a edição (os botões e os campos). */
  readonly disabled = input<boolean>(false);

  /** O primeiro dia da lista: `1` = segunda (padrão brasileiro), `0` = domingo. Não muda o `weekday` gravado. */
  readonly weekStartsOn = input<0 | 1>(1);

  /** A faixa que nasce num dia vazio. */
  readonly defaultRange = input<{ start: string; end: string }>({ start: '09:00', end: '18:00' });

  /** Os textos que mudam (os demais ficam no padrão em português). */
  readonly labels = input<Partial<WeeklyAvailabilityLabels>>({});

  /** O array inteiro, novo, a cada edição. */
  readonly rulesChange = output<WeeklyAvailabilityRule[]>();

  protected readonly textos = computed<WeeklyAvailabilityLabels>(() => ({
    ...WEEKLY_AVAILABILITY_DEFAULT_LABELS,
    ...this.labels(),
  }));

  protected readonly dias = computed(() => {
    const ordem = this.weekStartsOn() === 1 ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6];
    const erros = weeklyAvailabilityErrors(this.rules(), this.textos());
    const comIndice: FaixaNaTela[] = this.rules().map((rule, index) => ({ rule, index }));
    return ordem.map((weekday) => ({
      weekday,
      nome: this.textos().days[weekday],
      faixas: comIndice
        .filter((f) => f.rule.weekday === weekday)
        .sort((a, b) => a.rule.start.localeCompare(b.rule.start) || a.index - b.index),
      erro: erros.get(weekday) ?? null,
    }));
  });

  protected adicionar(weekday: number): void {
    if (this.disabled()) return;
    const doDia = this.rules()
      .filter((r) => r.weekday === weekday)
      .sort((a, b) => a.end.localeCompare(b.end));
    let nova = { ...this.defaultRange() };
    const ultima = doDia[doDia.length - 1];
    if (ultima && /^\d{2}:\d{2}$/.test(ultima.end)) {
      const inicio = paraMinutos(ultima.end);
      // Depois da última faixa, com uma hora; perto da meia-noite fica o que couber. Sem espaço, nasce a padrão e o
      // dia acusa a sobreposição — melhor que recusar o clique em silêncio.
      if (inicio < MINUTOS_NO_DIA - 1) {
        nova = { start: paraHora(inicio), end: paraHora(Math.min(inicio + 60, MINUTOS_NO_DIA - 1)) };
      }
    }
    this.rulesChange.emit([...this.rules(), { weekday, ...nova }]);
  }

  protected remover(index: number): void {
    if (this.disabled()) return;
    this.rulesChange.emit(this.rules().filter((_, i) => i !== index));
  }

  protected alterar(index: number, campo: 'start' | 'end', valor: unknown): void {
    if (this.disabled()) return;
    const hora = String(valor ?? '').slice(0, 5);
    this.rulesChange.emit(this.rules().map((r, i) => (i === index ? { ...r, [campo]: hora } : r)));
  }
}
