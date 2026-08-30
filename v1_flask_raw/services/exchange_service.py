from database.database import get_connection


# ==================================================
# GET CURRENT EXCHANGE RATES
# ==================================================

def get_exchange_rates():

    connection = get_connection()

    cursor = connection.cursor()

    cursor.execute("""
        SELECT
            buy_rate,
            sell_rate,
            updated_at

        FROM exchange_rates

        ORDER BY id DESC

        LIMIT 1
    """)

    rates = cursor.fetchone()

    connection.close()

    return rates


# ==================================================
# UPDATE EXCHANGE RATES
# ==================================================

def update_exchange_rates(
    buy_rate,
    sell_rate
):

    connection = get_connection()

    cursor = connection.cursor()

    cursor.execute("""
        INSERT INTO exchange_rates (
            buy_rate,
            sell_rate
        )

        VALUES (?, ?)
    """, (
        buy_rate,
        sell_rate
    ))

    connection.commit()

    connection.close()


# ==================================================
# CREATE EXCHANGE ORDER
# ==================================================

def create_exchange_order(
    user_id,
    side,
    amount
):

    rates = get_exchange_rates()

    if not rates:

        return None

    if side == "BUY":

        rate = rates["buy_rate"]

    elif side == "SELL":

        rate = rates["sell_rate"]

    else:

        return None


    total = amount * rate


    connection = get_connection()

    cursor = connection.cursor()


    # --------------------------------------------------
    # Exchange order
    #
    # BUY:
    # user = buyer
    # admin = seller
    #
    # SELL:
    # admin = buyer
    # user = seller
    # --------------------------------------------------

    if side == "BUY":

        buyer_id = user_id
        seller_id = None

    else:

        buyer_id = None
        seller_id = user_id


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
            NULL,
            ?,
            ?,
            ?,
            ?,
            'EXCHANGE',
            'PENDING',
            'EXCHANGE'
        )
    """, (
        buyer_id,
        seller_id,
        amount,
        rate
    ))


    order_id = cursor.lastrowid


    connection.commit()

    connection.close()


    return order_id

