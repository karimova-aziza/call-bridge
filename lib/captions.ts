export type Caption = { id: string; uz: string; ru: string };

export const captionContextCount = 3;
export const captionContextChars = 600;


export const captionLanguages = [
  { lang: "uz", name: "Oʻzbekcha", waiting: "Nutqni kutmoqdamiz…" },
  { lang: "ru", name: "Русский", waiting: "Ожидаем начала речи…" },
] as const;

export function captionAudiencePath(id: string) {
  return `/live/audience/${encodeURIComponent(id)}`;
}
