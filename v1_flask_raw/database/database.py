import sqlite3
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent
DATABASE_PATH = BASE_DIR / "p2p.db"


def get_connection():

    connection = sqlite3.connect(
        DATABASE_PATH
    )

    connection.row_factory = sqlite3.Row

    return connection


# ==================================================
# DATABASE INITIALIZATION
# ==================================================

def initialize_database():

    connection = get_connection()
    cursor = connection.cursor()


    # ==================================================
    # USERS
    # ==================================================

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (

            id INTEGER PRIMARY KEY AUTOINCREMENT,

            username TEXT UNIQUE NOT NULL,

            password_hash TEXT NOT NULL,

            created_at
                TIMESTAMP DEFAULT CURRENT_TIMESTAMP

        )
    """)


    # ==================================================
    # ADMINS
    # ==================================================

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS admins (

            id INTEGER PRIMARY KEY AUTOINCREMENT,

            username TEXT UNIQUE NOT NULL,

            password_hash TEXT NOT NULL,

            created_at
                TIMESTAMP DEFAULT CURRENT_TIMESTAMP

        )
    """)


    # ==================================================
    # OFFERS
    # ==================================================

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS offers (

            id INTEGER PRIMARY KEY AUTOINCREMENT,

            user_id INTEGER NOT NULL,

            type TEXT NOT NULL,

            amount REAL NOT NULL,

            price REAL NOT NULL,

            payment_method TEXT NOT NULL,

            status TEXT DEFAULT 'ACTIVE',

            created_at
                TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

            FOREIGN KEY (user_id)
                REFERENCES users(id)

        )
    """)


    # ==================================================
    # ORDERS
    #
    # New installations already get the V1.5 schema.
    # Existing installations are migrated below.
    # ==================================================

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS orders (

            id INTEGER PRIMARY KEY AUTOINCREMENT,

            offer_id INTEGER,

            buyer_id INTEGER,

            seller_id INTEGER,

            amount REAL NOT NULL,

            price REAL NOT NULL,

            payment_method TEXT NOT NULL,

            status TEXT DEFAULT 'PENDING',

            order_type TEXT DEFAULT 'P2P',

            created_at
                TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

            updated_at
                TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

            FOREIGN KEY (offer_id)
                REFERENCES offers(id),

            FOREIGN KEY (buyer_id)
                REFERENCES users(id),

            FOREIGN KEY (seller_id)
                REFERENCES users(id)

        )
    """)


    connection.commit()

    connection.close()


    # ==================================================
    # RUN MIGRATIONS
    # ==================================================

    migrate_database()


# ==================================================
# DATABASE MIGRATION
# ==================================================

def migrate_database():

    connection = get_connection()
    cursor = connection.cursor()


    # ==================================================
    # CHECK ORDERS TABLE
    # ==================================================

    cursor.execute("""
        PRAGMA table_info(orders)
    """)

    columns = cursor.fetchall()


    column_names = [
        column["name"]
        for column in columns
    ]


    # ==================================================
    # OLD DATABASE?
    #
    # Old schema has NOT NULL:
    #
    # offer_id
    # buyer_id
    # seller_id
    #
    # We cannot remove NOT NULL using ALTER TABLE.
    #
    # Therefore rebuild orders table.
    # ==================================================

    needs_rebuild = False


    for column in columns:

        name = column["name"]

        not_null = column["notnull"]


        if name in [
            "offer_id",
            "buyer_id",
            "seller_id"
        ]:

            if not_null == 1:

                needs_rebuild = True


    # order_type missing also requires migration

    if "order_type" not in column_names:

        needs_rebuild = True


    if needs_rebuild:

        migrate_orders_table(
            connection
        )


    # ==================================================
    # EXCHANGE RATES TABLE
    # ==================================================

    connection = get_connection()
    cursor = connection.cursor()


    cursor.execute("""
        CREATE TABLE IF NOT EXISTS exchange_rates (

            id INTEGER PRIMARY KEY AUTOINCREMENT,

            buy_rate REAL NOT NULL,

            sell_rate REAL NOT NULL,

            updated_at
                TIMESTAMP DEFAULT CURRENT_TIMESTAMP

        )
    """)


    # ==================================================
    # DEFAULT RATE
    # ==================================================

    cursor.execute("""
        SELECT COUNT(*)
        FROM exchange_rates
    """)

    count = cursor.fetchone()[0]


    if count == 0:

        cursor.execute("""
            INSERT INTO exchange_rates (

                buy_rate,

                sell_rate

            )

            VALUES (?, ?)
        """, (
            0.79,
            0.77
        ))


    connection.commit()

    connection.close()


# ==================================================
# ORDERS TABLE MIGRATION
# ==================================================

def migrate_orders_table(
    connection
):

    cursor = connection.cursor()


    # ==================================================
    # Check whether migration is actually necessary
    # ==================================================

    cursor.execute("""
        PRAGMA table_info(orders)
    """)

    columns = cursor.fetchall()


    column_names = [
        column["name"]
        for column in columns
    ]


    # ==================================================
    # Rename old table
    # ==================================================

    cursor.execute("""
        ALTER TABLE orders
        RENAME TO orders_old
    """)


    # ==================================================
    # Create new orders table
    # ==================================================

    cursor.execute("""
        CREATE TABLE orders (

            id INTEGER PRIMARY KEY AUTOINCREMENT,

            offer_id INTEGER,

            buyer_id INTEGER,

            seller_id INTEGER,

            amount REAL NOT NULL,

            price REAL NOT NULL,

            payment_method TEXT NOT NULL,

            status TEXT DEFAULT 'PENDING',

            order_type TEXT DEFAULT 'P2P',

            created_at
                TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

            updated_at
                TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

            FOREIGN KEY (offer_id)
                REFERENCES offers(id),

            FOREIGN KEY (buyer_id)
                REFERENCES users(id),

            FOREIGN KEY (seller_id)
                REFERENCES users(id)

        )
    """)


    # ==================================================
    # Copy existing orders
    #
    # IMPORTANT:
    #
    # Existing orders are always P2P.
    #
    # Their original IDs are preserved.
    # ==================================================

    cursor.execute("""
        INSERT INTO orders (

            id,

            offer_id,

            buyer_id,

            seller_id,

            amount,

            price,

            payment_method,

            status,

            order_type,

            created_at,

            updated_at

        )

        SELECT

            id,

            offer_id,

            buyer_id,

            seller_id,

            amount,

            price,

            payment_method,

            status,

            'P2P',

            created_at,

            updated_at

        FROM orders_old
    """)


    # ==================================================
    # Remove old table
    # ==================================================

    cursor.execute("""
        DROP TABLE orders_old
    """)


    connection.commit()


# ==================================================
# OPTIONAL DATABASE CHECK
# ==================================================

def check_database():

    connection = get_connection()
    cursor = connection.cursor()


    cursor.execute("""
        PRAGMA table_info(orders)
    """)

    columns = cursor.fetchall()


    connection.close()


    return columns