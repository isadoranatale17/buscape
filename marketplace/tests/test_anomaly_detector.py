import unittest
from core.models import Offer
from core.anomaly_detector import AnomalyDetector

class TestAnomalyDetector(unittest.TestCase):
    def setUp(self):
        # Criar ofertas com mediana em torno de R$ 3000
        self.offers = [
            Offer(
                id="1", store_name="Loja A", seller="Loja Oficial", is_official_seller=True,
                title="Geladeira", cash_price=3000.0, installment_price=3000.0,
                installments_count=10, installment_value=300.0, shipping_cost=0.0,
                shipping_time_days=3
            ),
            Offer(
                id="2", store_name="Loja B", seller="Loja Oficial", is_official_seller=True,
                title="Geladeira", cash_price=3100.0, installment_price=3100.0,
                installments_count=10, installment_value=310.0, shipping_cost=0.0,
                shipping_time_days=3
            ),
            Offer(
                id="3", store_name="Loja C", seller="Loja Oficial", is_official_seller=True,
                title="Geladeira", cash_price=2900.0, installment_price=2900.0,
                installments_count=10, installment_value=290.0, shipping_cost=0.0,
                shipping_time_days=3
            ),
            # Anomalia: R$ 1200 (> 50% abaixo da mediana de 3000)
            Offer(
                id="4", store_name="Loja Suspeita", seller="Desconhecido", is_official_seller=False,
                title="Geladeira", cash_price=1200.0, installment_price=1200.0,
                installments_count=3, installment_value=400.0, shipping_cost=0.0,
                shipping_time_days=3
            )
        ]

    def test_median_calculation(self):
        median = AnomalyDetector.calculate_median(self.offers)
        # Mediana entre 1200, 2900, 3000, 3100 é 2950.0
        self.assertEqual(median, 2950.0)

    def test_anomaly_flagging(self):
        analyzed_offers, median, anomaly_count = AnomalyDetector.analyze_offers(self.offers)
        self.assertEqual(anomaly_count, 1)
        suspect = next(o for o in analyzed_offers if o.id == "4")
        self.assertTrue(suspect.is_anomaly)
        self.assertIn("abaixo da mediana", suspect.anomaly_reason)

    def test_market_status_evaluation(self):
        # Avaliar status de mercado com e sem anomalias
        status, desc, points, rec = AnomalyDetector.evaluate_market_status(self.offers, 2950.0)
        self.assertIn(status, ["em_queda", "na_media", "inflacionado"])
        self.assertGreater(len(points), 0)
        self.assertTrue(len(rec) > 0)

if __name__ == "__main__":
    unittest.main()
