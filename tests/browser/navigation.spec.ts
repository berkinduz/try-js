import { once } from "node:events";
import { createServer } from "node:http";
import { expect } from "@playwright/test";
import { blockExternalRequests, copyShareText, editor, output, test } from "./browser-fixtures";

test("Copy link in the Share menu opens its code in a fresh browser context", async ({ page, browser }) => {
  await page.goto("/");
  const source = 'console.log("shared code smoke")';
  await editor(page).fill(source);
  const link = await copyShareText(page);
  await expect(page.getByText("Link copied", { exact: true })).toBeVisible();
  const share = page.getByRole("button", { name: "Share", exact: true });
  await expect(share).toHaveAttribute("aria-expanded", "false");
  await expect(share).toBeFocused();

  const recipient = await browser.newContext();
  try {
    await blockExternalRequests(recipient);
    const sharedPage = await recipient.newPage();
    await sharedPage.goto(link);
    await expect(editor(sharedPage)).toHaveText(source);
    await expect(output(sharedPage)).toContainText("shared code smoke");
  } finally {
    await recipient.close();
  }
});

test("copied iframe markup runs the playground inside a cross-origin page", async ({ page }) => {
  await page.goto("/");
  await editor(page).fill('console.log("embedded code smoke")');
  const markup = await copyShareText(page, "Copy embed code");

  // A real HTTP response gives the host and the iframe the same loopback network address space.
  const host = createServer((_request, response) => {
    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    response.end(`<!doctype html><title>External host fixture</title>${markup}`);
  }).listen(0, "127.0.0.1");
  await once(host, "listening");
  try {
    const address = host.address();
    if (!address || typeof address === "string") throw new Error("External host has no TCP address.");
    await page.goto(`http://${address.address}:${address.port}`);

    const iframe = page.getByTitle("TryJS code playground");
    await expect(iframe).toHaveAttribute("src", /\/embed#/);
    const editLink = page.getByRole("link", { name: "Edit this example on TryJS", exact: true });
    await expect(editLink).toHaveAttribute("href", /^https:\/\/tryjs\.app\/#v=2&code=/);
    await expect(editLink).toBeVisible();
    const embedded = iframe.contentFrame();
    await expect(embedded.locator(".console-list")).toContainText("embedded code smoke");
    await expect(embedded.getByRole("link", { name: /open in tryjs/i })).toBeVisible();
  } finally {
    await new Promise<void>((resolve) => {
      host.close(() => resolve());
      host.closeAllConnections();
    });
  }
});

test("an unknown route serves the built 404 page with a 404 status", async ({ page }) => {
  const response = await page.goto("/unknown-browser-smoke-route");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await page.getByRole("banner").getByRole("link", { name: "Open playground", exact: true }).click();
  await expect(page.getByRole("link", { name: "JavaScript", exact: true })).toBeVisible();
});
