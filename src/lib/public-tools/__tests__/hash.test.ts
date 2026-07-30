import { webcrypto } from "node:crypto";
import {
  generateHash,
  prepareHashText,
  verifyHashDigest,
} from "../hash";

describe("hash utilities", () => {
  beforeAll(() => {
    Object.defineProperty(globalThis, "crypto", {
      configurable: true,
      value: webcrypto,
    });
  });

  it("matches published SHA digest vectors", async () => {
    await expect(generateHash("abc", "SHA-256")).resolves.toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
    await expect(generateHash("", "SHA-1")).resolves.toBe(
      "da39a3ee5e6b4b0d3255bfef95601890afd80709",
    );
  });

  it("normalizes line endings deliberately", () => {
    expect(prepareHashText("one\r\ntwo\rthree\n", "preserve")).toBe(
      "one\r\ntwo\rthree\n",
    );
    expect(prepareHashText("one\r\ntwo\rthree\n", "lf")).toBe(
      "one\ntwo\nthree\n",
    );
    expect(prepareHashText("one\r\ntwo\rthree\n", "crlf")).toBe(
      "one\r\ntwo\r\nthree\r\n",
    );
  });

  it("compares labelled, compact, and malformed checksums", () => {
    const digest =
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
    expect(verifyHashDigest(digest, `SHA-256: ${digest}`, "hex")).toBe("match");
    expect(verifyHashDigest(digest, "not-a-checksum", "hex")).toBe("invalid");
    expect(verifyHashDigest("YWJjZA==", "YWJjZA", "base64")).toBe("match");
  });
});
