export type ResultView = "overview" | "op_one" | "op_two";

export interface ResultRequest {
  readonly voteId: string;
  readonly view: ResultView;
  readonly page: number;
  readonly opens: boolean;
}
