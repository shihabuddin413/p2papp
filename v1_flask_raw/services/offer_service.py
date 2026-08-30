from database.database import get_connection


def create_offer(
    user_id,
    offer_type,
    amount,
    price,
    payment_method
):

    connection = get_connection()

    cursor = connection.cursor()

    cursor.execute("""
        INSERT INTO offers (
            user_id,
            type,
            amount,
            price,
            payment_method
        )

        VALUES (?, ?, ?, ?, ?)
    """, (
        user_id,
        offer_type,
        amount,
        price,
        payment_method
    ))

    connection.commit()

    offer_id = cursor.lastrowid

    connection.close()

    return offer_id


def get_active_offers():

    connection = get_connection()

    cursor = connection.cursor()

    cursor.execute("""
        SELECT
            offers.*,
            users.username

        FROM offers

        JOIN users
        ON offers.user_id = users.id

        WHERE offers.status = 'ACTIVE'

        ORDER BY offers.id DESC
    """)

    offers = cursor.fetchall()

    connection.close()

    return offers


def get_offer(offer_id):

    connection = get_connection()

    cursor = connection.cursor()

    cursor.execute("""
        SELECT
            offers.*,
            users.username

        FROM offers

        JOIN users
        ON offers.user_id = users.id

        WHERE offers.id = ?
    """, (offer_id,))

    offer = cursor.fetchone()

    connection.close()

    return offer


def deactivate_offer(offer_id):

    connection = get_connection()

    cursor = connection.cursor()

    cursor.execute("""
        UPDATE offers

        SET status = 'INACTIVE'

        WHERE id = ?
    """, (offer_id,))

    connection.commit()

    connection.close()