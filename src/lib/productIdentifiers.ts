import type { Product, ProductCategory, SpecificationItem } from '../types';

export interface ProductIdentifiers {
  sku: string;
  mpn: string;
  gtin: string;
  hsn_code: string;
  google_product_category: string;
  identifier_exists: boolean;
}

export const IDENTIFIER_SPEC_KEYS = {
  sku: 'SKU',
  mpn: 'MPN',
  gtin: 'GTIN / Barcode',
  hsn_code: 'HSN Code',
  google_product_category: 'Google Product Category',
  identifier_exists: 'Google Identifier Exists',
} as const;

const SPEC_KEY_LOOKUP: Record<keyof ProductIdentifiers, string[]> = {
  sku: ['sku', 'product sku', 'item code'],
  mpn: ['mpn', 'manufacturer part number', 'part number', 'model number'],
  gtin: ['gtin', 'gtin / barcode', 'ean', 'ean-13', 'upc', 'barcode', 'isbn', 'isin'],
  hsn_code: ['hsn', 'hsn code', 'hsn/sac'],
  google_product_category: ['google product category', 'google category'],
  identifier_exists: ['google identifier exists', 'identifier_exists', 'identifier exists'],
};

const ALPHANUM = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // Excludes ambiguous 0/O/1/I

function randomToken(length: number): string {
  const bytes = new Uint8Array(length);
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = '';
  for (let i = 0; i < length; i++) {
    out += ALPHANUM[bytes[i] % ALPHANUM.length];
  }
  return out;
}

function randomDigits(length: number): string {
  const bytes = new Uint8Array(length);
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = '';
  for (let i = 0; i < length; i++) {
    out += String(bytes[i] % 10);
  }
  return out;
}

function sanitizeCodePart(input: string, maxLen: number, fallback: string): string {
  const cleaned = input
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '')
    .slice(0, maxLen);
  return cleaned || fallback;
}

/**
 * Generates a readable, collision-resistant SmartRun SKU.
 * Example: SR-EL-HAV-8K4M2
 */
export function generateSmartSku(params: {
  brand?: string;
  category: ProductCategory;
  name?: string;
}): string {
  const catCode = params.category === 'electrical' ? 'EL' : 'CN';
  const brandCode = sanitizeCodePart(params.brand || params.name || '', 3, 'GEN');
  const suffix = randomToken(5);
  return `SR-${catCode}-${brandCode}-${suffix}`;
}

/**
 * Generates a Google Merchant Center-compatible Manufacturer Part Number (MPN).
 * Example: HAV-EL-9P3R7
 */
export function generateSmartMpn(params: {
  brand?: string;
  category: ProductCategory;
  name?: string;
}): string {
  const brandCode = sanitizeCodePart(params.brand || params.name || '', 4, 'GEN');
  const catCode = params.category === 'electrical' ? 'EL' : 'CN';
  const suffix = randomToken(5);
  return `${brandCode}-${catCode}-${suffix}`;
}

/**
 * Computes the official GS1 Modulo-10 check digit for numeric GTIN bodies
 * (works for GTIN-8, UPC-12, EAN-13, GTIN-14 bodies without the check digit).
 */
export function computeGs1CheckDigit(bodyDigits: string): string {
  const digits = bodyDigits.replace(/\D/g, '');
  if (!digits) return '0';
  let sum = 0;
  // Starting from the rightmost digit of the body, weights alternate 3, 1, 3, 1...
  for (let i = 0; i < digits.length; i++) {
    const digit = parseInt(digits[digits.length - 1 - i], 10);
    sum += i % 2 === 0 ? digit * 3 : digit;
  }
  const mod = sum % 10;
  return String(mod === 0 ? 0 : 10 - mod);
}

/**
 * Validates whether a barcode string is a structurally valid GS1 GTIN
 * (8, 12, 13, or 14 numeric digits with a valid Modulo-10 check digit).
 */
export function isValidGtin(code: string): boolean {
  const digits = code.replace(/[\s-]/g, '');
  if (!/^\d+$/.test(digits)) return false;
  if (![8, 12, 13, 14].includes(digits.length)) return false;
  const body = digits.slice(0, -1);
  const check = digits.slice(-1);
  return computeGs1CheckDigit(body) === check;
}

/**
 * Detects whether a GTIN uses the GS1 restricted circulation prefix (200-299),
 * intended strictly for internal store/warehouse barcodes.
 */
export function isInternalGtinPrefix(code: string): boolean {
  const digits = code.replace(/[\s-]/g, '');
  return digits.length === 13 && /^2\d{2}/.test(digits);
}

/**
 * Generates a valid GS1 internal-use EAN-13 barcode using restricted circulation prefix 200.
 * Never collides with globally registered manufacturer GTINs.
 */
export function generateInternalEan13(): string {
  const body = `200${randomDigits(9)}`;
  const checkDigit = computeGs1CheckDigit(body);
  return `${body}${checkDigit}`;
}

/**
 * Cleans an India GST HSN code to digits only (max 8 digits).
 */
export function normalizeHsnCode(input: string): string {
  return input.replace(/\D/g, '').slice(0, 8);
}

/**
 * Suggests a valid Google Product Category path based on product category and subcategory.
 */
export function suggestGoogleCategory(
  category: ProductCategory,
  subcategory?: string,
  name?: string
): string {
  const text = `${subcategory || ''} ${name || ''}`.toLowerCase();

  if (category === 'electrical') {
    if (/wire|cable|cord/.test(text)) {
      return 'Hardware > Electrical > Electrical Wires & Cables';
    }
    if (/switch|socket|plate|modular/.test(text)) {
      return 'Hardware > Electrical > Electrical Switches & Outlets';
    }
    if (/mcb|rccb|db|breaker|distribution|isolator/.test(text)) {
      return 'Hardware > Electrical > Circuit Breakers & Panels';
    }
    if (/light|led|bulb|tube|panel|flood|lamp/.test(text)) {
      return 'Home & Garden > Lighting';
    }
    if (/fan|exhaust|cooler/.test(text)) {
      return 'Home & Garden > Household Appliances > Climate Control Appliances > Fans';
    }
    if (/conduit|pipe|casing|trunking/.test(text)) {
      return 'Hardware > Electrical > Electrical Conduit';
    }
    return 'Hardware > Electrical';
  }

  if (/cement|concrete|mortar|admixture/.test(text)) {
    return 'Hardware > Building Materials > Cement & Concrete';
  }
  if (/steel|tmt|rod|bar|rebar|mesh/.test(text)) {
    return 'Hardware > Building Materials > Metalwork';
  }
  if (/paint|primer|putty|emulsion|enamel/.test(text)) {
    return 'Hardware > Building Consumables > Painting Consumables > Paint';
  }
  if (/pipe|pvc|cpvc|upvc|valve|plumb|tap|faucet/.test(text)) {
    return 'Hardware > Plumbing';
  }
  if (/tile|marble|granite|adhesive|grout/.test(text)) {
    return 'Hardware > Building Materials > Flooring & Tiles';
  }
  if (/waterproof|sealant|silicone/.test(text)) {
    return 'Hardware > Building Consumables > Hardware Glue & Adhesives';
  }
  return 'Hardware > Building Materials';
}

function getSpecValue(
  specs: Product['specifications'] | SpecificationItem[] | undefined,
  aliases: string[]
): string {
  if (!specs) return '';
  if (Array.isArray(specs)) {
    for (const item of specs) {
      if (item && typeof item === 'object') {
        const rawKey = String((item as any).key || (item as any).label || (item as any).name || '')
          .trim()
          .toLowerCase();
        if (aliases.includes(rawKey)) {
          return String((item as any).value ?? '').trim();
        }
      }
    }
  } else if (typeof specs === 'object') {
    for (const [k, v] of Object.entries(specs)) {
      if (aliases.includes(k.trim().toLowerCase())) {
        return String(v ?? '').trim();
      }
    }
  }
  return '';
}

/**
 * Extracts normalized product identifiers from dedicated DB columns first,
 * falling back seamlessly to specifications array/object when columns aren't migrated yet.
 */
export function extractProductIdentifiers(product: Partial<Product>): ProductIdentifiers {
  const sku = (product.sku || getSpecValue(product.specifications, SPEC_KEY_LOOKUP.sku)).trim();
  const mpn = (product.mpn || getSpecValue(product.specifications, SPEC_KEY_LOOKUP.mpn)).trim();
  const gtin = (product.gtin || getSpecValue(product.specifications, SPEC_KEY_LOOKUP.gtin)).trim();
  const hsn_code = (
    product.hsn_code || getSpecValue(product.specifications, SPEC_KEY_LOOKUP.hsn_code)
  ).trim();
  const google_product_category = (
    product.google_product_category ||
    getSpecValue(product.specifications, SPEC_KEY_LOOKUP.google_product_category)
  ).trim();

  let identifier_exists: boolean;
  if (typeof product.identifier_exists === 'boolean') {
    identifier_exists = product.identifier_exists;
  } else {
    const rawFlag = getSpecValue(product.specifications, SPEC_KEY_LOOKUP.identifier_exists).toLowerCase();
    if (rawFlag === 'no' || rawFlag === 'false') {
      identifier_exists = false;
    } else if (rawFlag === 'yes' || rawFlag === 'true') {
      identifier_exists = true;
    } else {
      identifier_exists = Boolean(gtin || (product.brand && mpn));
    }
  }

  return {
    sku,
    mpn,
    gtin,
    hsn_code,
    google_product_category,
    identifier_exists,
  };
}

/**
 * Strips managed identifier keys from a specifications array so they aren't duplicated
 * in the generic specifications editor.
 */
export function stripIdentifierSpecs(specs: SpecificationItem[]): SpecificationItem[] {
  const allAliases = new Set(Object.values(SPEC_KEY_LOOKUP).flat());
  return specs.filter((s) => !allAliases.has(s.key.trim().toLowerCase()));
}

/**
 * Merges identifier fields into a clean specifications array for zero-migration persistence.
 */
export function mergeIdentifiersIntoSpecs(
  specs: Array<{ key: string; value: string }>,
  ids: ProductIdentifiers
): Array<{ key: string; value: string }> {
  const allAliases = new Set(Object.values(SPEC_KEY_LOOKUP).flat());
  const base = specs.filter((s) => !allAliases.has(s.key.trim().toLowerCase()));

  const additions: Array<{ key: string; value: string }> = [];
  if (ids.sku.trim()) additions.push({ key: IDENTIFIER_SPEC_KEYS.sku, value: ids.sku.trim() });
  if (ids.mpn.trim()) additions.push({ key: IDENTIFIER_SPEC_KEYS.mpn, value: ids.mpn.trim() });
  if (ids.gtin.trim()) additions.push({ key: IDENTIFIER_SPEC_KEYS.gtin, value: ids.gtin.trim() });
  if (ids.hsn_code.trim()) {
    additions.push({ key: IDENTIFIER_SPEC_KEYS.hsn_code, value: ids.hsn_code.trim() });
  }
  if (ids.google_product_category.trim()) {
    additions.push({
      key: IDENTIFIER_SPEC_KEYS.google_product_category,
      value: ids.google_product_category.trim(),
    });
  }
  additions.push({
    key: IDENTIFIER_SPEC_KEYS.identifier_exists,
    value: ids.identifier_exists ? 'yes' : 'no',
  });

  return [...base, ...additions];
}

/**
 * Returns true if a Supabase/PostgREST error indicates missing identifier columns on products table.
 */
export function isMissingIdentifierColumnError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; message?: string; details?: string };
  const code = err.code || '';
  const text = `${err.message || ''} ${err.details || ''}`.toLowerCase();
  const isMissingCol =
    code === 'PGRST204' ||
    code === '42703' ||
    (text.includes('column') && (text.includes('does not exist') || text.includes('schema cache')));
  if (!isMissingCol) return false;
  return (
    text.includes('sku') ||
    text.includes('mpn') ||
    text.includes('gtin') ||
    text.includes('hsn_code') ||
    text.includes('google_product_category') ||
    text.includes('identifier_exists')
  );
}
