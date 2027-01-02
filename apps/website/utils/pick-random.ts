export const pickRandom = <Item>(items: ReadonlyArray<Item>, count: number): ReadonlyArray<Item> => {
  const pool = [...items];
  return Array.from({ length: Math.min(count, pool.length) }, () =>
    pool.splice(Math.floor(Math.random() * pool.length), 1),
  ).flat();
};
