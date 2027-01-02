import { test, expect } from "@playwright/test";

for(const width of [390,1440]) test("Key-free project and source journeys at "+width,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.goto("/");
  await page.getByTestId("button-cookie-decline").click();
  await page.getByRole("link",{name:"Open source",exact:true}).first().click();
  await expect(page.getByRole("heading",{level:1})).toContainText("Inspect the code");
  await expect(page.getByText("npm run confirm:install",{exact:true})).toBeVisible();
  await page.getByText("What gets recorded?").click();
  await expect(page.locator("#installation")).toBeVisible();
  await page.goto("/open-source");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  await page.getByText("Check state sources and limitations").click();
  const field=page.getByRole("searchbox");
  await field.fill("Michigan");
  await expect(page.getByText("1 of 51 jurisdictions")).toBeVisible();
  await expect(page.getByText(/2027 update/)).toBeVisible();
  await field.fill("not-a-state");
  await expect(page.getByText("0 of 51 jurisdictions")).toBeVisible();
  await page.goto("/car-dealer-fees-ohio");
  await expect(page.getByText("How we check state data")).toBeVisible();
  await expect(page.locator("body")).toContainText("$412");
  await page.goto("/open-source");
  await page.getByText("Open the worksheet →").click();
  await page.getByText("Load fictional example").click();
  await expect(page.getByText(/Net change.*1,495/)).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});
