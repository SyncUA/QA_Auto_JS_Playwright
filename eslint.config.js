import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import { defineConfig } from "eslint/config";
import prettierRecommended from "eslint-plugin-prettier/recommended";
import playwright from "eslint-plugin-playwright";

export default defineConfig([
    // === Базові рекомендовані набори для JS/TS ===
    {
        files: ["**/*.{js,mjs,cjs,ts,mts,cts}"],
        ...js.configs.recommended,
    },
    {
        files: ["**/*.{js,mjs,cjs,ts,mts,cts}"],
        ...prettierRecommended,
    },

    // === Кастомні правила проєкту ===
    {
        files: ["**/*.{js,mjs,cjs,ts,mts,cts}"],
        languageOptions: {
            globals: {
                ...globals.browser,
                ...globals.node,
            },
        },
        rules: {
            /* === Prettier інтеграція === */
            "prettier/prettier": "error",

            /* === Базові правила стилю === */
            semi: ["error", "always"],
            "no-console": "off",
            "no-unused-vars": "warn",
            "prefer-const": "warn",
            curly: ["error", "all"],
            "no-var": "error",
            eqeqeq: ["error", "always"],
            "no-multiple-empty-lines": ["error", { max: 1 }],
            "comma-dangle": ["warn", "always-multiline"],
            "object-curly-spacing": ["error", "always"],
            "array-bracket-spacing": ["error", "never"],
            "space-before-blocks": ["error", "always"],
            "keyword-spacing": ["error", { before: true, after: true }],
            "arrow-body-style": ["warn", "always"],
            "consistent-return": "error",
            "no-else-return": "warn",
            "no-lonely-if": "error",
        },
    },

    // === TypeScript рекомендовані правила ===
    ...tseslint.configs.recommended,

    // === Playwright тести (застосовується останнім, щоб коректно перекрити напр. no-empty-pattern) ===
    {
        files: ["tests/**/*.ts", "**/*.spec.ts"],
        languageOptions: {
            globals: { ...globals.node },
        },
        plugins: { playwright },
        rules: {
            ...playwright.configs["playwright-test"].rules,
            "playwright/expect-expect": ["warn", { assertFunctionPatterns: ["^verify", "^check"] }],
        },
    },
]);
