# Payments and shipping — how to switch them on

Italian version: [it/PAGAMENTI-E-SPEDIZIONI.md](it/PAGAMENTI-E-SPEDIZIONI.md).

Written 16 Dec 2026. This guide explains how money and parcels move once the shop goes live. It covers what works
today, which providers to connect, where every key goes, and how a paid or shipped order reaches the database, the
customer's e-mails, the account page, the HOV APP and the admin panel.

Rule for every key in this guide: **secret keys never go in the code or in the repo**. They go in Hostinger
(hPanel › Websites › houseofvenus.pl › Node.js › Environment variables) or in Supabase (Edge Functions › Secrets).
Only the Supabase publishable key lives in the code.

---

## 1. What already works (no provider needed)

| Step | Where it lives |
| --- | --- |
| Order placed → `orders.status = pending`, pieces reserved | RPC `place_order` (shop), `order_reading_v2` (readings), `app_order` (HOV APP credits/premium) |
| Customer pays by **bank transfer** or **BLIK to phone** | Data in Admin › Settings › Payment (`settings.payment`: IBAN, holder, BLIK phone, note) |
| Admin marks the order paid / shipped / delivered / cancelled / refunded, adds tracking, private notes | Admin › Orders › order › `OrderControls` (`setOrderStatus`, `saveOrderNotes`) |
| An e-mail for every status (`order_reserved`, `order_paid`, `order_shipped`, `order_delivered`, `order_cancelled`) | Edge function `hov-mail`, triggers on `orders`; "Send the e-mail again" in the order page |
| A notification in the bell for every status | `notify_order` triggers → `notifications` |
| Customer sees the order, a timeline (placed → paid → shipped → delivered), the tracking link and a **legend of the statuses** | `/account/orders` (`OrderTimeline`, legend added 16 Dec 2026) |
| Test accounts pay with play money, step by step | `testers`, `test_wallets`, RPC `test_pay`, `test_pay_app`; see HANDOFF "Test purchases" |

So the shop can sell **today** with manual confirmation: the customer transfers, you see the money in the bank,
you set "Paid". Everything below automates the confirmation and the labels.

---

## 2. Online payments

### 2.1 Recommended: Stripe (cards, BLIK, Przelewy24, Apple Pay, Google Pay)

One integration covers almost every Polish and EU buyer.

* **Card, Apple Pay, Google Pay**: PLN and EUR.
* **BLIK**: PLN only, Checkout in `payment` mode (not subscriptions). The customer types the 6-digit code.
* **Przelewy24 (P24)**: PLN and EUR, `payment` mode only. Covers the Polish bank transfers ("pay-by-link").
* Enable each method in the Stripe Dashboard › Settings › Payment methods. Nothing in the code chooses them:
  Checkout shows what is enabled and allowed for the currency.

**Setup**

1. Create the Stripe account for the business (KYC with company data and the bank account for payouts).
2. Developers › API keys: copy the **secret key** (`sk_live_…`) and later the test one (`sk_test_…`).
3. Developers › Webhooks › Add endpoint: `https://<SUPABASE-PROJECT>.supabase.co/functions/v1/hov-pay` with events
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
   `checkout.session.async_payment_failed`, `checkout.session.expired`, `charge.refunded`.
   Copy the **signing secret** (`whsec_…`).
4. Supabase › Edge Functions › Secrets: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`.

**What has to be built (one edge function + one button)**

* Edge function `hov-pay`:
  * `POST /checkout {order_id}` (called by the site with the user's session): reads the order, creates a Checkout
    Session with the order's `currency`, `total` (in grosze/cents), `metadata.order_id`, `success_url =
    /account/orders?paid=<number>`, `cancel_url = /checkout?retry=<number>`, `customer_email`. Returns the URL.
  * `POST /webhook`: verifies the `Stripe-Signature` header with `STRIPE_WEBHOOK_SECRET` (never trust an
    unsigned call), then:
    * `completed` with `payment_status = paid` or `async_payment_succeeded` → `orders.status = 'paid'`,
      save the PaymentIntent id (new column `payment_ref`, additive migration).
    * `async_payment_failed` / `expired` → leave `pending` (the reservation keeps its timer) or `cancelled`.
    * `charge.refunded` → `refunded`.
  * The same function serves `app_orders` (credits/premium in the HOV APP) and `readings`: the `metadata.kind`
    says which table.
* Checkout page: next to "Bank transfer / BLIK to phone" add **"Pay online"** → calls `/checkout` → redirects.
* The status change is the only thing the webhook does: e-mails, bell notifications and the account page already
  follow `orders.status` (section 1).

**Test before going live**: test keys + Stripe test cards (`4242 4242 4242 4242`), BLIK test code `000000`,
P24 test banks. The Stripe CLI (`stripe listen --forward-to …`) replays webhooks.

### 2.2 Alternatives (if Stripe is not wanted)

| Provider | Notes |
| --- | --- |
| **Przelewy24 direct** | REST API: `POST /api/v1/transaction/register` (sessionId = order number, amount in grosze, `urlReturn`, `urlStatus`) → token → redirect to the gateway. P24 calls `urlStatus` with the result: check its signature, then `PUT /api/v1/transaction/verify` — **the payment counts only after verify**. Sandbox: `sandbox.przelewy24.pl`. Keys: merchant id, CRC key, report (API) key. |
| **PayU** | REST + OAuth (client id/secret), notifications to a `notifyUrl` with a signature header; BLIK, cards, pay-by-link. |
| **Tpay** | Similar to P24, popular with small shops, BLIK included. |

Any of them plugs into the same place: an edge function that receives the provider's notification, verifies it and
sets `orders.status`.

### 2.3 What stays manual

* Bank transfer without a provider: you confirm in Admin.
* Refunds: Stripe refunds from its Dashboard send `charge.refunded` → `refunded`. With transfers you refund
  by bank and set "Refunded" in Admin.

---

## 3. Shipping

The shop today has three methods (`shipping_method`): `pl` (courier in Poland), `eu` (EU), `pickup`. Prices are in
Admin › Settings › Shipping (`settings.shipping`: pl, eu, free over). The tracking number is typed by hand.
The goal: create the label from the order, get the tracking number automatically, follow the parcel.

### 3.1 Recommended: Furgonetka.pl (one API, many couriers)

* One account and one API for **InPost (Paczkomaty and courier), DPD, DHL, UPS, GLS, FedEx, Poczta Polska,
  Orlen Paczka**. You compare prices, create labels, order pickups, see tracking.
* REST API, **OAuth2** (password grant, client credentials or authorization code). Sandbox:
  `https://api.sandbox.furgonetka.pl` (separate test account). Docs and access: furgonetka.pl › Integrations,
  technical help `tech@furgonetka.pl`.
* Also has ready plugins for platforms, but we use the API.

**Setup**

1. Create the Furgonetka business account, add the sender address and payment (prepaid or invoice).
2. Ask for API access (client id / secret) — first in the sandbox.
3. Hostinger env (or Supabase secrets): `FURGONETKA_CLIENT_ID`, `FURGONETKA_CLIENT_SECRET`, `FURGONETKA_USER`,
   `FURGONETKA_PASSWORD`, `FURGONETKA_API=https://api.sandbox.furgonetka.pl` (then the live URL).

**What has to be built**

* Admin › Orders › order: button **"Create label"** (server action, admin only):
  1. token (cached until it expires),
  2. price/validate the parcel (weight and size from the product; default size per category),
  3. create the package with the receiver from `shipping_address` (for a Paczkomat: the locker code chosen at
     checkout — see 3.2), service chosen in Admin (default per method),
  4. save the **tracking number** in `orders.tracking` and the label PDF link (new column `label_url`,
     additive), set `shipped` → e-mail `order_shipped` with the tracking link goes out by itself.
* Tracking: a daily job (Supabase cron or the existing `hov-admin` function) asks the tracking endpoint for open
  shipments and sets `delivered` when the carrier says so → e-mail `order_delivered`.

### 3.2 InPost directly (ShipX)

If almost every parcel goes by InPost, the direct API is cheaper and has the best locker picker.

* Token: **Manager Paczek › Moje konto › API** (organization id + token). Sandbox:
  `https://sandbox-api-shipx-pl.easypack24.net` (tracking is off in the sandbox), live:
  `https://api-shipx-pl.easypack24.net`.
* Create: `POST /v1/organizations/{ID}/shipments` (use the simplified mode). It is **asynchronous**: the first
  answer has status `created` and no tracking number yet; read `GET /v1/shipments/{id}` (or wait for the
  webhook) until it has one.
* Label: `GET /v1/shipments/{id}/label?format=pdf`.
* Tracking: `GET /v1/tracking/{number}` (no auth needed). Webhooks for status changes are set in the Manager.
* Lockers: points API `https://api.inpost.pl/v1/points` and the **Geowidget** (InPost's map) for the checkout:
  the customer picks the Paczkomat, we save its code in `shipping_address.locker`.
* Shipments created by hand in manager.paczkomaty.pl are **not** visible in the API.

### 3.3 Other options

| Service | Why |
| --- | --- |
| **Apaczka** (apaczka.pl) | Broker like Furgonetka. API v2: `app_id` + `app_secret` (panel › Ustawienia › API), every request signed and valid 15 min. Sandbox `panel-sandbox.apaczka.pl`. |
| **Bliskapaczka / Sendit** | Broker with ~33,000 points and 9 carriers; REST API, access by writing to wsparcie@sendit.pl. |
| **Sendcloud** | Strong for EU shipping (many countries, returns portal), InPost PL with your own contract on paid plans, webhook "parcel status changed". |
| **Packeta (Zásilkovna)** | Cheap pick-up points in CZ/SK/HU/RO and EU. |
| **Direct carrier APIs** (DPD, DHL, GLS, Poczta Polska) | Only with a contract and enough volume; more work, one API each. |

Suggested path: **start with Furgonetka** (one integration, all couriers, sandbox), add the InPost Geowidget at
checkout for lockers. Move to direct InPost later only if the volume makes it worth it.

---

## 4. Order life cycle (as built + what the providers add)

```
placed ──► pending ──(payment webhook or Admin)──► paid ──(label created)──► shipped ──(tracking)──► delivered
              │                                      │
              └──(timer / customer / Admin)──► cancelled        └──(refund)──► refunded
```

For each arrow the database changes `orders.status`; from there, with no extra code:

* **E-mail** to the customer (hov-mail; texts editable in Admin › E-mails).
* **Bell notification** (notify_order).
* **Account › Orders**: timeline, tracking link, legend of the statuses.
* **HOV APP**: orders and purchases read the same tables (app_orders for credits/premium).
* **Admin**: order list filters by status; the order page shows history, notes, tracking, resend e-mail.

Possible next additions (all additive):

* `preparing` status between paid and shipped (needs an e-mail kind, a legend line and the timeline step).
* `payment_ref`, `label_url`, `carrier`, `shipment_id` columns on `orders`.
* Returns: a "Request a return" button in the account (14 days) → `returns` table → Admin.
* Owner alert for every paid order (Telegram or e-mail to HOV@HOUSEOFVENUS.PL).

---

## 5. Go-live checklist

1. Company data, regulations (Regulamin), privacy policy and returns policy published and linked at checkout.
2. Stripe (or P24) live keys in the secrets, webhook endpoint live, one real 1 PLN payment tested and refunded.
3. Furgonetka (or InPost) live keys, sender address, one real label created and cancelled.
4. Prices: PLN base, EUR from the NBP rate (Admin), shipping prices and free-shipping threshold checked.
5. E-mails sent from the verified domain (Resend); check them in Admin › E-mails › Log.
6. Test accounts still work with play money (they never touch Stripe or the courier).
7. Turn off "Test mode" banners if any, place one real order end to end from a phone.
