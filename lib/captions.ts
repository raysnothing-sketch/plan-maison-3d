export type CaptionStep = { range: readonly [number, number] };

/**
 * Met à jour l'opacité et le décalage des captions en fonction de la
 * progression de scroll, sans passer par un state React.
 */
export function updateCaptions(
  elements: (HTMLElement | null)[],
  steps: readonly CaptionStep[],
  progress: number,
): void {
  const fade = 0.04;

  elements.forEach((el, i) => {
    if (!el) return;
    const [a, b] = steps[i].range;

    const visible = progress >= a && progress <= b;
    if (!visible) {
      el.style.opacity = "0";
      el.style.transform = "translate3d(0, 14px, 0)";
      el.setAttribute("aria-hidden", "true");
      return;
    }

    // la première étape est pleinement visible dès le début
    const fadeIn = a <= 0.001 ? 1 : Math.min(1, (progress - a) / fade);
    // la dernière reste affichée jusqu'à la fin
    const fadeOut =
      b >= 0.999 ? 1 : Math.min(1, (b - progress) / fade);
    const opacity = Math.max(0, Math.min(1, fadeIn, fadeOut));

    el.style.opacity = opacity.toFixed(3);
    el.style.transform = `translate3d(0, ${((1 - opacity) * 16).toFixed(1)}px, 0)`;
    el.setAttribute("aria-hidden", opacity < 0.5 ? "true" : "false");
  });
}
