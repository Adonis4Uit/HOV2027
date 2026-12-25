# Shipping from Warsaw — which service, how to connect it

> Italian: [it/SPEDIZIONI.md](it/SPEDIZIONI.md) · Overview: [PAYMENTS-AND-SHIPPING.md](PAYMENTS-AND-SHIPPING.md) ·
> Payments: [STRIPE.md](STRIPE.md)

Prices and steps checked on the services' own sites on 25 December 2026. **No carrier is connected to the site yet**:
today the parcel number is typed by hand.

## The short answer

**Furgonetka, connected the simple way.**

The ten days spent on spirit-candle came from the complete way (REST with OAuth): keys that expire and change at every
renewal, orders confirmed later. Furgonetka also has an integration called **«Własne»** («own»), which works the other way
round: **Furgonetka comes and reads the orders from our site**. We prepare two addresses protected by one secret word,
and that is all.

| | Własne (recommended) | REST + OAuth (as on spirit-candle) |
| --- | --- | --- |
| Who calls whom | Furgonetka reads from us | we call Furgonetka |
| Keys | one secret word, does not expire | Client ID, Client Secret, changing tokens |
| Where the label is made | Furgonetka's panel, data already filled in | inside our panel |
| Parcel number | comes back into the order by itself | comes back into the order by itself |
| «Shipped» e-mail to the customer | leaves by itself | leaves by itself |
| Work | 1–2 sessions | several sessions, more maintenance |

**Second step, if one day the label must be made without leaving our panel:** Apaczka (section 4). It has a fixed key and
answers at once.

## 1. The comparison

InPost parcel from locker to locker, size A (8 × 38 × 64 cm: a dress or a shirt).

| Service | Gross price | Connection | For us |
| --- | --- | --- | --- |
| **Furgonetka** | 15.83 zł | simple (Własne) or complete (REST) | **first choice** |
| **Apaczka** | about 15.20 zł, to be confirmed in the panel | fixed key, label at once | **second choice** |
| Sendit | 16.26 zł | access asked by e-mail | no |
| InPost, Szybkie Nadania app | 16.49 zł | none, done by hand | a reserve for the first parcels |
| tania-paczka.pl | 17.00 zł | plugins for other shops | no |
| InPost with a contract (ShipX) | 20.22 zł | fixed token | no: dearer than the brokers |

Apaczka's price is a calculation: 10.96 zł net list price plus fuel and VAT. Without a contract the brokers cost less than
InPost itself, because they buy in bulk.

### Other Furgonetka prices

| Service | Gross |
| --- | --- |
| InPost locker → locker, size B (19 × 38 × 64 cm: light coat, bag) | 16.94 zł |
| InPost locker → locker, size C (41 × 38 × 64 cm: heavy coat, boots) | 19.44 zł |
| InPost courier → home, up to 5 kg | 19.31 zł |
| InPost locker → home, size A | 17.70 zł |
| DHL point → locker, up to 3 kg | 19.43 zł |
| DHL courier → home, up to 3 kg | 25.55 zł |
| InPost collection at our door | 1.83 zł for 1 to 4 parcels, free from 5 |
| Without printing the label (InPost) | +1.88 zł |
| InPost insurance up to 5,000 zł | 1.85 zł |

Free account, prepaid, one invoice a month. Lower price list from 40 parcels a month.

**Our prices for the customer** (Admin › Settings › Shipping) are 25 zł in Poland, 60 zł in Europe, free over 1,500 zł. In
Poland 25 zł also covers bag and tape. **For Europe 60 zł may not be enough**: in Furgonetka's sample quote the couriers
started at 59.40 zł. Get a quote for Italy and Germany before opening.

### Same-day delivery in Warsaw

- **Furgonetka «przesyłka ekspresowa»**: within 120 minutes, weekends too, up to 25 kg, distances of about 8 km. No label:
  a number is written on the parcel.
- **Apaczka** has «Wawa Kurier», a courier for Warsaw only.

For us: a «Warsaw, same day» choice at the checkout, turned on and off in the panel. You book the courier from the
service's own panel, without more code. Personal pick-up exists already.

---

## 2. Furgonetka, the simple way («Własne»)

### 2.1 The account

1. `furgonetka.pl` › Załóż konto. Google sign-in works too.
2. If the company is the same as spirit-candle, use the same account and add a second integration. For another business
   use a separate account: the invoice goes to the NIP of the account.
3. Sender: name, address in Warsaw, phone, e-mail. They are printed on the label.
4. Top up the (prepaid) balance only when you are ready to ship for real.

It works without a registered business too, as a private person.

### 2.2 What gets built

A function `hov-ship` with two addresses:

| Who calls | Address | What it does |
| --- | --- | --- |
| Furgonetka, every few minutes | `GET …/orders?datetime=…&limit=100` | receives the **paid** orders changed after that date: address, pick-up point, pieces, weight, photo |
| Furgonetka, after the label | `POST …/orders/{number}/tracking_number` | gives us parcel number and carrier |

With the second message the order becomes «Shipped» and the e-mail with the tracking link leaves.

Technical notes: the secret word arrives in the `Authorization` header as it is; answer 401 when it is wrong and 404 for an
unknown order; the list is sorted from the oldest to the newest change; `service` and `courierService` are one of `dpd,
ups, gls, fedex, inpost, inpostkurier, orlen, poczta, dhl, dhlinternational`. Pattern:
`furgonetka.pl/api/universal-integration-example`.

### 2.3 The connection, step by step

1. You receive the address of the function. You create the secret word: a password manager, 40 characters, letters and
   digits only.
2. Supabase › **Edge Functions › Secrets** › new secret `FURGONETKA_TOKEN` › paste the word.
3. Furgonetka: account name at the top right › **Ustawienia** › **Integracje** › **Skonfiguruj integrację** › **Własne**
   (direct: `furgonetka.pl/konto/integracje/dodaj/universal`).
4. Fill in:
   - *Nazwa wyświetlana*: `House of Venus`
   - *Adres URL*: the address you received, without a final slash
   - *Token*: the same secret word
5. Turn on **«Włącz synchronizację zamówień»** (read the orders) and **«Wysyłaj informacje o przesyłce»** (send the parcel
   number back).
6. Save. After a few minutes the orders appear in **Sprzedaż**.

### 2.4 A normal day

1. A paid order arrives. You find it in Furgonetka › Sprzedaż, already filled in.
2. Choose the size, confirm, print the label (A4 or A6).
3. The number arrives in our order by itself, the customer gets the e-mail.
4. Take the parcel to the locker, or book the collection.

### 2.5 The pick-up point at the checkout

Customers can already save a Paczkomat, an ORLEN Paczka, a DPD Pickup or a DHL POP in Account › Addresses, and the checkout
writes it on the order. The **map** is missing: Furgonetka gives it for free (`furgonetka.pl/api/mapa`).

1. Page of the map › **«Zarządzaj klientami mapy»** › new client, domain `houseofvenus.pl`.
2. Copy the key: **it is shown once**. It works on our domain only, so it is not secret like the others: it will go in
   Admin › Settings › Shipping.
3. It is shown at the checkout behind the consent, like every external service.

### 2.6 Tests

1. **Dry run:** reading the orders costs nothing. Connect, place an order with a test account and see whether it arrives in
   Sprzedaż with the right data. Do not buy the label.
2. **Fake money:** Furgonetka has a separate test panel, `sandbox.furgonetka.pl`, with its own account. We could not check
   that «Własne» exists there too. If it does not, go on to point 3.
3. **Real test:** a size A parcel to yourself, 15.83 zł. Check label, number in the order, e-mail.

### 2.7 When something goes wrong

| Problem | Remedy |
| --- | --- |
| No order in Sprzedaż | is the order «Paid»? Is the first switch on? |
| Error 401 | the secret word is not the same in the two places: mind copied spaces |
| The parcel number does not come back | second switch off; meanwhile type it in the order by hand |
| Pick-up point not recognised | the code has no spaces (`WAW01A`); a closed locker must be changed with the customer |
| Courier dearer than expected | size or weight different from the declared ones: a charge comes later |

## 3. Furgonetka, the complete way (REST + OAuth)

Only to have everything inside our panel **and** stay with Furgonetka.

- Application: `furgonetka.pl/api/aplikacje-oauth` › dodaj › name and Redirect URI › **Client ID** and **Client Secret**.
- Live: `https://api.furgonetka.pl` · test: `https://api.sandbox.furgonetka.pl`, with its own account and application.
- The token lasts 30 days. The one that renews it can be used once and a new one comes each time: lose one and the
  authorisation has to be given again by hand. The authorisation lasts three months at most.
- The parcel is created, validated, then ordered with a command whose result has to be asked for.
- Limit: 5,000 calls an hour.

Those two points (renewal and deferred order) are what took so long.

## 4. Apaczka: the label inside our panel

**When it is worth it:** to press «Create label» in the order and print at once, without opening another site.

**What it needs:** NIP (one account for each NIP). Free account, no contract, prepaid or invoiced. Seventeen carriers,
among them InPost, DPD, ORLEN Paczka, Pocztex, DHL, GLS, UPS, FedEx, Packeta and Wawa Kurier.

### 4.1 The keys

1. `apaczka.pl` › registration with e-mail and NIP.
2. Panel › **Ustawienia › API** › create a Web API application › **App ID** and **App Secret**.
3. For the tests, the same on `panel-sandbox.apaczka.pl`: account and keys are others.
4. Supabase › Edge Functions › Secrets: `APACZKA_TEST_ID`, `APACZKA_TEST_SECRET`, then `APACZKA_LIVE_ID`,
   `APACZKA_LIVE_SECRET`.

The App Secret signs every request: whoever has it can create parcels in your name.

### 4.2 How it would work

1. Paid order › «Create label» › carrier and size, with the current price.
2. Immediate answer: parcel number, tracking link, PDF.
3. Apaczka tells us every change of state: «on the way», «in the locker», «delivered» appear by themselves in account and
   app.

### 4.3 To know before writing the code

- Addresses: `https://www.apaczka.pl/api/v2/` and `https://panel-sandbox.apaczka.pl/api/v2/`. POST form with `app_id`,
  `request` (JSON string), `expires` (15 minutes at most) and `signature` = lowercase hex HMAC-SHA256 of
  `app_id:route:request:expires` with the App Secret; the route ends with a slash; sign the exact string that is sent.
- The HTTP answer is 200 even for errors: the `status` field counts.
- `order_send` is never repeated blindly after a timeout: it can create a double. Look at the list first.
- Sizes are `dimension1/2/3`. A wrong name gives no error: default sizes are used and the price changes.
- Prices in grosze. The list of carriers is read every day (`service_structure`), never fixed in the code.
- State messages (`push_tracking_url`, sent with each order) are signed: check the signature.
- The sandbox has no tracking and fewer carriers: those can be tried with a real parcel only.

Work: 2–3 sessions.

## 5. InPost directly (ShipX)

Fixed token from **Manager Paczek › Moje konto › API › API ShipX › Generuj**, business account with complete data. Test:
`sandbox-api-shipx-pl.easypack24.net`. It costs more today (A 20.22 zł). It makes sense only with a contract and many
parcels a month.

## 6. Europe

For the first orders: Furgonetka or Apaczka, courier or InPost International (France, Belgium, the Netherlands,
Luxembourg, Italy, Spain, Portugal, 3–5 working days). Sendcloud and Packeta are worth a look if Europe goes over some
tens of parcels a month. Outside the Union customs documents are needed: better not to offer it for now.

## 7. What has to be built in the site

After the owner's yes.

1. **Database** (asked in the chat): in `orders` carrier, tracking link, shipping date. In the pieces **weight and parcel
   size**, which do not exist today, with a ready value for each category.
2. **Function `hov-ship`** with the two addresses of section 2.2, published with `verify_jwt` off.
3. **Checkout**: «To a pick-up point» and «To my door» with separate prices, map, «Warsaw same day» if wanted.
4. **Admin › Settings › Shipping**: switch Off / Test / Live, prices for each way, sizes for each category, key of the map,
   «Try the connection», last visit of Furgonetka.
5. **Order**: carrier, link, state. Returns use the same labels.
6. Privacy: the carrier receives name, address, phone and e-mail. It has to be written.

## 8. List before opening

- [ ] Account with the right sender data and a topped-up balance.
- [ ] Same secret word in both places, both switches on.
- [ ] Weight and size checked for each category.
- [ ] One real parcel to yourself, from order to delivery.
- [ ] One test return.
- [ ] Shipping prices reviewed, Europe above all.
- [ ] Bags, tape, printer or the «no printing» option.

---

Sources: furgonetka.pl (cennik/inpost, cennik, api/universal-integration-example, api/rest, api/oauth, api/mapa,
przesylka-ekspresowa, pomoc 275), api-docs.apaczka.pl, apaczka.pl, inpost.pl. Price lists change often: the right price is
the one in the panel at the moment the label is bought.
