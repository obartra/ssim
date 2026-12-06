/** Playground distortions: make the comparison image from the reference at a chosen pixel
 * error. Works in color, one plane per channel, so the error counts every channel. */
import {
  kinds,
  channels,
  prepare,
  distort,
  solve,
  error,
  rgba,
} from './distortions.mjs'

let image, key

self.onmessage = ({ data }) => {
  try {
    // The prepared reference and its solved strengths are kept until the reference changes.
    if (data.key !== key) {
      key = data.key
      const { width, height } = data.image
      image = prepare({ width, height, planes: channels(data.image) })
    }
    const strength = data.target ? solve(image, data.name, data.target) : 0,
      planes = distort(image, data.name, strength),
      result = rgba(image, planes)
    self.postMessage(
      {
        id: data.id,
        image: result,
        error: error(image, planes),
        amount: strength
          ? kinds[data.name].amount(strength, image)
          : { text: 'no change' },
      },
      [result.data.buffer]
    )
  } catch (problem) {
    self.postMessage({ id: data.id, error: problem.message, failed: true })
  }
}
