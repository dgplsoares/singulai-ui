import { TestBed } from '@angular/core/testing';

import { ThumbnailAvatarComponent } from './thumbnail-avatar.component';

/**
 * ============================================================================
 * `foto-de-perfil` (`DEC-FDP-10`) — a foto que não carrega cai nas iniciais
 * ============================================================================
 *
 * O docblock do componente prometia *"fallback automático para iniciais caso `src` falhe (onerror)"* desde a
 * `REDASH-FASE-A`, e o template não tinha `(error)`: a foto apagada, ou de um storage fora do ar, virava o ícone de
 * imagem quebrada do navegador. Com a foto de perfil no shell, isso passa a aparecer para todo usuário.
 *
 * ⭐ A falha é guardada POR URL, não num booleano: quando o usuário troca a foto, a URL nova é tentada de novo. Um
 *    booleano prenderia as iniciais até recarregar a página — justamente depois de o usuário ter consertado a foto.
 */
describe('ThumbnailAvatarComponent — a foto que falha (DEC-FDP-10)', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [ThumbnailAvatarComponent] }));

  function montar(src: string | null) {
    const f = TestBed.createComponent(ThumbnailAvatarComponent);
    f.componentRef.setInput('name', 'Ana Souza');
    f.componentRef.setInput('src', src);
    f.detectChanges();
    const raiz = f.nativeElement as HTMLElement;
    return {
      f,
      img: () => raiz.querySelector('img.ds-thumbnail-avatar__img') as HTMLImageElement | null,
      iniciais: () => raiz.querySelector('.ds-thumbnail-avatar__initials')?.textContent?.trim() ?? null,
    };
  }

  it('com foto, mostra a imagem e não as iniciais', () => {
    const t = montar('http://storage/escola/avatar/a.jpg');
    expect(t.img()?.getAttribute('src')).toBe('http://storage/escola/avatar/a.jpg');
    expect(t.iniciais()).toBeNull();
  });

  it('⭐ a imagem que falha dá lugar às iniciais', () => {
    const t = montar('http://storage/escola/avatar/apagada.jpg');

    t.img()!.dispatchEvent(new Event('error'));
    t.f.detectChanges();

    expect(t.img()).toBeNull();
    expect(t.iniciais()).toBe('AS');
  });

  it('⭐ uma URL NOVA volta a ser tentada depois da falha', () => {
    const t = montar('http://storage/escola/avatar/apagada.jpg');
    t.img()!.dispatchEvent(new Event('error'));
    t.f.detectChanges();

    t.f.componentRef.setInput('src', 'http://storage/escola/avatar/nova.jpg');
    t.f.detectChanges();

    expect(t.img()?.getAttribute('src')).toBe('http://storage/escola/avatar/nova.jpg');
    expect(t.iniciais()).toBeNull();
  });

  for (const src of [null, '', '   ']) {
    it(`sem foto (${JSON.stringify(src)}), as iniciais`, () => {
      const t = montar(src);
      expect(t.img()).toBeNull();
      expect(t.iniciais()).toBe('AS');
    });
  }
});
