type T = { en: string; pl: string; it: string };
/** «Own name (classic name)», or one name when they are the same (N97). */
export const bothNames = (title: T, name: T): T => {
  const f = (l: keyof T) => (title[l].trim().toLowerCase() === name[l].trim().toLowerCase() ? title[l] : `${title[l]} (${name[l]})`);
  return { en: f("en"), pl: f("pl"), it: f("it") };
};
