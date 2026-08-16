import path from "path";
import fs from "fs";
import { test as base } from "@playwright/test";
import { GaragePage } from "../pom/pages/GaragePage.ts";
import { AddCarForm } from "../pom/forms/AddCarForm.ts";
import { STORAGE_STATE_PATH } from "../utils/paths.ts";

export const test = base.extend<{
    authPage: import("@playwright/test").Page;
    userGarage: GaragePage;
    addCarForm: AddCarForm;
}>({
    authPage: async ({ browser }, use) => {
        const statePath = STORAGE_STATE_PATH;
        fs.mkdirSync(path.dirname(statePath), { recursive: true });

        const context = await browser.newContext({ storageState: statePath });
        const page = await context.newPage();

        await use(page);

        await context.close();
    },
    userGarage: async ({ authPage }, use) => {
        const garagePage = new GaragePage(authPage);
        await garagePage.open();
        await garagePage.verifyGaragePage();
        await use(garagePage);
    },
    addCarForm: async ({ authPage }, use) => {
        await use(new AddCarForm(authPage));
    },
});

export { expect } from "@playwright/test";
