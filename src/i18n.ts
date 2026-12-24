/** English is the default; Spanish is one click away. Both texts live side by side: t('Hello', 'Hola'). */
export type Lang = 'en' | 'es';

let current: Lang = 'en';
export const lang = () => current;
export const setLang = (next: Lang) => {
  current = next;
};
export const t = <T>(en: T, es: T): T => (current === 'es' ? es : en);
