import { test, expect, request } from "@playwright/test";
import { STORAGE_STATE_PATH } from "../../utils/paths.ts";
import { TestUserOptions } from "../../utils/types.ts";

//Нижче проба тестів які не потребують якоїсь авторизаціі
test.describe("Without authorization", () => {
    test("Get brands [/api/cars/brands]", async ({ request }) => {
        const response = await request.get("/api/cars/brands");
        const body = await response.json();
        console.log(`Status code: ${response.status()}`);
        console.log(body);

        expect(response.status()).toBe(200);
        expect(body.status).toBe("ok");
        expect(Array.isArray(body.data)).toBe(true);
        expect(body.data.length).toBeGreaterThan(0);
        expect(body.data[0]).toHaveProperty("title");
    });

    test("Get models [/api/cars/models]", async ({ request }) => {
        const response = await request.get("/api/cars/models");
        const body = await response.json();
        console.log(`Status code: ${response.status()}`);
        console.log(body);

        expect(response.status()).toBe(200);
        expect(body.status).toBe("ok");
        expect(Array.isArray(body.data)).toBe(true);
        expect(body.data.length).toBeGreaterThan(0);
        expect(body.data[0]).toHaveProperty("carBrandId");
    });
});
// ----------------------------------
//Нижче проба тестів які потребують авторизацію

// 1. Спосіб з витягуванням SID з Headers відповіді авторизації, і підставляння його у Cookie запиту
test.describe("With authorization v1", () => {
    let sid: string;

    // тут в beforeEach ми витягуємо SID з Headers відповіді авторизаціі
    test.beforeEach("Login via API. Sid extractions", async ({ request }, testInfo) => {
        const { testUser } = testInfo.project.use as TestUserOptions;
        const registerRequest = await request.post("/api/auth/signin", {
            data: {
                email: testUser.email,
                password: testUser.password,
                remember: false,
            },
        });
        const response = registerRequest;
        sid = response.headers()["set-cookie"].split(";")[0];
    });

    // в тестах нижче ми підставляємо SID у Cookie де треба
    test.describe("V1 - Authorized API", () => {
        test("Get cars [/api/cars]", async ({ request }) => {
            const response = await request.get("/api/cars", {
                headers: {
                    Cookie: sid, // підставляємо SID у Cookie
                },
            });
            const body = await response.json();
            console.log(response);
            console.log("______________________________________");
            console.log(response.status());
            console.log(body);

            expect(response.status()).toBe(200);
            expect(body.status).toBe("ok");
            expect(Array.isArray(body.data)).toBe(true);
        });
    });
});
// ----------------------------------

// 2. Спосіб зі збереження Storage State у файл. І підставляння його у контекст запиту
test.describe("With authorization v2", () => {
    // тут ми зберігаємо Storage State
    test.beforeAll("Login via API. Save storage state", async ({ request }, testInfo) => {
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
        console.log("Storage state:");
        console.log(await request.storageState());

        await request.storageState({ path: STORAGE_STATE_PATH }); // ось тут зберігається Storage State
    });

    // в тестах нижче ми використовуємо Storage State
    test.describe("V2 - authorized API", () => {
        test("Get cars [/api/cars v2]", async ({}, testInfo) => {
            const { baseURL } = testInfo.project.use as TestUserOptions;

            const apiContext = await request.newContext({
                // ось тут створюється контекст з використанням Storage State зо зберігся.
                baseURL,
                storageState: STORAGE_STATE_PATH,
            });

            const response = await apiContext.get("/api/cars");
            const body = await response.json();
            console.log(body);
            console.log(response.status());

            expect(response.status()).toBe(200);
            expect(body.status).toBe("ok");
            expect(Array.isArray(body.data)).toBe(true);
        });
    });
});
