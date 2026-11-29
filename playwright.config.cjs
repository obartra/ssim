const { defineConfig } = require('@playwright/test')
module.exports = defineConfig({
  testDir: './spec/browser',
  fullyParallel: true,
  projects: ['chromium', 'firefox', 'webkit'].map((browserName) => ({
    name: browserName,
    use: {
      browserName,
      ...(browserName === 'webkit' && process.env.SSIM_WEBKIT_EXECUTABLE
        ? {
            launchOptions: {
              executablePath: process.env.SSIM_WEBKIT_EXECUTABLE,
            },
          }
        : {}),
    },
  })),
})
