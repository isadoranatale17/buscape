import statistics
from typing import List, Tuple, Dict, Any
from .models import Offer

class AnomalyDetector:
    """
    Rigor Anti-Fraude e Detecção de Anomalias de Preço:
    1. Calcula a mediana dos preços confiáveis.
    2. Se uma oferta estiver > 40% abaixo da mediana, sinaliza:
       [⚠️ ALERTA DE PREÇO ATÍPICO]
       com verificação de suspeita de golpe, erro de precificação,
       produto usado ou acessório.
    3. Sinaliza se o vendedor (seller) é marketplace não oficial.
    """

    ANOMALY_THRESHOLD = 0.40  # 40% abaixo da mediana

    @classmethod
    def calculate_median(cls, offers: List[Offer]) -> float:
        """Calcula a mediana dos preços à vista de ofertas válidas."""
        if not offers:
            return 0.0
        prices = [o.cash_price for o in offers if o.cash_price > 0]
        if not prices:
            return 0.0
        return round(float(statistics.median(prices)), 2)

    @classmethod
    def analyze_offers(cls, offers: List[Offer]) -> Tuple[List[Offer], float, int]:
        """
        Analisa a lista de ofertas, detectando anomalias e sellers de marketplace.
        Retorna (ofertas_atualizadas, mediana, total_anomalias).
        """
        if not offers:
            return offers, 0.0, 0

        # Calcular mediana com ofertas que não são obviamente acessórios (preço mínimo de sanidade)
        valid_prices = [o.cash_price for o in offers if o.cash_price > 10.0]
        if not valid_prices:
            return offers, 0.0, 0

        median_price = statistics.median(valid_prices)
        anomaly_count = 0

        for offer in offers:
            # 1. Checagem de anomalia de preço (> 40% abaixo da mediana)
            if median_price > 0 and offer.cash_price > 0:
                discount_from_median = (median_price - offer.cash_price) / median_price
                if discount_from_median >= cls.ANOMALY_THRESHOLD:
                    offer.is_anomaly = True
                    anomaly_count += 1
                    reasons = []
                    reasons.append(f"{round(discount_from_median * 100, 1)}% abaixo da mediana de R$ {median_price:.2f}")
                    
                    if not offer.is_official_seller:
                        reasons.append("Vendedor terceiro sem selo oficial (possível risco de anúncio falso)")
                    if offer.condition != "Novo":
                        reasons.append(f"Produto em estado '{offer.condition}'")
                    else:
                        reasons.append("Risco de erro sistêmico de precificação (bug) ou anúncio enganoso")

                    offer.anomaly_reason = " | ".join(reasons)

            # 2. Checagem de reputação do Seller
            if not offer.is_official_seller:
                if not offer.anomaly_reason and offer.reputation_score < 3.8:
                    offer.anomaly_reason = f"Seller com avaliação baixa ({offer.reputation_score}/5.0)"

        return offers, round(median_price, 2), anomaly_count

    @classmethod
    def evaluate_market_status(cls, offers: List[Offer], median_price: float) -> Tuple[str, str, List[str], str]:
        """
        Gera os Insights do Especialista:
        - Análise de histórico / momento (em queda, na média, inflacionado)
        - Pontos de atenção (voltagem, garantia, sellers terceiros)
        - Recomendação de compra
        """
        if not offers:
            return "na_media", "Dados insuficientes para análise.", [], "Aguarde novas ofertas."

        cheapest = min(offers, key=lambda o: o.effective_price)
        diff_pct = ((median_price - cheapest.cash_price) / median_price * 100) if median_price > 0 else 0

        # Análise de momento
        if diff_pct > 15 and not cheapest.is_anomaly:
            status = "em_queda"
            status_desc = f"Momento excelente para compra! A melhor oferta legítima está {diff_pct:.1f}% mais barata que a média do mercado."
        elif diff_pct < -5:
            status = "inflacionado"
            status_desc = "Preços em alta no mercado no momento. Recomendamos monitorar antes de comprar."
        else:
            status = "na_media"
            status_desc = "Preços estáveis, alinhados com o valor histórico habitual da categoria."

        # Pontos de Atenção
        attention_points = []
        # Voltagem
        voltages_in_offers = {o.voltage for o in offers if o.voltage}
        if len(voltages_in_offers) > 1:
            attention_points.append("Atenção à Voltagem: Há ofertas tanto em 110V/127V quanto em 220V nesta comparação. Confirme a rede elétrica de sua residência antes de fechar o pedido.")

        # Sellers terceirizados
        third_party_count = sum(1 for o in offers if not o.is_official_seller)
        if third_party_count > 0:
            attention_points.append(f"Marketplace: {third_party_count} oferta(s) são de vendedores parceiros. Verifique a política de devolução e prazo de garantia.")

        # Frete
        free_shipping_count = sum(1 for o in offers if o.shipping_free or o.shipping_cost == 0)
        if free_shipping_count > 0:
            attention_points.append("Frete Grátis disponível em lojas selecionadas para a sua região.")

        # Recomendação de compra
        if cheapest.is_anomaly:
            recommendation = (
                f"Atenção: A oferta de menor valor na {cheapest.store_name} está com alerta de preço atípico "
                f"({cheapest.anomaly_reason}). Sugerimos optar pela melhor oferta verificada sem anomalia."
            )
        else:
            recommendation = (
                f"A melhor compra atual é na {cheapest.store_name} por R$ {cheapest.effective_price:.2f} (CET), "
                f"oferecendo a melhor relação entre segurança, preço e condições de pagamento."
            )

        return status, status_desc, attention_points, recommendation
