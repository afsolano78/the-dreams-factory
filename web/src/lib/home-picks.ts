/**
 * Qué bodas y entradas del blog salen en la portada. Lo eligen Bea y Vane en el panel: «Mostrar en la página
 * principal» (`home`) y, si quieren, en qué hueco (`position`, desde 1; 0 = sin posición).
 *
 * `items` son solo las publicadas y llegan ya ordenadas con el criterio de desempate (bodas: las de menor «Orden en
 * el listado» primero; blog: las más recientes primero):
 * 1. Las marcadas con posición van a ese hueco exacto. Si dos piden el mismo, se lo queda la primera de `items` y la
 *    otra cuenta como si no tuviera posición. Una posición que no existe también cuenta como «sin posición».
 * 2. Las demás marcadas llenan los huecos libres, en el orden de `items`.
 * 3. Si aún quedan huecos, se completan con las que no están marcadas, también en ese orden.
 */
export type HomePick = { home: boolean; position: number };

export function pickForHome<Item>(items: Item[], total: number, pickOf: (item: Item) => HomePick): Item[] {
  const slots: (Item | undefined)[] = Array.from({ length: total }, () => undefined);
  const waiting: Item[] = [];
  const unmarked: Item[] = [];
  for (const item of items) {
    const { home, position } = pickOf(item);
    const exists = Number.isInteger(position) && position >= 1 && position <= total;
    if (!home) unmarked.push(item);
    else if (exists && slots[position - 1] === undefined) slots[position - 1] = item;
    else waiting.push(item);
  }
  const rest = [...waiting, ...unmarked];
  return slots.map((slot) => slot ?? rest.shift()).filter((item): item is Item => item !== undefined);
}
