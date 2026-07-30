export type HashAlgorithm = "SHA-1" | "SHA-256" | "SHA-384" | "SHA-512";
export type HashEncoding = "hex" | "base64";
export type HashLineEndings = "preserve" | "lf" | "crlf";
export type HashVerification = "empty" | "invalid" | "match" | "mismatch";

function encodeDigest(digest: ArrayBuffer, encoding: HashEncoding): string {
  const bytes = new Uint8Array(digest);
  if (encoding === "base64") {
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
  }
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function generateHash(
  text: string,
  algorithm: HashAlgorithm,
  encoding: HashEncoding = "hex",
): Promise<string> {
  const digest = await crypto.subtle.digest(
    algorithm,
    new TextEncoder().encode(text),
  );
  return encodeDigest(digest, encoding);
}

export async function generateFileHash(
  file: File,
  algorithm: HashAlgorithm,
  encoding: HashEncoding = "hex",
): Promise<string> {
  const digest = await crypto.subtle.digest(algorithm, await file.arrayBuffer());
  return encodeDigest(digest, encoding);
}

export function prepareHashText(
  text: string,
  lineEndings: HashLineEndings = "preserve",
): string {
  if (lineEndings === "preserve") return text;
  const normalized = text.replace(/\r\n?|\n/gu, "\n");
  return lineEndings === "crlf"
    ? normalized.replace(/\n/gu, "\r\n")
    : normalized;
}

function normalizeBase64Digest(value: string): string | null {
  const compact = value
    .replace(/\s+/gu, "")
    .replace(/-/gu, "+")
    .replace(/_/gu, "/");
  if (!compact || !/^[A-Za-z0-9+/]*={0,2}$/u.test(compact)) return null;
  const withoutPadding = compact.replace(/=+$/u, "");
  return `${withoutPadding}${"=".repeat((4 - (withoutPadding.length % 4)) % 4)}`;
}

export function verifyHashDigest(
  actual: string,
  expected: string,
  encoding: HashEncoding,
): HashVerification {
  if (!expected.trim()) return "empty";
  if (!actual) return "invalid";
  if (encoding === "hex") {
    const normalized = expected
      .trim()
      .replace(/^sha-?(?:1|256|384|512)\s*:\s*/iu, "")
      .replace(/\s+/gu, "")
      .toLowerCase();
    if (
      !/^[0-9a-f]+$/u.test(normalized) ||
      normalized.length !== actual.length
    ) {
      return "invalid";
    }
    return normalized === actual.toLowerCase() ? "match" : "mismatch";
  }
  const normalized = normalizeBase64Digest(expected);
  const normalizedActual = normalizeBase64Digest(actual);
  if (
    !normalized ||
    !normalizedActual ||
    normalized.length !== normalizedActual.length
  ) {
    return "invalid";
  }
  return normalized === normalizedActual ? "match" : "mismatch";
}
