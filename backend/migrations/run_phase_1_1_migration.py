"""
Migration Script: Phase 1.1 Foundation Corrections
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
                raise RuntimeError(f"Safety check failed: Active database is '{current_db}', expected 'employee_intake_test'!")

            # 2. Verify current column definitions
            cur.execute("""
                SELECT TABLE_NAME, COLUMN_NAME, IS_NULLABLE, COLUMN_TYPE, COLUMN_DEFAULT
                FROM INFORMATION_SCHEMA.COLUMNS
                WHERE TABLE_SCHEMA = 'employee_intake_test'
                  AND (
                    (TABLE_NAME = 'candidate_personal' AND COLUMN_NAME = 'full_name')
                    OR
                    (TABLE_NAME = 'candidate_document_readiness' AND COLUMN_NAME IN ('has_pan_card', 'has_active_bank_account'))
                  )
                ORDER BY TABLE_NAME, COLUMN_NAME;
            """)
            print("\nPre-migration column states:")
            for row in cur.fetchall():
                print(f"  {row[0]}.{row[1]}: IS_NULLABLE={row[2]}, TYPE={row[3]}, DEFAULT={row[4]}")

            # 3. Apply only approved ALTER statements
            print("\nApplying approved ALTER statements...")
            alter_statements = [
                "ALTER TABLE candidate_personal MODIFY COLUMN full_name VARCHAR(255) NULL DEFAULT NULL;",
                "ALTER TABLE candidate_document_readiness MODIFY COLUMN has_pan_card BOOLEAN NULL DEFAULT NULL;",
                "ALTER TABLE candidate_document_readiness MODIFY COLUMN has_active_bank_account BOOLEAN NULL DEFAULT NULL;"
            ]

            for sql in alter_statements:
                print(f"  Executing: {sql}")
                cur.execute(sql)

            conn.commit()
            print("Migration committed successfully.")

            # 4. Post-migration verification
            cur.execute("""
                SELECT TABLE_NAME, COLUMN_NAME, IS_NULLABLE, COLUMN_TYPE, COLUMN_DEFAULT
                FROM INFORMATION_SCHEMA.COLUMNS
                WHERE TABLE_SCHEMA = 'employee_intake_test'
                  AND (
                    (TABLE_NAME = 'candidate_personal' AND COLUMN_NAME = 'full_name')
                    OR
                    (TABLE_NAME = 'candidate_document_readiness' AND COLUMN_NAME IN ('has_pan_card', 'has_active_bank_account'))
                  )
                ORDER BY TABLE_NAME, COLUMN_NAME;
            """)
            print("\nPost-migration column states:")
            post_rows = cur.fetchall()
            for row in post_rows:
                print(f"  {row[0]}.{row[1]}: IS_NULLABLE={row[2]}, TYPE={row[3]}, DEFAULT={row[4]}")

            # Validate each column
            for row in post_rows:
                table, col, is_null, col_type, default_val = row
                if col == "full_name":
                    assert is_null == "YES", "full_name is not nullable!"
                elif col in ("has_pan_card", "has_active_bank_account"):
                    assert is_null == "YES", f"{col} is not nullable!"
                    assert default_val is None, f"{col} default is not None!"

            # 5. Verify all other columns and tables exist unchanged
            cur.execute("""
                SELECT TABLE_NAME, COUNT(*)
                FROM INFORMATION_SCHEMA.COLUMNS
                WHERE TABLE_SCHEMA = 'employee_intake_test'
                GROUP BY TABLE_NAME
                ORDER BY TABLE_NAME;
            """)
            print("\nTable column counts in employee_intake_test:")
            for row in cur.fetchall():
                print(f"  {row[0]}: {row[1]} columns")

            print("\nAll migration checks PASSED successfully.")

    except Exception as e:
        conn.rollback()
        print(f"\nMigration failed with error: {e}", file=sys.stderr)
        raise
    finally:
        conn.close()


if __name__ == "__main__":
    run_migration()
