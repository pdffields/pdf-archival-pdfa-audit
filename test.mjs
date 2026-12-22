import assert from 'node:assert/strict';
import { auditPdfBuffer } from './cli.mjs';

const nonCompliant = Buffer.from(
  '%PDF-1.7\n1 0 obj << /Type /Catalog /Names << /JavaScript 2 0 R >> >> endobj\n3 0 obj << /Type /Font /BaseFont /Helvetica >> endobj\n%%EOF\n',
  'latin1'
);
const r1 = auditPdfBuffer(nonCompliant, 'pdfa-1b');
assert.equal(r1.ready, false);
assert.equal(r1.checks.find((c) => c.id === 'no-active-content').pass, false);
assert.equal(r1.checks.find((c) => c.id === 'xmp-pdfa-id').pass, false);
assert.equal(r1.checks.find((c) => c.id === 'output-intent-icc').pass, false);

const compliant = Buffer.from(
  '%PDF-1.4\n1 0 obj << /Type /Catalog /OutputIntents [ << /S /GTS_PDFA1 /DestOutputProfile 2 0 R >> ] >> endobj\n' +
  '3 0 obj << /Type /Metadata /Subtype /XML >> stream\n<pdfaid:part>1</pdfaid:part><pdfaid:conformance>B</pdfaid:conformance>\nendstream endobj\n%%EOF\n',
  'utf8'
);
const r2 = auditPdfBuffer(compliant, 'pdfa-1b');
assert.equal(r2.ready, true);
assert.equal(r2.passedCount, 8);

assert.throws(() => auditPdfBuffer(Buffer.from('not a pdf')), /valid %PDF- header/);
console.log('ALL 3 pdf-archival-pdfa-audit TESTS PASSED');
