import assert from 'node:assert/strict';
import {
  computeGs1CheckDigit,
  isValidGtin,
  isInternalGtinPrefix,
  generateInternalEan13,
  generateSmartSku,
  generateSmartMpn,
  normalizeHsnCode,
  suggestGoogleCategory,
  extractProductIdentifiers,
  mergeIdentifiersIntoSpecs,
  isMissingIdentifierColumnError,
} from './productIdentifiers';

// GS1 check digit known vector: 400638133393 -> 1
assert.equal(computeGs1CheckDigit('400638133393'), '1');
assert.equal(isValidGtin('4006381333931'), true);
assert.equal(isValidGtin('4006381333932'), false);
assert.equal(isValidGtin('12345'), false);

// Internal EAN-13 generation
for (let i = 0; i < 20; i++) {
  const ean = generateInternalEan13();
  assert.equal(ean.length, 13);
  assert.equal(isValidGtin(ean), true);
  assert.equal(isInternalGtinPrefix(ean), true);
}

// SKU & MPN formats
const sku = generateSmartSku({ brand: 'Havells', category: 'electrical' });
assert.match(sku, /^SR-EL-HAV-[A-Z0-9]{5}$/);

const mpn = generateSmartMpn({ brand: 'Polycab', category: 'construction' });
assert.match(mpn, /^POLY-CN-[A-Z0-9]{5}$/);

// HSN normalization
assert.equal(normalizeHsnCode('8544-4999-extra'), '85444999');

// Category suggestion
assert.equal(
  suggestGoogleCategory('electrical', 'FR PVC Wires'),
  'Hardware > Electrical > Electrical Wires & Cables'
);
assert.equal(
  suggestGoogleCategory('construction', 'Portland Cement'),
  'Hardware > Building Materials > Cement & Concrete'
);

// Fallback extraction & merging via specifications
const merged = mergeIdentifiersIntoSpecs(
  [{ key: 'Voltage', value: '240V' }],
  {
    sku: 'SR-EL-HAV-12345',
    mpn: 'HAV-EL-67890',
    gtin: '2001234567891',
    hsn_code: '8544',
    google_product_category: 'Hardware > Electrical',
    identifier_exists: true,
  }
);
const extracted = extractProductIdentifiers({ specifications: merged as any });
assert.equal(extracted.sku, 'SR-EL-HAV-12345');
assert.equal(extracted.mpn, 'HAV-EL-67890');
assert.equal(extracted.gtin, '2001234567891');
assert.equal(extracted.hsn_code, '8544');
assert.equal(extracted.identifier_exists, true);

// Missing column detection
assert.equal(
  isMissingIdentifierColumnError({
    code: 'PGRST204',
    message: "Could not find the 'sku' column of 'products' in the schema cache",
  }),
  true
);
assert.equal(
  isMissingIdentifierColumnError({ code: '23505', message: 'duplicate key value' }),
  false
);

console.log('productIdentifiers tests passed');
