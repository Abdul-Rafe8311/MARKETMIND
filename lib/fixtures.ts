import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { z } from "zod";

// Never on the live site, where made-up results would look real.
export const isMockMode = process.env.MOCK_MODE === "true" && process.env.VERCEL_ENV !== "production";
const isRecording = process.env.RECORD_FIXTURES === "true";

const FOLDER = path.join(process.cwd(), "fixtures");

type Fixture<T> = { name: string; schema: z.ZodType<T>; live: () => Promise<T> };

/**
 * In mock mode, answers from a saved file so nothing is spent.
 * Otherwise calls the real service, saving the answer if fixtures are being recorded.
 */
export async function withFixture<T>({ name, schema, live }: Fixture<T>): Promise<T> {
  const file = path.join(FOLDER, `${name}.json`);
  if (isMockMode) {
    await pause();
    return schema.parse(JSON.parse(await readFile(file, "utf8")));
  }
  const answer = await live();
  if (isRecording) {
    await mkdir(FOLDER, { recursive: true });
    await writeFile(file, `${JSON.stringify(answer, null, 2)}\n`);
  }
  return answer;
}

/** Keeps the live progress visible, as it would be with real services. */
function pause(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 500 + Math.random() * 2500));
}
