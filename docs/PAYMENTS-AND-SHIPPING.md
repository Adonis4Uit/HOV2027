# Payments and shipping — the overview

> Italian: [it/PAGAMENTI-E-SPEDIZIONI.md](it/PAGAMENTI-E-SPEDIZIONI.md)

Updated on 25 December 2026. The two deep guides: **[STRIPE.md](STRIPE.md)** (online payments) and
**[SHIPPING.md](SHIPPING.md)** (Furgonetka, Apaczka, InPost, same-day delivery in Warsaw).

Secret keys never go in the code, in the repository or in a chat: they go in Supabase › Edge Functions › Secrets.

## What we recommend

| | Choice | Why |
| --- | --- | --- |
| Payments | **Stripe** | cards, Apple Pay, Google Pay, BLIK and Przelewy24 with one connection; no monthly fee; tests without a registered business |
| Shipping | **Furgonetka, «Własne» integration** | it reads the orders from our site and sends the parcel number back; no expiring keys |
| Later | **Apaczka** | to create the label without leaving our panel |
| Order of work | Stripe first, then Furgonetka | Furgonetka reads paid orders only |

## Before anything else

These data are missing in the panel today and block real sales:

1. **Bank account and BLIK**: Admin › Settings › Payment is empty. A customer who orders today does not know where to pay.
2. **NIP, REGON, phone**: Admin › Settings. Needed for live Stripe, for Apaczka and for the legal pages.
3. **Weight and parcel size** of the pieces: they do not exist yet, they come with the shipping work.

## What works without a registered business

| | Possible | Needs the business |
| --- | --- | --- |
| Stripe | account, sandbox, every test | real money |
| Furgonetka | private account, connection, sending | invoices to the company |
| Apaczka | reading the prices | opening the account (NIP) |
| InPost ShipX | nothing | everything |

## What already works

| Step | Where |
| --- | --- |
| Order placed → `pending`, pieces reserved | `place_order` (shop), `order_reading_v2` (readings), `app_order` (HOV APP) |
| Payment by transfer or BLIK to a phone | data in Admin › Settings › Payment |
| Paid, shipped, delivered, cancelled, refunded, parcel number | Admin › Orders › order |
| One e-mail and one notification for each state | `hov-mail` and `notify_order`; «Send again» on the order page |
| Timeline and tracking link | Account › Orders and HOV APP |
| Saved addresses and pick-up points | Account › Addresses, offered at the checkout |
| Returns step by step | Account › Orders and Admin › Legal › Withdrawals |
| Paying with Venus points (live table, readings, «My book») | Admin › Settings › Payment: a price in points for each thing, or «money only»; also later from Account › Readings |
| Tests with fake money | test accounts: they will never touch Stripe or a carrier |

## The life of an order

```
placed ──► pending ──(Stripe or you)──► paid ──(label)──► shipped ──(carrier)──► delivered
              │                           │
              └─(time, customer, you)─► cancelled      └─(refund)─► refunded
```

Each arrow only changes `orders.status`. E-mails, notifications, account, app and the list in the panel follow by
themselves, so connecting a service means nothing more than changing the state at the right moment.

Everything can still be done by hand: if a service does not answer, you set «Paid» or type the parcel number yourself.

## Going live

1. Company data, terms, privacy and returns published and linked at the checkout.
2. Stripe: [list in section 6](STRIPE.md#6-going-live).
3. Shipping: [list in section 8](SHIPPING.md#8-list-before-opening).
4. Prices: base in złoty, euro from the NBP rate, free shipping threshold checked.
5. E-mails from the verified domain: Admin › E-mails › Log.
6. Sample pieces removed, «shop in test» notice off, then Google Merchant Center ([SELLING.md](SELLING.md)).
7. One real order from start to end, from a phone.
