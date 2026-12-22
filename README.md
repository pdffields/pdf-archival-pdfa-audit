# pdf-archival-pdfa-audit

Zero-dependency Node.js CLI to audit PDF files for ISO 19005 PDF/A-1b and PDF/A-2b archival compliance locally without uploading confidential filings to external servers.

## What It Checks

- Valid `%PDF-` header and version
- Absence of `/Encrypt` dictionaries (forbidden in PDF/A)
- Absence of prohibited scripts and active actions (`/JavaScript`, `/JS`, `/Launch`, `/Sound`, `/Movie`, `/RichMedia`, `/Rendition`)
- Presence of XMP `pdfaid:part` and `pdfaid:conformance` declarations
- Presence of `/OutputIntents` with `/S /GTS_PDFA1` and `/DestOutputProfile` ICC profile reference
- Transparency markers (`/SMask`, alpha `< 1.0`) flagged under strict PDF/A-1b
- Embedded file attachments flagged under PDF/A-1b
- Embedded font stream checks for non-Type3 font dictionaries

## Usage

```bash
node cli.mjs filing.pdf --target=pdfa-2b
node cli.mjs court-exhibit.pdf --target=pdfa-1b --json
```

## Browser-Based Offline PDF to PDF/A Converter

Need to convert confidential PDFs to ISO 19005 PDF/A-1b or PDF/A-2b directly in your browser with genuine sRGB IEC61966-2.1 ICC OutputIntent embedding, XMP `pdfaid` packet synthesis, and optional font-free archival flattening?

Use PDFFields offline at [https://www.pdffields.com/pdf-to-pdfa](https://www.pdffields.com/pdf-to-pdfa).

## License

MIT
