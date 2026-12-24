import "server-only";
import { z } from "zod";

/**
 * Lecture validée d'un formulaire. Les champs vides deviennent `undefined`,
 * pour que les champs facultatifs se valident simplement avec `.optional()`.
 */
export function parseForm<T extends z.ZodRawShape>(formData: FormData, shape: T) {
  const raw: Record<string, unknown> = {};
  for (const key of Object.keys(shape)) {
    const value = formData.get(key);
    raw[key] = typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
  }
  const result = z.object(shape).safeParse(raw);
  if (!result.success) {
    const fields = result.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Formulaire invalide (${fields}).`);
  }
  return result.data;
}

export const text = (max = 200) => z.string().min(1).max(max);
export const optionalText = (max = 2000) => z.string().max(max).optional();
export const id = () => z.string().min(1).max(64);
export const optionalUrl = () => z.url().max(500).optional();
