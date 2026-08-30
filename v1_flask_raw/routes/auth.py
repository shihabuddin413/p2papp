from flask import (
    Blueprint,
    render_template,
    request,
    redirect,
    session
)

from services.user_service import (
    create_user,
    get_user_by_username,
    verify_user
)


auth_bp = Blueprint(
    "auth",
    __name__
)


@auth_bp.route("/")
def index():

    return render_template(
        "index.html"
    )


@auth_bp.route(
    "/create-account",
    methods=["GET", "POST"]
)
def create_account():

    if request.method == "GET":

        return render_template(
            "create_account.html"
        )

    username = request.form.get(
        "username"
    )

    password = request.form.get(
        "password"
    )

    if not username or not password:

        return "Username and password required."

    existing_user = get_user_by_username(
        username
    )

    if existing_user:

        return "Username already exists."

    user_id = create_user(
        username,
        password
    )

    if not user_id:

        return "Could not create account."

    return redirect("/login")


@auth_bp.route(
    "/login",
    methods=["GET", "POST"]
)
def login():

    if request.method == "GET":

        return render_template(
            "login.html"
        )

    username = request.form.get(
        "username"
    )

    password = request.form.get(
        "password"
    )

    user = verify_user(
        username,
        password
    )

    if not user:

        return "Invalid username or password."

    session.clear()

    session["user_id"] = user["id"]

    session["username"] = user["username"]

    session["user_logged_in"] = True

    return redirect("/p2p")


@auth_bp.route("/logout")
def logout():

    session.clear()

    return redirect("/")