/**
 * Implements Matlab functions or functionality.
 *
 * The goal here is not a perfect reproduction of matlab logic but just a minimal implementation
 * needed to correctly reproduce the SSIM matlab script.
 *
 * That means that functionality used will be implemented but additional / unused parameters will
 * not.
 *
 * @namespace matlab
 */
export { conv2 } from './conv2'
export { filter2 } from './filter2'
export { fspecial } from './fspecial'
export { imfilter } from './imfilter'
export { normpdf } from './normpdf'
export { ones } from './ones'
export { padarray } from './padarray'
export type { PaddingValue, PaddingDirection } from './padarray'
export { rgb2gray, rgb2grayInteger } from './rgb2gray'
export { skip2d } from './skip2d'
export { sub } from './sub'
export { transpose } from './transpose'
export { zeros } from './zeros'
