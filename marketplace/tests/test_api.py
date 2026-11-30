import unittest
import json
from app import app

class TestAPIEndpoints(unittest.TestCase):
    def setUp(self):
        self.app = app.test_client()
        self.app.testing = True

    def test_health_check(self):
        response = self.app.get("/api/health")
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertEqual(data["status"], "healthy")

    def test_index_page_renders_html(self):
        response = self.app.get("/")
        self.assertEqual(response.status_code, 200)
        self.assertIn(b"BuscaRadar", response.data)
        self.assertIn(b"Custo Efetivo Total", response.data)
        self.assertIn(b"search-form", response.data)

    def test_search_endpoint_missing_q(self):
        response = self.app.get("/api/search")
        self.assertEqual(response.status_code, 400)

    def test_search_endpoint_valid_product(self):
        response = self.app.get("/api/search?q=iPhone 15 128GB&cep=01310-100")
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertTrue(data["success"])
        self.assertIn("entity", data)
        self.assertIn("best_offer", data)
        self.assertIn("all_offers", data)
        self.assertIn("markdown_report", data)
        self.assertIn("### 🎯 Produto Identificado", data["markdown_report"])
        self.assertIn("### 🏆 Veredito", data["markdown_report"])
        self.assertIn("### 📊 Comparativo de Lojas", data["markdown_report"])

    def test_shipping_estimate_endpoint(self):
        response = self.app.get("/api/shipping-estimate?cep=01310-100&store=Amazon BR")
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertIn("cost", data)
        self.assertIn("region", data)

if __name__ == "__main__":
    unittest.main()
