/**
 * click and magic「UIアニメーションを心地よくするための匙加減」準拠の
 * ページネーション・絞り込み用モーションヘルパー。
 *
 * - EaseOutQuint: cubic-bezier(0.22, 1, 0.36, 1)
 * - 遷移は 0.35s 以内（300ms）
 * - バウンスなし（オーバーシュート 0）
 * - 割り込み可能（進行中の Animation を即 cancel して次の状態へ移る）
 * - prefers-reduced-motion: reduce を尊重
 */

export const EASE_OUT_QUINT = 'cubic-bezier(0.22, 1, 0.36, 1)';
export const ENTER_DURATION_MS = 300;

const activeAnimations = new WeakMap<Element, Animation>();

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function cancelElementAnimation(el: Element): void {
  const prev = activeAnimations.get(el);
  if (prev) {
    prev.cancel();
    activeAnimations.delete(el);
  }
}

/**
 * ページ切り替え・絞り込み時の方向ベクトル付き入場アニメーション。
 * direction: 1 (次ページ: 右から左へ着地), -1 (前ページ: 左から右へ着地), 0 (フェード＋微小な上昇)
 */
export function animateDirectionalEnter(
  container: HTMLElement,
  direction: -1 | 0 | 1,
): Animation | null {
  cancelElementAnimation(container);
  if (prefersReducedMotion()) return null;

  const offsetX = direction === 0 ? 0 : direction * 14;
  const offsetY = direction === 0 ? 8 : 0;

  const anim = container.animate(
    [
      { opacity: 0, transform: `translate3d(${offsetX}px, ${offsetY}px, 0)` },
      { opacity: 1, transform: 'translate3d(0, 0, 0)' },
    ],
    {
      duration: ENTER_DURATION_MS,
      easing: EASE_OUT_QUINT,
    },
  );

  activeAnimations.set(container, anim);
  anim.onfinish = () => {
    if (activeAnimations.get(container) === anim) {
      activeAnimations.delete(container);
    }
  };
  return anim;
}
