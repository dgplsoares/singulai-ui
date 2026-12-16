import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CalendarComponent } from './calendar.component';
import { addCalendarMonths, calendarWeeks, isCalendarDate } from './calendar.types';

/**
 * `MENTORIA-1-1` — o calendário do seletor de horários (`DEC-AGD-10`).
 *
 * O que estes testes travam: as casas do mês SEM fuso (o dia 1 cai na coluna certa em qualquer navegador), quais dias
 * aceitam clique (só os de `enabledDates`), o que sai nos dois eventos, e os limites de navegação.
 */
describe('<ds-calendar> (MENTORIA-1-1)', () => {
  describe('a aritmética do mês', () => {
    it('dezembro de 2026 começa numa terça: 2 casas vazias antes no domingo, 1 na segunda', () => {
      const domingo = calendarWeeks('2026-12', 0);
      expect(domingo[0].map((c) => c.inMonth)).toEqual([false, false, true, true, true, true, true]);
      expect(domingo[0][2].date).toBe('2026-12-01');
      expect(domingo.flat().filter((c) => c.inMonth)).toHaveSize(31);
      expect(domingo.flat().length % 7).toBe(0);

      const segunda = calendarWeeks('2026-12', 1);
      expect(segunda[0][1].date).toBe('2026-12-01');
    });

    it('fevereiro bissexto tem 29 dias, e o mês vira o ano', () => {
      expect(calendarWeeks('2028-02').flat().filter((c) => c.inMonth)).toHaveSize(29);
      expect(addCalendarMonths('2026-12', 1)).toBe('2027-01');
      expect(addCalendarMonths('2027-01', -1)).toBe('2026-12');
      expect(isCalendarDate('2026-02-30')).toBeFalse();
      expect(isCalendarDate('2026-02-28')).toBeTrue();
    });
  });

  describe('o componente', () => {
    let fixture: ComponentFixture<CalendarComponent>;
    let dias: string[];
    let meses: string[];

    const casa = (data: string) =>
      fixture.nativeElement.querySelector(`.ds-calendar__dia[data-date="${data}"]`) as HTMLButtonElement;
    const seta = (qual: 'anterior' | 'proximo') =>
      fixture.nativeElement.querySelector(`[data-seta="${qual}"]`) as HTMLButtonElement;

    function montar(entradas: Record<string, unknown>): void {
      for (const [k, v] of Object.entries(entradas)) fixture.componentRef.setInput(k, v);
      fixture.detectChanges();
    }

    beforeEach(async () => {
      await TestBed.configureTestingModule({ imports: [CalendarComponent] }).compileComponents();
      fixture = TestBed.createComponent(CalendarComponent);
      dias = [];
      meses = [];
      fixture.componentInstance.selectedChange.subscribe((d) => dias.push(d));
      fixture.componentInstance.monthChange.subscribe((m) => meses.push(m));
    });

    it('o título é o mês por extenso; os dias da semana começam no domingo', () => {
      montar({ month: '2026-12' });
      expect(fixture.nativeElement.querySelector('.ds-calendar__titulo').textContent.trim()).toBe('Dezembro de 2026');
      const cabecalho = Array.from(fixture.nativeElement.querySelectorAll('.ds-calendar__dia-da-semana')) as HTMLElement[];
      expect(cabecalho.map((th) => th.textContent?.trim())).toEqual(['D', 'S', 'T', 'Q', 'Q', 'S', 'S']);
      expect(cabecalho[0].getAttribute('abbr')).toBe('domingo');
    });

    it('só os dias de enabledDates aceitam clique, e o clique emite a data civil', () => {
      montar({ month: '2026-12', enabledDates: ['2026-12-18', '2026-12-22'] });

      expect(casa('2026-12-18').disabled).toBeFalse();
      expect(casa('2026-12-18').classList).toContain('ds-calendar__dia--habilitado');
      expect(casa('2026-12-17').disabled).toBeTrue();

      casa('2026-12-17').click();
      casa('2026-12-18').click();
      expect(dias).toEqual(['2026-12-18']);
      expect(casa('2026-12-18').getAttribute('aria-label')).toBe('sexta-feira, 18 de dezembro de 2026');
    });

    it('sem enabledDates, todo dia do mês é clicável; o selecionado fica marcado', () => {
      montar({ month: '2026-12', selected: '2026-12-05' });
      expect(casa('2026-12-31').disabled).toBeFalse();
      expect(casa('2026-12-05').getAttribute('aria-pressed')).toBe('true');
      expect(casa('2026-12-05').classList).toContain('ds-calendar__dia--selecionado');
      expect(casa('2026-12-06').getAttribute('aria-pressed')).toBe('false');
    });

    it('é controlado: a seta emite o mês vizinho e não muda o mês mostrado sozinha', () => {
      montar({ month: '2026-12' });
      seta('proximo').click();
      seta('anterior').click();
      expect(meses).toEqual(['2027-01', '2026-11']);
      expect(casa('2026-12-01')).toBeTruthy();
    });

    it('os limites de mês desligam a seta; disabled desliga tudo', () => {
      montar({ month: '2026-12', minMonth: '2026-12', maxMonth: '2027-01' });
      expect(seta('anterior').disabled).toBeTrue();
      expect(seta('proximo').disabled).toBeFalse();
      seta('anterior').click();
      expect(meses).toEqual([]);

      montar({ disabled: true, enabledDates: ['2026-12-18'] });
      expect(seta('proximo').disabled).toBeTrue();
      expect(casa('2026-12-18').disabled).toBeTrue();
    });
  });
});
