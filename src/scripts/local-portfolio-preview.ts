export function bindLocalPortfolioPreview(form: HTMLFormElement): void {
  const input = form.querySelector<HTMLInputElement>('input[type="file"]');
  const figure = form.querySelector<HTMLElement>('[data-local-preview]');
  const image = form.querySelector<HTMLImageElement>('[data-local-image]');
  if (!input || !figure || !image) return;
  let activeUrl: string | undefined;
  const clear = () => {
    if (activeUrl) URL.revokeObjectURL(activeUrl);
    activeUrl = undefined;
    image.removeAttribute('src');
    figure.hidden = true;
  };
  input.addEventListener('change', () => {
    clear();
    const file = input.files?.[0];
    if (!file || !['image/jpeg','image/png','image/webp'].includes(file.type)) return;
    activeUrl = URL.createObjectURL(file);
    image.src = activeUrl;
    figure.hidden = false;
  });
  image.addEventListener('error', clear);
  window.addEventListener('pagehide', clear);
}
