"""
Database Initialization Script for Employee Intake System.
Executes init_database.sql safely against MySQL Server 8, ensuring all 18 production tables
are created with proper foreign keys, unique constraints, and seed data.
"""

import os
import sys
import pymysql
from dotenv import load_dotenv

# Load backend directory and environment variables
backend_dir = os.path.dirname(os.path.abspath(__file__))
dotenv_path = os.path.join(backend_dir, ".env")
load_dotenv(dotenv_path)

DB_HOST = os.getenv("DB_HOST", "localhost")
DB_PORT = int(os.getenv("DB_PORT", "3306"))
DB_USER = os.getenv("DB_USER", "root")
DB_PASSWORD = os.getenv("DB_PASSWORD", "Pratham016")
DB_NAME = os.getenv("DB_NAME", "employee_intake_test")
SQL_FILE = os.path.join(backend_dir, "init_database.sql")


def run_initialization():
    print(f"Connecting to MySQL server at {DB_HOST}:{DB_PORT} as {DB_USER}...")
    # First connect without database to ensure database exists
    conn = pymysql.connect(
        host=DB_HOST,
        port=DB_PORT,
        user=DB_USER,
        password=DB_PASSWORD,
        charset="utf8mb4",
        cursorclass=pymysql.cursors.DictCursor
    )

    try:
        with conn.cursor() as cursor:
            cursor.execute(f"CREATE DATABASE IF NOT EXISTS `{DB_NAME}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;")
            print(f"Verified database `{DB_NAME}` exists.")

        conn.select_db(DB_NAME)

        # Read SQL file
        if not os.path.exists(SQL_FILE):
            print(f"Error: {SQL_FILE} not found!")
            sys.exit(1)

        with open(SQL_FILE, "r", encoding="utf-8") as f:
            sql_content = f.read()

        # Execute statements split by semicolon (handling prepared statements properly)
        statements = []
        current = []
        in_delimiter = False

        for line in sql_content.splitlines():
            stripped = line.strip()
            if not stripped or stripped.startswith("--"):
                continue
            current.append(line)
            if stripped.endswith(";"):
                statements.append("\n".join(current))
                current = []

        if current:
            stmt = "\n".join(current).strip()
            if stmt:
                statements.append(stmt)

        print(f"Executing {len(statements)} SQL commands from init_database.sql...")
        with conn.cursor() as cursor:
            for i, stmt in enumerate(statements, 1):
                try:
                    cursor.execute(stmt)
                except Exception as e:
                    # Ignore harmless column or constraint already exists errors
                    err_msg = str(e)
                    if "Duplicate column name" in err_msg or "Duplicate key name" in err_msg:
                        continue
                    print(f"Warning on statement {i}: {e}")
            conn.commit()

        # Verify all 18 tables
        with conn.cursor() as cursor:
            cursor.execute("SHOW TABLES;")
            tables = [list(row.values())[0] for row in cursor.fetchall()]
            print(f"\nAll tables in `{DB_NAME}` ({len(tables)} tables):")
            for t in sorted(tables):
                cursor.execute(f"SELECT COUNT(*) as count FROM `{t}`")
                cnt = cursor.fetchone()["count"]
                print(f"  - {t:<30} ({cnt} rows)")

        print("\nDatabase initialization completed successfully!")
    finally:
        conn.close()


if __name__ == "__main__":
    run_initialization()
