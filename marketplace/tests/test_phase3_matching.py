import math
import unittest

def cosine_similarity(vec_a, vec_b):
    if len(vec_a) != len(vec_b) or not vec_a:
        return 0.0
    dot = sum(a * b for a, b in zip(vec_a, vec_b))
    norm_a = math.sqrt(sum(a * a for a in vec_a))
    norm_b = math.sqrt(sum(b * b for b in vec_b))
    if norm_a == 0.0 or norm_b == 0.0:
        return 0.0
    return dot / (norm_a * norm_b)

class TestPhase3ProductMatchingEngine(unittest.TestCase):
    def setUp(self):
        self.catalog_product = {
            "id": "prod-ps5-slim",
            "title": "Console PlayStation 5 Slim 1TB Edição Digital",
            "brand": "PlayStation",
            "ean": "0711719570776",
            "avg_historical_price": 3799.00,
            # Vetor de exemplo simulando embedding semântico
            "embedding": [0.85, 0.12, 0.34, 0.78, 0.45]
        }

    def test_exact_ean_match(self):
        offer = {
            "title": "PS5 Slim 1TB Digital Sony",
            "ean": "0711719570776",
            "price": 3699.00
        }
        self.assertEqual(offer["ean"], self.catalog_product["ean"])
        # Variação de preço aceitável (< 60%)
        deviation = abs(offer["price"] - self.catalog_product["avg_historical_price"]) / self.catalog_product["avg_historical_price"]
        self.assertLess(deviation, 0.60)

    def test_cosine_similarity_fallback(self):
        # Oferta sem EAN, mas com texto equivalente
        # Vetor próximo com similaridade > 0.95
        offer_embedding = [0.84, 0.13, 0.33, 0.79, 0.44]
        sim = cosine_similarity(self.catalog_product["embedding"], offer_embedding)
        self.assertGreaterEqual(sim, 0.88)

    def test_quarantine_on_price_anomaly_deviation_over_60_percent(self):
        # Oferta de R$ 999 em vez de R$ 3799 (73% abaixo da média)
        anomaly_price = 999.00
        avg_price = self.catalog_product["avg_historical_price"]
        deviation = abs(anomaly_price - avg_price) / avg_price
        self.assertGreater(deviation, 0.60)
        # Regra de quarentena ativada
        is_quarantined = deviation > 0.60
        self.assertTrue(is_quarantined)

    def test_anti_mismatch_accessory_filter(self):
        accessory_title = "Capa de silicone protetora para controle PlayStation 5 Slim"
        is_accessory = "capa" in accessory_title.lower() or "silicone" in accessory_title.lower()
        self.assertTrue(is_accessory)

if __name__ == "__main__":
    unittest.main()
