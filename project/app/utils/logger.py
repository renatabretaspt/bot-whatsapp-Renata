import logging
from logging.handlers import RotatingFileHandler
import os

def setup_logger(name: str = "tracker") -> logging.Logger:
    logger = logging.getLogger(name)
    if logger.hasHandlers():
         return logger
         
    logger.setLevel(logging.INFO)
    
    # Create logs path
    logs_dir = os.path.join(os.getcwd(), "logs")
    os.makedirs(logs_dir, exist_ok=True)
    log_file = os.path.join(logs_dir, "app.log")
    
    # Rotating handler: max 5MB, keep 3 backup copies
    file_handler = RotatingFileHandler(log_file, maxBytes=5*1024*1024, backupCount=3, encoding="utf-8")
    file_formatter = logging.Formatter('[%(asctime)s] [%(levelname)s] [%(name)s] %(message)s')
    file_handler.setFormatter(file_formatter)
    
    # Stream handler
    stream_handler = logging.StreamHandler()
    stream_formatter = logging.Formatter('[%(levelname)s] [%(name)s] %(message)s')
    stream_handler.setFormatter(stream_formatter)
    
    logger.addHandler(file_handler)
    logger.addHandler(stream_handler)
    
    return logger

# Shared logger
logger = setup_logger("MarketplaceTracker")
