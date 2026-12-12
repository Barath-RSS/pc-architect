import type {} from "@/ai-gateway.types";
import { generateResponse, GatewayError } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import { catalogue, games, type CategoryId } from "@/data";
import type { Build, BaseComponent } from "@/data/types";
import { runAllChecks } from "@/lib/compatibilityEngine";
import { estimateFps } from "@/lib/benchmarkEngine";
import { buildTotalPrice } from "@/lib/scoreEngine";

const outputSchema = z.object({
  recommendations: z.array(z.object({
    candidateId: z.string(),
    label: z.string(),
    summary: z.string(),
    tradeoff: z.string(),
    parts: z.array(z.object({ componentId: z.string(), reason: z.string() })),
  })),
});

type ShortlistInput = {
  budget: number;
  gameIds: string[];
  resolution: "1080p" | "1440p" | "4K";
  targetFps: number;
  performanceGoal: "competitive" | "balanced" | "visuals" | "streaming" | "creator";
};

type Candidate = {
  id: string;
  title: string;
  total: number;
  avgFps: number;
  build: Build;
  selection: Record<string, string | string[] | null>;
};

const formatCandidateForModel = (candidate: Candidate) => ({
  id: candidate.id,
  cost: candidate.total,
  estimatedAverageFps: candidate.avgFps,
  components: ([
    { category: "cpu" as const, part: candidate.build.cpu },
    { category: "motherboard" as const, part: candidate.build.motherboard },
    { category: "ram" as const, part: candidate.build.ram },
    { category: "gpu" as const, part: candidate.build.gpu },
    { category: "cooler" as const, part: candidate.build.cooler },
    ...candidate.build.storage.map((part) => ({ category: "storage" as const, part })),
    { category: "psu" as const, part: candidate.build.psu },
    { category: "case" as const, part: candidate.build.case },
    { category: "fans" as const, part: candidate.build.fans },
  ] as Array<{ category: CategoryId; part: BaseComponent | null }>)
    .filter((entry): entry is { category: CategoryId; part: BaseComponent } => entry.part !== null)
    .map(({ category, part }) => ({
    category,
    id: part.id,
    brand: part.brand,
    model: part.model,
    price: part.price,
    })),
});

function bestPartsForPair(cpu: Build["cpu"], gpu: Build["gpu"]): Build | null {
  if (!cpu || !gpu) return null;
  const motherboard = catalogue.motherboard
    .filter((board) => board.socket === cpu.socket && board.ramType === cpu.ramGeneration)
    .sort((a, b) => a.price - b.price)[0];
  if (!motherboard) return null;

  const ram = catalogue.ram
    .filter((kit) => kit.generation === motherboard.ramType && kit.generation === cpu.ramGeneration && kit.modules <= motherboard.ramSlots && kit.capacity <= motherboard.maxRam && kit.capacity >= 32)
    .sort((a, b) => a.price - b.price)[0];
  if (!ram) return null;

  const coolerChoices = catalogue.cooler
    .filter((item) => item.sockets.includes(cpu.socket) && item.tdpRating >= cpu.power_watts)
    .sort((a, b) => a.price - b.price);
  const fitting = coolerChoices.flatMap((cooler) => catalogue.case
    .filter((pcCase) => pcCase.formFactors.includes(motherboard.formFactor) && gpu.lengthMm <= pcCase.maxGpuLength)
    .filter((pcCase) => cooler.type === "Air"
      ? (cooler.heightMm ?? Number.MAX_SAFE_INTEGER) <= pcCase.maxCoolerHeight
      : Math.max(pcCase.frontRadiator, pcCase.topRadiator, pcCase.rearRadiator) >= (cooler.radiatorSize ?? Number.MAX_SAFE_INTEGER))
    .sort((a, b) => a.price - b.price)
    .map((pcCase) => ({ cooler, pcCase })));
  const fit = fitting[0];
  if (!fit) return null;

  const storage = catalogue.storage
    .filter((drive) => drive.capacity >= 1000 && (drive.slot === "M.2" ? motherboard.m2Slots > 0 : motherboard.sataPorts > 0))
    .sort((a, b) => a.price - b.price)[0];
  if (!storage) return null;

  const base: Build = {
    cpu,
    gpu,
    motherboard,
    ram,
    cooler: fit.cooler,
    case: fit.pcCase,
    storage: [storage],
    psu: null,
    fans: catalogue.fans.find((fan) => fan.quantity === 0) ?? null,
  };

  const systemWatts = cpu.power_watts + gpu.power_watts + motherboard.power_watts + ram.power_watts + fit.cooler.power_watts + storage.power_watts + 20;
  const psu = catalogue.psu
    .filter((supply) => supply.wattage >= Math.max(gpu.recommendedPsu, Math.ceil(systemWatts * 1.25)))
    .filter((supply) => !gpu.powerConnectors.includes("12V") || supply.hpwr)
    .sort((a, b) => a.price - b.price)[0];
  if (!psu) return null;

  const build: Build = { ...base, psu };
  if (runAllChecks(build).some((check) => check.status === "incompatible")) return null;
  return build;
}

function buildCandidates(input: ShortlistInput): Candidate[] {
  const selectedGames = games.filter((game) => input.gameIds.includes(game.id));
  if (selectedGames.length === 0) return [];

  const pairs: Candidate[] = [];
  for (const cpu of catalogue.cpu) {
    for (const gpu of catalogue.gpu) {
      const build = bestPartsForPair(cpu, gpu);
      if (!build) continue;
      const selectedFps = estimateFps(build, {
        resolution: input.resolution,
        quality: "High",
        rayTracing: input.performanceGoal === "visuals",
        upscaling: "Native",
      }).filter((row) => input.gameIds.includes(row.id));
      if (selectedFps.length === 0) continue;
      const avgFps = Math.round(selectedFps.reduce((sum, row) => sum + row.fps, 0) / selectedFps.length);
      const total = buildTotalPrice(build);
      const id = `candidate-${cpu.id}-${gpu.id}`;
      pairs.push({
        id,
        title: `${cpu.model} + ${gpu.model}`,
        total,
        avgFps,
        build,
        selection: {
          cpu: cpu.id,
          gpu: gpu.id,
          motherboard: build.motherboard?.id ?? null,
          ram: build.ram?.id ?? null,
          cooler: build.cooler?.id ?? null,
          storage: build.storage.map((drive) => drive.id),
          psu: build.psu?.id ?? null,
          case: build.case?.id ?? null,
          fans: build.fans?.id ?? null,
        },
      });
    }
  }

  const inBudget = pairs.filter((candidate) => candidate.total <= input.budget);
  const pool = inBudget.length > 0 ? inBudget : pairs;
  const goalWeight = input.performanceGoal === "competitive" ? 0.78 : input.performanceGoal === "creator" ? 0.6 : 0.66;
  return pool
    .sort((a, b) => {
      const aFpsFit = Math.min(a.avgFps, input.targetFps) / input.targetFps;
      const bFpsFit = Math.min(b.avgFps, input.targetFps) / input.targetFps;
      const aValue = Math.min(1, input.budget / Math.max(1, a.total));
      const bValue = Math.min(1, input.budget / Math.max(1, b.total));
      const aScore = aFpsFit * goalWeight + aValue * (1 - goalWeight);
      const bScore = bFpsFit * goalWeight + bValue * (1 - goalWeight);
      return bScore - aScore;
    })
    .slice(0, 12);
}

function responseText(response: Awaited<ReturnType<typeof generateResponse<"openai/gpt-6-astra">>>) {
  return response.output
    .filter((item) => item.type === "message")
    .flatMap((item) => item.content)
    .filter((part) => part.type === "output_text")
    .map((part) => part.text)
    .join("");
}

export async function createPcShortlist(input: ShortlistInput) {
  const candidates = buildCandidates(input);
  if (candidates.length === 0) {
    return { ok: false as const, error: "No compatible builds were found for those preferences." };
  }

  try {
    const response = await generateResponse({
      model: "openai/gpt-6-astra",
      reasoning: { effort: "low" },
      max_output_tokens: 2200,
      text: {
        format: {
          type: "json_schema",
          name: "pcforge_shortlist",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            properties: {
              recommendations: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    candidateId: { type: "string" },
                    label: { type: "string" },
                    summary: { type: "string" },
                    tradeoff: { type: "string" },
                    parts: {
                      type: "array",
                      items: {
                        type: "object",
                        additionalProperties: false,
                        properties: {
                          componentId: { type: "string" },
                          reason: { type: "string" },
                        },
                        required: ["componentId", "reason"],
                      },
                    },
                  },
                  required: ["candidateId", "label", "summary", "tradeoff", "parts"],
                },
              },
            },
            required: ["recommendations"],
          },
        },
      },
      input: [{
        role: "user",
        content: JSON.stringify({
          task: "Select up to three distinct compatible PC builds and explain every component in each. Only use the provided candidates and exact IDs. Prioritize the stated budget, games, resolution, target FPS, and goal. Do not invent benchmark claims.",
          preferences: {
            budget: input.budget,
            games: games.filter((game) => input.gameIds.includes(game.id)).map((game) => game.name),
            resolution: input.resolution,
            targetFps: input.targetFps,
            performanceGoal: input.performanceGoal,
          },
          underBudgetCandidatesAvailable: candidates.some((candidate) => candidate.total <= input.budget),
          candidates: candidates.map(formatCandidateForModel),
          requiredPerRecommendation: "Use a unique candidate ID, provide one reason for each listed component ID, and keep each reason concise.",
        }),
      }],
    });

    const parsedJson = JSON.parse(responseText(response)) as unknown;
    const parsed = outputSchema.safeParse(parsedJson);
    if (!parsed.success) {
      return { ok: false as const, error: "The recommendations could not be verified. Please try again." };
    }

    const used = new Set<string>();
    const recommendations = parsed.data.recommendations
      .filter((item) => !used.has(item.candidateId) && candidates.some((candidate) => candidate.id === item.candidateId))
      .slice(0, 3)
      .map((item) => {
        used.add(item.candidateId);
        const candidate = candidates.find((option) => option.id === item.candidateId);
        if (!candidate) return null;
        const validIds = new Set(formatCandidateForModel(candidate).components.map((part) => part.id));
        const parts = item.parts
          .filter((part) => validIds.has(part.componentId))
          .map((part) => ({ componentId: part.componentId, reason: part.reason.slice(0, 220) }));
        return {
          candidateId: candidate.id,
          label: item.label.slice(0, 80),
          summary: item.summary.slice(0, 360),
          tradeoff: item.tradeoff.slice(0, 240),
          parts,
          total: candidate.total,
          avgFps: candidate.avgFps,
          selection: candidate.selection,
          components: formatCandidateForModel(candidate).components,
          underBudget: candidate.total <= input.budget,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    if (recommendations.length === 0) {
      return { ok: false as const, error: "The recommendations could not be verified. Please try again." };
    }
    return { ok: true as const, recommendations, underBudgetCandidatesAvailable: candidates.some((candidate) => candidate.total <= input.budget) };
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("PCForge AI shortlist request failed", { code: error.code, httpStatus: error.httpStatus, ids: error.ids });
      if (error.code === "payment_required") {
        return { ok: false as const, error: "AI recommendations are temporarily unavailable. Please try again later." };
      }
      return { ok: false as const, error: "AI recommendations could not be generated right now. Please try again." };
    }
    console.error("PCForge AI shortlist response could not be processed.");
    return { ok: false as const, error: "The recommendations could not be verified. Please try again." };
  }
}