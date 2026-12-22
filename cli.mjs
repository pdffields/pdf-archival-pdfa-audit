#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

export function auditPdfBuffer(buf, target = 'pdfa-2b') {
  if (!Buffer.isBuffer(buf) || buf.length < 8 || buf.subarray(0, 5).toString('ascii') !== '%PDF-') {
    throw new Error('Input file does not start with a valid %PDF- header.');
  }
  const latin = buf.toString('latin1');
  const utf8 = buf.toString('utf8');
  const versionMatch = /^%PDF-(\d+\.\d+)/.exec(latin);
  const pdfVersion = versionMatch ? versionMatch[1] : 'unknown';

  const hasEncrypt = /\/Encrypt\b/.test(latin);
  const activeMatches = latin.match(/\/(?:JavaScript|JS|Launch|Sound|Movie|RichMedia|Rendition)\b/g) || [];
  const hasOutputIntent = /\/OutputIntents\b/.test(latin) && /\/GTS_PDFA1\b/.test(latin);
  const hasIccSignature = /\/DestOutputProfile\b/.test(latin);
  const partMatch = /<pdfaid:part>\s*(\d)\s*<\/pdfaid:part>/i.exec(utf8);
  const confMatch = /<pdfaid:conformance>\s*([ABU])\s*<\/pdfaid:conformance>/i.exec(utf8);
  const hasPdfaXmp = Boolean(partMatch && confMatch);
  const transparencyHits = latin.match(/\/SMask\s+(?!\/None\b)|\/(?:CA|ca)\s+0?\.\d+/g) || [];
  const hasEmbeddedFiles = /\/EmbeddedFiles\b|\/Subtype\s*\/FileAttachment\b/.test(latin);
  const fontDictCount = (latin.match(/\/Type\s*\/Font\b/g) || []).length;
  const embeddedFontStreams = (latin.match(/\/FontFile[23]?\b/g) || []).length;

  const is1b = target === 'pdfa-1b';
  const checks = [
    { id: 'pdf-header', pass: pdfVersion !== 'unknown', detail: `PDF ${pdfVersion}` },
    { id: 'no-encryption', pass: !hasEncrypt, detail: hasEncrypt ? 'Encryption dictionary detected' : 'Unencrypted' },
    { id: 'no-active-content', pass: activeMatches.length === 0, detail: `${activeMatches.length} active action/script token(s)` },
    {
      id: 'xmp-pdfa-id',
      pass: hasPdfaXmp && (!is1b ? partMatch[1] === '2' || partMatch[1] === '1' : partMatch[1] === '1'),
      detail: hasPdfaXmp ? `PDF/A-${partMatch[1]}${confMatch[1].toLowerCase()}` : 'Missing pdfaid XMP packet'
    },
    { id: 'output-intent-icc', pass: hasOutputIntent && hasIccSignature, detail: hasOutputIntent ? 'GTS_PDFA1 OutputIntent present' : 'Missing GTS_PDFA1 ICC OutputIntent' },
    { id: 'transparency', pass: !is1b || transparencyHits.length === 0, detail: `${transparencyHits.length} transparency operator(s)` },
    { id: 'attachments', pass: !is1b || !hasEmbeddedFiles, detail: hasEmbeddedFiles ? 'Embedded files detected' : 'No embedded attachments' },
    { id: 'fonts-embedded', pass: fontDictCount === 0 || embeddedFontStreams > 0, detail: `${fontDictCount} font dict(s), ${embeddedFontStreams} embedded font stream(s)` }
  ];

  const passedCount = checks.filter((c) => c.pass).length;
  return {
    target,
    pdfVersion,
    bytes: buf.length,
    passedCount,
    totalChecks: checks.length,
    ready: passedCount === checks.length,
    checks
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const targetArg = args.find((a) => a.startsWith('--target='));
  const target = targetArg ? targetArg.split('=')[1] : 'pdfa-2b';
  const jsonMode = args.includes('--json');
  const filePath = args.find((a) => !a.startsWith('--'));
  if (!filePath) {
    console.error('Usage: pdf-archival-pdfa-audit <file.pdf> [--target=pdfa-1b|pdfa-2b] [--json]');
    process.exit(1);
  }
  const abs = path.resolve(filePath);
  const report = auditPdfBuffer(fs.readFileSync(abs), target);
  if (jsonMode) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`File: ${path.basename(abs)} (${report.bytes} bytes, PDF ${report.pdfVersion})`);
    console.log(`Target: ${report.target.toUpperCase()} | Score: ${report.passedCount}/${report.totalChecks}`);
    for (const c of report.checks) {
      console.log(`  [${c.pass ? 'PASS' : 'FAIL'}] ${c.id}: ${c.detail}`);
    }
    console.log('Offline PDF to PDF/A converter: https://www.pdffields.com/pdf-to-pdfa');
  }
  process.exit(report.ready ? 0 : 2);
}
