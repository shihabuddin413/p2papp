from flask import (
    Blueprint,
    render_template,
    request,
    redirect,
    session,
    jsonify
)

from services.user_service import get_all_users
from services.offer_service import get_active_offers

from services.exchange_service import (
    get_exchange_rates,
    update_exchange_rates
)

from services.order_service import (
    get_all_orders,
    get_pending_orders,
    get_order,
    update_order_status
)


admin_bp = Blueprint(
    "admin",
    __name__,
    url_prefix="/admin"
)


# ==================================================
# ADMIN AUTHENTICATION
# ==================================================

def admin_required():

    return session.get(
        "admin_logged_in"
    ) is True


# ==================================================
# ADMIN LOGIN
# ==================================================

@admin_bp.route(
    "/login",
    methods=["GET", "POST"]
)
def admin_login():

    if request.method == "GET":

        return render_template(
            "admin/login.html"
        )

    username = request.form.get(
        "username"
    )

    password = request.form.get(
        "password"
    )

    # Temporary V1.5 admin login

    if (
        username == "admin"
        and
        password == "admin"
    ):

        session.clear()

        session["admin_logged_in"] = True

        session["admin_username"] = username

        return redirect(
            "/admin"
        )

    return "Invalid admin username or password."


# ==================================================
# ADMIN LOGOUT
# ==================================================

@admin_bp.route("/logout")
def admin_logout():

    session.clear()

    return redirect(
        "/admin/login"
    )


# ==================================================
# ADMIN DASHBOARD
# ==================================================

@admin_bp.route("/")
def dashboard():

    if not admin_required():

        return redirect(
            "/admin/login"
        )

    users = get_all_users()

    orders = get_all_orders()

    pending_orders = get_pending_orders()

    offers = get_active_offers()

    return render_template(
        "admin/dashboard.html",

        users=users,

        orders=orders,

        pending_orders=pending_orders,

        offers=offers,

        admin_username=session.get(
            "admin_username"
        )
    )


# ==================================================
# ALL ORDERS
# ==================================================

@admin_bp.route("/orders")
def orders():

    if not admin_required():

        return redirect(
            "/admin/login"
        )

    orders = get_all_orders()

    return render_template(
        "admin/orders.html",

        orders=orders,

        admin_username=session.get(
            "admin_username"
        )
    )


# ==================================================
# PENDING ORDERS
# ==================================================

@admin_bp.route("/pending-orders")
def pending_orders():

    if not admin_required():

        return redirect(
            "/admin/login"
        )

    orders = get_pending_orders()

    return render_template(
        "admin/pending_orders.html",

        orders=orders,

        admin_username=session.get(
            "admin_username"
        )
    )


# ==================================================
# ORDER DETAILS
# ==================================================

@admin_bp.route("/orders/<int:order_id>")
def order_details(order_id):

    if not admin_required():

        return redirect("/admin/login")

    order = get_order(
        order_id
    )

    if not order:

        return "Order not found.", 404

    return render_template(
        "admin/orders.html",

        order=order,

        admin_username=session.get(
            "admin_username"
        )
    )


# ==================================================
# UPDATE ORDER STATUS
# ==================================================

@admin_bp.route(
    "/orders/<int:order_id>/status",
    methods=["POST"]
)
def update_status(order_id):

    if not admin_required():

        return redirect(
            "/admin/login"
        )

    order = get_order(
        order_id
    )

    if not order:

        return "Order not found.", 404

    status = request.form.get(
        "status"
    )

    allowed_statuses = {
        "PENDING",
        "PAYMENT_SENT",
        "PAYMENT_CONFIRMED",
        "SETTLED",
        "CANCELLED"
    }

    if status not in allowed_statuses:

        return "Invalid order status.", 400

    success = update_order_status(
        order_id,
        status
    )

    if not success:

        return (
            "Invalid order status transition.",
            400
        )

    return redirect(
        f"/admin/orders/{order_id}"
    )


# ==================================================
# LIVE ORDERS API
# ==================================================

@admin_bp.route(
    "/api/orders"
)
def api_orders():

    if not admin_required():

        return jsonify({
            "success": False,
            "message": "Unauthorized"
        }), 403

    orders = get_all_orders()

    pending_orders = get_pending_orders()

    result = []

    for order in orders:

        result.append({

            "id": order["id"],

            "buyer_username": (
                order["buyer_username"]
            ),

            "seller_username": (
                order["seller_username"]
            ),

            "amount": (
                order["amount"]
            ),

            "price": (
                order["price"]
            ),

            "payment_method": (
                order["payment_method"]
            ),

            "status": (
                order["status"]
            )

        })

    return jsonify({

        "success": True,

        "orders": result,

        "pending_count": len(
            pending_orders
        )

    })


# ==================================================
# USERS
# ==================================================

@admin_bp.route("/users")
def users():

    if not admin_required():

        return redirect(
            "/admin/login"
        )

    users = get_all_users()

    return render_template(
        "admin/users.html",

        users=users,

        admin_username=session.get(
            "admin_username"
        )
    )


# ==================================================
# OFFERS
# ==================================================

@admin_bp.route("/offers")
def offers():

    if not admin_required():

        return redirect(
            "/admin/login"
        )

    offers = get_active_offers()

    return render_template(
        "admin/offers.html",

        offers=offers,

        admin_username=session.get(
            "admin_username"
        )
    )

@admin_bp.route(
    "/exchange",
    methods=["GET", "POST"]
)
def exchange_settings():

    if not admin_required():

        return redirect("/admin/login")


    if request.method == "POST":

        try:

            buy_rate = float(
                request.form.get(
                    "buy_rate"
                )
            )

            sell_rate = float(
                request.form.get(
                    "sell_rate"
                )
            )

        except (
            TypeError,
            ValueError
        ):

            return "Invalid exchange rate.", 400


        if buy_rate <= 0 or sell_rate <= 0:

            return "Rates must be greater than zero.", 400


        if sell_rate >= buy_rate:

            return (
                "Sell rate must be lower than buy rate.",
                400
            )


        update_exchange_rates(
            buy_rate,
            sell_rate
        )


        return redirect(
            "/admin/exchange"
        )


    rates = get_exchange_rates()


    return render_template(
        "admin/exchange.html",
        rates=rates,
        admin_username=session.get(
            "admin_username"
        )
    )

