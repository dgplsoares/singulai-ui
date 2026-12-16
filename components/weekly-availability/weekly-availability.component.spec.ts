import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WeeklyAvailabilityComponent } from './weekly-availability.component';
import { weeklyAvailabilityErrors, type WeeklyAvailabilityRule } from './weekly-availability.types';

/**
 * `MENTORIA-1-1` — o editor da semana de disponibilidade (`DEC-AGD-10`).
 *
 * O que estes testes travam: a forma do que sai em `rulesChange` (é o corpo do `PUT /v1/agenda/specialists/:id`), a
 * regra de validação que a tela usa para habilitar o Salvar (a MESMA do servidor: faixas que só se tocam são válidas),
 * e o nome acessível dos campos de hora, que existe porque o `ds-form-field` ganhou `ariaLabel` para isto.
 */
describe('<ds-weekly-availability> (MENTORIA-1-1)', () => {
  let fixture: ComponentFixture<WeeklyAvailabilityComponent>;
  let emitido: WeeklyAvailabilityRule[][];

  const dias = () => Array.from(fixture.nativeElement.querySelectorAll('.ds-weekly__dia')) as HTMLElement[];
  const dia = (weekday: number) =>
    fixture.nativeElement.querySelector(`.ds-weekly__dia[data-weekday="${weekday}"]`) as HTMLElement;
  const botaoAdicionar = (weekday: number) =>
    dia(weekday).querySelector('.ds-weekly__adicionar button') as HTMLButtonElement;

  /** ⚠️ O `ngModel` escreve o valor no campo num microtask: sem o `whenStable`, o `input` ainda está vazio. */
  async function montar(rules: WeeklyAvailabilityRule[], extra: Record<string, unknown> = {}): Promise<void> {
    fixture.componentRef.setInput('rules', rules);
    for (const [k, v] of Object.entries(extra)) fixture.componentRef.setInput(k, v);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [WeeklyAvailabilityComponent] }).compileComponents();
    fixture = TestBed.createComponent(WeeklyAvailabilityComponent);
    emitido = [];
    fixture.componentInstance.rulesChange.subscribe((r) => emitido.push(r));
  });

  describe('renderização', () => {
    it('os 7 dias, começando na segunda por padrão; o dia vazio diz Indisponível', async () => {
      await montar([]);
      expect(dias().map((d) => d.querySelector('.ds-weekly__nome')!.textContent!.trim())).toEqual([
        'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo',
      ]);
      expect(dia(1).querySelector('.ds-weekly__indisponivel')!.textContent!.trim()).toBe('Indisponível');
    });

    it('weekStartsOn=0 começa no domingo — e o weekday gravado não muda', async () => {
      await montar([], { weekStartsOn: 0 });
      expect(dias()[0].getAttribute('data-weekday')).toBe('0');
    });

    it('as faixas de um dia aparecem em ordem de início, com o nome acessível dos campos', async () => {
      await montar([
        { weekday: 3, start: '14:00', end: '16:00' },
        { weekday: 3, start: '09:00', end: '12:00' },
      ]);
      const campos = Array.from(dia(3).querySelectorAll('input[type="time"]')) as HTMLInputElement[];
      expect(campos.map((c) => c.value)).toEqual(['09:00', '12:00', '14:00', '16:00']);
      expect(campos[0].getAttribute('aria-label')).toBe('Início — Quarta');
      expect(campos[1].getAttribute('aria-label')).toBe('Fim — Quarta');
    });
  });

  describe('edição — o que sai em rulesChange', () => {
    it('adicionar num dia vazio põe a faixa padrão', async () => {
      await montar([{ weekday: 1, start: '09:00', end: '12:00' }]);
      botaoAdicionar(2).click();
      expect(emitido).toEqual([[
        { weekday: 1, start: '09:00', end: '12:00' },
        { weekday: 2, start: '09:00', end: '18:00' },
      ]]);
    });

    it('adicionar num dia com faixa põe a nova logo depois da última, com uma hora', async () => {
      await montar([{ weekday: 1, start: '09:00', end: '12:00' }]);
      botaoAdicionar(1).click();
      expect(emitido[0][1]).toEqual({ weekday: 1, start: '12:00', end: '13:00' });
    });

    it('perto da meia-noite a nova faixa termina em 23:59', async () => {
      await montar([{ weekday: 1, start: '20:00', end: '23:30' }]);
      botaoAdicionar(1).click();
      expect(emitido[0][1]).toEqual({ weekday: 1, start: '23:30', end: '23:59' });
    });

    it('remover tira só a faixa clicada', async () => {
      await montar([
        { weekday: 1, start: '09:00', end: '12:00' },
        { weekday: 1, start: '14:00', end: '18:00' },
      ]);
      (dia(1).querySelectorAll('.ds-weekly__faixa')[1].querySelector('ds-button button') as HTMLButtonElement).click();
      expect(emitido).toEqual([[{ weekday: 1, start: '09:00', end: '12:00' }]]);
    });

    it('editar o fim de uma faixa emite a semana com o fim novo', async () => {
      await montar([
        { weekday: 1, start: '09:00', end: '12:00' },
        { weekday: 5, start: '08:00', end: '10:00' },
      ]);
      const fim = dia(5).querySelectorAll('input[type="time"]')[1] as HTMLInputElement;
      fim.value = '11:30';
      fim.dispatchEvent(new Event('input'));
      expect(emitido[emitido.length - 1]).toEqual([
        { weekday: 1, start: '09:00', end: '12:00' },
        { weekday: 5, start: '08:00', end: '11:30' },
      ]);
    });

    it('⛔ desabilitado não emite nada', async () => {
      await montar([], { disabled: true });
      botaoAdicionar(1).click();
      expect(emitido).toEqual([]);
    });
  });

  describe('validação na tela', () => {
    it('faixas sobrepostas marcam o dia e dizem por quê', async () => {
      await montar([
        { weekday: 4, start: '09:00', end: '12:00' },
        { weekday: 4, start: '11:00', end: '13:00' },
      ]);
      expect(dia(4).classList.contains('ds-weekly__dia--erro')).toBeTrue();
      expect(dia(4).querySelector('[role="alert"]')!.textContent!.trim()).toBe('Faixas sobrepostas neste dia.');
      expect(dia(1).classList.contains('ds-weekly__dia--erro')).toBeFalse();
    });
  });
});

describe('weeklyAvailabilityErrors — a mesma regra do servidor (validarSemana)', () => {
  it('faixas que só se TOCAM são válidas', () => {
    expect(weeklyAvailabilityErrors([
      { weekday: 1, start: '09:00', end: '12:00' },
      { weekday: 1, start: '12:00', end: '14:00' },
    ]).size).toBe(0);
  });

  it('o mesmo horário em dias diferentes não se sobrepõe', () => {
    expect(weeklyAvailabilityErrors([
      { weekday: 1, start: '09:00', end: '12:00' },
      { weekday: 2, start: '09:00', end: '12:00' },
    ]).size).toBe(0);
  });

  it('acusa fim antes do início, sobreposição e hora inválida, por dia', () => {
    const erros = weeklyAvailabilityErrors([
      { weekday: 1, start: '12:00', end: '09:00' },
      { weekday: 2, start: '09:00', end: '12:00' },
      { weekday: 2, start: '11:59', end: '13:00' },
      { weekday: 3, start: '9:00', end: '12:00' },
    ]);
    expect(erros.get(1)).toBe('O fim vem antes do início.');
    expect(erros.get(2)).toBe('Faixas sobrepostas neste dia.');
    expect(erros.get(3)).toBe('Hora inválida.');
  });
});
