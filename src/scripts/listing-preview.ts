export function bindListingPreview(form: HTMLFormElement, preview: HTMLElement): void {
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null;
  const value = (name: string) => field(name)?.value.trim() ?? '';
  const write = (name: string, text: string) => {
    const element = preview.querySelector<HTMLElement>(`[data-preview="${name}"]`);
    if (element) element.textContent = text;
  };
  const render = () => {
    const city = form.querySelector<HTMLSelectElement>('select[name="city"]')?.selectedOptions[0]?.textContent?.trim() ?? '';
    const shop = value('shop_name');
    const styles = Array.from(form.querySelectorAll<HTMLInputElement>('input[name="styles"]:checked'))
      .map(input => input.closest('label')?.textContent?.trim() || '').filter(Boolean);
    write('name', value('display_name') || 'Artist name');
    write('location', [city, shop].filter(Boolean).join(' · ') || 'Choose a city');
    write('styles', styles.join(' · ') || 'Choose your specialties');
    write('hours', value('hours') || 'By appointment');
    write('bio', value('bio') || 'Your artist biography');
    const phone = preview.querySelector<HTMLElement>('[data-preview="phone"]');
    if (phone) {
      const visible = value('contact_preference') !== 'email' && !!value('phone');
      phone.hidden = !visible;
      phone.textContent = visible ? value('phone') : '';
    }
  };
  form.addEventListener('input', render);
  form.addEventListener('change', render);
  render();
}
