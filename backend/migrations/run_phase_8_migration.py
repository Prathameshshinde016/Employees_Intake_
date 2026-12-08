"""
Migration Script: Phase 8 Add candidate_applications.reference_number
Target Database: employee_intake_test
"""
import sys
import pymysql
from dotenv import dotenv_values


def run_migration():
    cfg = dotenv_values(r"d:\Employee_Intake\backend\.env")
    host = cfg.get("DB_HOST")
    port = int(cfg.get("DB_PORT", 3306))
    user = cfg.get("DB_USER")
    password = cfg.get("DB_PASSWORD")
    db_name = cfg.get("DB_NAME", "employee_intake_test")

    print(f"Connecting to MySQL server at {host}:{port}...")
    conn = pymysql.connect(
        host=host,
        port=port,
        user=user,
        password=password,
        database=db_name,
        autocommit=False
    )

    try:
        with conn.cursor() as cur:
            # 1. Verify active database
            cur.execute("SELECT DATABASE();")
            current_db = cur.fetchone()[0]
            print(f"Active database: {current_db}")
            if current_db != "employee_intake_test":
                raise RuntimeError(
                    f"Safety check failed: Active database is '{current_db}', expected 'employee_intake_test'!"
                )

            # 2. Verify column does not already exist
            cur.execute("""
                SELECT COLUMN_NAME, IS_NULLABLE, COLUMN_TYPE
                FROM INFORMATION_SCHEMA.COLUMNS
                WHERE TABLE_SCHEMA = 'employee_intake_test'
                  AND TABLE_NAME = 'candidate_applications'
                  AND COLUMN_NAME = 'reference_number';
            """)
            existing_col = cur.fetchone()
            if existing_col:
                print(f"Column reference_number already exists: {existing_col}")
                return

            # 3. Apply ALTER TABLE
            print("Applying ALTER TABLE to add reference_number column...")
            cur.execute("""
                ALTER TABLE candidate_applications 
                ADD COLUMN reference_number VARCHAR(32) NULL UNIQUE AFTER status;
            """)

            # 4. Verify post-migration state
            cur.execute("""
                SELECT COLUMN_NAME, IS_NULLABLE, COLUMN_TYPE, COLUMN_KEY
                FROM INFORMATION_SCHEMA.COLUMNS
                WHERE TABLE_SCHEMA = 'employee_intake_test'
                  AND TABLE_NAME = 'candidate_applications'
                  AND COLUMN_NAME = 'reference_number';
            """)
            verified_col = cur.fetchone()
            print(f"Verified new column: {verified_col}")

            conn.commit()
            print("Migration committed successfully!")

    except Exception as e:
        conn.rollback()
        print(f"Migration FAILED and rolled back: {e}")
        sys.exit(1)
    finally:
        conn.close()


if __name__ == "__main__":
    run_migration()
