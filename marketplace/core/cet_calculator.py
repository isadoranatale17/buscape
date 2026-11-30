from typing import Optional, Dict
from .models import Offer

class CETCalculator:
    """
    Cálculo de Custo Efetivo Total (CET):
    Fórmula:
    Preço Efetivo = Preço Base + Frete Estimado - Cashback Confirmado - Cupom Aplicável
    """

    @staticmethod
    def calculate_effective_price(
        cash_price: float,
        shipping_cost: float = 0.0,
        cashback_amount: float = 0.0,
        coupon_amount: float = 0.0
    ) -> float:
        """Calcula o CET exato, garantindo que o valor final nunca seja menor que zero."""
        cet = cash_price + shipping_cost - cashback_amount - coupon_amount
        return max(round(cet, 2), 0.0)

    @classmethod
    def apply_cet_to_offer(cls, offer: Offer, user_shipping_override: Optional[float] = None) -> Offer:
        """Aplica o cálculo de CET sobre o objeto Offer."""
        shipping = user_shipping_override if user_shipping_override is not None else offer.shipping_cost
        
        # Se frete grátis garantido pela loja, forçar 0
        if offer.shipping_free:
            shipping = 0.0
            
        offer.shipping_cost = shipping
        offer.effective_price = cls.calculate_effective_price(
            cash_price=offer.cash_price,
            shipping_cost=shipping,
            cashback_amount=offer.cashback_amount,
            coupon_amount=offer.coupon_amount
        )
        return offer

    @staticmethod
    def estimate_shipping_by_cep(cep: str, store_name: str) -> Dict[str, float]:
        """
        Simulador de Frete baseado na região do CEP brasileiro:
        01000-000 a 19999-999: SP (Região Sudeste) -> R$ 0 a R$ 25
        20000-000 a 28999-999: RJ -> R$ 15 a R$ 35
        30000-000 a 39999-999: MG -> R$ 18 a R$ 39
        Região Sul (80000-99999) -> R$ 22 a R$ 45
        Nordeste/Centro-Oeste -> R$ 35 a R$ 65
        Norte -> R$ 49 a R$ 89
        """
        clean_cep = "".join(filter(str.isdigit, cep))
        if not clean_cep or len(clean_cep) < 2:
            return {"cost": 29.90, "days": 5, "region": "Geral"}

        first_digit = int(clean_cep[0])
        
        # Mapeamento oficial dos prefixos de CEP dos Correios
        region_map = {
            0: ("Grande SP", 14.90, 2),
            1: ("Interior SP", 19.90, 3),
            2: ("RJ e ES", 22.90, 4),
            3: ("Minas Gerais", 24.90, 4),
            4: ("Bahia e Sergipe", 39.90, 6),
            5: ("Pernambuco, AL, PB, RN", 42.90, 7),
            6: ("Ceará, PI, MA, PA, AP, AM, RR, AC", 59.90, 10),
            7: ("DF, GO, TO, MT, MS", 34.90, 5),
            8: ("Paraná e Santa Catarina", 27.90, 4),
            9: ("Rio Grande do Sul", 29.90, 4),
        }

        region_info = region_map.get(first_digit, ("Nacional", 35.00, 5))
        base_cost = region_info[1]
        days = region_info[2]

        # Lojas grandes frequentemente oferecem frete promocional para Sul/Sudeste
        if store_name in ["Amazon BR", "Mercado Livre"] and first_digit in [0, 1, 2, 3]:
            base_cost = 0.0  # Frete grátis prime / full

        return {
            "cost": base_cost,
            "days": days,
            "region": region_info[0]
        }
