# Archived Results-Validation wiki text

Historical record from wiki commit `7bba898b4661a5c2788413fe7e8a12d1d38404d9`.
The body below is preserved verbatim. Its speculation that the authors' code and
published scores disagree is superseded: the new Gaussian profile reproduces all
1,167 published LIVE/IVC records. See [current results](../Reference-fidelity.md).
The old plots/statistics are not current validation evidence.

---

Validation has been done against Matlab script results using the [IVC](http://www2.irccyn.ec-nantes.fr/ivcdb/) and [LIVE](http://live.ece.utexas.edu/research/quality) databases compared with the javascript implementation.

They match the original results exactly when run in [Octave](https://www.gnu.org/software/octave/).

Note that the original Matlab scripts published by Wang et al., 2004 generate slightly different results than the ones they published (~1%). There are several potential sources for these discrepancies:
- Octave / Matlab implementation differences
- Usage of unreported non default values in the original study, like using a different downsizing factor by taking into account the specific distance between subjects and images.
- LIVE results are validated against the "Release 2" dataset which is more complete but computes [MOS](https://en.wikipedia.org/wiki/Mean_opinion_score) scores slightly differently. The original study used "Release 1" since it was the only one available at the time.

Thus, this project focuses on the exact reproduction of the Matlab scripts results in the JS implementation. That being said, differences between reported and computed results don't seem significant. The following plots illustrate both cases:

| Reported Results                                     | Computed Results                                     |
| ---------------------------------------------------- | ---------------------------------------------------- |
| ![](https://github.com/obartra/ssim/blob/master/generate/reported_results.png)                  | ![](https://github.com/obartra/ssim/blob/master//generate/computed_results.png)                  |
| correlation: 0.828, root-mean-square-error: 68.752 | correlation: 0.821, root-mean-square-error: 68.752 |

You can find more information on how these graphs where generated [here](https://github.com/obartra/ssim/blob/master/generate/README.md).

Bezkrovny's SSIM implementation is also available. The following graph shows how these different algorithms correlate with MOS for different kinds of distorsions from the LIVE dataset Release 2:

| JPEG Results                                         | Gaussian Blur                                     |
| ---------------------------------------------------- | ---------------------------------------------------- |
| ![](https://github.com/obartra/ssim/blob/master/generate/bezkrovny/jpeg.png) | ![](https://github.com/obartra/ssim/blob/master/generate/bezkrovny/gblur.png) |
| White Noise                                         | Fast Fading                                     |
| ![](https://github.com/obartra/ssim/blob/master/generate/bezkrovny/wn.png) | ![](https://github.com/obartra/ssim/blob/master/generate/bezkrovny/fastfading.png) |

Additional information on this graph and how to replicate it is available [here](https://github.com/obartra/ssim/blob/master/generate/bezkrovny/README.md).
