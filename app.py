import os
import re
import smtplib
import requests
from email.message import EmailMessage
from flask import Flask, render_template, jsonify, request, send_from_directory
from dotenv import load_dotenv

load_dotenv(dotenv_path=os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))

app = Flask(__name__)

GITHUB_USERNAME = "sonalkarna008-oss"
@app.route("/images/<path:filename>")
def public_images(filename):
    images_dir = os.path.join(
        app.root_path, "public", "images"
    )
    return send_from_directory(images_dir, filename)

@app.route("/")
def home():
    return render_template("index.html")

@app.route("/api/github-profile")
def get_github_profile():
    headers = {"Accept": "application/vnd.github.v3+json"}
    token = os.getenv("GITHUB_TOKEN")
    if token:
        headers["Authorization"] = f"Bearer {token}"

    try:
        user_res = requests.get(
            f"https://api.github.com/users/{GITHUB_USERNAME}", 
            headers=headers, 
            timeout=6
        )
        repos_res = requests.get(
            f"https://api.github.com/users/{GITHUB_USERNAME}/repos?sort=pushed&direction=desc&per_page=6", 
            headers=headers, 
            timeout=6
        )

        user_data = user_res.json() if user_res.status_code == 200 else {}
        repos_data = repos_res.json() if repos_res.status_code == 200 else []

        # Extract only serializable, relevant repository metrics
        formatted_repos = []
        for r in repos_data:
            if not isinstance(r, dict):
                continue
            formatted_repos.append({
                "name": r.get("name"),
                "description": r.get("description") or "No description provided.",
                "html_url": r.get("html_url"),
                "stars": r.get("stargazers_count", 0),
                "language": r.get("language") or "Python",
                "updated_at": r.get("updated_at", "")[:10]
            })

        return jsonify({
            "success": True,
            "profile": {
                "login": user_data.get("login", GITHUB_USERNAME),
                "public_repos": user_data.get("public_repos", 0),
                "followers": user_data.get("followers", 0),
                "avatar_url": user_data.get("avatar_url", "")
            },
            "repos": formatted_repos
        })
    except Exception as exc:
        return jsonify({"success": False, "error": str(exc)}), 500

    
@app.route('/assets/<path:filename>')
def serve_assets(filename):
    # Explicitly point to the absolute path of your assets directory
    assets_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), 'assets'))
    return send_from_directory(assets_dir, filename)

@app.route("/api/contact", methods=["POST"])
def submit_contact():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    sender_email = str(data.get("email", "")).strip()
    message = str(data.get("message", "")).strip()

    if not name or not sender_email or not message:
        return jsonify({"status": "error", "message": "All fields are required."}), 400

    if len(name) > 120 or len(sender_email) > 254 or len(message) > 10000:
        return jsonify({"status": "error", "message": "Please keep your name, email, and message within the allowed length."}), 400

    if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", sender_email):
        return jsonify({"status": "error", "message": "Please enter a valid email address."}), 400

    # Gmail credentials are supplied through environment variables, never hard-coded.
    gmail_username = os.getenv("GMAIL_USERNAME", "").strip()
    gmail_app_password = os.getenv("GMAIL_APP_PASSWORD", "").replace(" ", "")
    recipient_email = os.getenv("CONTACT_RECIPIENT", "sonalkarna098@gmail.com").strip()

    if not gmail_username or not gmail_app_password:
        app.logger.error("Contact email is not configured: missing Gmail environment variables.")
        return jsonify({
            "status": "error",
            "message": "The contact service is not configured yet. Please try again later or contact me directly."
        }), 503

    email_message = EmailMessage()
    email_message["Subject"] = f"Portfolio contact message from {name}"
    email_message["From"] = gmail_username
    email_message["To"] = recipient_email
    email_message["Reply-To"] = sender_email
    email_message.set_content(
        f"You received a new message through your portfolio contact form.\n\n"
        f"Name: {name}\n"
        f"Email: {sender_email}\n\n"
        f"Message:\n{message}\n"
    )

    try:
        with smtplib.SMTP("smtp.gmail.com", 587, timeout=20) as smtp:
            smtp.ehlo()
            smtp.starttls()
            smtp.ehlo()
            smtp.login(gmail_username, gmail_app_password)
            smtp.send_message(email_message)
    except (smtplib.SMTPException, OSError) as exc:
        app.logger.exception("Unable to send portfolio contact email: %s", exc)
        return jsonify({
            "status": "error",
            "message": "Your message could not be sent right now. Please try again later."
        }), 502

    return jsonify({
        "status": "success",
        "message": f"Message sent successfully! Thank you, {name}. I will get back to you soon."
    }), 200

if __name__ == "__main__":
    app.run(debug=True, port=5000)