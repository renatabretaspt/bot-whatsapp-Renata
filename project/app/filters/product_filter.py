from app.database.connection import DatabaseManager
from app.utils.logger import logger
import hashlib

class ProductFilter:
    def __init__(self, db_manager: DatabaseManager):
        self.db = db_manager
        
    def generate_product_hash(self, product_data: dict) -> str:
        """Generates a stable MD5 signature for offer deduplication based on marketplace and URL link."""
        # Using link or marketplace with clean product URL to avoid duplicating campaigns
        link = product_data.get("link", "")
        # Clean query strings from typical tracking affiliate params
        clean_link = link.split("?")[0] if link else ""
        raw_string = f"{product_data.get('marketplace')}:{clean_link}"
        return hashlib.md5(raw_string.encode("utf-8")).hexdigest()

    def already_sent(self, product_hash: str) -> bool:
        """Deduplication filter check to see if exact promotion was sent before."""
        query = "SELECT 1 FROM products WHERE hash = ? LIMIT 1"
        rows = self.db.execute_query(query, (product_hash,))
        return len(rows) > 0

    def is_real_discount(self, product_data: dict) -> bool:
        """
        Anti-fraud check.
        Compares the currently scraped price with any previous historical rows recorded for this product.
        Avoids publishing artificial price drops where prices were raised right before sales coupons.
        """
        link = product_data.get("link", "")
        clean_link = link.split("?")[0] if link else ""
        
        # Pull any history records for products sharing this URL link signature
        query = """
            SELECT ph.price FROM price_history ph
            JOIN products p ON ph.product_id = p.id
            WHERE p.link LIKE ? 
            ORDER BY ph.date DESC LIMIT 10
        """
        rows = self.db.execute_query(query, (f"{clean_link}%",))
        if not rows:
             return True # No history recorded yet, consider it valid initial deal
             
        # Compare current price with average of past collected prices
        past_prices = [r["price"] for r in rows]
        avg_past_price = sum(past_prices) / len(past_prices)
        
        current_price = product_data.get("current_price", 0.0)
        
        # If current price is higher than or equal to past average, it's NOT a real discount!
        if current_price >= avg_past_price:
             logger.warning(
                 f"Desconto rejeitado por anti-fraude: Preço atual (R$ {current_price:.2f}) "
                 f"é maior/igual à média histórica (R$ {avg_past_price:.2f})."
             )
             return False
             
        return True

    def validate_product(self, product_data: dict, criteria: dict) -> tuple[bool, str]:
        """
        Runs comprehensive, granular validation checks on scraped fields against user preference configurations.
        Returns (Bool, Reason_String).
        """
        # Validate discount percentage
        min_discount = criteria.get("min_discount", 40.0)
        actual_discount = product_data.get("discount_percentage", 0.0)
        if actual_discount < min_discount:
            return False, f"Desconto de {actual_discount}% é menor que o critério mínimo configurado de {min_discount}%."

        # Validate rating
        min_rating = criteria.get("min_rating", 4.5)
        actual_rating = product_data.get("rating")
        if actual_rating and actual_rating < min_rating:
            return False, f"Avaliação de {actual_rating} estrelas é menor que o mínimo de {min_rating} estrelas."

        # Validate sales volume count
        min_sales = criteria.get("min_sales", 100)
        actual_sales = product_data.get("sales_count", 0) or 0
        if actual_sales < min_sales:
            return False, f"Total de vendas ({actual_sales}) é inferior ao volume mínimo exigido de {min_sales} unidades."

        # Validate real discount against price records
        if not self.is_real_discount(product_data):
            return False, "Rejeitado pelo algoritmo anti-fraude (relação preço atual x histórico ineficiente)."

        # Validate duplication checks
        prod_hash = self.generate_product_hash(product_data)
        if self.already_sent(prod_hash):
            return False, f"Produto já processado anteriormente. Filtro anti-duplicação ativo."

        return True, "Aprovado"
