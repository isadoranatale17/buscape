import unittest
from core.retrieval import OfferRetriever

class TestRetrieval(unittest.TestCase):
    def test_full_pipeline_execution(self):
        result = OfferRetriever.execute_comparison("geladeira frost free 400l brastemp", cep="01310-100")
        
        # Verificar Entidade
        self.assertIsNotNone(result.entity)
        self.assertEqual(result.entity.brand, "Brastemp")
        self.assertEqual(result.entity.capacity, "400L")
        
        # Verificar Ofertas
        self.assertGreater(len(result.all_offers), 0)
        self.assertIsNotNone(result.best_offer)
        
        # Verificar que a melhor oferta é a de menor CET legítimo
        first_offer = result.all_offers[0]
        self.assertLessEqual(first_offer.effective_price, result.all_offers[-1].effective_price)
        
        # Verificar que detecção de anomalia funcionou
        self.assertGreater(result.median_price, 0)
        has_anomaly = any(o.is_anomaly for o in result.all_offers)
        self.assertTrue(has_anomaly, "Deveria conter a oferta anômala sinalizada")

        # Verificar formato dos Insights
        self.assertIn(result.price_status, ["em_queda", "na_media", "inflacionado"])
        self.assertTrue(len(result.attention_points) > 0)
        self.assertTrue(len(result.purchase_recommendation) > 0)

if __name__ == "__main__":
    unittest.main()
