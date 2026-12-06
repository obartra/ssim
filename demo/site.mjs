/**
 * The theme switch in the header. The page follows the system until someone switches; a
 * switch back to what the system shows forgets the choice, so the page follows it again.
 */
const root = document.documentElement,
  button = document.querySelector('.theme-toggle'),
  system = matchMedia('(prefers-color-scheme: dark)')

const current = () => root.dataset.theme || (system.matches ? 'dark' : 'light')

function show() {
  const theme = current()
  if (button) {
    const next = theme === 'dark' ? 'light' : 'dark'
    button.setAttribute('aria-label', button.dataset[next])
    button.title = button.dataset[next]
  }
  // The browser bar follows the page, not only the system.
  for (const meta of document.querySelectorAll('meta[name="theme-color"]'))
    meta.content = theme === 'dark' ? '#0f0f0f' : '#fafafa'
}

button?.addEventListener('click', () => {
  const next = current() === 'dark' ? 'light' : 'dark'
  try {
    if (next === (system.matches ? 'dark' : 'light')) {
      delete root.dataset.theme
      localStorage.removeItem('ssim-theme')
    } else {
      root.dataset.theme = next
      localStorage.setItem('ssim-theme', next)
    }
  } catch {
    root.dataset.theme = next
  }
  show()
})
system.addEventListener('change', show)
show()

// Close the language menu on Escape or a click elsewhere.
const menu = document.querySelector('.lang-menu')
document.addEventListener('click', (event) => {
  if (menu?.open && !menu.contains(event.target)) menu.open = false
})
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu?.open) {
    menu.open = false
    menu.querySelector('summary').focus()
  }
})
