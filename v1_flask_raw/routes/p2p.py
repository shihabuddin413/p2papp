from flask import (
    Blueprint,
    render_template,
    request,
    redirect,
    session
)

from services.offer_service import (
    create_offer,
    get_active_offers,
    get_offer
)

from services.order_service import (
    create_order,
    get_order,
    get_user_orders,
    update_order_status
)

from services.exchange_service import (
    get_exchange_rates,
    create_exchange_order
)


p2p_bp = Blueprint(
    "p2p",
    __name__
)


# ==================================================
# LOGIN CHECK
# ==================================================

def login_required():

    return session.get(
        "user_logged_in"
    ) is True


# ==================================================
# P2P HOME
# ==================================================

@p2p_bp.route("/p2p")
def p2p_home():

    if not login_required():

        return redirect("/login")

    offers = get_active_offers()

    rates = get_exchange_rates()

    return render_template(
        "p2p_home.html",

        username=session["username"],

        offers=offers,

        rates=rates
    )


# ==================================================
# CREATE OFFER
# ==================================================

@p2p_bp.route(
    "/create-offer",
    methods=["GET", "POST"]
)
def create_offer_page():

    if not login_required():

        return redirect("/login")

    if request.method == "GET":

        return render_template(
            "create_offer.html"
        )

    offer_type = request.form.get("type")

    amount = request.form.get("amount")

    price = request.form.get("price")

    payment_method = request.form.get(
        "payment_method"
    )

    if not all([
        offer_type,
        amount,
        price,
        payment_method
    ]):

        return "All fields are required."

    try:

        amount = float(amount)

        price = float(price)

    except ValueError:

        return "Invalid amount or price."

    if amount <= 0 or price <= 0:

        return "Amount and price must be greater than zero."

    create_offer(
        user_id=session["user_id"],
        offer_type=offer_type,
        amount=amount,
        price=price,
        payment_method=payment_method
    )

    return redirect("/p2p")


# ==================================================
# TAKE P2P OFFER
# ==================================================

@p2p_bp.route(
    "/take-offer",
    methods=["POST"]
)
def take_offer():

    if not login_required():

        return redirect("/login")

    offer_id = request.form.get(
        "offer_id"
    )

    offer = get_offer(
        offer_id
    )

    if not offer:

        return "Offer not found.", 404

    if offer["user_id"] == session["user_id"]:

        return "You cannot take your own offer.", 400

    if offer["status"] != "ACTIVE":

        return "This offer is no longer available.", 400

    order_id = create_order(
        offer,
        session["user_id"]
    )

    return redirect(
        f"/order/{order_id}"
    )


# ==================================================
# MY ORDERS
# ==================================================

@p2p_bp.route("/my-orders")
def my_orders():

    if not login_required():

        return redirect("/login")

    orders = get_user_orders(
        session["user_id"]
    )

    return render_template(
        "my_orders.html",
        orders=orders
    )


# ==================================================
# ORDER DETAILS
# ==================================================

@p2p_bp.route(
    "/order/<int:order_id>"
)
def order_details(order_id):

    if not login_required():

        return redirect("/login")

    order = get_order(
        order_id
    )

    if not order:

        return "Order not found.", 404


    user_id = session["user_id"]


    if (
        order["buyer_id"] != user_id
        and
        order["seller_id"] != user_id
    ):

        return "Unauthorized.", 403


    return render_template(
        "order.html",

        order=order,

        username=session.get(
            "username"
        )
    )


# ==================================================
# P2P ORDER ACTION
# ==================================================

@p2p_bp.route(
    "/order/<int:order_id>/action",
    methods=["POST"]
)
def order_action(order_id):

    if not login_required():

        return redirect("/login")

    order = get_order(
        order_id
    )

    if not order:

        return "Order not found.", 404


    user_id = session["user_id"]

    action = request.form.get(
        "action"
    )


    if (
        order["order_type"] != "P2P"
    ):

        return "Invalid order type.", 400


    if action == "payment_sent":

        if order["buyer_id"] != user_id:

            return "Unauthorized.", 403

        if order["status"] != "PENDING":

            return "Invalid order status.", 400

        update_order_status(
            order_id,
            "PAYMENT_SENT"
        )


    elif action == "confirm_payment":

        if order["seller_id"] != user_id:

            return "Unauthorized.", 403

        if order["status"] != "PAYMENT_SENT":

            return "Invalid order status.", 400

        update_order_status(
            order_id,
            "PAYMENT_CONFIRMED"
        )


    else:

        return "Invalid action.", 400


    return redirect(
        f"/order/{order_id}"
    )


# ==================================================
# DIRECT EXCHANGE
# ==================================================

@p2p_bp.route("/exchange")
def exchange():

    if not login_required():

        return redirect("/login")

    rates = get_exchange_rates()

    return render_template(
        "exchange.html",
        rates=rates
    )


# ==================================================
# DIRECT EXCHANGE ORDER
# ==================================================

@p2p_bp.route(
    "/exchange/create",
    methods=["POST"]
)
def create_exchange():

    if not login_required():

        return redirect("/login")

    side = request.form.get(
        "side"
    )

    amount = request.form.get(
        "amount"
    )


    if side not in [
        "BUY",
        "SELL"
    ]:

        return "Invalid exchange side.", 400


    try:

        amount = float(amount)

    except (
        TypeError,
        ValueError
    ):

        return "Invalid amount.", 400


    if amount <= 0:

        return "Amount must be greater than zero.", 400


    order_id = create_exchange_order(
        user_id=session["user_id"],
        side=side,
        amount=amount
    )


    if not order_id:

        return "Unable to create exchange order.", 400


    return redirect(
        f"/order/{order_id}"
    )

