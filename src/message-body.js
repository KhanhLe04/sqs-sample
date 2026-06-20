import { randomUUID } from "node:crypto";

export function buildMessageBody(input) {
  const parsed = tryParseJson(input);

  if (parsed !== undefined && typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
    return {
      id: randomUUID(),
      createdAt: new Date().toISOString(),
      ...parsed
    };
  }

  return {
    id: randomUUID(),
    text: input,
    createdAt: new Date().toISOString()
  };
}

export function tryParseJson(value) {
  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
}
