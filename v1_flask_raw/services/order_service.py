from database.database import get_connection


# ==================================================
# CREATE P2P ORDER
# ==================================================

def create_order(
    offer,
    buyer_id
):

    connection = get_connection()

    cursor = connection.cursor()

    cursor.execute("""
        INSERT INTO orders (

            offer_id,
            buyer_id,
            seller_id,
            amount,
            price,
            payment_method,
            status,
            order_type

        )

        VALUES (
            ?, ?, ?, ?, ?, ?, 'PENDING', 'P2P'
        )
    """, (
        offer["id"],
        buyer_id,
        offer["user_id"],
        offer["amount"],
        offer["price"],
        offer["payment_method"]
    ))

    order_id = cursor.lastrowid


    cursor.execute("""
        UPDATE offers

        SET status = 'INACTIVE'

        WHERE id = ?
    """, (
        offer["id"],
    ))


    connection.commit()

    connection.close()

    return order_id


# ==================================================
# GET SINGLE ORDER
# ==================================================

def get_order(order_id):

    connection = get_connection()

    cursor = connection.cursor()

    cursor.execute("""
        SELECT

            orders.*,

            buyer.username AS buyer_username,

            seller.username AS seller_username

        FROM orders

        LEFT JOIN users AS buyer
            ON orders.buyer_id = buyer.id

        LEFT JOIN users AS seller
            ON orders.seller_id = seller.id

        WHERE orders.id = ?
    """, (
        order_id,
    ))

    order = cursor.fetchone()

    connection.close()

    return order


# ==================================================
# ALL ORDERS
# ==================================================

def get_all_orders():

    connection = get_connection()

    cursor = connection.cursor()

    cursor.execute("""
        SELECT

            orders.*,

            buyer.username AS buyer_username,

            seller.username AS seller_username

        FROM orders

        LEFT JOIN users AS buyer
            ON orders.buyer_id = buyer.id

        LEFT JOIN users AS seller
            ON orders.seller_id = seller.id

        ORDER BY orders.id DESC
    """)

    orders = cursor.fetchall()

    connection.close()

    return orders


# ==================================================
# PENDING ORDERS
# ==================================================

def get_pending_orders():

    connection = get_connection()

    cursor = connection.cursor()

    cursor.execute("""
        SELECT

            orders.*,

            buyer.username AS buyer_username,

            seller.username AS seller_username

        FROM orders

        LEFT JOIN users AS buyer
            ON orders.buyer_id = buyer.id

        LEFT JOIN users AS seller
            ON orders.seller_id = seller.id

        WHERE orders.status = 'PENDING'

        ORDER BY orders.id DESC
    """)

    orders = cursor.fetchall()

    connection.close()

    return orders


# ==================================================
# USER ORDERS
# ==================================================

def get_user_orders(user_id):

    connection = get_connection()

    cursor = connection.cursor()

    cursor.execute("""
        SELECT

            orders.*,

            buyer.username AS buyer_username,

            seller.username AS seller_username

        FROM orders

        LEFT JOIN users AS buyer
            ON orders.buyer_id = buyer.id

        LEFT JOIN users AS seller
            ON orders.seller_id = seller.id

        WHERE
            orders.buyer_id = ?
            OR
            orders.seller_id = ?

        ORDER BY orders.id DESC
    """, (
        user_id,
        user_id
    ))

    orders = cursor.fetchall()

    connection.close()

    return orders


# ==================================================
# UPDATE ORDER STATUS
# ==================================================

def update_order_status(
    order_id,
    status
):

    connection = get_connection()

    cursor = connection.cursor()


    cursor.execute("""
        SELECT status

        FROM orders

        WHERE id = ?
    """, (
        order_id,
    ))

    current = cursor.fetchone()


    if not current:

        connection.close()

        return False


    current_status = current["status"]


    # --------------------------------------------------
    # Allowed transitions
    # --------------------------------------------------

    transitions = {

        "PENDING": [
            "PAYMENT_SENT",
            "CANCELLED",
            "SETTLED"
        ],

        "PAYMENT_SENT": [
            "PAYMENT_CONFIRMED",
            "CANCELLED"
        ],

        "PAYMENT_CONFIRMED": [
            "SETTLED"
        ],

        "SETTLED": [],

        "CANCELLED": []

    }


    if status not in transitions.get(
        current_status,
        []
    ):

        connection.close()

        return False


    cursor.execute("""
        UPDATE orders

        SET
            status = ?,
            updated_at = CURRENT_TIMESTAMP

        WHERE id = ?
    """, (
        status,
        order_id
    ))


    connection.commit()

    connection.close()

    return True

