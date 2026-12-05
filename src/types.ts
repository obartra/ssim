export type Options = {
  map: boolean
  rgb2grayVersion: 'original' | 'integer' | 'matlab'
  k1: number
  k2: number
  ssim: 'gaussian' | 'fast' | 'original' | 'bezkrovny' | 'weber'
  windowSize: number
  bitDepth: number
  downsample: 'wang' | 'original' | 'fast' | false
  maxSize?: number
}

export type Matrix = {
  width: number
  height: number
  data: number[]
}

export type ImageData = {
  readonly data: Uint8ClampedArray | Uint8Array
  readonly height: number
  readonly width: number
}

export type ImageMatrix =
  | Matrix
  | ImageData
  | {
      width: number
      height: number
      data:
        | Uint8Array
        | Int8Array
        | Uint32Array
        | Int32Array
        | Uint16Array
        | Float64Array
    }
export type MSSIMMatrix = Matrix & {
  mssim: number
}

export type SsimResult = {
  mssim: number
  ssim_map?: Matrix
  performance: number
}
export type SsimMapResult = SsimResult & { ssim_map: Matrix }
