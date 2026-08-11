import { expect, test } from "@playwright/test";
import { createExternalRequestGuard } from "../src/lib/network-guard";

const SHA256_ABC =
  "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";

test("text hashing and checksum comparison stay local", async ({
  page,
  baseURL,
}) => {
  if (!baseURL) throw new Error("Playwright baseURL is required.");
  const networkGuard = createExternalRequestGuard(baseURL);
  page.on("request", (request) => networkGuard.inspect(request.url()));

  await page.goto("/");
  await page.getByRole("textbox", { name: "Text" }).fill("abc");
  const output = page.getByRole("textbox", { name: "SHA-256 hash (hex)" });
  await expect(output).toHaveValue(SHA256_ABC);

  await page
    .getByRole("textbox", { name: "Verify checksum" })
    .fill(SHA256_ABC);
  await expect(page.getByRole("status")).toHaveText("Match");

  await page
    .getByRole("checkbox", { name: "Uppercase HEX" })
    .check();
  await expect(output).toHaveValue(SHA256_ABC.toUpperCase());

  networkGuard.assertNoExternalRequests();
});
