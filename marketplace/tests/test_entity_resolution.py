import unittest
from core.entity_resolution import EntityResolver

class TestEntityResolution(unittest.TestCase):
    def test_accessory_filtering(self):
        # Acessórios e peças devem ser filtrados
        self.assertTrue(EntityResolver.is_accessory_or_part("Capa para iPhone 15 Pro Max de silicone"))
        self.assertTrue(EntityResolver.is_accessory_or_part("Película de vidro 3D Samsung Galaxy S24"))
        self.assertTrue(EntityResolver.is_accessory_or_part("Suporte articulado para TV 55 polegadas"))
        self.assertTrue(EntityResolver.is_accessory_or_part("Peça de reposição borracha para geladeira Brastemp"))
        self.assertTrue(EntityResolver.is_accessory_or_part("Gaveta de legumes para refrigerador Electrolux"))

        # Produtos principais reais NÃO devem ser filtrados
        self.assertFalse(EntityResolver.is_accessory_or_part("Geladeira Brastemp Frost Free 400L Inox"))
        self.assertFalse(EntityResolver.is_accessory_or_part("Smartphone Apple iPhone 15 128GB"))
        self.assertFalse(EntityResolver.is_accessory_or_part("Smart TV LG 55 4K UHD"))

    def test_voltage_extraction(self):
        self.assertEqual(EntityResolver.extract_voltage("Geladeira Brastemp 110V Inox"), "110V/127V")
        self.assertEqual(EntityResolver.extract_voltage("Geladeira Electrolux 127V Frost Free"), "110V/127V")
        self.assertEqual(EntityResolver.extract_voltage("Ar Condicionado Split 220V"), "220V")
        self.assertEqual(EntityResolver.extract_voltage("Console PlayStation 5 Bivolt"), "Bivolt")
        self.assertIsNone(EntityResolver.extract_voltage("Cabo USB-C"))

    def test_capacity_extraction(self):
        self.assertEqual(EntityResolver.extract_capacity("Geladeira Brastemp Frost Free 400L"), "400L")
        self.assertEqual(EntityResolver.extract_capacity("iPhone 15 128GB Preto"), "128GB")
        self.assertEqual(EntityResolver.extract_capacity("PlayStation 5 SSD 1TB"), "1TB")
        self.assertEqual(EntityResolver.extract_capacity("Smart TV 55 polegadas 4K"), "55\"")

    def test_brand_extraction(self):
        self.assertEqual(EntityResolver.extract_brand("Geladeira Brastemp Frost Free"), "Brastemp")
        self.assertEqual(EntityResolver.extract_brand("Apple iPhone 15 Pro"), "Apple")
        self.assertEqual(EntityResolver.extract_brand("Samsung Galaxy S24 Ultra"), "Samsung")

    def test_resolve_entity(self):
        entity = EntityResolver.resolve("geladeira frost free 400l brastemp 110v")
        self.assertEqual(entity.brand, "Brastemp")
        self.assertEqual(entity.capacity, "400L")
        self.assertEqual(entity.voltage, "110V/127V")
        self.assertEqual(entity.category, "Eletrodomésticos")
        self.assertEqual(entity.condition, "Novo")

if __name__ == "__main__":
    unittest.main()
