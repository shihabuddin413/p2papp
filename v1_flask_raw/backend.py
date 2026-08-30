from flask import Flask

from database.database import initialize_database

from routes.auth import auth_bp
from routes.p2p import p2p_bp
from routes.admin import admin_bp


app = Flask(__name__)

app.secret_key = "change-this-secret-key"


initialize_database()


app.register_blueprint(auth_bp)

app.register_blueprint(p2p_bp)

app.register_blueprint(admin_bp)


if __name__ == "__main__":
    app.run(debug=True)