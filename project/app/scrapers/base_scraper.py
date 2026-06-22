from abc import ABC, abstractmethod
import time
from playwright.sync_api import sync_playwright, Browser, Page
from app.utils.logger import logger
import random

class BaseScraper(ABC):
    def __init__(self, marketplace_name: str):
        self.marketplace_name = marketplace_name

    def get_playwright_page(self, playwright_instance) -> tuple[Browser, Page]:
        """Initializes a stealthy chromium browser instance on Playwright."""
        browser = playwright_instance.chromium.launch(
            headless=True,
            args=["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"]
        )
        # Set realistic user agent and viewports
        context = browser.new_context(
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
            viewport={"width": 1280, "height": 800},
            locale="pt-BR"
        )
        page = context.new_page()
        # Enable request interception or extra headers if needed
        return browser, page

    def execute_with_retry(self, action_func, retries=3, delay=5):
        """Standard retry executor wrapping functional blocks to guarantee resilience."""
        for attempt in range(1, retries + 1):
            try:
                return action_func()
            except Exception as e:
                logger.error(f"Erro no Scraper [{self.marketplace_name}] (Tentativa {attempt}/{retries}): {e}")
                if attempt == retries:
                    raise e
                time.sleep(delay * attempt + random.random() * 3)

    @abstractmethod
    def scrape_offers(self) -> list[dict]:
        """Scrape latest offers from the marketplace. Returns lists of raw products."""
        pass
