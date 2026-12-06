import { customAlphabet } from "nanoid";

// Lowercase alphanumeric, URL-safe, sortable-ish ids (not cryptographically sequential).
const alphabet = "0123456789abcdefghijklmnopqrstuvwxyz";
const nano = customAlphabet(alphabet, 20);

export function newId(prefix: string): string {
  return `${prefix}_${nano()}`.slice(0, 26);
}
