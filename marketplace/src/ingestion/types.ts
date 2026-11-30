// Tipos e Interfaces do Pipeline de Ingestão do PricePulse

export interface RawOfferPayload {
  merchantId: string;
  merchantName: string;
  skuMerchant: string;
  rawTitle: string;
  description?: string;
  ean?: string;
  gtin?: string;
  cashPrice: number;
  installmentPrice: number;
  installmentsCount: number;
  shippingBaseEstimate: number;
  affiliateUrl: string;
  directProductUrl: string;
  inStock: boolean;
  categoryHint?: string;
}

export interface ExtractedAttributes {
  brand?: string;
  model?: string;
  capacity?: string;
  voltage?: '110V' | '220V' | 'BIVOLT';
  color?: string;
  isAccessory: boolean;
  normalizedTitle: string;
}

export type MatchConfidenceLevel = 'EXACT_EAN' | 'HIGH_SIMILARITY' | 'MEDIUM_SIMILARITY' | 'UNMATCHED';

export interface MatchingResult {
  canonicalProductId?: string;
  confidence: MatchConfidenceLevel;
  similarityScore: number;
  isMatched: boolean;
  isQuarantined: boolean;
  quarantineReason?: string;
  matchedBy: 'EAN' | 'COSINE_EMBEDDING' | 'NONE';
}

export interface IngestionJobResult {
  totalProcessed: number;
  matchedCount: number;
  quarantinedCount: number;
  dlqCount: number;
  errors: Array<{ sku: string; error: string }>;
}
