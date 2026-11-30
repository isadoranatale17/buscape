from dataclasses import dataclass, field
from typing import List, Optional, Dict, Any

@dataclass
class ProductEntity:
    raw_query: str
    canonical_name: str
    category: str
    brand: Optional[str] = None
    model: Optional[str] = None
    capacity: Optional[str] = None
    voltage: Optional[str] = None
    condition: str = "Novo"  # Novo, Reembalado, Usado
    attributes: Dict[str, str] = field(default_factory=dict)
    key_specs: List[str] = field(default_factory=list)

@dataclass
class Offer:
    id: str
    store_name: str
    seller: str
    is_official_seller: bool
    title: str
    cash_price: float
    installment_price: float
    installments_count: int
    installment_value: float
    shipping_cost: float
    shipping_time_days: int
    shipping_free: bool = False
    cashback_amount: float = 0.0
    cashback_percent: float = 0.0
    coupon_amount: float = 0.0
    coupon_code: Optional[str] = None
    effective_price: float = 0.0  # CET
    direct_url: str = ""
    thumbnail: str = ""
    condition: str = "Novo"
    voltage: Optional[str] = None
    capacity: Optional[str] = None
    is_anomaly: bool = False
    anomaly_reason: Optional[str] = None
    is_reputable: bool = True
    reputation_score: float = 4.5
    raw_data: Dict[str, Any] = field(default_factory=dict)

@dataclass
class ComparisonResult:
    entity: ProductEntity
    best_offer: Optional[Offer]
    all_offers: List[Offer]
    median_price: float
    anomaly_count: int
    price_status: str  # "em_queda", "na_media", "inflacionado"
    price_status_description: str
    attention_points: List[str]
    purchase_recommendation: str
