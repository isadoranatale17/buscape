import unittest
from core.models import Offer
from core.cet_calculator import CETCalculator

class TestCETCalculator(unittest.TestCase):
    def test_calculate_effective_price_formula(self):
        # Base: 3000 + Frete: 50 - Cashback: 60 - Cupom: 100 = 2890
        cet = CETCalculator.calculate_effective_price(
            cash_price=3000.0,
            shipping_cost=50.0,
            cashback_amount=60.0,
            coupon_amount=100.0
        )
        self.assertEqual(cet, 2890.0)

    def test_cet_never_negative(self):
        # Se descontos superarem preço, resultado não fica negativo
        cet = CETCalculator.calculate_effective_price(
            cash_price=50.0,
            shipping_cost=0.0,
            cashback_amount=100.0,
            coupon_amount=50.0
        )
        self.assertEqual(cet, 0.0)

    def test_shipping_estimation_by_cep(self):
        # SP (01001-000)
        sp_res = CETCalculator.estimate_shipping_by_cep("01001-000", "Amazon BR")
        self.assertEqual(sp_res["cost"], 0.0)  # Amazon frete grátis SP

        # RJ (20000-000)
        rj_res = CETCalculator.estimate_shipping_by_cep("20000-000", "Casas Bahia")
        self.assertEqual(rj_res["cost"], 22.90)

        # Norte (69000-000)
        norte_res = CETCalculator.estimate_shipping_by_cep("69000-000", "Kabum")
        self.assertEqual(norte_res["cost"], 59.90)

    def test_apply_cet_to_offer(self):
        offer = Offer(
            id="1",
            store_name="Magalu",
            seller="Magazine Luiza",
            is_official_seller=True,
            title="iPhone 15",
            cash_price=4500.0,
            installment_price=5000.0,
            installments_count=10,
            installment_value=500.0,
            shipping_cost=30.0,
            shipping_time_days=3,
            cashback_amount=90.0,
            coupon_amount=50.0
        )
        CETCalculator.apply_cet_to_offer(offer)
        # 4500 + 30 - 90 - 50 = 4390.0
        self.assertEqual(offer.effective_price, 4390.0)

if __name__ == "__main__":
    unittest.main()
