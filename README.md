# Browser Hash Generator

Calculate SHA checksums for text or local files, control line endings and output encoding, and compare against a known checksum.

[Features](#features) · [Usage](#usage) · [Run locally](#run-locally) · [Contributing](./.github/CONTRIBUTING.md) · [Licence](./LICENSE)

## Features

- SHA-1, SHA-256, SHA-384, and SHA-512 digest algorithms
- Live text hashing with character count, UTF-8 byte count, and line-ending summary
- Local file hashing for files up to 250 MB with file size and modification details
- Preserve, LF, and CRLF line-ending modes for reproducible text checksums
- Hexadecimal or Base64 output with optional uppercase hexadecimal
- Known-checksum validation with clear match, mismatch, and invalid-format results
- Copy controls and conventional checksum-file downloads named for the selected input

## Screenshot

![Browser Hash Generator screenshot](./public/tool-preview.webp)

## Usage

1. Choose Text or File as the input source.
2. Select SHA-1, SHA-256, SHA-384, or SHA-512 and choose hexadecimal or Base64 output.
3. For text, choose how line endings should be handled and type or paste the content; the digest updates automatically.
4. For a file, select or drop a file up to 250 MB and start the file hash.
5. Copy or download the result, or paste a known checksum to verify whether it matches.

## Browser support

Works with current versions of Chrome/Chromium, Firefox, and Safari.

- Hashing requires the Web Crypto API, which browsers expose on HTTPS pages and localhost.
- Very large files may take longer to hash and require enough available device memory.

## Run locally

You’ll need Git, Corepack, and Node.js 22.13.x or 24.x.

```bash
git clone https://github.com/mjibulu/hash-generator.git
cd hash-generator
corepack enable
pnpm install --frozen-lockfile
pnpm run dev
```

Open the local URL shown in the terminal.

## Checks

```bash
pnpm run check
pnpm run verify
```

## Build

```bash
pnpm run build
```

The production files are created in `dist/` and can be hosted on GitHub Pages, Netlify, Cloudflare Pages, Vercel, or any static host.

## Privacy

The app runs in your browser and does not include analytics, ads, or telemetry.

This tool does not require persistent browser storage.

This tool uses: SubtleCrypto, File API, Blob downloads. Availability may vary by browser.

## Contributing

Issues and pull requests are welcome. See the [contribution guide](./.github/CONTRIBUTING.md) before submitting changes.

## Credits

Created by Mujeeb for [eBURP](https://eburp.com/).

## Licence

Licensed under the [MIT Licence](./LICENSE). Third-party dependencies keep their respective licences.
