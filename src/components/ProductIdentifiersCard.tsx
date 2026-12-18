import React from 'react';
import {
  Barcode,
  RefreshCw,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Info,
} from 'lucide-react';
import type { ProductCategory } from '../types';
import {
  ProductIdentifiers,
  generateSmartSku,
  generateSmartMpn,
  generateInternalEan13,
  isValidGtin,
  isInternalGtinPrefix,
  normalizeHsnCode,
  suggestGoogleCategory,
} from '../lib/productIdentifiers';

interface ProductIdentifiersCardProps {
  value: ProductIdentifiers;
  onChange: (next: ProductIdentifiers) => void;
  name: string;
  brand: string;
  category: ProductCategory;
  subcategory: string;
}

const GOOGLE_CATEGORY_SUGGESTIONS = [
  'Hardware > Electrical',
  'Hardware > Electrical > Electrical Wires & Cables',
  'Hardware > Electrical > Electrical Switches & Outlets',
  'Hardware > Electrical > Circuit Breakers & Panels',
  'Hardware > Electrical > Electrical Conduit',
  'Home & Garden > Lighting',
  'Home & Garden > Household Appliances > Climate Control Appliances > Fans',
  'Hardware > Building Materials',
  'Hardware > Building Materials > Cement & Concrete',
  'Hardware > Building Materials > Metalwork',
  'Hardware > Building Materials > Flooring & Tiles',
  'Hardware > Building Consumables > Painting Consumables > Paint',
  'Hardware > Building Consumables > Hardware Glue & Adhesives',
  'Hardware > Plumbing',
];

export function ProductIdentifiersCard({
  value,
  onChange,
  name,
  brand,
  category,
  subcategory,
}: ProductIdentifiersCardProps) {
  const gtinClean = value.gtin.replace(/[\s-]/g, '');
  const hasGtin = gtinClean.length > 0;
  const gtinValid = hasGtin && isValidGtin(gtinClean);
  const gtinIsInternal = hasGtin && isInternalGtinPrefix(gtinClean);

  const handleAutoAllotAll = () => {
    const nextSku = generateSmartSku({ brand, category, name });
    const nextMpn = generateSmartMpn({ brand, category, name });
    const nextGoogleCategory =
      value.google_product_category.trim() ||
      suggestGoogleCategory(category, subcategory, name);

    onChange({
      ...value,
      sku: nextSku,
      mpn: nextMpn,
      google_product_category: nextGoogleCategory,
      identifier_exists: Boolean(value.gtin.trim() || (brand.trim() && nextMpn)),
    });
  };

  const handleRegenerateSku = () => {
    onChange({
      ...value,
      sku: generateSmartSku({ brand, category, name }),
    });
  };

  const handleRegenerateMpn = () => {
    const nextMpn = generateSmartMpn({ brand, category, name });
    onChange({
      ...value,
      mpn: nextMpn,
      identifier_exists: Boolean(value.gtin.trim() || (brand.trim() && nextMpn)),
    });
  };

  const handleGenerateInternalBarcode = () => {
    onChange({
      ...value,
      gtin: generateInternalEan13(),
      identifier_exists: true,
    });
  };

  const handleSuggestCategory = () => {
    onChange({
      ...value,
      google_product_category: suggestGoogleCategory(category, subcategory, name),
    });
  };

  return (
    <div className="bg-white p-6 border border-[#1a1716]/10 shadow-2xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1a1716]/10 pb-3">
        <div>
          <h2 className="font-mono text-xs uppercase tracking-wider font-bold text-[#1a1716] flex items-center gap-2">
            <Barcode className="w-4 h-4 text-[#2e4a3d]" />
            Google Merchant &amp; Catalog Identifiers
          </h2>
          <p className="text-[10px] font-mono text-[#1a1716]/55 mt-0.5">
            Retail products use SKU, MPN, GTIN (EAN-13 / UPC), and HSN — not financial ISIN codes.
          </p>
        </div>

        <button
          id="btn-auto-allot-identifiers"
          type="button"
          onClick={handleAutoAllotAll}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#2e4a3d] hover:bg-[#233a30] text-white font-mono text-[10px] uppercase tracking-wider font-semibold transition cursor-pointer self-start sm:self-auto"
        >
          <Sparkles className="w-3 h-3" />
          Auto-Allot Codes
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* SKU */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label
              htmlFor="input-product-sku"
              className="block font-mono text-[10px] uppercase tracking-wider font-semibold text-[#1a1716]/80"
            >
              SKU (Store Item ID)
            </label>
            <button
              type="button"
              onClick={handleRegenerateSku}
              className="inline-flex items-center gap-1 font-mono text-[10px] text-[#2e4a3d] hover:underline cursor-pointer"
              title="Generate a fresh unique SKU"
            >
              <RefreshCw className="w-2.5 h-2.5" />
              Allot
            </button>
          </div>
          <input
            id="input-product-sku"
            type="text"
            placeholder="e.g. SR-EL-HAV-8K4M2"
            value={value.sku}
            onChange={(e) =>
              onChange({
                ...value,
                sku: e.target.value.toUpperCase().replace(/[^A-Z0-9._-]/g, ''),
              })
            }
            className="w-full text-xs font-mono font-semibold uppercase tracking-wider px-3.5 py-2.5 bg-white border border-[#1a1716]/15 focus:outline-none focus:border-[#2e4a3d]"
          />
        </div>

        {/* MPN */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label
              htmlFor="input-product-mpn"
              className="block font-mono text-[10px] uppercase tracking-wider font-semibold text-[#1a1716]/80"
            >
              MPN (Manufacturer Part No.)
            </label>
            <button
              type="button"
              onClick={handleRegenerateMpn}
              className="inline-flex items-center gap-1 font-mono text-[10px] text-[#2e4a3d] hover:underline cursor-pointer"
              title="Generate a fresh MPN"
            >
              <RefreshCw className="w-2.5 h-2.5" />
              Allot
            </button>
          </div>
          <input
            id="input-product-mpn"
            type="text"
            placeholder="e.g. HAV-EL-9P3R7"
            value={value.mpn}
            onChange={(e) => {
              const nextMpn = e.target.value.toUpperCase().replace(/[^A-Z0-9._/-]/g, '');
              onChange({
                ...value,
                mpn: nextMpn,
                identifier_exists: Boolean(value.gtin.trim() || (brand.trim() && nextMpn)),
              });
            }}
            className="w-full text-xs font-mono font-semibold uppercase tracking-wider px-3.5 py-2.5 bg-white border border-[#1a1716]/15 focus:outline-none focus:border-[#2e4a3d]"
          />
        </div>

        {/* GTIN / EAN-13 */}
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="input-product-gtin"
              className="block font-mono text-[10px] uppercase tracking-wider font-semibold text-[#1a1716]/80"
            >
              GTIN / EAN-13 Barcode
            </label>
            <button
              type="button"
              onClick={handleGenerateInternalBarcode}
              className="inline-flex items-center gap-1 font-mono text-[10px] text-[#2e4a3d] hover:underline cursor-pointer"
              title="Generate a valid GS1 internal-use EAN-13 (200-prefix)"
            >
              <Barcode className="w-2.5 h-2.5" />
              Gen Internal EAN-13
            </button>
          </div>
          <input
            id="input-product-gtin"
            type="text"
            inputMode="numeric"
            placeholder="Manufacturer barcode (8/12/13/14 digits)"
            value={value.gtin}
            onChange={(e) => {
              const cleaned = e.target.value.replace(/\D/g, '').slice(0, 14);
              onChange({
                ...value,
                gtin: cleaned,
                identifier_exists: Boolean(cleaned || (brand.trim() && value.mpn.trim())),
              });
            }}
            className={`w-full text-xs font-mono font-semibold tracking-wider px-3.5 py-2.5 bg-white border focus:outline-none ${
              hasGtin && !gtinValid
                ? 'border-rose-400 focus:border-rose-600'
                : 'border-[#1a1716]/15 focus:border-[#2e4a3d]'
            }`}
          />
          {hasGtin && (
            <div
              className={`font-mono text-[10px] flex items-center gap-1 ${
                gtinValid ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {gtinValid ? (
                <>
                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                  <span>
                    {gtinIsInternal
                      ? 'Valid GS1 internal EAN-13 (200-prefix — store/warehouse use)'
                      : 'Valid GS1 check digit'}
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                  <span>Enter 8, 12, 13, or 14 digits with a valid GS1 check digit.</span>
                </>
              )}
            </div>
          )}
        </div>

        {/* HSN Code */}
        <div className="space-y-1">
          <label
            htmlFor="input-product-hsn"
            className="block font-mono text-[10px] uppercase tracking-wider font-semibold text-[#1a1716]/80"
          >
            HSN Code (GST India)
          </label>
          <input
            id="input-product-hsn"
            type="text"
            inputMode="numeric"
            placeholder="e.g. 8544 (wires), 2523 (cement)"
            value={value.hsn_code}
            onChange={(e) =>
              onChange({
                ...value,
                hsn_code: normalizeHsnCode(e.target.value),
              })
            }
            className="w-full text-xs font-mono font-semibold tracking-wider px-3.5 py-2.5 bg-white border border-[#1a1716]/15 focus:outline-none focus:border-[#2e4a3d]"
          />
        </div>

        {/* Google Product Category */}
        <div className="sm:col-span-2 space-y-1">
          <div className="flex items-center justify-between">
            <label
              htmlFor="input-google-product-category"
              className="block font-mono text-[10px] uppercase tracking-wider font-semibold text-[#1a1716]/80"
            >
              Google Product Category
            </label>
            <button
              type="button"
              onClick={handleSuggestCategory}
              className="font-mono text-[10px] text-[#2e4a3d] hover:underline cursor-pointer"
            >
              Auto-suggest from category
            </button>
          </div>
          <input
            id="input-google-product-category"
            type="text"
            list="google-category-suggestions"
            placeholder="e.g. Hardware > Electrical > Electrical Wires & Cables"
            value={value.google_product_category}
            onChange={(e) =>
              onChange({
                ...value,
                google_product_category: e.target.value,
              })
            }
            className="w-full text-xs px-3.5 py-2.5 bg-white border border-[#1a1716]/15 focus:outline-none focus:border-[#2e4a3d]"
          />
          <datalist id="google-category-suggestions">
            {GOOGLE_CATEGORY_SUGGESTIONS.map((opt) => (
              <option key={opt} value={opt} />
            ))}
          </datalist>
        </div>
      </div>

      {/* Google Merchant identifier_exists toggle & guidance */}
      <div className="p-3 bg-[#f2efeb]/80 border border-[#1a1716]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2 text-[10px] font-mono text-[#1a1716]/70 leading-relaxed">
          <Info className="w-3.5 h-3.5 text-[#2e4a3d] shrink-0 mt-0.5" />
          <span>
            For Google Merchant Center, use the manufacturer&apos;s real GTIN when available, or pair{' '}
            <strong className="text-[#1a1716]">Brand + MPN</strong>. For unbarcoded custom items, set{' '}
            <code className="font-semibold text-[#2e4a3d]">identifier_exists</code> to{' '}
            <strong className="text-[#1a1716]">no</strong> instead of submitting an internal 200-prefix barcode.
          </span>
        </div>

        <label className="inline-flex items-center gap-2 shrink-0 font-mono text-[10px] uppercase font-bold text-[#1a1716] cursor-pointer">
          <input
            type="checkbox"
            checked={value.identifier_exists}
            onChange={(e) =>
              onChange({
                ...value,
                identifier_exists: e.target.checked,
              })
            }
            className="accent-[#2e4a3d] w-3.5 h-3.5 cursor-pointer"
          />
          <span>identifier_exists: {value.identifier_exists ? 'yes' : 'no'}</span>
        </label>
      </div>
    </div>
  );
}
