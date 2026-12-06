/** Home page: the install command's copy button and the research figures' count-up. The
 * explorer, accuracy table and speed comparison have their own modules. */
import { t } from './i18n.mjs'

document
  .getElementById('copy-install')
  .addEventListener('click', async ({ currentTarget }) => {
    const label = currentTarget.querySelector('span')
    try {
      await navigator.clipboard.writeText('npm install ssim.js')
      label.textContent = t('Copied')
      setTimeout(() => (label.textContent = t('Copy')), 1600)
    } catch {
      // Clipboard access can be refused; the command stays selectable.
    }
  })
// Research stats: count the reproduced scores up while the error's zeros are written out one
// place at a time. The markup already holds the final values; this replays them once, when
// the block scrolls into view.
const stats = document.querySelector('.stats')
if (stats && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const count = stats.querySelector('[data-count]'),
    zeros = stats.querySelector('.zeros'),
    digits = stats.querySelector('.digits'),
    total = Number(count.dataset.count),
    places = zeros.textContent.length - 2,
    show = (progress) => {
      count.textContent = Math.round(
        total * (1 - (1 - progress) ** 3)
      ).toLocaleString('en-US')
      zeros.textContent = '0.' + '0'.repeat(Math.round(places * progress))
      digits.hidden = progress < 1
    }
  let armed = false
  new IntersectionObserver(
    (entries, observer) => {
      const visible = entries.at(-1).isIntersecting
      if (!armed) {
        // Already on screen when the script arrived: leave the final values alone.
        if (visible) observer.disconnect()
        else {
          armed = true
          show(0)
        }
      } else if (visible) {
        observer.disconnect()
        const start = performance.now()
        const frame = (now) => {
          const progress = Math.min(1, (now - start) / 1800)
          show(progress)
          if (progress < 1) requestAnimationFrame(frame)
        }
        requestAnimationFrame(frame)
      }
    },
    { threshold: 0.5 }
  ).observe(stats)
}
