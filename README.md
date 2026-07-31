# Browser Hash Generator

Calculate SHA checksums for text or local files, control line endings and output encoding, and compare against a known checksum.

## Features

- SHA-1, SHA-256, SHA-384, and SHA-512 digest algorithms
- Live text hashing with character count, UTF-8 byte count, and line-ending summary
- Local file hashing for files up to 250 MB with file size and modification details
- Preserve, LF, and CRLF line-ending modes for reproducible text checksums
- Hexadecimal or Base64 output with optional uppercase hexadecimal
- Known-checksum validation with clear match, mismatch, and invalid-format results
- Copy controls and conventional checksum-file downloads named for the selected input

## Screenshot

![Browser Hash Generator interface](./public/tool-preview.webp)

## How to use

1. Choose Text or File as the input source.
2. Select SHA-1, SHA-256, SHA-384, or SHA-512 and choose hexadecimal or Base64 output.
3. For text, choose how line endings should be handled and type or paste the content; the digest updates automatically.
4. For a file, select or drop a file up to 250 MB and start the file hash.
5. Copy or download the result, or paste a known checksum to verify whether it matches.

## Browser support and limitations

The current stable releases of Chromium, Firefox, and Safari are supported.

- Hashing requires the Web Crypto API, which browsers expose on HTTPS pages and localhost.
- Very large files may take longer to hash and require enough available device memory.

## Clone and run locally

Requirements:

- Git
- Node.js 22.13.x or Node.js 24.x (recommended)
- Corepack

```bash
git clone https://github.com/mjibulu/hash-generator.git
cd hash-generator
corepack enable
pnpm install --frozen-lockfile
pnpm run dev
```

The development server prints the local URL to open in your browser.

## Verify

Fast checks:

```bash
pnpm run check
```

Complete browser verification:

```bash
pnpm run verify
```

## Build and host

```bash
pnpm run build
```

Upload the contents of `dist/` to a static host. The application supports both
root and subdirectory hosting and needs no environment variables.

The same output can be deployed with GitHub Pages, Netlify, Cloudflare Pages,
Vercel static hosting, or an ordinary file upload.

## Data and network behaviour

The application ships without analytics or telemetry. Tool processing occurs
in the browser, and the primary browser tests fail unexpected external
requests. See [PRIVACY.md](./PRIVACY.md) for the storage and browser API
inventory.

## Contributing

Issues and pull requests are welcome. Read
[CONTRIBUTING.md](./CONTRIBUTING.md) before submitting a change.

## Credits

Created by M. Jibulu for [eBURP](https://eburp.com/).

## Licence

Original code is available under the [MIT Licence](./LICENSE). Dependencies and
assets retain their own licences; see
[THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).
