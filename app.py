import os
import requests
from flask import Flask, render_template, jsonify, request, send_from_directory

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
    data = request.get_json() or {}
    name = data.get("name", "").strip()
    email = data.get("email", "").strip()
    message = data.get("message", "").strip()

    if not name or not email or not message:
        return jsonify({"status": "error", "message": "All fields are required."}), 400

    return jsonify({
        "status": "success",
        "message": f"Message dispatched successfully. Thank you, {name}!"
    }), 200

if __name__ == "__main__":
    app.run(debug=True, port=5000)