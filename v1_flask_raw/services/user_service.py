from werkzeug.security import generate_password_hash, check_password_hash

from database.database import get_connection


def create_user(username, password):

    password_hash = generate_password_hash(password)

    connection = get_connection()

    cursor = connection.cursor()

    try:

        cursor.execute("""
            INSERT INTO users (
                username,
                password_hash
            )

            VALUES (?, ?)
        """, (
            username,
            password_hash
        ))

        connection.commit()

        user_id = cursor.lastrowid

        return user_id

    except Exception:

        return None

    finally:

        connection.close()


def get_user_by_username(username):

    connection = get_connection()

    cursor = connection.cursor()

    cursor.execute("""
        SELECT *
        FROM users
        WHERE username = ?
    """, (username,))

    user = cursor.fetchone()

    connection.close()

    return user


def verify_user(username, password):

    user = get_user_by_username(username)

    if not user:
        return None

    if check_password_hash(
        user["password_hash"],
        password
    ):
        return user

    return None


def get_all_users():

    connection = get_connection()

    cursor = connection.cursor()

    cursor.execute("""
        SELECT
            id,
            username,
            created_at
        FROM users
        ORDER BY id DESC
    """)

    users = cursor.fetchall()

    connection.close()

    return users