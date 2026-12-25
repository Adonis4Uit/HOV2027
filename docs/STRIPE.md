# Stripe — online payments, step by step

> Italian: [it/STRIPE.md](it/STRIPE.md) · Overview: [PAYMENTS-AND-SHIPPING.md](PAYMENTS-AND-SHIPPING.md) ·
> Parcels: [SHIPPING.md](SHIPPING.md)

Prices and steps checked on Stripe's own pages on 25 December 2026. **Stripe is not connected to the site yet**: this
guide prepares account and keys (sections 1–4) and says what has to be built (section 5).

## In short

- The customer presses «Pay online» and lands on Stripe's payment page: card, Apple Pay, Google Pay, BLIK, Przelewy24.
  We never see the card number.
- No monthly fee. You pay only when you are paid.
- Everything can be tested with fake money, **even without a registered business**. Real money needs the business.
- Keys go in the Supabase secrets. Never in a chat, in the repository or in an e-mail.

## What it costs

| Method | Fee | On a 149 zł piece |
| --- | --- | --- |
| Standard European card, Apple Pay, Google Pay | 1.5% + 1 zł | 3.24 zł |
| «Premium» European card | 1.9% + 1 zł | 3.83 zł |
| BLIK | 1.6% + 1 zł | 3.38 zł |
| Przelewy24 (fast transfer) | 1.9% + 1 zł | 3.83 zł |
| UK card | 2.5% + 1 zł | 4.73 zł |
| Card from the rest of the world | 3.25% + 1 zł | 5.84 zł |
| Normal transfer (today) | none | 0 zł |

Other costs:
- **Currency conversion: +2%.** It applies when you are paid in euro and the bank account is in złoty. Adding a euro
  account to Stripe avoids it.
- **Refund:** free, but the fee of the payment does not come back.
- **Dispute** (the customer asks her bank for the money): 90 zł.

---

## 1. The account

**Needed for real money:** a registered business (a sole trader is enough), NIP, address, an identity document of the
person who represents it, a bank account in the name of the business. Stripe's agreement for Poland admits businesses,
sole traders and non-profits only. Some sites say that a private person is enough: ask Stripe's support before counting
on it.

**Already using Stripe on another site?** One login can hold several accounts. House of Venus should have its own, so
that the name on the statement, the logo and the money stay apart.

1. Go to `dashboard.stripe.com` and register, or sign in and create a new account from the account menu at the top left.
2. Country: **Poland**. It cannot be changed later.
3. Turn on two-step authentication: **Personal details › Add authentication method**. A passkey or an authenticator app
   is better than SMS.
4. You can stop here and start testing. The business is verified when you are ready to open.

**At verification time** Stripe also looks at the site. Prepare terms, privacy, returns, contacts with NIP and phone, real
prices. Remove the sample pieces and the «shop in test» notice.

## 2. The test environment (sandbox)

A sandbox is an empty copy of Stripe: same buttons, fake money.

1. Account menu at the top left › **Sandboxes** › create one called «HOV test».
2. Enter it. Everything you do from now on stays inside.
3. **Settings › Payment methods**: turn on Cards, Apple Pay, Google Pay, **BLIK** and **Przelewy24**.

BLIK works in złoty only. A customer who pays in euro sees cards, Apple Pay, Google Pay and Przelewy24.

## 3. The keys: where to get them, where to put them

Two for the tests and two for the real thing.

| Key | Starts with | What it is for | Name to use in Supabase |
| --- | --- | --- | --- |
| Test secret key | `sk_test_` or `rk_test_` | creating fake payments | `STRIPE_TEST_KEY` |
| Test webhook secret | `whsec_` | being sure the message comes from Stripe | `STRIPE_TEST_WEBHOOK` |
| Live secret key | `rk_live_` (recommended) or `sk_live_` | creating real payments | `STRIPE_LIVE_KEY` |
| Live webhook secret | `whsec_` (different from the first) | as above | `STRIPE_LIVE_WEBHOOK` |

We do not need the publishable key (`pk_…`): the payment page is Stripe's.

### 3.1 The secret key

1. **API keys** page (`dashboard.stripe.com/apikeys`). Check at the top that you are in the sandbox.
2. In the sandbox `sk_test_…` is already there and can be read again at any time. Copy it.
3. For the live one: leave the sandbox › **Create secret key** › «build your integration» › custom permissions:
   **Checkout Sessions: write**, **PaymentIntents: read**, **Charges: read**, **Refunds: write** (only needed to refund
   from our own panel). Everything else «None».
4. **The live key is shown once.** Copy it into Supabase at once. If you lose it, create another.

### 3.2 The webhook (the «she has paid» message)

To be done when the function `hov-pay` is published. The address will be
`https://kwtphyuywrnlxulanqsd.supabase.co/functions/v1/hov-pay/webhook`.

1. **Workbench › Webhooks › Create an event destination**.
2. «Your account».
3. Format **Snapshot**, not «thin»: we need the order number inside the message.
4. Events, only these five:
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   - `checkout.session.async_payment_failed`
   - `checkout.session.expired`
   - `charge.refunded`
5. Type: **Webhook endpoint** › paste the address › save.
6. **Reveal secret** › copy `whsec_…`.

Do it twice: in the sandbox and in the live account. The two secrets are different.

### 3.3 Putting them in Supabase

1. `supabase.com/dashboard` › House of Venus project › **Edge Functions › Secrets**.
2. «Add new secret»: name from the table above, value pasted, save.
3. Close the Stripe page. There is no need to keep copies around.

If a key ends up in a chat or a screenshot by mistake: API keys › menu of the key › **Rotate key** › «Now», then put the
new one in Supabase.

## 4. The tests

| What | How | What must happen |
| --- | --- | --- |
| Card that works | `4242 4242 4242 4242`, any future date, any CVC | order «Paid», e-mail, notification |
| Declined card | `4000 0000 0000 0002` | stays on the payment page, order «Pending» |
| Card confirmed by the bank | `4000 0025 2000 3155` | the confirmation appears, then «Paid» |
| BLIK | any six digits, for example `123456` | «Paid» |
| Przelewy24 | press Pay, a test page opens: authorise or refuse | «Paid» or «Pending» |
| Refund | Dashboard › payment › Refund | order «Refunded» |
| Page closed half way | close the tab | the piece is free again when the time runs out |

Real cards are never used for testing, neither here nor in the live account: Stripe's agreement forbids it. That is why
all the tests happen in the sandbox.

## 5. What has to be built in the site

After the owner's yes.

1. **Database** (asked in the chat): three columns in `orders` (`payment_ref`, `payment_method`, `paid_at`) and a list of
   the messages already received, because Stripe can send the same one twice.
2. **Function `hov-pay`**:
   - `/checkout`: reads the order **from the database** (never the price from the customer's phone), creates the payment
     page in the currency of the order and gives it the same time as the reservation of the piece;
   - `/webhook`: checks the signature, then changes the state. E-mails, bell, account and HOV APP follow by themselves.
3. **Checkout**: «Pay online» next to «Transfer», in three languages. Also for readings, reports and HOV APP credits.
4. **Admin › Settings › Payment**: switch **Off / Test / Live**. In test a «test payment» line is shown and only test
   accounts pay. Button «Try the connection».
5. **Order in the panel**: how she paid, link to the payment on Stripe, «Refund».
6. Legal pages and cookie table: Stripe goes in the privacy policy.

Work: about one session, tests included.

## 6. Going live

1. Business verified in Stripe, bank account added (a euro one too if you sell in euro).
2. **Statement name**: `HOUSE OF VENUS` (5 to 22 characters). A customer who does not recognise it disputes the payment.
3. BLIK and Przelewy24 turned on in the live account too: the sandbox settings do not move over by themselves.
4. Live key and live webhook created, both secrets in Supabase.
5. Stripe's e-mail notifications on, at least for successful payments and disputes.
6. Switch on **Live**. The first order must be a real purchase, for example a friend who really buys a piece: follow it
   step by step in order, e-mail and Stripe.
7. Payouts are usually daily, once the money is available. The first one can take a few days more.

## 7. When something goes wrong

| Problem | Why | Remedy |
| --- | --- | --- |
| She has paid but the order is «Pending» | the message did not arrive | Workbench › Webhooks › Events: read the error and press «Resend» (up to 15 days) |
| Message with error 400 | wrong secret, often the test one in live | copy `whsec_…` again from the right place |
| Message with error 401 | the function asks for a Supabase login | publish the function with `verify_jwt` off |
| BLIK does not appear | order in euro, or method off | BLIK is złoty only; check Payment methods |
| «Invalid API key» | test and live keys swapped | `sk_test_`/`rk_test_` in test, `rk_live_` in live |
| Dispute | the customer asked her bank for the money | answer in Stripe with tracking, photos and messages. BLIK has no appeal: refund earlier instead |

## 8. Polish alternatives

**Przelewy24, PayU, Tpay** directly: they ask for a registered business too, have their own contract and verification and
cover foreign cards less well. They make sense only if nearly all sales are in Poland and they offer a lower fee. They
would be connected at the same point of the site.

---

Sources: stripe.com/en-pl/pricing and /pricing/local-payment-methods, docs.stripe.com (keys, sandboxes, webhooks,
payments/blik, payments/p24, testing, get-started/account/checklist). Invoices, receipts and the VAT scheme for used
clothes: ask the accountant before opening.
