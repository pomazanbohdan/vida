export interface Link {
  to: string;
  k: string;
  a?: string;
  t?: number;
  v?: string;
}
export interface Node {
  /** ID задачі рядка, накладений доменом «Задачі» */
  task?: string;
  n: string;
  r: [number, number, number, number];
  i?: string;
  c?: string;
  set?: string;
  t?: string;
  fs?: number;
  fw?: number;
  ta?: string;
  sh?: string;
  sv?: string;
  o?: number;
  round?: boolean;
  bg?: string;
  bd?: [string, number];
  rad?: number[];
  d?: "row" | "column";
  abs?: boolean;
  g?: number;
  p?: number[];
  jc?: string;
  ai?: string;
  ch?: Node[];
  role?: string;
  checked?: boolean;
  label?: string;
  /** перехід із spec/nav.yaml, прив'язаний до вузла */
  l?: Link;
}
export interface Screen extends Node {
  id: string;
  name: string;
  /** [ID, назва] */
  states: [string, string][];
  /** переходи без свого вузла: прозорі зони поверх екрана */
  hot: (Link & { r: number[] })[];
  /** аркуш: перехід дотиком по тлу */
  backdrop?: number;
}
