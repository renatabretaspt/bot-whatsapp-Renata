import sqlite3
import os
import sys

class DatabaseManager:
    def __init__(self, db_path: str = None):
        self.db_path = db_path or os.getenv("DATABASE_PATH", "data/tracker.db")
        # Ensure target folder exists
        db_dir = os.path.dirname(self.db_path)
        if db_dir and not os.path.exists(db_dir):
            os.makedirs(db_dir, exist_ok=True)
            
    def get_connection(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def initialize_schema(self):
        """Initializes the SQLite schema with all required tables."""
        schema_queries = [
            """
            CREATE TABLE IF NOT EXISTS products (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                marketplace TEXT NOT NULL,
                current_price REAL NOT NULL,
                previous_price REAL,
                discount_percentage REAL,
                image TEXT,
                link TEXT UNIQUE,
                rating REAL,
                sales_count INTEGER,
                collect_date TEXT NOT NULL,
                hash TEXT UNIQUE NOT NULL
            );
            """,
            """
            CREATE TABLE IF NOT EXISTS price_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                product_id TEXT NOT NULL,
                date TEXT NOT NULL,
                price REAL NOT NULL,
                FOREIGN KEY (product_id) REFERENCES products(id)
            );
            """,
            """
            CREATE TABLE IF NOT EXISTS offers (
                id TEXT PRIMARY KEY,
                product_id TEXT NOT NULL,
                approved INTEGER NOT NULL CHECK (approved IN (0,1)),
                reason TEXT,
                FOREIGN KEY (product_id) REFERENCES products(id)
            );
            """,
            """
            CREATE TABLE IF NOT EXISTS posts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                product_id TEXT NOT NULL,
                group_id TEXT NOT NULL,
                message TEXT NOT NULL,
                sent_date TEXT NOT NULL,
                status TEXT NOT NULL,
                FOREIGN KEY (product_id) REFERENCES products(id)
            );
            """,
            """
            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );
            """,
            """
            CREATE TABLE IF NOT EXISTS logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT NOT NULL,
                module TEXT NOT NULL,
                level TEXT NOT NULL,
                message TEXT NOT NULL
            );
            """
        ]
        
        conn = self.get_connection()
        try:
            cursor = conn.cursor()
            for query in schema_queries:
                cursor.execute(query)
            conn.commit()
        except Exception as e:
            conn.rollback()
            print(f"Erro ao inicializar esquema do banco de dados SQLite: {e}", file=sys.stderr)
            raise e
        finally:
            conn.close()

    def execute_query(self, query: str, params: tuple = ()) -> list:
        conn = self.get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute(query, params)
            rows = cursor.fetchall()
            return [dict(row) for row in rows]
        finally:
            conn.close()

    def execute_write(self, query: str, params: tuple = ()) -> int:
        conn = self.get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute(query, params)
            conn.commit()
            return cursor.lastrowid
        except Exception as e:
            conn.rollback()
            raise e
        finally:
            conn.close()
            
    def execute_many_write(self, query: str, params_list: list):
        conn = self.get_connection()
        try:
            cursor = conn.cursor()
            cursor.executemany(query, params_list)
            conn.commit()
        except Exception as e:
            conn.rollback()
            raise e
        finally:
            conn.close()
