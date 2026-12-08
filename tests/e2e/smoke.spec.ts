import path from "node:path";
import { expect, test } from "@playwright/test";

test("PrepPulse core user flow smoke test", async ({ page }) => {
  const unique = Date.now();
  const email = `smoke.${unique}@example.com`;
  const password = `Sm0ke!Pass#${unique}`;

  // 1. Protected route redirects to /login when logged out
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);

  // 2. Sign up
  await page.goto("/signup");
  await page.getByLabel("Full name").fill("Smoke Tester");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });

  // 3. Add an experience
  await page.goto("/experiences");
  await page.getByRole("button", { name: "Add experience" }).click();
  await page.getByLabel("Title").fill("Smoke Test Project");
  await page.getByLabel("Short description").fill("End-to-end automated smoke test project.");
  await page
    .getByLabel(/My contribution/i)
    .fill("I wrote the Playwright smoke test and verified the experience form.");
  await page.getByRole("button", { name: "Add experience" }).last().click();
  await expect(page.getByText("Smoke Test Project")).toBeVisible();

  // 4. Upload sample resume
  await page.goto("/resume");
  const samplePdf = path.join(process.cwd(), "sample", "sample-resume.pdf");
  await page.locator('input[type="file"]').setInputFiles(samplePdf);
  await expect(page.getByText("Review Extracted Claims")).toBeVisible({ timeout: 20_000 });
  await page.getByRole("button", { name: "Confirm & Save" }).click();
  await expect(page.getByText(/Resume claims confirmed/i)).toBeVisible();

  // 5. Take a 5-question quiz
  await page.goto("/check");
  await page.getByRole("button", { name: "5 questions" }).click();
  await page.getByRole("button", { name: "Start quiz" }).click();
  await expect(page).toHaveURL(/\/check\/.+/, { timeout: 15_000 });

  for (let i = 0; i < 5; i++) {
    await page.keyboard.press("1");
    await page.keyboard.press("Enter");
  }
  await page.getByRole("button", { name: "Submit quiz" }).click();
  await expect(page).toHaveURL(/\/check\/.+\/result/, { timeout: 15_000 });

  // 6. View Gap Analysis
  await page.goto("/gaps");
  await expect(page.getByRole("heading", { name: "Gap Analysis" })).toBeVisible();

  // 7. Clean up test account via Settings
  await page.goto("/settings");
  await page.getByRole("button", { name: "Delete my account and data" }).click();
  await page.getByRole("button", { name: "Yes, delete everything" }).click();
  await expect(page).toHaveURL(/\/$/);
});
