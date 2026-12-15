import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  signal,
} from '@angular/core';

import { ThumbnailAvatarShape, ThumbnailAvatarSize } from './thumbnail-avatar.types';
// ⛔ Caminho RELATIVO, nao pelo `index.ts` do proprio DS: importar o barrel de dentro dele
//    cria ciclo (`index` -> componente -> `index`).
import { iniciaisDe } from '../../utils/iniciais';

/**
 * ThumbnailAvatar — avatar quadrado-arredondado com gradiente top-down + iniciais.
 *
 * REDASH-FASE-A A.7 — Figma 875-21663.
 *
 * Pattern visual: container rounded-square (10px) com fundo gradiente
 * linear top-down (#5C8DE2 -> #27467C) + 2 letras (iniciais) brancas
 * centralizadas em Manrope SemiBold. Quando `src` e fornecido, renderiza
 * <img> ocupando 100% e mantem o radius. Fallback automatico para iniciais
 * caso `src` falhe (onerror) — ⚠️ a promessa estava aqui desde a `REDASH-FASE-A`
 * e o template nao tinha o `(error)`; cumprida na `foto-de-perfil` (`DEC-FDP-10`).
 *
 * Diferenca vs cell type='avatar' do <app-data-table>:
 *   - data-table: circle + gradient blue-to-purple
 *   - ds-thumbnail-avatar: rounded-square + gradient azul Singulai (#5C8DE2/#27467C)
 *
 * Uso:
 *   <ds-thumbnail-avatar name="Joao da Silva" size="md" />
 *   <ds-thumbnail-avatar name="Maria" src="/img/maria.jpg" size="sm" />
 *
 * Figma: 875-21663 (size=md base 40px)
 */
@Component({
  selector: 'ds-thumbnail-avatar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './thumbnail-avatar.component.html',
  styleUrl: './thumbnail-avatar.component.scss',
})
export class ThumbnailAvatarComponent {
  /**
   * Nome completo do usuario/entidade. Usado para gerar iniciais (fallback)
   * e como alt da imagem quando `src` esta presente.
   */
  readonly name = input.required<string>();

  /**
   * URL da imagem. Quando ausente OU vazia, renderiza fallback (iniciais).
   */
  readonly src = input<string | null>(null);

  /** Tamanho. Default: md (40px — Figma 875-21663). */
  readonly size = input<ThumbnailAvatarSize>('md');

  /**
   * Forma. Default `'rounded'` — **preserva todo uso existente** (`DEC-LEAD-G`).
   *
   * ⚠️ `'circle'` NÃO muda o tamanho: ele troca só o `border-radius`, que no SCSS é definido
   * **por tamanho** (6/8/10/12px). ⇒ a regra de círculo precisa VENCER a de tamanho, e por
   * isso ela vive num seletor mais específico, depois dos blocos de size.
   */
  readonly shape = input<ThumbnailAvatarShape>('rounded');

  /**
   * Aria-label custom. Quando ausente, usa `name`. Util quando o thumbnail
   * ja esta em um contexto rotulado (ex: cell composite com nome ao lado).
   */
  readonly ariaLabel = input<string | null>(null);

  /**
   * Iniciais derivadas do `name`. Maximo 2 letras, maiusculas.
   *
   * ⭐ `DIV-D3-1` — A REGRA SAIU DAQUI E VIROU FUNCAO (`utils/iniciais`), sem mudar de valor:
   * este componente ja' fazia `AS` (primeiro + ultimo), que e' a decisao do fundador. O Gate 1
   * achou o destino **ja' correto** — o trabalho era EXTRAIR a regra e repontar as outras 11.
   * ⛔ A divida foi medida tres vezes e cresceu nas duas: 5 → 9 → 12. Enquanto a regra vivia
   * dentro de um componente, ninguem tinha o que importar, e a 13a copia nasceria na proxima
   * tela.
   */
  protected readonly initials = computed(() => iniciaisDe(this.name()));

  /**
   * A URL que falhou ao carregar (`foto-de-perfil`, `DEC-FDP-10`).
   *
   * ⭐ Guardada POR URL, nao num booleano: quando o usuario troca a foto, a URL nova e' tentada de novo. Um booleano
   *    prenderia as iniciais ate' recarregar a pagina — justamente depois de o usuario ter consertado a foto.
   */
  private readonly urlQueFalhou = signal<string | null>(null);

  /** Flag computada — mostra <img> quando ha src valido e ele nao falhou. */
  protected readonly hasImage = computed(() => {
    const url = this.src()?.trim();
    return !!url && url !== this.urlQueFalhou();
  });

  /** O `(error)` da imagem: a foto apagada ou fora do ar da' lugar as iniciais. */
  protected aoFalharAImagem(): void {
    this.urlQueFalhou.set(this.src()?.trim() ?? null);
  }
}
