import { userActionsFixture as test } from "../../fixtures/userActions.ts";
import { STORAGE_STATE_PATH } from "../../utils/paths.ts";

test("Registration user", async ({ userActions }, testInfo) => {
    const { testUser } = testInfo.project.use as any;
    await userActions.register("Stanislav", "Kolisnyk", testUser.email, testUser.password);
});

test.describe("Log out user", () => {
    test.use({ storageState: STORAGE_STATE_PATH });

    test("Log out user", async ({ userActions }) => {
        await userActions.logout();
    });
});
