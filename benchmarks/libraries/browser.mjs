/** The compared libraries, gathered once for the site's bundle and for the Node run. */
import imageSsimModule from 'image-ssim'
import * as version3 from 'ssim-v3'
import * as version4 from 'ssim-v4'
export { default as blazeGaussian } from '@blazediff/ssim'
export { default as blazeBox } from '@blazediff/ssim/hitchhikers-ssim'
export const imageSsim = imageSsimModule.compare
// Earlier SSIM.js releases, for the upgrade comparison. CommonJS builds: the function
// sits on the namespace or under `default`, depending on who loads it.
const earlier = (module) =>
  module.ssim ?? module.default?.ssim ?? module.default
export const ssimV3 = earlier(version3)
export const ssimV4 = earlier(version4)
