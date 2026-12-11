// Drives the calculator like a person would, for a sample of the golden tests.
// The browser runs in New York time, to prove the page works in London time
// whatever the device's own time zone.
import { expect, test, type Page } from "@playwright/test";
import { londonClock, londonDate } from "@openhousing/clocks";
import { loadGoldenTests, loadRulePacks, type GoldenCase } from "../../scripts/lib/packs.js";
import { situationForCase } from "../lib/situation-for-case.js";

const { data } = loadRulePacks();
const cases = loadGoldenTests(data).files.flatMap((f) => f.doc.cases);
// Every fourth case that starts on a whole minute (the page takes minutes), and every case whose situation asks for a landlord.
const sample = cases.filter((c, i) => new Date(c.trigger).getSeconds() === 0 && (i % 4 === 0 || c.landlord));

async function fill(page: Page, c: GoldenCase) {
  const { situation, hazard, landlord } = situationForCase(c);
  const trigger = new Date(c.trigger);
  await page.getByLabel("What happened?").selectOption(situation.id);
  if (hazard) await page.getByLabel("What type of hazard is it?").selectOption(hazard);
  if (landlord) await page.locator(`input[name="landlord"][value="${landlord}"]`).check();
  await page.getByLabel("Date", { exact: true }).fill(londonDate(trigger));
  await page.getByLabel("Time", { exact: true }).fill(londonClock(trigger));
  await page.getByRole("button", { name: "Show the deadline" }).click();
}

for (const c of sample) {
  test(`golden: ${c.name}`, async ({ page }) => {
    await page.goto("./");
    await fill(page, c);
    const { also } = situationForCase(c);
    if (c.expect_not_covered) {
      if (also) return;
      await expect(page.locator("#result-h")).toHaveAttribute("data-reason", c.expect_not_covered);
      return;
    }
    const due = page.locator(`.due[data-rule="${c.rule}"]`);
    await expect(due).toHaveAttribute("data-due", new Date(c.expect_due!).toISOString());
    await expect(due).toHaveAttribute("data-version", String(c.expect_version));
  });
}

test("a share link recreates the calculation", async ({ page }) => {
  await page.goto("./?situation=damp-and-mould&reported=2026-12-24T16:55");
  await expect(page.locator(".deadline .due strong")).toHaveText("Tuesday 12 January 2027 at 11:59pm");
  await expect(page.locator("#share-link")).toHaveValue(/situation=damp-and-mould&reported=2026-12-24T16%3A55$/);
});

test("the answer is announced and says it isn't legal advice", async ({ page }) => {
  await page.goto("./?situation=stage-1-complaint&reported=2026-12-01T10:00");
  await expect(page.locator("#announce")).toHaveAttribute("aria-live", "polite");
  await expect(page.locator("#announce")).toContainText("Due by Tuesday 8 December 2026 at 11:59pm");
  await expect(page.locator("#result")).toContainText("This isn’t legal advice.");
  await expect(page.locator("#result")).toContainText("This rule hasn’t yet been checked by a lawyer.");
  await page.getByLabel("What happened?").selectOption("stage-1-acknowledged");
  await expect(page.locator("#announce")).toContainText("Respond to stage 1 complaint");
});

test("works with a keyboard alone", async ({ page }) => {
  const show = page.getByRole("button", { name: "Show the deadline" });
  // Tabs forward until the button has focus. Browsers give the date and time boxes
  // a Tab stop for each part (day, month, year…), so the number of stops varies.
  const tabToShow = async () => {
    const seen = new Set<string>();
    for (let i = 0; i < 15 && !(await show.evaluate((b) => b === document.activeElement)); i++) {
      await page.keyboard.press("Tab");
      seen.add(await page.evaluate(() => document.activeElement?.id || document.activeElement?.textContent || ""));
    }
    await expect(show).toBeFocused();
    return seen;
  };

  await page.goto("./");
  await page.keyboard.press("Tab"); // skip link
  await page.keyboard.press("Tab"); // Open Housing
  for (let i = 0; i < 4; i++) await page.keyboard.press("Tab"); // site links
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("What happened?")).toBeFocused();

  // Pressing the button with nothing chosen says what's missing, and moves focus back to it.
  expect([...(await tabToShow())]).toEqual(expect.arrayContaining(["date", "time", "now"]));
  await page.keyboard.press("Enter");
  await expect(page.locator("#situation-error")).toHaveText("Choose what happened.");
  await expect(page.getByLabel("What happened?")).toBeFocused();

  // Choosing from a list works differently in each browser and system (arrow keys,
  // type-ahead or a pop-up), so the test sets the choice directly, keeping focus there.
  await page.getByLabel("What happened?").selectOption("stage-1-complaint");
  await expect(page.getByLabel("What happened?")).toBeFocused();
  await tabToShow();
  await page.keyboard.press("Enter");
  await expect(page.locator("#result-h")).toBeFocused();
  await expect(page.locator("#result-h")).toHaveText("The deadline");
});

test("asks for the type of hazard and landlord only when they matter", async ({ page }) => {
  await page.goto("./");
  await page.getByLabel("What happened?").selectOption("stage-1-complaint");
  await expect(page.locator("#hazard-field")).toBeHidden();
  await expect(page.locator("#landlord-field")).toBeHidden();
  await page.getByLabel("What happened?").selectOption("significant-hazard");
  await expect(page.locator("#hazard-field")).toBeVisible();
  await page.getByRole("button", { name: "Show the deadline" }).click();
  await expect(page.locator("#hazard-error")).toHaveText("Choose the type of hazard.");
  await expect(page.getByLabel("What type of hazard is it?")).toBeFocused();
  await page.getByLabel("What happened?").selectOption("stairs-information-request");
  await expect(page.locator("#landlord-field")).toBeVisible();
});

test("sends nothing anywhere: no requests after the page loads", async ({ page }) => {
  const requests: string[] = [];
  await page.goto("./");
  page.on("request", (r) => requests.push(r.url()));
  await page.getByLabel("What happened?").selectOption("stage-1-complaint");
  await page.getByRole("button", { name: "Show the deadline" }).click();
  await expect(page.locator("#result-h")).toBeVisible();
  expect(requests).toEqual([]);
});
