import { type Page, expect, test } from "@playwright/test";

/** How many levels the game has. Change it when a level is added. */
const LEVEL_COUNT = 11;

// Plot geometry, in the plot's own units (see src/CurveEditor.tsx).
const ZERO_Y = 130;
const UNIT = 40;
const X_LEFT = 30;
const X_STEP = 50;
const HANDLE_DX = 30;

/** Where a point of the plot is on the screen, in pixels. */
async function plotPoint(page: Page, sx: number, sy: number) {
  const box = (await page.locator("svg.plot").first().boundingBox())!;
  const scale = box.width / 360;
  return { x: box.x + sx * scale, y: box.y + sy * scale, scale };
}

const knotX = (i: number) => X_LEFT + i * X_STEP;
const knotY = (y: number) => ZERO_Y - y * UNIT;

/** Distance of the plot from the top of the page (not of the window). */
const plotTop = (page: Page) =>
  page.evaluate(() => {
    const r = document.querySelector("svg.plot")!.getBoundingClientRect();
    return Math.round((r.top + window.scrollY) * 10) / 10;
  });
const scrollY = (page: Page) => page.evaluate(() => window.scrollY);

/**
 * Press on one spot of the plot, drag to another with the real mouse, and
 * check on the way that nothing above the plot moves and the page stays put.
 * Releases the mouse at the end.
 */
async function drag(page: Page, from: [number, number], to: [number, number]) {
  // Measure after the maths fonts load: they change the claim's height once.
  await page.evaluate(() => document.fonts.ready);
  const top = await plotTop(page);
  const scrolled = await scrollY(page);
  const a = await plotPoint(page, ...from);
  const b = await plotPoint(page, ...to);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 10 });
  // The pointer is still down here.
  expect(await plotTop(page)).toBe(top);
  expect(await scrollY(page), "the page scrolled while the pointer was down").toBe(scrolled);
  await page.mouse.up();
  expect(await plotTop(page)).toBe(top);
}

const dragKnot = (page: Page, i: number, y0: number, y1: number) =>
  drag(page, [knotX(i), knotY(y0)], [knotX(i), knotY(y1)]);

async function expectBroken(page: Page) {
  await expect(page.locator(".badge")).not.toHaveClass(/hidden/);
  // The claim stays in one element when it is not broken, and has shards when it is.
  await expect(page.locator(".claim.broken")).toHaveCount(1);
}

/** Pick options until the repaired theorem shows. Wrong picks are allowed. */
async function repair(page: Page) {
  await expect(page.getByRole("region", { name: "Repair the theorem" })).toBeVisible();
  const done = page.getByRole("region", { name: "Repaired theorem" });
  const options = page.locator(".option");
  for (let k = 0; k < 3 && !(await done.isVisible()); k++) {
    await options.nth(k).click();
  }
  await expect(done).toBeVisible();
  await expect(done.locator(".reason")).not.toBeEmpty();
}

/** What a player does on each level to break its claim. */
const breakLevel: Record<number, (page: Page) => Promise<void>> = {
  1: (page) => dragKnot(page, 6, 0, 3),
  2: (page) => dragKnot(page, 2, 1, -1),
  3: async (page) => {
    await page.getByRole("button", { name: "Corner" }).click();
    // Pull the left slope handle of the point at c down: left slope becomes 1.
    await drag(page, [knotX(3) - HANDLE_DX, knotY(0.0)], [knotX(3) - HANDLE_DX, knotY(0.0) + 24]);
  },
  4: (page) => dragKnot(page, 3, 2, -2),
  5: async (page) => {
    await page.getByRole("button", { name: "Corner" }).click();
    const y = knotY(3);
    await drag(page, [knotX(3) - HANDLE_DX, y], [knotX(3) - HANDLE_DX, y + 24]); // left slope 1
    await drag(page, [knotX(3) + HANDLE_DX, y], [knotX(3) + HANDLE_DX, y + 24]); // right slope -1
  },
  6: async (page) => {
    await page.getByRole("button", { name: "Lower A row 2, column 2" }).click();
    await page.getByRole("button", { name: "Lower B row 1, column 1" }).click();
  },
  7: async (page) => {
    const lower = (name: string) => page.getByRole("button", { name });
    await lower("Lower B row 1, column 1").click();
    await lower("Lower B row 1, column 1").click();
    await lower("Lower B row 2, column 2").click();
    await lower("Lower B row 2, column 2").click();
  },
  8: async (page) => {
    await page.getByLabel("p, the power of n").fill("1");
  },
  11: async (page) => {
    await page.getByLabel("p, the power of n").fill("0.5");
    await page.getByLabel("Alternating signs").check();
  },
  10: async (page) => {
    await page.getByLabel("p, the power of n").fill("1");
    await page.getByLabel("Alternating signs").check();
  },
  9: async (page) => {
    const press = (name: string) => page.getByRole("button", { name }).click();
    await press("Lower A row 1, column 1");
    await press("Raise A row 1, column 2");
    await press("Lower A row 2, column 2");
  },
};

test("breaks and repairs every level, one after the other", async ({ page }) => {
  await page.goto("/#1");
  for (let id = 1; id <= LEVEL_COUNT; id++) {
    await expect(page.locator(".badge")).toHaveClass(/hidden/);
    await expect(page.locator(".claim")).toHaveCount(1);
    await breakLevel[id](page);
    await expectBroken(page);
    await repair(page);
    if (id < LEVEL_COUNT) {
      await page.getByRole("button", { name: "Next level" }).click();
      // Focus follows the new screen.
      await expect(page.locator("main")).toBeFocused();
    }
  }
  await page.getByRole("button", { name: "Levels" }).click();
  await expect(page.locator("main")).toBeFocused();
  await expect(page.locator(".tag.done")).toHaveCount(LEVEL_COUNT);

  // Progress is saved, and the address (#levels) brings the list back after a reload.
  await page.reload();
  await expect(page.locator(".tag.done")).toHaveCount(LEVEL_COUNT);
});

test("a wrong repair option is crossed out and the right one still works", async ({ page }) => {
  await page.goto("/#2");
  await dragKnot(page, 2, 1, -1);
  await expectBroken(page);
  const options = page.locator(".option");
  await expect(options).toHaveCount(3);
  const right = options.filter({ hasText: "changes sign" });
  const wrong = options.filter({ hasNotText: "changes sign" }).first();
  await wrong.click();
  await expect(wrong).toHaveAttribute("aria-disabled", "true");
  await expect(page.locator(".why")).toContainText("Why not");
  await expect(page.getByRole("status")).toContainText("Try another");
  await right.click();
  await expect(page.getByRole("region", { name: "Repaired theorem" })).toBeFocused();
});

test.describe("score", () => {
  const breakLevel2 = async (page: Page) => {
    await page.goto("/#2");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await dragKnot(page, 2, 1, -1);
    await expectBroken(page);
  };
  const right = (page: Page) => page.locator(".option").filter({ hasText: "changes sign" });
  const wrong = (page: Page) => page.locator(".option").filter({ hasNotText: "changes sign" }).first();

  test("a clean repair gives +100 points and 3 stars, and the list shows them", async ({ page }) => {
    await breakLevel2(page);
    await right(page).click();
    await expect(page.locator(".score-line")).toContainText("+100 points");
    await expect(page.getByRole("img", { name: "3 of 3 stars" })).toBeVisible();
    await page.getByRole("button", { name: "Levels" }).click();
    await expect(page.locator(".total")).toHaveText("Score: 100 / 1100");
    await expect(page.locator(".levels .card").nth(1).getByRole("img", { name: "3 of 3 stars" })).toBeVisible();
  });

  test("one wrong pick gives +75 points and 2 stars, and a better try later keeps the best", async ({ page }) => {
    await breakLevel2(page);
    await wrong(page).click();
    await right(page).click();
    await expect(page.locator(".score-line")).toContainText("+75 points");
    await expect(page.getByRole("img", { name: "2 of 3 stars" })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("breakpoint.scores"))).toBe('{"2":75}');

    // Play again with no wrong pick: the best score goes up to 100.
    await page.getByRole("button", { name: "Reset" }).click();
    await dragKnot(page, 2, 1, -1);
    await right(page).click();
    await expect(page.locator(".score-line")).toContainText("+100 points");
    await page.getByRole("button", { name: "Levels" }).click();
    await expect(page.locator(".total")).toHaveText("Score: 100 / 1100");
  });

  test("a worse try later does not lower the best score", async ({ page }) => {
    await page.goto("/#levels");
    await page.evaluate(() => {
      localStorage.setItem("breakpoint.progress", "[2]");
      localStorage.setItem("breakpoint.scores", '{"2":100}');
    });
    // A new page load, so the game reads the saved score.
    await page.goto("/#2");
    await page.reload();
    await dragKnot(page, 2, 1, -1);
    await wrong(page).click();
    await right(page).click();
    await expect(page.locator(".score-line")).toContainText("+75 points");
    await page.getByRole("button", { name: "Levels" }).click();
    await expect(page.locator(".total")).toHaveText("Score: 100 / 1100");
  });
});

test("the start of every level does not break its claim", async ({ page }) => {
  for (let id = 1; id <= LEVEL_COUNT; id++) {
    await page.goto(`/?level=${id}#${id}`);
    await expect(page.locator(".badge")).toHaveClass(/hidden/);
    await expect(page.locator(".repair")).toHaveCount(0);
  }
});

test("the Back and Forward buttons follow the level list and the levels", async ({ page }) => {
  await page.goto("/#2");
  await page.getByRole("button", { name: "Levels" }).click();
  await expect(page).toHaveURL(/#levels$/);
  await page.locator(".levels .card").nth(4).click(); // level 5
  await expect(page).toHaveURL(/#5$/);
  await expect(page.locator(".claim")).toContainText("continuous");

  await page.goBack();
  await expect(page).toHaveURL(/#levels$/);
  await expect(page.locator(".levels")).toBeVisible();
  await expect(page.locator("main")).toBeFocused();

  await page.goBack();
  await expect(page).toHaveURL(/#2$/);
  await expect(page.locator(".claim")).toContainText("local max");

  await page.goForward();
  await expect(page.locator(".levels")).toBeVisible();
});

test("Reset progress asks first, and Keep my progress changes nothing", async ({ page }) => {
  await page.goto("/#levels");
  await page.evaluate(() => {
    localStorage.setItem("breakpoint.progress", "[1,2]");
    localStorage.setItem("breakpoint.scores", JSON.stringify({ 1: 100, 2: 75 }));
  });
  await page.reload();
  await expect(page.locator(".tag.done")).toHaveCount(2);

  await page.getByRole("button", { name: "Reset progress" }).click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await page.getByRole("button", { name: "Keep my progress" }).click();
  await expect(page.locator(".tag.done")).toHaveCount(2);

  await page.getByRole("button", { name: "Reset progress" }).click();
  await page.getByRole("button", { name: "Yes, reset" }).click();
  await expect(page.locator(".tag.done")).toHaveCount(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("breakpoint.scores") ?? "null"))).toEqual({});
  await expect(page.getByRole("button", { name: "Reset progress" })).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".tag.done")).toHaveCount(0);
});

test("every claim on the level list takes one line at 360 px", async ({ page }) => {
  await page.goto("/#levels");
  const heights = await page.locator(".levels .claim-line").evaluateAll((els) =>
    els.map((el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight))),
  );
  expect(heights).toHaveLength(LEVEL_COUNT);
  expect(heights.every((h) => h === 1)).toBe(true);
});

test("a slope handle does not steal a press that is nearer to the dot beside it", async ({ page }) => {
  await page.goto("/#3");
  const dot = page.getByRole("slider", { name: "Point at x = -1" });
  await expect(dot).toHaveAttribute("aria-valuenow", "0.25");
  await expect(page.getByRole("slider", { name: "Left slope at x = 0" })).toHaveAttribute("aria-valuenow", "0");

  // The left handle of c sits at plot (150, 130); the dot at x = -1 is at (130, 120).
  // Press on the right edge of that dot (139, 120): inside the handle's circle,
  // but nearer to the dot's centre. Drag it up by 20 plot units.
  await drag(page, [139, 120], [139, 100]);
  await expect(dot).toHaveAttribute("aria-valuenow", "0.75");
  // The dot was grabbed, so it is the selected point now, and no slope moved.
  await expect(page.getByText("Point at x = -1")).toBeVisible();
  await expect(page.getByRole("slider", { name: "Left slope at x = -1" })).toHaveAttribute("aria-valuenow", "0");
  await expect(page.getByRole("slider", { name: "Right slope at x = -1" })).toHaveAttribute("aria-valuenow", "0");
});

test("pressing a slope handle's own centre still moves the slope", async ({ page }) => {
  await page.goto("/#3");
  await page.getByRole("button", { name: "Corner" }).click();
  await drag(page, [150, 130], [150, 155]); // down 25 plot units = left slope 1
  await expect(page.getByRole("slider", { name: "Left slope at x = 0" })).toHaveAttribute("aria-valuenow", "1");
  await expect(page.getByRole("slider", { name: "Point at x = -1" })).toHaveAttribute("aria-valuenow", "0.25");
});

test("levels 4 and 5 do not show c; the others do", async ({ page }) => {
  for (const [id, shown] of [[1, 1], [2, 1], [3, 1], [4, 0], [5, 0]] as const) {
    await page.goto(`/?m=${id}#${id}`);
    await expect(page.locator(".cline"), `level ${id}`).toHaveCount(shown);
    await expect(page.locator(".knot.at-c"), `level ${id}`).toHaveCount(shown);
  }
});

test.describe("Break my claim", () => {
  const open = async (page: Page, example: RegExp) => {
    await page.goto("/#levels");
    await page.getByRole("button", { name: /Break my claim/ }).click();
    await expect(page).toHaveURL(/#claim$/);
    await page.getByRole("button", { name: example }).click();
    await expect(page.locator(".claim")).toContainText("We read your claim as:");
    await expect(page.locator(".badge")).toHaveClass(/hidden/);
  };

  test("a series example: move the slider and the claim breaks, with no repair step", async ({ page }) => {
    await open(page, /Terms to 0 give absolute sums/);
    await expect(page.locator(".lights li").first()).toContainText("Assume");
    await expect(page.locator(".lights li").last()).toContainText("Then");
    await page.getByLabel("p, the power of n").fill("0.5");
    await expectBroken(page);
    await expect(page.locator(".repair")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Next level" })).toHaveCount(0);
  });

  test("a matrix example: two button presses break it", async ({ page }) => {
    await open(page, /Invertible matrices commute/);
    await page.getByRole("button", { name: "Raise A row 1, column 2" }).click();
    await page.getByRole("button", { name: "Raise B row 2, column 2" }).click();
    await expectBroken(page);
  });

  test("a curve example: a corner on top of c breaks it, from the keyboard", async ({ page }) => {
    await open(page, /A local max has a flat slope/);
    await page.getByRole("button", { name: "Corner" }).click();
    const left = page.getByRole("slider", { name: "Left slope at x = 0" });
    await left.focus();
    for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowUp");
    const right = page.getByRole("slider", { name: "Right slope at x = 0" });
    await right.focus();
    for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowDown");
    await expectBroken(page);
  });

  const typeClaim = async (page: Page, status: number, body: string, type = "application/json") => {
    const sent: string[] = [];
    await page.route("**/api/claim", async (route) => {
      sent.push(route.request().postData() ?? "");
      await route.fulfill({ status, contentType: type, body });
    });
    await page.goto("/#claim");
    await expect(page.getByText("Your text is sent to Google's Gemini. Don't type personal information.")).toBeVisible();
    await page.getByLabel("Your claim").fill("If AB = 0 then A = 0 or B = 0");
    await page.getByRole("button", { name: "Build a level" }).click();
    return sent;
  };

  test("a typed claim the AI reads well becomes a level, and the engine breaks it", async ({ page }) => {
    const sent = await typeClaim(page, 200, JSON.stringify({ claim: { kind: "matrix", assume: ["ab-zero"], then: "a-or-b-zero" } }));
    expect(JSON.parse(sent[0])).toEqual({ text: "If AB = 0 then A = 0 or B = 0" });
    await expect(page.locator(".claim")).toContainText("We read your claim as: If AB = 0, then A = 0 or B = 0.");
    await expect(page.locator(".badge")).toHaveClass(/hidden/);
    // A = [[1,0],[0,0]] and B = [[0,0],[0,1]], from the identity start.
    await page.getByRole("button", { name: "Lower A row 2, column 2" }).click();
    await page.getByRole("button", { name: "Lower B row 1, column 1" }).click();
    await expectBroken(page);
  });

  for (const [name, status, body, type, message] of [
    ["the AI answers none", 200, JSON.stringify({ claim: null }), "application/json", "I couldn't build a level from this"],
    ["the answer is garbage", 200, "{not json", "application/json", "I couldn't build a level from this"],
    ["the server fails", 500, JSON.stringify({ error: "failed" }), "application/json", "I couldn't build a level from this"],
    ["the AI is busy", 429, JSON.stringify({ error: "busy" }), "application/json", "The AI is busy. Try an example."],
    ["there is no key", 503, JSON.stringify({ error: "unavailable" }), "application/json", "AI is not available right now"],
    [
      "a true claim comes back",
      200,
      JSON.stringify({ claim: { kind: "matrix", assume: ["a-symmetric", "a-square-zero"], then: "a-zero" } }),
      "application/json",
      "I couldn't build a level from this",
    ],
  ] as const) {
    test(`${name}: the screen says "${message}" and the examples still work`, async ({ page }) => {
      await typeClaim(page, status, body, type);
      await expect(page.getByRole("status")).toHaveText(message);
      await expect(page.getByText(/is true|proved/i)).toHaveCount(0);
      await page.getByRole("button", { name: /Terms to 0 give absolute sums/ }).click();
      await expect(page.locator(".claim")).toContainText("We read your claim as:");
    });
  }

  test("it does not touch saved progress", async ({ page }) => {
    await open(page, /Terms to 0 give absolute sums/);
    await page.getByLabel("p, the power of n").fill("0.5");
    await expectBroken(page);
    expect(await page.evaluate(() => localStorage.getItem("breakpoint.progress"))).toBeNull();
  });

  test("Reset puts the start back, and Levels goes back to the list", async ({ page }) => {
    await open(page, /Terms to 0 give absolute sums/);
    await page.getByLabel("p, the power of n").fill("0.5");
    await expectBroken(page);
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(page.locator(".badge")).toHaveClass(/hidden/);
    await page.getByRole("button", { name: "Levels" }).click();
    await expect(page.locator(".levels")).toBeVisible();
    await expect(page).toHaveURL(/#levels$/);
  });
});

test("level 2 works from the keyboard", async ({ page }) => {
  await page.goto("/#2");
  // The nudge shows until the first change, then goes.
  await expect(page.locator(".nudge")).toHaveCount(1);
  const knot = page.getByRole("slider", { name: "Point at x = -1" });
  await knot.focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.locator(".nudge")).toHaveCount(0);
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowDown");
  await expectBroken(page);
  await expect(knot).toHaveAttribute("aria-valuenow", "-0.5");
});

test.describe("on a wide screen", () => {
  test.use({ viewport: { width: 1024, height: 768 } });

  test("the picture and the lights sit side by side, and the claim is the largest text", async ({ page }) => {
    await page.goto("/#2");
    const plot = (await page.locator("svg.plot").boundingBox())!;
    const lights = (await page.locator(".lights").boundingBox())!;
    expect(plot.x + plot.width).toBeLessThanOrEqual(lights.x);
    expect(Math.abs(plot.y - lights.y)).toBeLessThan(300);

    const sizes = await page.evaluate(() => {
      const size = (el: Element) => parseFloat(getComputedStyle(el).fontSize);
      const claim = size(document.querySelector(".claim")!);
      const others = [...document.querySelectorAll("main *")]
        .filter((el) => !el.closest(".claim") && !el.closest("svg") && el.childNodes.length > 0 && el.textContent?.trim())
        .map(size);
      return { claim, biggestOther: Math.max(...others) };
    });
    expect(sizes.claim).toBeGreaterThan(sizes.biggestOther);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1024);
  });

  test("the level list uses two columns and a drag still breaks level 2", async ({ page }) => {
    await page.goto("/#levels");
    const cards = page.locator(".levels .card");
    const a = (await cards.nth(0).boundingBox())!;
    const b = (await cards.nth(1).boundingBox())!;
    expect(b.x).toBeGreaterThan(a.x + a.width - 1);

    await page.goto("/#2");
    await dragKnot(page, 2, 1, -1);
    await expectBroken(page);
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true });

  test("a finger drag breaks level 2 without moving or scrolling the page", async ({ page }) => {
    await page.goto("/#2");
    const cdp = await page.context().newCDPSession(page);
    const top = await plotTop(page);
    const a = await plotPoint(page, knotX(2), knotY(1));
    const b = await plotPoint(page, knotX(2), knotY(-1));

    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: a.x, y: a.y }],
    });
    for (let s = 1; s <= 10; s++) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: a.x + ((b.x - a.x) * s) / 10, y: a.y + ((b.y - a.y) * s) / 10 }],
      });
    }
    // Finger still down.
    expect(await plotTop(page)).toBe(top);
    expect(await scrollY(page)).toBe(0);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });

    await expectBroken(page);
    expect(await plotTop(page)).toBe(top);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    await page.locator(".option").first().tap();
  });
});

test("with reduced motion the points line does not animate", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#2");
  await breakLevel[2](page);
  await repair(page);
  const name = await page.locator(".score-line").evaluate((el) => getComputedStyle(el).animationName);
  expect(name).toBe("none");
});
