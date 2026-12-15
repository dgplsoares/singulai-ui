import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { SidebarLeftNavComponent } from './sidebar-left-nav.component';
import type { SidebarUser } from './sidebar-left-nav.types';

/**
 * ============================================================================
 * `foto-de-perfil` (`DEC-FDP-10`) — o botão da conta mostra quem está logado
 * ============================================================================
 *
 * `SidebarUser.avatarUrl` estava declarado e ninguém o lia: o botão mostrava o mesmo ícone para todo mundo. A decisão do
 * fundador (2026-12-13) é a foto em todo lugar onde o usuário aparece, com as iniciais quando não há foto.
 *
 * ⚠️ O ícone fica para o caso SEM usuário (o shell ainda não o carregou): sem nome, não há iniciais a mostrar.
 * ⚠️ O botão tem dois ramos (com e sem o menu da conta); os dois mostram o MESMO rosto — a rede confere os dois.
 */
describe('SidebarLeftNavComponent — a foto no botão da conta (DEC-FDP-10)', () => {
  let fixture: ComponentFixture<SidebarLeftNavComponent>;

  beforeEach(async () => {
    window.localStorage.removeItem('ds-sidebar-state');
    await TestBed.configureTestingModule({
      imports: [SidebarLeftNavComponent],
      providers: [provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(SidebarLeftNavComponent);
  });

  function montar(user: SidebarUser | null, comMenu = false): HTMLButtonElement {
    fixture.componentRef.setInput('user', user);
    if (comMenu) fixture.componentRef.setInput('userMenuItems', [{ key: 'perfil', label: 'Minha conta' }]);
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector('.ds-sidebar__user-button') as HTMLButtonElement;
  }

  for (const comMenu of [false, true]) {
    const ramo = comMenu ? 'com o menu da conta' : 'sem o menu da conta';

    it(`${ramo}: com foto, o botão mostra a foto`, () => {
      const botao = montar({ name: 'John Doe', avatarUrl: 'http://storage/escola/avatar/j.jpg' }, comMenu);

      expect(botao.querySelector('ds-thumbnail-avatar img')?.getAttribute('src')).toBe(
        'http://storage/escola/avatar/j.jpg',
      );
      expect(botao.querySelector('.ds-sidebar__user-icon')).toBeNull();
      expect(botao.getAttribute('aria-label')).toBe('Minha Conta');
    });

    it(`${ramo}: sem foto, as iniciais`, () => {
      const botao = montar({ name: 'John Doe', avatarUrl: null }, comMenu);

      expect(botao.querySelector('ds-thumbnail-avatar img')).toBeNull();
      expect(botao.querySelector('.ds-thumbnail-avatar__initials')?.textContent?.trim()).toBe('JD');
    });

    it(`${ramo}: sem usuário, o ícone`, () => {
      const botao = montar(null, comMenu);

      expect(botao.querySelector('ds-thumbnail-avatar')).toBeNull();
      expect(botao.querySelector('.ds-sidebar__user-icon')?.getAttribute('src')).toBe('branding/icons/menu/user.svg');
    });
  }
});
