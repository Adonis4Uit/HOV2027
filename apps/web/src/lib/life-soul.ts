/** Day, month and year added together, then the digits, until the number fits the 22 cards; the soul goes on down to one digit. */
export function lifeAndSoul(date: string): { sum: number; steps: number[]; life: number; soul: number } {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number], sum = y + m + d, add = (n: number) => String(n).split("").reduce((a, x) => a + Number(x), 0), steps: number[] = [];
  let life = add(sum); steps.push(life); while (life > 22) { life = add(life); steps.push(life); }
  let soul = life; while (soul > 9) soul = add(soul);
  return { sum, steps, life, soul };
}
