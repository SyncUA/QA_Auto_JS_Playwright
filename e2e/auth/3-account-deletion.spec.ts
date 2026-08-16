import { userActionsFixture as test } from "../../fixtures/userActions.ts";
import { STORAGE_STATE_PATH } from "../../utils/paths.ts";

test.use({ storageState: STORAGE_STATE_PATH });

test("Delete user", async ({ userActions }, testInfo) => {
    await userActions.delete();
});
