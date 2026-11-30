import { RawOfferPayload, MatchingResult, ExtractedAttributes } from './types';
import { AttributeNormalizer } from './normalizer';

export interface CanonicalProductCandidate {
  id: string;
  title: string;
  brand: string;
  ean?: string;
  gtin?: string;
  avgHistoricalPrice: number;
  embedding: number[];
  specifications: Record<string, any>;
}

export class ProductMatchingEngine {
  private static readonly COSINE_SIMILARITY_THRESHOLD = 0.88; // 88% de proximidade semântica
  private static readonly MAX_PRICE_VARIATION_PERCENT = 0.60; // 60% de desvio da média

  /**
   * Calcula o Cosseno de Similaridade entre dois vetores numéricos
   */
  public static calculateCosineSimilarity(vecA: number[], vecB: number[]): number {
    if (vecA.length !== vecB.length || vecA.length === 0) return 0;
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }

    if (normA === 0 || normB === 0) return 0;
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  /**
   * Executa o Pipeline de Matching: EAN -> Embeddings -> Quarentena
   */
  public static matchOffer(
    rawOffer: RawOfferPayload,
    offerEmbedding: number[] | null,
    catalogCandidates: CanonicalProductCandidate[]
  ): MatchingResult {
    const extracted = AttributeNormalizer.extract(rawOffer.rawTitle, rawOffer.description);

    // Regra Anti-Fraude I: Acessório disfarçado de produto principal
    if (extracted.isAccessory) {
      return {
        confidence: 'UNMATCHED',
        similarityScore: 0,
        isMatched: false,
        isQuarantined: true,
        quarantineReason: 'Detectado anúncio de acessório/peça de reposição (Anti-Mismatch)',
        matchedBy: 'NONE'
      };
    }

    // ETAPA 1: Verificação por EAN / GTIN (Match Exato Determinístico)
    if (rawOffer.ean && rawOffer.ean.trim().length >= 8) {
      const eanMatch = catalogCandidates.find(c => c.ean === rawOffer.ean?.trim());
      if (eanMatch) {
        return this.validateQuarantine(rawOffer, extracted, eanMatch, 1.0, 'EAN');
      }
    }

    // ETAPA 2: Fallback via Cosine Similarity (Busca Vetorial via pgvector)
    if (offerEmbedding && offerEmbedding.length > 0) {
      let bestCandidate: CanonicalProductCandidate | null = null;
      let highestSimilarity = 0;

      for (const candidate of catalogCandidates) {
        const similarity = this.calculateCosineSimilarity(offerEmbedding, candidate.embedding);
        if (similarity > highestSimilarity) {
          highestSimilarity = similarity;
          bestCandidate = candidate;
        }
      }

      if (bestCandidate && highestSimilarity >= this.COSINE_SIMILARITY_THRESHOLD) {
        return this.validateQuarantine(rawOffer, extracted, bestCandidate, highestSimilarity, 'COSINE_EMBEDDING');
      }
    }

    // Se nenhuma correspondência atingiu os critérios
    return {
      confidence: 'UNMATCHED',
      similarityScore: 0,
      isMatched: false,
      isQuarantined: false,
      matchedBy: 'NONE'
    };
  }

  /**
   * ETAPA 4: Validação da Regra de Quarentena
   */
  private static validateQuarantine(
    offer: RawOfferPayload,
    extracted: ExtractedAttributes,
    canonical: CanonicalProductCandidate,
    similarity: number,
    matchedBy: 'EAN' | 'COSINE_EMBEDDING'
  ): MatchingResult {
    const avgPrice = canonical.avgHistoricalPrice;

    // Regra 1: Desvio de preço superior a 60% da média histórica
    if (avgPrice > 0) {
      const priceRatio = Math.abs(offer.cashPrice - avgPrice) / avgPrice;
      if (priceRatio > this.MAX_PRICE_VARIATION_PERCENT) {
        return {
          canonicalProductId: canonical.id,
          confidence: matchedBy === 'EAN' ? 'EXACT_EAN' : 'HIGH_SIMILARITY',
          similarityScore: similarity,
          isMatched: true,
          isQuarantined: true,
          quarantineReason: `Desvio de preço de ${(priceRatio * 100).toFixed(1)}% em relação à média histórica (R$ ${avgPrice.toFixed(2)})`,
          matchedBy
        };
      }
    }

    // Regra 2: Conflito de Voltagem explícita (ex: produto é 220V mas oferta é 110V)
    if (
      extracted.voltage &&
      canonical.specifications?.voltage &&
      extracted.voltage !== 'BIVOLT' &&
      canonical.specifications.voltage !== 'BIVOLT' &&
      extracted.voltage !== canonical.specifications.voltage
    ) {
      return {
        canonicalProductId: canonical.id,
        confidence: 'MEDIUM_SIMILARITY',
        similarityScore: similarity,
        isMatched: true,
        isQuarantined: true,
        quarantineReason: `Incompatibilidade de voltagem: Oferta é ${extracted.voltage}, mas catálogo é ${canonical.specifications.voltage}`,
        matchedBy
      };
    }

    // Oferta limpa e aprovada para publicação
    return {
      canonicalProductId: canonical.id,
      confidence: matchedBy === 'EAN' ? 'EXACT_EAN' : 'HIGH_SIMILARITY',
      similarityScore: similarity,
      isMatched: true,
      isQuarantined: false,
      matchedBy
    };
  }
}
