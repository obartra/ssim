# Archived wiki: FAQ

Verbatim body from wiki commit `7bba898b4661a5c2788413fe7e8a12d1d38404d9` (2020-09-02).
This is historical provenance, not supported usage. See [the current wiki sources](../../Wiki-review.md).

---

### Replicating results

When using Octave to reproduce these results, depending on its installation, you may get slightly different results. If you get a warning message saying:

> warning: your version of GraphicsMagick limits images to 16 bits per pixel

Results may diverge, usually by less than 1*10^-3, but these small differences already enough for the tests to fail.