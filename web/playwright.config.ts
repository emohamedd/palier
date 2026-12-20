import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e", timeout: 90_000, expect: { timeout: 15_000 }, workers: 3, retries: 0, reporter: [["list"]], fullyParallel: false,
  use: { baseURL: process.env.BASE_URL ?? "http://localhost:3100", channel: process.env.CI ? undefined : "chrome", trace: "retain-on-failure", launchOptions: { args: ["--use-angle=swiftshader-webgl", "--enable-unsafe-swiftshader"] } },
  projects: [{ name: "desktop", testIgnore: /phone/, use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, channel: process.env.CI ? undefined : "chrome" } }, { name: "phone", use: { ...devices["Pixel 7"], channel: process.env.CI ? undefined : "chrome" }, testMatch: /phone|public/ }],
});
