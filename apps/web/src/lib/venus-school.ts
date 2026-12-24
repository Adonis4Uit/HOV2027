/** The school of Venus: eight short lessons, each with its own page (/venus/school/[topic], also in the HOV APP). */
export const LESSONS = ["test", "compare", "planets", "secondhand", "firstaid", "retrograde", "art", "faq"] as const;
export type Lesson = (typeof LESSONS)[number];
export const isLesson = (x: string): x is Lesson => (LESSONS as readonly string[]).includes(x);
