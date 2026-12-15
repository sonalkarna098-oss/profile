# Portfolio contact form — Gmail setup

The contact form sends messages to **sonalkarna098@gmail.com** using Gmail SMTP.

## 1. Create a Google App Password

1. Sign in to the Gmail account that will send the messages (the `GMAIL_USERNAME` account).
2. Enable 2-Step Verification on that Google account.
3. Open Google Account → Security → App passwords and create an app password.
4. Copy the generated 16-character password. Do not use your normal Gmail password.

## 2. Configure environment variables

For local development, copy `.env.example` to `.env` and fill in:

- `GMAIL_USERNAME`: the Gmail account used to send mail.
- `GMAIL_APP_PASSWORD`: the Google App Password (not the regular account password).
- `CONTACT_RECIPIENT`: `sonalkarna098@gmail.com`.

Do not commit `.env` or share the App Password. `.env` is ignored by Git.

For deployment (such as Render), add the same three values in the service's Environment Variables settings. Do not upload `.env` to the hosting provider or GitHub.

## 3. Test

Run `pip install -r requirements.txt`, then start the Flask app. Submit the contact form with a valid name, email, and message. A successful response is returned only after Gmail accepts the message for sending. Replies to the received email go to the visitor's address through Reply-To.

The sending Gmail account must allow SMTP access using its Google App Password. Gmail may place messages in Spam initially; check there during testing.


## Local Windows setup (VS Code)

1. Put `.env` in the same `sonal` folder as `app.py` (not inside `templates` or `static`).
2. In File Explorer, enable **View → Show → File name extensions** and confirm the file is named exactly `.env`, not `.env.txt`.
3. Copy the contents of `.env.example` into `.env`. Replace the App Password placeholder with the 16-character Google App Password. Remove spaces from the password if you prefer; the application also strips spaces automatically.
4. Open the VS Code terminal in the `sonal` folder and run:

   ```powershell
   python -m pip install -r requirements.txt
   python app.py
   ```

5. Stop any old Flask process with `Ctrl+C`, then start it again after changing `.env`. Open `http://127.0.0.1:5000` and submit the contact form using a real visitor email address.

The `.env` file is intentionally not included in this ZIP so your Gmail App Password stays private. Never commit it to GitHub.
