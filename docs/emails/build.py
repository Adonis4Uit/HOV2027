"""Builds the House of Venus e-mail templates (Supabase Auth + newsletter + order) into docs/emails/.

Run: python3 docs/emails/build.py
Supabase Auth templates use Go templates: {{ .ConfirmationURL }}, {{ .Token }}, {{ .Email }}, {{ .NewEmail }},
{{ .Data.locale }} (set at sign-up). Paste each *.html into Supabase › Authentication › Email Templates.
"""
from pathlib import Path

OUT = Path(__file__).parent
SITE = "https://houseofvenus.pl"
LOGO = f"{SITE}/brand/email-logo-white.png"
INK, CREAM, GOLD, PLUM, MUTED = "#0C0B0D", "#F6F1E9", "#C9A46A", "#6E2340", "#7A716A"

FONT_DISPLAY = "'Bodoni Moda','Didot','Bodoni 72',Georgia,'Times New Roman',serif"
FONT_SANS = "'Inter Tight','Helvetica Neue',Helvetica,Arial,sans-serif"


def shell(preheader: str, body: str, lang_attr: str = "en") -> str:
    """Table layout that survives Gmail, Outlook and Apple Mail; dark band with the logo, cream page."""
    return f"""<!doctype html>
<html lang="{lang_attr}" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only">
<title>House of Venus</title>
<style>
  @media (max-width:620px) {{ .card {{ padding:32px 24px !important; }} .h1 {{ font-size:34px !important; }} }}
  a {{ color:{PLUM}; }}
</style>
</head>
<body style="margin:0;padding:0;background:{CREAM};-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">{preheader}&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:{CREAM};">
  <tr><td align="center" style="padding:32px 12px;">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;">
      <tr><td align="center" style="background:{INK};padding:34px 24px 30px;">
        <a href="{SITE}" style="text-decoration:none;"><img src="{LOGO}" width="200" alt="House of Venus" style="display:block;width:200px;max-width:60%;height:auto;border:0;"></a>
        <div style="margin-top:18px;font:500 10px/1 {FONT_SANS};letter-spacing:4px;text-transform:uppercase;color:{GOLD};">Vintage · Couture · Astrology</div>
      </td></tr>
      <tr><td style="height:3px;background:linear-gradient(90deg,{PLUM},{GOLD},{PLUM});background-color:{GOLD};font-size:0;line-height:0;">&nbsp;</td></tr>
      <tr><td class="card" style="background:#FFFFFF;padding:48px 48px 40px;">
{body}
      </td></tr>
      <tr><td align="center" style="padding:28px 24px 8px;font:400 11px/1.7 {FONT_SANS};color:{MUTED};">
        <div style="font:400 22px/1 {FONT_DISPLAY};color:{GOLD};">&#9792;</div>
        <div style="margin-top:10px;letter-spacing:2px;text-transform:uppercase;">House of Venus · Warszawa</div>
        <div><a href="{SITE}" style="color:{MUTED};">houseofvenus.pl</a> · <a href="mailto:hello@houseofvenus.pl" style="color:{MUTED};">hello@houseofvenus.pl</a></div>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>
"""


def block(kicker: str, title: str, italic: str, text: str, button: str | None, href: str | None, after: str = "") -> str:
    btn = (
        f"""<table role="presentation" cellpadding="0" cellspacing="0" style="margin:34px 0 0;"><tr><td style="background:{INK};">
<a href="{href}" style="display:inline-block;padding:17px 34px;font:600 11px/1 {FONT_SANS};letter-spacing:3px;text-transform:uppercase;color:#FFFFFF;text-decoration:none;">{button} &rarr;</a>
</td></tr></table>"""
        if button
        else ""
    )
    return f"""<div style="font:500 10px/1 {FONT_SANS};letter-spacing:4px;text-transform:uppercase;color:{GOLD};">{kicker}</div>
<h1 class="h1" style="margin:18px 0 0;font:400 42px/1.05 {FONT_DISPLAY};color:{INK};letter-spacing:-0.5px;">{title} <em style="color:{PLUM};">{italic}</em></h1>
<p style="margin:22px 0 0;font:400 15px/1.7 {FONT_SANS};color:#3B3536;">{text}</p>
{btn}
{after}"""


def small(text: str) -> str:
    return f'<p style="margin:30px 0 0;padding-top:22px;border-top:1px solid #EEE7DC;font:400 12px/1.7 {FONT_SANS};color:{MUTED};">{text}</p>'


def code_box(label: str) -> str:
    return f"""<div style="margin:30px 0 0;padding:22px;text-align:center;background:{CREAM};border:1px solid #E7DCCB;">
<div style="font:500 10px/1 {FONT_SANS};letter-spacing:3px;text-transform:uppercase;color:{MUTED};">{label}</div>
<div style="margin-top:12px;font:600 34px/1 'SFMono-Regular',Consolas,monospace;letter-spacing:10px;color:{INK};">{{{{ .Token }}}}</div></div>"""


def tri(pl: str, en: str, it: str) -> str:
    """Language by the locale saved at sign-up (Polish, Italian, otherwise English)."""
    return f'{{{{ if eq .Data.locale "pl" }}}}{pl}{{{{ else if eq .Data.locale "it" }}}}{it}{{{{ else }}}}{en}{{{{ end }}}}'


URL = "{{ .ConfirmationURL }}"

# ——— Supabase Auth templates ———
templates = {
    # The owner wants the registration e-mail in English.
    "confirm-signup.html": (
        "Confirm your e-mail · House of Venus",
        shell(
            "One click and your Venus is waiting.",
            block(
                "Welcome to the house",
                "Your Venus",
                "is waiting.",
                "Thank you for joining House of Venus. Confirm your e-mail to open your account: your astral profile, saved pieces, readings and the Destiny Matrix will be ready for you.",
                "Confirm my e-mail",
                URL,
                small(f"If the button does not work, copy this link into your browser:<br><a href=\"{URL}\" style=\"word-break:break-all;\">{URL}</a><br><br>Didn't create an account? You can ignore this e-mail."),
            ),
        ),
    ),
    "reset-password.html": (
        tri("Nowe hasło · House of Venus", "Reset your password · House of Venus", "Nuova password · House of Venus"),
        shell(
            "Reset your password.",
            tri(
                block("Twoje konto", "Nowe", "hasło.", "Poproszono o zmianę hasła do twojego konta House of Venus. Kliknij poniżej, aby ustawić nowe. Link działa przez godzinę.", "Ustaw nowe hasło", URL, small("Jeśli to nie ty, zignoruj tę wiadomość: hasło się nie zmieni.")),
                block("Your account", "A new", "password.", "Someone asked to reset the password of your House of Venus account. Click below to choose a new one. The link works for one hour.", "Choose a new password", URL, small("If it wasn't you, ignore this e-mail: your password stays the same.")),
                block("Il tuo account", "Una nuova", "password.", "È stato chiesto di reimpostare la password del tuo account House of Venus. Clicca qui sotto per sceglierne una nuova. Il link vale un'ora.", "Scegli una nuova password", URL, small("Se non sei stata tu, ignora questa email: la password resta la stessa.")),
            ),
        ),
    ),
    "magic-link.html": (
        tri("Twój link logowania · House of Venus", "Your sign-in link · House of Venus", "Il tuo link di accesso · House of Venus"),
        shell(
            "Your sign-in link.",
            tri(
                block("Logowanie", "Wejdź", "do domu.", "Kliknij, aby zalogować się bez hasła. Link jest jednorazowy i działa przez godzinę.", "Zaloguj się", URL, small("Nie prosiłaś o link? Zignoruj tę wiadomość.")),
                block("Sign in", "Step", "inside.", "Click to sign in without a password. The link works once, for one hour.", "Sign in", URL, small("Didn't ask for it? Ignore this e-mail.")),
                block("Accesso", "Entra", "in casa.", "Clicca per accedere senza password. Il link vale una sola volta, per un'ora.", "Accedi", URL, small("Non l'hai chiesto? Ignora questa email.")),
            ),
        ),
    ),
    "change-email.html": (
        tri("Potwierdź nowy e-mail · House of Venus", "Confirm your new e-mail · House of Venus", "Conferma la nuova email · House of Venus"),
        shell(
            "Confirm your new e-mail.",
            tri(
                block("Twoje konto", "Nowy", "adres.", "Potwierdź zmianę adresu z {{ .Email }} na {{ .NewEmail }}.", "Potwierdź zmianę", URL, small("Jeśli to nie ty, napisz do nas: hello@houseofvenus.pl")),
                block("Your account", "A new", "address.", "Confirm the change of your e-mail from {{ .Email }} to {{ .NewEmail }}.", "Confirm the change", URL, small("If it wasn't you, write to us: hello@houseofvenus.pl")),
                block("Il tuo account", "Un nuovo", "indirizzo.", "Conferma il cambio di email da {{ .Email }} a {{ .NewEmail }}.", "Conferma il cambio", URL, small("Se non sei stata tu, scrivici: hello@houseofvenus.pl")),
            ),
        ),
    ),
    "invite.html": (
        "You're invited · House of Venus",
        shell(
            "You're invited to House of Venus.",
            block("An invitation", "The house", "opens for you.", "You have been invited to House of Venus. Accept to create your account and set a password.", "Accept the invitation", URL, small("Not expecting this? You can ignore this e-mail.")),
        ),
    ),
    "reauthentication.html": (
        tri("Kod weryfikacyjny · House of Venus", "Your verification code · House of Venus", "Codice di verifica · House of Venus"),
        shell(
            "Your verification code.",
            tri(
                block("Bezpieczeństwo", "Twój", "kod.", "Wpisz ten kod, aby potwierdzić operację.", None, None, code_box("Kod")),
                block("Security", "Your", "code.", "Enter this code to confirm the action.", None, None, code_box("Code")),
                block("Sicurezza", "Il tuo", "codice.", "Inserisci questo codice per confermare l'operazione.", None, None, code_box("Codice")),
            ),
        ),
    ),
}

# ——— Newsletter and order (for Brevo/Resend; replace the [[...]] placeholders) ———
newsletter = shell(
    "[[PREHEADER]]",
    block("[[KICKER · e.g. Venus enters Capricorn]]", "[[Title]]", "[[in italics.]]", "[[Opening paragraph: two or three sentences in the house voice.]]", "[[Button]]", "[[https://houseofvenus.pl/...]]")
    + f"""
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:36px 0 0;"><tr>
<td width="50%" style="padding-right:8px;vertical-align:top;"><img src="[[IMAGE 1 URL]]" width="248" alt="" style="display:block;width:100%;height:auto;"><div style="margin-top:12px;font:400 20px/1.2 {FONT_DISPLAY};color:{INK};">[[Piece 1]]</div><div style="margin-top:4px;font:400 12px/1.5 {FONT_SANS};color:{MUTED};">[[1987 · Paris · 4 200 zł]]</div></td>
<td width="50%" style="padding-left:8px;vertical-align:top;"><img src="[[IMAGE 2 URL]]" width="248" alt="" style="display:block;width:100%;height:auto;"><div style="margin-top:12px;font:400 20px/1.2 {FONT_DISPLAY};color:{INK};">[[Piece 2]]</div><div style="margin-top:4px;font:400 12px/1.5 {FONT_SANS};color:{MUTED};">[[1974 · Milan · 2 900 zł]]</div></td>
</tr></table>"""
    + small("[[Unsubscribe link of your provider, e.g. {{ unsubscribe }} in Brevo or {{{RESEND_UNSUBSCRIBE_URL}}} in Resend]]"),
)

order = shell(
    "Your order is reserved.",
    block("Order [[HOV-1234]]", "Reserved", "for you.", "Thank you. Your piece is held for 48 hours while we wait for the payment. The transfer details are below.", "See my order", f"{SITE}/account/orders")
    + f"""<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:30px 0 0;border-top:1px solid #EEE7DC;font:400 14px/1.6 {FONT_SANS};color:{INK};">
<tr><td style="padding:12px 0;border-bottom:1px solid #EEE7DC;">[[Piece title · size]]</td><td align="right" style="padding:12px 0;border-bottom:1px solid #EEE7DC;font-family:monospace;">[[4 200 zł]]</td></tr>
<tr><td style="padding:12px 0;">Total</td><td align="right" style="padding:12px 0;font-family:monospace;font-weight:600;">[[4 225 zł]]</td></tr></table>""",
)

for name, (subject, html) in templates.items():
    (OUT / name).write_text(html)
    (OUT / name.replace(".html", ".subject.txt")).write_text(subject + "\n")
(OUT / "newsletter.html").write_text(newsletter)
(OUT / "order-reserved.html").write_text(order)
print("written:", ", ".join(sorted(p.name for p in OUT.glob("*.html"))))

# ——— Copies for the dashboard (Admin › E-mails): raw HTML to paste, and previews per language ———
import json, re

PUB = OUT.parent.parent / "apps" / "web" / "public" / "email-templates"
PUB.mkdir(parents=True, exist_ok=True)
COND = re.compile(r'\{\{ if eq \.Data\.locale "pl" \}\}(.*?)\{\{ else if eq \.Data\.locale "it" \}\}(.*?)\{\{ else \}\}(.*?)\{\{ end \}\}', re.S)
SAMPLE = {"{{ .ConfirmationURL }}": f"{SITE}/pl/account", "{{ .Token }}": "482 913", "{{ .Email }}": "anna@example.com", "{{ .NewEmail }}": "anna.nowak@example.com"}


def preview(html: str, lang: str) -> str:
    html = COND.sub(lambda m: {"pl": m.group(1), "it": m.group(2)}.get(lang, m.group(3)), html)
    for k, v in SAMPLE.items():
        html = html.replace(k, v)
    return html


index = []
PURPOSE = {
    "confirm-signup": ("supabase", "Confirm signup"),
    "reset-password": ("supabase", "Reset Password"),
    "magic-link": ("supabase", "Magic Link"),
    "change-email": ("supabase", "Change Email Address"),
    "invite": ("supabase", "Invite user"),
    "reauthentication": ("supabase", "Reauthentication"),
    "newsletter": ("provider", "Newsletter (Brevo / Resend)"),
    "order-reserved": ("provider", "Order reserved (Brevo / Resend)"),
}
for slug, (where, target) in PURPOSE.items():
    raw = (OUT / f"{slug}.html").read_text()
    subj_file = OUT / f"{slug}.subject.txt"
    subject = subj_file.read_text().strip() if subj_file.exists() else ""
    (PUB / f"{slug}.html").write_text(raw)
    langs = ["pl", "en", "it"] if "{{ if eq .Data.locale" in raw else ["en"]
    for lang in langs:
        (PUB / f"{slug}.preview.{lang}.html").write_text(preview(raw, lang))
    index.append({"slug": slug, "where": where, "target": target, "subject": subject, "langs": langs})
(PUB / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=1))
print("dashboard copies:", len(index))
