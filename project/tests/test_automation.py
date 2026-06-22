import pytest
import os
import sys
import tempfile
import sqlite3

# Ensure sys.path includes the project root
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app.database.connection import DatabaseManager
from app.filters.product_filter import ProductFilter

@pytest.fixture
def temp_database():
    """Generates a transientSQLite database inside /tmp for testing isolate conditions."""
    temp_fd, temp_path = tempfile.mkstemp()
    db_manager = DatabaseManager(temp_path)
    db_manager.initialize_schema()
    yield db_manager
    os.close(temp_fd)
    os.unlink(temp_path)

def test_hash_generation(temp_database):
    """Verifies that ProductFilter generates identical md5 strings for same url links."""
    pf = ProductFilter(temp_database)
    product_a = {
        "marketplace": "Amazon Brasil",
        "link": "https://www.amazon.com.br/dp/B07GS6ZB7T?ref=offer_campaign"
    }
    
    product_b = {
        "marketplace": "Amazon Brasil",
        "link": "https://www.amazon.com.br/dp/B07GS6ZB7T" # cleaned query param has identical hash signature
    }
    
    hash_a = pf.generate_product_hash(product_a)
    hash_b = pf.generate_product_hash(product_b)
    
    assert hash_a == hash_b
    assert len(hash_a) == 32

def test_validation_failure_min_discount(temp_database):
    """Verifies that validation rejects products that have low discount rates."""
    pf = ProductFilter(temp_database)
    product = {
        "id": "prod_low_disc",
        "name": "Celular Básico de Teste",
        "marketplace": "Magalu",
        "current_price": 950.00,
        "previous_price": 1000.00,
        "discount_percentage": 5.0, # lower than 40%
        "rating": 4.8,
        "sales_count": 500,
        "link": "https://magazineluiza.com.br/p/celular-low"
    }
    
    criteria = {"min_discount": 40.0, "min_rating": 4.5, "min_sales": 100}
    is_valid, reason = pf.validate_product(product, criteria)
    
    assert is_valid is False
    assert "Desconto" in reason

def test_is_real_discount_anti_fraud(temp_database):
    """Verifies that is_real_discount prevents fake deals from being posted."""
    pf = ProductFilter(temp_database)
    
    # Save a previous baseline to history
    today = "2026-06-22"
    product_id = "fictional_id"
    
    # Pre-register fake product
    temp_database.execute_write(
        """
        INSERT OR REPLACE INTO products (id, name, marketplace, current_price, previous_price, discount_percentage, image, link, rating, sales_count, collect_date, hash)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (product_id, "Smart TV Ultra HD OLED", "Shopee", 2800.00, 3000.00, 6.6, "", "https://shopee.com.br/smart-tv-oled", 4.9, 300, today, "sm_tv_hash")
    )
    
    # Record pricing history baseline of price
    temp_database.execute_write(
        "INSERT INTO price_history (product_id, date, price) VALUES (?, ?, ?)",
        (product_id, "2026-06-20", 2500.00)
    )
    
    # Scenario: Sells raises price to 3200, then coupon discounts to 2700 (which is still higher than past historical price are 2500!!)
    scraped_deal = {
        "id": product_id,
        "marketplace": "Shopee",
        "name": "Smart TV Ultra HD OLED",
        "current_price": 2700.00, # current
        "previous_price": 3200.00, # raised!
        "discount_percentage": 15.6,
        "link": "https://shopee.com.br/smart-tv-oled"
    }
    
    # This should fail anti-fraud comparison since 2700 >= past baseline 2500 (average)
    assert pf.is_real_discount(scraped_deal) is False
