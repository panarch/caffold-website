# Shared typefaces

From the repository root, run `node fonts/prepare.mjs`. This reads
[fonts.lock.json](fonts.lock.json), downloads missing or damaged inputs
and verifies their SHA-256 digests. A second run can use the cache
offline. No fonts are installed in macOS.

| Text | Face | Source revision | Web delivery |
| --- | --- | --- | --- |
| Latin and Cyrillic, brand | Geist Sans | Caffold `a37ad90b` | Local WOFF2 |
| Site code | Geist Mono Regular | Caffold `a37ad90b` | Local WOFF2 |
| Korean | Pretendard Variable | 1.3.9 | Pretendard dynamic subsets on jsDelivr |
| Japanese | Noto Sans JP | Fontsource Variable 5.3.2 | jsDelivr |
| Simplified Chinese | Noto Sans SC | Fontsource Variable 5.3.2 | jsDelivr |
| Traditional Chinese | Noto Sans TC | Fontsource Variable 5.3.2 | jsDelivr |
| Arabic | Noto Sans Arabic | Fontsource Variable 5.3.1 | jsDelivr |

The Geist entries pin the Caffold commit that supplies the font files.
They stay fixed when any [project's product revision](../caffold.lock.json) changes.
The other versions identify a Pretendard release or a Fontsource npm package.
Keep the [OFL notices](licenses/) with the lock. When updating a face,
check its source, digest, web URL, family name and license together.

## Where the files go

- `fonts/.cache/<sha256>` holds the verified WOFF2 files and npm archives
  outside Git. [Preparation](prepare.mjs) reads Fontsource's own Unicode
  ranges and slices from each archive. Build and capture commands read
  the cache and fail if required bytes are missing or damaged.
- The site packages Geist Sans and Mono. It loads a versioned regional
  stylesheet on demand for `ko`, `ja`, `zh-Hans`, `zh-Hant` or `ar`.
  The browser downloads matching slices. CDN assets are version-pinned.
  Local SHA-256 verification applies to the production inputs. The Korean
  web subsets and the full offline Korean face use the same release.
- [Capture setup](capture.mjs) keeps the product's Geist and GeistMono
  Nerd Font, then supplies the regional family through the isolated
  browser's stylesheet and font routes. The filmed sample page, PDF and
  titles also use local files. Noto CSS and WOFF2 slices travel inside the
  corresponding local film pack. A published MP4 contains rendered pixels.
- Uncovered characters such as emoji can still vary by platform. Visitors
  can also see fallback text while a CDN is slow or unavailable.

## Review a change

After [product setup](../README.md#development), try one language first.

```sh
node site/tools/capture.mjs --sample --locale=ja
```

Each run writes a board, an issue and `sample.json` to
`site/review/fonts/<locale>/`. Add `--dark` for dark samples. Chromium
reports the fonts used for the card title. A system face or missing
expected family fails the probe. The samples stay out of the site build.

With a [complete site build](../site/README.md#local-setup), run these
commands in `site/` to compare all languages.

```sh
node tools/capture-all.mjs --sample
node tools/font-review.mjs
node tools/font-review.mjs --cdn
```

Open `review/fonts/index.html` locally. The gallery pairs any available
product samples with the real home introduction at 1440 px in light mode
and 390 px in dark mode. `fonts.json` lists the faces used for each heading.
The default review serves the cached fonts on loopback. The optional
`--cdn` pass replaces the web images and measurements using the actual
published stylesheets. Neither pass publishes anything.
