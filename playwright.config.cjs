const { defineConfig } = require('@playwright/test')
const vendors = [
  ['chrome', process.env.SSIM_CHROME_EXECUTABLE, 'chromium'],
  ['msedge', process.env.SSIM_EDGE_EXECUTABLE, 'chromium'],
].filter(([, path]) => path)
const targets = vendors.length
  ? vendors
  : [
      ['chromium', undefined, 'chromium'],
      ['firefox', undefined, 'firefox'],
      ['webkit', process.env.SSIM_WEBKIT_EXECUTABLE, 'webkit'],
    ]
module.exports = defineConfig({
  testDir: './spec/browser',
  fullyParallel: true,
  projects: targets.map(([name, executablePath, browserName]) => ({
    name,
    use: {
      browserName,
      ...(executablePath ? { launchOptions: { executablePath } } : {}),
    },
  })),
})
