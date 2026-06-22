from dataclasses import dataclass, asdict
from typing import Optional

@dataclass
class Product:
    id: str
    name: str
    marketplace: str
    current_price: float
    previous_price: Optional[float]
    discount_percentage: float
    image: Optional[str]
    link: str
    rating: Optional[float]
    sales_count: Optional[int]
    collect_date: str
    hash: str

    def to_dict(self) -> dict:
        return asdict(self)

    @classmethod
    def from_row(cls, row) -> 'Product':
        return cls(
            id=row["id"],
            name=row["name"],
            marketplace=row["marketplace"],
            current_price=row["current_price"],
            previous_price=row["previous_price"],
            discount_percentage=row["discount_percentage"],
            image=row["image"],
            link=row["link"],
            rating=row["rating"],
            sales_count=row["sales_count"],
            collect_date=row["collect_date"],
            hash=row["hash"]
        )
