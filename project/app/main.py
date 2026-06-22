import os
import sys
from dotenv import load_dotenv

# Load .env configurations
load_dotenv()

# Add workspace path to system variables to resolve app modules beautifully
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app.database.connection import DatabaseManager
from app.services.orchestrator import TrackerOrchestrator
from app.scheduler.task_scheduler import PipelineScheduler
from app.utils.logger import logger

def main():
    logger.info("========================================= ")
    logger.info("Iniciando Monitoramento de Ofertas de Marketplace")
    logger.info("Arquitetura Desenvolvida pelo Arquiteto Sênior")
    logger.info("========================================= ")
    
    # 1. Initialize DB file
    db_path = os.getenv("DATABASE_PATH", "data/tracker.db")
    logger.info(f"Conectando ao banco SQLite: {db_path}")
    db_manager = DatabaseManager(db_path)
    db_manager.initialize_schema()
    
    # 2. Setup systems
    orchestrator = TrackerOrchestrator(db_manager)
    
    # 3. Setup core scheduler
    scheduler = PipelineScheduler(orchestrator)
    
    # 4. Start scheduler loop
    scheduler.start()

if __name__ == "__main__":
    main()
