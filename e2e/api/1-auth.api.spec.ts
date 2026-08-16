import { test, expect } from "@playwright/test";
import { STORAGE_STATE_PATH } from "../../utils/paths.ts";
import { TestUserOptions } from "../../utils/types.ts";

test("Registration user via API", async ({ request }, testInfo) => {
    const { testUser } = testInfo.project.use as TestUserOptions;

    const registerRequest = await request.post("/api/auth/signup", {
        data: {
            name: "Stanislav",
            lastName: "Kolisnyk",
            email: testUser.email,
            password: testUser.password,
            repeatPassword: testUser.password,
        },
    });
    await request.storageState({ path: STORAGE_STATE_PATH });

    const response = registerRequest;
    const body = await response.json();
    console.log(body);
    console.log(response.status());

    console.log(await request.storageState());

    if (body.status === "ok") {
        expect(response.status()).toBe(201);
        expect(body.data.userId).toBeGreaterThan(0);
    } else {
        expect(response.status()).toBe(400);
        expect(body.message).toBe("User already exists");
    }
});

test("Login via API. Sid extractions", async ({ request }, testInfo) => {
    const { testUser } = testInfo.project.use as TestUserOptions;
    const loginRequest = await request.post("/api/auth/signin", {
        data: {
            email: testUser.email,
            password: testUser.password,
            remember: false,
        },
    });

    const response = loginRequest;
    const body = await response.json();

    console.log("Response body:");
    console.log(body);
    console.log("Status code: " + response.status());
    console.log("SID:");
    console.log(response.headers()["set-cookie"].split(";")[0]);

    expect(response.status()).toBe(200);
    expect(body.status).toBe("ok");
    expect(body.data.userId).toBeGreaterThan(0);
    expect(response.headers()["set-cookie"]).toContain("sid=");
});

test("Login via API. Save storage state", async ({ request }, testInfo) => {
    const { testUser } = testInfo.project.use as TestUserOptions;
    const loginRequest = await request.post("/api/auth/signin", {
        data: {
            email: testUser.email,
            password: testUser.password,
            remember: false,
        },
    });

    const response = loginRequest;
    const body = await response.json();

    console.log("Response body:");
    console.log(body);
    console.log("Status code: " + response.status());

    expect(response.status()).toBe(200);
    expect(body.status).toBe("ok");
    expect(body.data.userId).toBeGreaterThan(0);

    await request.storageState({ path: STORAGE_STATE_PATH });

    const state = await request.storageState();
    console.log("Storage state:");
    console.log(state);

    expect(
        state.cookies.some((cookie) => {
            return cookie.name === "sid";
        }),
    ).toBe(true);
});
