import { z } from "zod";

// Null discrepancy means the buyer hasn't confirmed a comparison yet.
export const paperworkEvent = z.object({
  attempt: z.string().uuid(),
  version: z.number().int().positive().max(2147483647),
  home: z.boolean(),
  started: z.boolean(),
  discrepancy: z.boolean().nullable(),
  useful: z.boolean().nullable(),
  correction: z.enum(["yes","no","pending"]).nullable()
}).strict().refine(e =>
  (e.started || e.discrepancy === null) &&
  (e.discrepancy !== null || e.useful === null) &&
  (e.discrepancy === true || e.correction === null)
);
export type PaperworkEvent = z.infer<typeof paperworkEvent>;
