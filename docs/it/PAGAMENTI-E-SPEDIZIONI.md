# Pagamenti e spedizioni — il quadro generale

> Inglese: [../PAYMENTS-AND-SHIPPING.md](../PAYMENTS-AND-SHIPPING.md)

Aggiornata il 25 dicembre 2026. Le due guide profonde: **[STRIPE.md](STRIPE.md)** (pagamenti online) e
**[SPEDIZIONI.md](SPEDIZIONI.md)** (Furgonetka, Apaczka, InPost, consegna in giornata a Varsavia).

Le chiavi segrete non vanno mai nel codice, nella repository o in chat: vanno in Supabase › Edge Functions › Secrets.

## Che cosa conviene

| | Scelta | Perché |
| --- | --- | --- |
| Pagamenti | **Stripe** | carte, Apple Pay, Google Pay, BLIK e Przelewy24 con un collegamento solo; nessun canone; prove senza partita IVA |
| Spedizioni | **Furgonetka, integrazione «Własne»** | legge gli ordini dal nostro sito e ci rimanda il numero del pacco; niente chiavi che scadono |
| Più avanti | **Apaczka** | se vorrai creare l'etichetta senza uscire dal nostro pannello |
| Ordine dei lavori | prima Stripe, poi Furgonetka | Furgonetka legge solo gli ordini pagati |

## Prima di tutto

Questi dati oggi mancano nel pannello e bloccano la vendita vera:

1. **Conto e BLIK**: Admin › Impostazioni › Pagamenti è vuoto. Oggi una cliente che ordina non sa dove pagare.
2. **NIP, REGON, telefono**: Admin › Impostazioni. Servono per Stripe vero, per Apaczka e per le pagine legali.
3. **Peso e taglia del pacco** dei capi: non esistono ancora, li aggiungo con le spedizioni.

## Che cosa si può fare senza attività registrata

| | Si può | Serve l'attività |
| --- | --- | --- |
| Stripe | account, sandbox, tutte le prove | incassare davvero |
| Furgonetka | account da privato, collegamento, spedire | fattura all'azienda |
| Apaczka | leggere i prezzi | aprire l'account (NIP) |
| InPost ShipX | niente | tutto |

## Che cosa funziona già

| Passo | Dove sta |
| --- | --- |
| Ordine fatto → «In attesa», capi prenotati | `place_order` (negozio), `order_reading_v2` (letture), `app_order` (HOV APP) |
| Pagamento con bonifico o BLIK al telefono | dati in Admin › Impostazioni › Pagamenti |
| Pagato, spedito, consegnato, annullato, rimborsato, numero del pacco | Admin › Ordini › ordine |
| Una e-mail e una notifica per ogni stato | `hov-mail` e `notify_order`; «Invia di nuovo» nella pagina dell'ordine |
| Linea del tempo e link per seguire il pacco | Account › Ordini e HOV APP |
| Indirizzi e punti di ritiro salvati | Account › Indirizzi, proposti alla cassa |
| Resi passo per passo | Account › Ordini e Admin › Legale › Recessi |
| Pagare con i punti Venere (tavolo dal vivo, letture, «Il mio libro») | Admin › Impostazioni › Pagamenti: un prezzo in punti per ogni cosa, oppure «solo soldi»; si paga anche più tardi da Account › Letture |
| Prove con soldi finti | account di prova: non toccheranno mai Stripe né il corriere |

## La vita di un ordine

```
fatto ──► in attesa ──(Stripe o tu)──► pagato ──(etichetta)──► spedito ──(corriere)──► consegnato
              │                           │
              └─(tempo, cliente, tu)─► annullato      └─(rimborso)─► rimborsato
```

A ogni freccia cambia solo `orders.status`. E-mail, notifiche, account, app ed elenco del pannello seguono da soli:
per questo collegare un servizio vuol dire solo far cambiare lo stato al momento giusto.

Resta sempre possibile fare tutto a mano: se un servizio non risponde, segni tu «Pagato» o scrivi il numero del pacco.

## Lista per aprire

1. Dati dell'attività, regolamento, privacy e resi pubblicati e collegati alla cassa.
2. Stripe: [lista della sezione 6](STRIPE.md#6-andare-in-vero).
3. Spedizioni: [lista della sezione 8](SPEDIZIONI.md#8-lista-per-aprire).
4. Prezzi: base in złoty, euro dal cambio NBP, soglia della spedizione gratuita controllata.
5. E-mail dal dominio verificato: Admin › E-mail › Registro.
6. Capi di prova tolti, avviso «negozio in prova» spento, poi Google Merchant Center ([VENDERE.md](VENDERE.md)).
7. Un ordine vero dall'inizio alla fine, da un telefono.
