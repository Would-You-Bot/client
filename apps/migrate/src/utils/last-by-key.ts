export const lastByKey = <Row>(rows: ReadonlyArray<Row>, key: (row: Row) => string): ReadonlyArray<Row> => [
  ...new Map(rows.map((row) => [key(row), row])).values(),
];
