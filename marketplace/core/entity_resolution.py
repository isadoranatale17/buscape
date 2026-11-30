import re
from typing import Dict, List, Optional, Tuple
from .models import ProductEntity

# Known accessories and parts that must be strictly filtered out (Anti-Mismatch)
ACCESSORY_PATTERNS = [
    r"\bcapa\b", r"\bcapinha\b", r"\bcase\b", r"\bpel[ií]cula\b",
    r"\bsuporte\b", r"\bcabo\b", r"\bcarregador\b(?!.*kit)",
    r"\badaptador\b", r"\bpe[çc]a de reposi[çc][ãa]o\b", r"\bgaveta\b",
    r"\bprateleira\b", r"\bborracha de veda[çc][ãa]o\b", r"\bmotor para\b",
    r"\bfiltro para\b", r"\bplaca de pot[êe]ncia\b", r"\btermostato\b",
    r"\bcontrole remoto\b(?!.*tv inclusa)", r"\bcapa protetora\b",
    r"\bfone de ouvido\b(?!.*smartphone inclus)", r"\btouch screen\b"
]

BRANDS = [
    "Samsung", "Apple", "LG", "Sony", "Motorola", "Xiaomi", "Asus", "Dell",
    "Lenovo", "HP", "Acer", "Brastemp", "Consul", "Electrolux", "Midea",
    "Panasonic", "Philco", "Mondial", "Britânia", "Arno", "JBL", "PlayStation",
    "Xbox", "Nintendo", "TCL", "AOC", "Multilaser"
]

VOLTAGES = ["110V", "127V", "220V", "Bivolt"]

class EntityResolver:
    """
    Rigor de Correspondência (Entity Resolution):
    - Extrai atributos obrigatórios: marca, modelo, capacidade, voltagem, estado.
    - Filtra acessórios, peças de reposição e produtos não relacionados.
    - Normaliza a consulta do usuário.
    """

    @classmethod
    def is_accessory_or_part(cls, title: str) -> bool:
        """Verifica se o título se refere a um acessório ou peça em vez do produto principal."""
        title_lower = title.lower()
        for pattern in ACCESSORY_PATTERNS:
            if re.search(pattern, title_lower):
                return True
        return False

    @classmethod
    def extract_voltage(cls, text: str) -> Optional[str]:
        """Extrai voltagem (110V, 127V, 220V, Bivolt)."""
        t = text.lower()
        if "bivolt" in t:
            return "Bivolt"
        if re.search(r"\b220\s*v(?:olts?)?\b", t):
            return "220V"
        if re.search(r"\b(110|127)\s*v(?:olts?)?\b", t):
            return "110V/127V"
        return None

    @classmethod
    def extract_capacity(cls, text: str) -> Optional[str]:
        """Extrai capacidade (ex: 400L, 128GB, 256GB, 512GB, 1TB, 4L, 5L, 55 pol)."""
        # Litros
        litros = re.search(r"\b(\d{1,4})\s*(?:l|litros?)\b", text, re.IGNORECASE)
        if litros:
            return f"{litros.group(1)}L"

        # Armazenamento (GB / TB)
        storage = re.search(r"\b(\d{1,4})\s*(gb|tb)\b", text, re.IGNORECASE)
        if storage:
            unit = storage.group(2).upper()
            return f"{storage.group(1)}{unit}"

        # Polegadas TV/Monitor
        inches = re.search(r"\b(\d{2,3})\s*(?:\"|polegadas?|pol)\b", text, re.IGNORECASE)
        if inches:
            return f"{inches.group(1)}\""

        return None

    @classmethod
    def extract_brand(cls, text: str) -> Optional[str]:
        """Extrai a marca identificada no texto."""
        text_lower = text.lower()
        for brand in BRANDS:
            if re.search(r"\b" + re.escape(brand.lower()) + r"\b", text_lower):
                return brand
        return None

    @classmethod
    def resolve(cls, query: str) -> ProductEntity:
        """Resolve a consulta textual em uma entidade de produto normalizada."""
        clean_query = query.strip()
        brand = cls.extract_brand(clean_query)
        voltage = cls.extract_voltage(clean_query)
        capacity = cls.extract_capacity(clean_query)

        # Detectar condição
        condition = "Novo"
        if re.search(r"\b(usado|reembalado|vitrine|outlet|seminovo)\b", clean_query, re.IGNORECASE):
            condition = "Reembalado/Usado"

        # Dedução de categoria
        category = "Geral"
        q_lower = clean_query.lower()
        if any(w in q_lower for w in ["geladeira", "refrigerador", "fogão", "micro-ondas", "lavadora", "máquina de lavar"]):
            category = "Eletrodomésticos"
        elif any(w in q_lower for w in ["celular", "smartphone", "iphone", "galaxy", "xiaomi", "motorola"]):
            category = "Smartphones & Telefonia"
        elif any(w in q_lower for w in ["tv", "smart tv", "televisor"]):
            category = "TVs & Vídeo"
        elif any(w in q_lower for w in ["notebook", "laptop", "computador", "monitor"]):
            category = "Informática"
        elif any(w in q_lower for w in ["air fryer", "fritadeira", "cafeteira", "liquidificador", "batedeira"]):
            category = "Eletroportáteis"
        elif any(w in q_lower for w in ["playstation", "ps5", "xbox", "nintendo", "console"]):
            category = "Games & Consoles"

        key_specs = []
        if brand:
            key_specs.append(f"Marca: {brand}")
        if capacity:
            key_specs.append(f"Capacidade: {capacity}")
        if voltage:
            key_specs.append(f"Voltagem: {voltage}")
        key_specs.append(f"Estado: {condition}")

        canonical_name = clean_query.title()

        return ProductEntity(
            raw_query=clean_query,
            canonical_name=canonical_name,
            category=category,
            brand=brand,
            model=None,
            capacity=capacity,
            voltage=voltage,
            condition=condition,
            key_specs=key_specs
        )
