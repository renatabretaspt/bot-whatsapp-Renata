import os
import datetime
from app.database.connection import DatabaseManager
from app.scrapers import ShopeeScraper, AmazonScraper, MercadoLivreScraper, MagaluScraper, AliExpressScraper
from app.filters.product_filter import ProductFilter
from app.ai.intelligence import AIFormatter
from app.whatsapp.evolution_client import EvolutionClient
from app.utils.logger import logger

class TrackerOrchestrator:
    def __init__(self, db_manager: DatabaseManager):
        self.db = db_manager
        self.filters = ProductFilter(self.db)
        self.ai_formatter = AIFormatter()
        self.whatsapp_client = EvolutionClient()
        
        # Instantiate connectors
        self.scrapers = [
            ShopeeScraper(),
            AmazonScraper(),
            MercadoLivreScraper(),
            MagaluScraper(),
            AliExpressScraper()
        ]

    def get_filter_criteria(self) -> dict:
        """Pulls latest filters parameters from environment or default fallbacks."""
        return {
            "min_discount": float(os.getenv("MIN_DISCOUNT", 40)),
            "min_rating": float(os.getenv("MIN_RATING", 4.5)),
            "min_sales": int(os.getenv("MIN_SALES", 100))
        }

    def run_pipeline(self) -> dict:
        """
        Executes the entire daily scraping, filter assessment, copywriting,
        database logging, and WhatsApp notification publishing processes.
        """
        logger.info("Iniciando pipeline automática de monitoramento de e-commerces...")
        criteria = self.get_filter_criteria()
        group_ids_str = os.getenv("GROUP_IDS", "")
        groups = [gid.strip() for gid in group_ids_str.split(",") if gid.strip()]
        
        if not groups:
            logger.warning("Nenhum grupo de WhatsApp configurado na variável GROUP_IDS. Os envios serão pulados.")

        stats = {
            "scraped": 0,
            "approved": 0,
            "filtered": 0,
            "sent_posts": 0,
            "errors": 0
        }

        # Step 1: Scrape All Marketplaces
        all_scraped_items = []
        for scraper in self.scrapers:
            try:
                logger.info(f"Executando varredura em: {scraper.marketplace_name}")
                items = scraper.scrape_offers()
                stats["scraped"] += len(items)
                all_scraped_items.extend(items)
            except Exception as e:
                logger.error(f"Erro catastrófico no scraper {scraper.marketplace_name}: {e}")
                stats["errors"] += 1
                continue

        # Step 2: Validate and Format each product
        for item in all_scraped_items:
            try:
                # Compile hash
                product_hash = self.filters.generate_product_hash(item)
                item["hash"] = product_hash
                
                # Check validation criteria
                is_approved, reason = self.filters.validate_product(item, criteria)
                
                # Insert / Update pricing history for historical chart tracking
                self._record_price_history(item)
                
                if not is_approved:
                    stats["filtered"] += 1
                    # Record the rejected proposal database reference
                    self._save_filtered_offer(item, reason)
                    continue

                stats["approved"] += 1
                logger.info(f"PRODUTO APROVADO: {item['name']} - {item['marketplace']} (Desconto: {item['discount_percentage']}%)")

                # Step 3: Condense title and generate messaging body with AI
                clean_title = self.ai_formatter.generate_short_title(item["name"])
                item["name"] = clean_title # Update title to shortened polished version
                
                whatsapp_message = self.ai_formatter.generate_whatsapp_post(item)
                
                # Step 4: Persist approved product inside SQLite tables
                self._save_approved_product(item)
                
                # Create offers logs reference
                self._record_offer_validation(item, approved=True)

                # Step 5: Publish to WhatsApp Groups using Evolution API
                if groups:
                     for group_id in groups:
                          success = self.whatsapp_client.send_image_message(
                               group_id=group_id,
                               image_url=item.get("image"),
                               caption=whatsapp_message
                          )
                          if success:
                               stats["sent_posts"] += 1
                               self._save_post_log(item["id"], group_id, whatsapp_message, "SUCCESS")
                          else:
                               self._save_post_log(item["id"], group_id, whatsapp_message, "FAILED")
                
            except Exception as item_err:
                logger.error(f"Erro ao processar item {item.get('name', 'N/A')}: {item_err}")
                stats["errors"] += 1
                continue

        logger.info(f"Pipeline concluída com sucesso! Estatísticas: {stats}")
        return stats

    def _record_price_history(self, item: dict):
        """Records current product price snapshot to the historical SQLite database."""
        today = datetime.datetime.now().strftime("%Y-%m-%d")
        
        # Check if product is registered
        query_prod = "SELECT id FROM products WHERE id = ?"
        rows = self.db.execute_query(query_prod, (item["id"],))
        
        if not rows:
             # Transiently save product shell so foreign keys link history accurately
             self.db.execute_write(
                 """
                 INSERT OR IGNORE INTO products 
                 (id, name, marketplace, current_price, previous_price, discount_percentage, image, link, rating, sales_count, collect_date, hash)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                 """,
                 (
                     item["id"], item["name"], item["marketplace"], 
                     item["current_price"], item.get("previous_price"),
                     item["discount_percentage"], item.get("image"),
                     item["link"], item.get("rating"), item.get("sales_count"),
                     item["collect_date"], item.get("hash", "")
                 )
             )
             
        # Insert Price history entry
        self.db.execute_write(
             "INSERT INTO price_history (product_id, date, price) VALUES (?, ?, ?)",
             (item["id"], today, item["current_price"])
        )

    def _save_approved_product(self, item: dict):
        """Updates the sqlite product record with final approved content details."""
        query = """
            INSERT OR REPLACE INTO products 
            (id, name, marketplace, current_price, previous_price, discount_percentage, image, link, rating, sales_count, collect_date, hash)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """
        self.db.execute_write(query, (
            item["id"], item["name"], item["marketplace"], 
            item["current_price"], item.get("previous_price"),
            item["discount_percentage"], item.get("image"),
            item["link"], item.get("rating"), item.get("sales_count"),
            item["collect_date"], item["hash"]
        ))

    def _save_filtered_offer(self, item: dict, reason: str):
        """Records product fields transiently along with filtering logs to audit rejections."""
        self._record_offer_validation(item, approved=False, reason=reason)

    def _record_offer_validation(self, item: dict, approved: bool, reason: str = None):
        """Saves offer authorization reference to SQLite database audits."""
        query = "INSERT OR REPLACE INTO offers (id, product_id, approved, reason) VALUES (?, ?, ?, ?)"
        self.db.execute_write(query, (
            f"off_{item['id']}",
            item["id"],
            1 if approved else 0,
            reason
        ))

    def _save_post_log(self, product_id: str, group_id: str, message: str, status: str):
        """Saves details of WhatsApp shipments to secure post receipt historical lists."""
        query = """
            INSERT INTO posts (product_id, group_id, message, sent_date, status)
            VALUES (?, ?, ?, ?, ?)
        """
        now = datetime.datetime.now().isoformat()
        self.db.execute_write(query, (product_id, group_id, message, now, status))
