// Згенеровано `bun run app:generate`. Руками не правити.
import type { Screen } from "../types.ts";

export const meta = {"source":"bf5d0c0fb0147580","screens":723};
export const load: Record<string, () => Promise<unknown>> = {
  ACT: () => import("./screens/s-ACT.json"),
  APP: () => import("./screens/s-APP.json"),
  APR: () => import("./screens/s-APR.json"),
  BKP: () => import("./screens/s-BKP.json"),
  CAL: () => import("./screens/s-CAL.json"),
  CALL: () => import("./screens/s-CALL.json"),
  CHL: () => import("./screens/s-CHL.json"),
  CHN: () => import("./screens/s-CHN.json"),
  CON: () => import("./screens/s-CON.json"),
  DATA: () => import("./screens/s-DATA.json"),
  DEV: () => import("./screens/s-DEV.json"),
  FILE: () => import("./screens/s-FILE.json"),
  FRM: () => import("./screens/s-FRM.json"),
  INF: () => import("./screens/s-INF.json"),
  MSG: () => import("./screens/s-MSG.json"),
  NAV: () => import("./screens/s-NAV.json"),
  NOTE: () => import("./screens/s-NOTE.json"),
  ONB: () => import("./screens/s-ONB.json"),
  PRF: () => import("./screens/s-PRF.json"),
  RCV: () => import("./screens/s-RCV.json"),
  SET: () => import("./screens/s-SET.json"),
  SPC: () => import("./screens/s-SPC.json"),
  TASK: () => import("./screens/s-TASK.json"),
  WEB: () => import("./screens/s-WEB.json"),
  WIN: () => import("./screens/s-WIN.json"),
};
export type Screens = Record<string, Screen>;
