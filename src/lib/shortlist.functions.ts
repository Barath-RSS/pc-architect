import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createPcShortlist } from "./shortlist.server";

const shortlistInputSchema = z.object({
  budget: z.number().int().min(25000).max(2000000),
  gameIds: z.array(z.string().min(1).max(40)).min(1).max(5),
  resolution: z.enum(["1080p", "1440p", "4K"]),
  targetFps: z.number().int().min(30).max(360),
  performanceGoal: z.enum(["competitive", "balanced", "visuals", "streaming", "creator"]),
});

export const getPcShortlist = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => shortlistInputSchema.parse(input))
  .handler(async ({ data }) => createPcShortlist(data));