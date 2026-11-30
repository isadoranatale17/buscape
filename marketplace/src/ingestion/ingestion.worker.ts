import { RawOfferPayload, IngestionJobResult } from './types';
import { ProductMatchingEngine, CanonicalProductCandidate } from './matching-engine';

export interface DeadLetterItem {
  payload: RawOfferPayload;
  failureReason: string;
  failedAt: Date;
  retryCount: number;
}

export class IngestionWorker {
  private deadLetterQueue: DeadLetterItem[] = [];

  /**
   * Processa um lote (batch) de ofertas vindas de XML/CSV de afiliados ou scrapers
   */
  public async processBatch(
    offers: RawOfferPayload[],
    catalogCandidates: CanonicalProductCandidate[],
    embeddingProvider: (text: string) => Promise<number[]>
  ): Promise<IngestionJobResult> {
    let matchedCount = 0;
    let quarantinedCount = 0;
    let dlqCount = 0;
    const errors: Array<{ sku: string; error: string }> = [];

    for (const offer of offers) {
      try {
        // Validação sanitária de entrada
        if (!offer.rawTitle || offer.cashPrice <= 0 || !offer.skuMerchant) {
          this.sendToDLQ(offer, 'Dados obrigatórios ausentes ou preço zero/negativo');
          dlqCount++;
          continue;
        }

        // Geração de embedding para fallback se EAN não existir
        let embedding: number[] | null = null;
        if (!offer.ean) {
          try {
            embedding = await embeddingProvider(offer.rawTitle);
          } catch (embedError) {
            console.warn(`[Embedding Warning] Falha na vetorização para SKU ${offer.skuMerchant}`);
          }
        }

        // Executar Engine de Matching
        const matchResult = ProductMatchingEngine.matchOffer(offer, embedding, catalogCandidates);

        if (matchResult.isMatched) {
          matchedCount++;
          if (matchResult.isQuarantined) {
            quarantinedCount++;
            console.warn(`[Quarentena] SKU ${offer.skuMerchant} retido: ${matchResult.quarantineReason}`);
          } else {
            // Em produção: prisma.offer.upsert(...) e gravação em price_histories
          }
        } else {
          // Produto novo ainda não catalogado -> Criar tarefa de enriquecimento de catálogo
        }
      } catch (err: any) {
        errors.push({ sku: offer.skuMerchant, error: err.message || 'Erro inesperado' });
        this.sendToDLQ(offer, err.message);
        dlqCount++;
      }
    }

    return {
      totalProcessed: offers.length,
      matchedCount,
      quarantinedCount,
      dlqCount,
      errors
    };
  }

  private sendToDLQ(payload: RawOfferPayload, reason: string): void {
    this.deadLetterQueue.push({
      payload,
      failureReason: reason,
      failedAt: new Date(),
      retryCount: 1
    });
  }

  public getDLQ(): DeadLetterItem[] {
    return this.deadLetterQueue;
  }
}
