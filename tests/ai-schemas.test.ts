import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { ask } from "@/lib/ai";
import {
  productAnswerSchema,
  relevantAnswerSchema,
  strategyAnswerSchema,
  voiceAnswerSchema,
} from "@/lib/schemas/agents";

if (existsSync(".env")) process.loadEnvFile(".env");

const schemas = { productAnswerSchema, relevantAnswerSchema, voiceAnswerSchema, strategyAnswerSchema };
const ALLOWED_KEYWORDS = new Set(["$schema", "type", "properties", "required", "additionalProperties", "items", "description"]);

type Node = { [keyword: string]: unknown };

function checkStrict(node: Node): void {
  expect(Object.keys(node).filter((keyword) => !ALLOWED_KEYWORDS.has(keyword))).toEqual([]);
  if (node.type === "object") {
    const properties = node.properties as Record<string, Node>;
    expect(node.additionalProperties).toBe(false);
    expect(node.required).toEqual(Object.keys(properties));
    Object.values(properties).forEach(checkStrict);
  }
  if (node.type === "array") checkStrict(node.items as Node);
}

describe("schemas sent to Groq", () => {
  it.each(Object.entries(schemas))("%s fits strict structured output", (_, schema) => {
    checkStrict(z.toJSONSchema(schema) as Node);
  });
});

describe.skipIf(process.env.LIVE_TESTS !== "true")("Groq, live", () => {
  it.each(["fast", "smart"] as const)(
    "the %s model fills every schema",
    async (model) => {
      for (const schema of Object.values(schemas)) {
        const answer = await ask<unknown>({
          name: "test",
          model,
          schema,
          task: "Fill in every field about selling ice rollers.",
          data: "[0] Ice Roller, $12, Amazon. Review: it leaked after a week, but it feels great.",
        });
        expect(schema.safeParse(answer).success).toBe(true);
      }
    },
    120_000,
  );
});
