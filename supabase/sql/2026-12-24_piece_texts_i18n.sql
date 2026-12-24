-- House of Venus · 24/12/2026 · the texts of the garments in Polish, English and Italian (N39)
-- 1) products.i18n = the texts in the languages other than the main one (see apps/web/src/lib/piece-i18n.ts):
--      { "lang": "en", "check": ["pl","it"], "pl": { "title": "…", "note": "…" }, "it": { … } }
--    `lang` = language of the normal columns, `check` = languages to be read by the staff, `label` = sale label the translations belong to.
-- 2) The notices «a piece for your Venus» and «price down» use the name in the language of the member.
-- 3) The 15 sample pieces get their Polish and Italian texts (only where nobody has written any yet).
-- Safe to run twice.

alter table public.products add column if not exists i18n jsonb not null default '{}'::jsonb;
alter table public.products drop constraint if exists products_i18n_ok;
alter table public.products add constraint products_i18n_ok check (jsonb_typeof(i18n) = 'object' and length(i18n::text) < 40000);
comment on column public.products.i18n is 'Texts in the other languages: {lang, check, label, pl:{title,note,fabric,color,condition,measurements,origin,sale_label,intro,restorations,timeline}, en:{…}, it:{…}}';

/** The name of a piece in a language, else the main one. */
create or replace function public.piece_title(p public.products, l text) returns text
language sql immutable set search_path to '' as $$
  select coalesce(nullif(p.i18n -> l ->> 'title', ''), p.title)
$$;
revoke all on function public.piece_title(public.products, text) from public, anon, authenticated;

create or replace function public.notify_venus_matches(p_product uuid)
 returns integer language plpgsql security definer set search_path to ''
as $function$
declare r record; n int := 0; v_title jsonb; v_slug text; v_mail boolean;
begin
  if not public.has_role(array['admin','shop_manager']::public.app_role[]) then raise exception 'forbidden'; end if;
  select jsonb_build_object('pl', public.piece_title(p, 'pl'), 'en', public.piece_title(p, 'en'), 'it', public.piece_title(p, 'it')), p.slug into v_title, v_slug from public.products p where p.id = p_product and p.status = 'available';
  if v_slug is null then raise exception 'unavailable'; end if;
  v_mail := coalesce((select (value)::text::boolean from public.site_settings where key = 'venus_mail_ready'), false);
  for r in
    select pr.id from public.profiles pr join public.products p on p.id = p_product
     where pr.venus_alerts and not pr.blocked and pr.email is not null and pr.venus_sign = any(p.venus)
       and not exists (select 1 from public.venus_alerts_sent s where s.product_id = p_product and s.user_id = pr.id)
     limit 500
  loop
    insert into public.venus_alerts_sent (product_id, user_id) values (p_product, r.id);
    perform public.notify(r.id, 'venus', jsonb_build_object('pl', 'Nowa rzecz dla twojej Wenus', 'en', 'A new piece for your Venus', 'it', 'Un nuovo capo per la tua Venere'), v_title, '/shop/' || v_slug, 'venus');
    if v_mail then perform public.mail_event('venus_match', p_product::text || ':' || r.id::text); end if;
    n := n + 1;
  end loop;
  return n;
end $function$;

create or replace function public.price_drop_tick()
 returns integer language plpgsql security definer set search_path to 'public', 'pg_temp'
as $function$
declare w record; n int := 0; z text;
begin
  if coalesce((select (value->>'priceDrop')::boolean from public.site_settings where key = 'features'), true) = false then return 0; end if;
  for w in
    select wl.user_id, wl.product_id, wl.seen_price, public.piece_title(p, 'pl') as t_pl, public.piece_title(p, 'en') as t_en, public.piece_title(p, 'it') as t_it, p.slug, public.piece_price(p, 'PLN', 1) as now_price, pr.price_alerts, coalesce(pr.blocked, false) as blocked
    from public.wishlist wl join public.products p on p.id = wl.product_id join public.profiles pr on pr.id = wl.user_id
    where p.status = 'available' and wl.seen_price is distinct from public.piece_price(p, 'PLN', 1)
  loop
    if w.seen_price is not null and w.now_price < w.seen_price and w.price_alerts and not w.blocked then
      z := trim(to_char(w.now_price, 'FM999999990')) || ' zł';
      perform public.notify(w.user_id, 'price_drop',
        jsonb_build_object('pl', 'Taniej: ' || w.t_pl, 'en', 'Price down: ' || w.t_en, 'it', 'È sceso di prezzo: ' || w.t_it),
        jsonb_build_object('pl', 'Rzecz z Twojej listy życzeń kosztuje teraz ' || z || '.', 'en', 'A piece of your wishlist now costs ' || z || '.', 'it', 'Un capo dei tuoi preferiti adesso costa ' || z || '.'),
        '/shop/' || w.slug, 'heart');
      n := n + 1;
    end if;
    update public.wishlist set seen_price = w.now_price where user_id = w.user_id and product_id = w.product_id;
  end loop;
  return n;
end $function$;

-- The 15 sample pieces (their columns are in English). Colour, condition and measures come from the small dictionary of the site.
with t(slug, x) as (
  select key, value from jsonb_each($json${
"1987-silk-corset-gown": {"pl": {"title": "Jedwabna suknia gorsetowa", "origin": "Paryż", "fabric": "Satyna jedwabna, wewnętrzne fiszbiny", "note": "Jedwab na fiszbinach dla Wenus w Skorpionie: na zewnątrz kontrola, pod spodem żar."}, "it": {"title": "Abito da sera a corsetto in seta", "origin": "Parigi", "fabric": "Raso di seta, stecche interne", "note": "Seta steccata per una Venere in Scorpione: fuori il controllo, sotto il fuoco."}},
"1996-leather-trench": {"pl": {"title": "Trencz z lakierowanej skóry", "origin": "Mediolan", "fabric": "Lakierowana skóra jagnięca, podszewka z wiskozy", "note": "Lakierowana skóra trzyma linię tak, jak Wenus w Koziorożcu trzyma swoje granice."}, "it": {"title": "Trench in pelle laccata", "origin": "Milano", "fabric": "Pelle di agnello laccata, fodera in viscosa", "note": "La pelle laccata tiene la linea come una Venere in Capricorno tiene i suoi confini."}},
"1974-faux-fur-coat": {"pl": {"title": "Szampańskie sztuczne futro", "origin": "Londyn", "fabric": "Sztuczne futro modakrylowe, satynowa podszewka", "note": "Szampański włos i rozkołysany dół: czysty teatr Wenus w Lwie."}, "it": {"title": "Pelliccia sintetica champagne", "origin": "Londra", "fabric": "Pelliccia sintetica modacrilica, fodera in raso", "note": "Pelo champagne e orlo che ondeggia: puro teatro da Venere in Leone."}},
"2003-satin-slip": {"pl": {"title": "Satynowa sukienka halka krojona ze skosu", "origin": "Nowy Jork", "fabric": "Satyna z domieszką jedwabiu", "note": "Skrojona ze skosu, porusza się jak woda. Stworzona dla Wenus w Rybach."}, "it": {"title": "Abito sottoveste in raso, taglio in sbieco", "origin": "New York", "fabric": "Raso in misto seta", "note": "Tagliato in sbieco, si muove come l'acqua. Fatto per una Venere in Pesci."}},
"1969-space-age-shift": {"pl": {"title": "Srebrna sukienka space age", "origin": "Paryż", "fabric": "Metaliczny dżersej, winylowe wykończenie", "note": "Wczorajszy pomysł na jutro: Wenus w Wodniku nosi ją bez tłumaczenia."}, "it": {"title": "Abito dritto argento Space Age", "origin": "Parigi", "fabric": "Jersey metallizzato, finiture in vinile", "note": "Il domani immaginato ieri: una Venere in Acquario lo indossa senza spiegazioni."}},
"1985-tuxedo-blazer": {"pl": {"title": "Wełniana marynarka smokingowa", "origin": "Paryż", "fabric": "Wełna barathea, klapy z jedwabnej satyny", "note": "Mocne ramiona i nic po drodze: Wenus w Baranie wchodzi pierwsza."}, "it": {"title": "Giacca smoking in lana", "origin": "Parigi", "fabric": "Lana barathea, revers in raso di seta", "note": "Spalle forti e niente d'intralcio: una Venere in Ariete arriva per prima."}},
"1978-camel-cashmere-coat": {"pl": {"title": "Kaszmirowy płaszcz camel", "origin": "Biella", "fabric": "Dwustronny kaszmir", "note": "Ciężar, który czuć w dłoni. Wenus w Byku wybiera dotykiem."}, "it": {"title": "Cappotto cammello in cashmere", "origin": "Biella", "fabric": "Cashmere double", "note": "Un peso che si sente nella mano. La Venere in Toro sceglie con il tatto."}},
"1992-chantilly-lace-blouse": {"pl": {"title": "Bluzka z koronki Chantilly", "origin": "Calais", "fabric": "Koronka Chantilly, krepa jedwabna", "note": "Czarna koronka odsłania powoli. Wenus w Skorpionie rozumie tę pauzę."}, "it": {"title": "Blusa in pizzo Chantilly", "origin": "Calais", "fabric": "Pizzo Chantilly, crêpe di seta", "note": "Il pizzo nero svela piano. La Venere in Scorpione capisce la pausa."}},
"1965-graphic-silk-scarf": {"pl": {"title": "Jedwabna chusta w graficzny wzór", "origin": "Como", "fabric": "Twill jedwabny, ręcznie rolowane brzegi", "note": "Dwa nastroje w jednym kwadracie. Wenus w Bliźniętach zawiąże ją na cztery sposoby."}, "it": {"title": "Carré in seta a disegno grafico", "origin": "Como", "fabric": "Twill di seta, orli arrotolati a mano", "note": "Due umori in un solo quadrato. La Venere in Gemelli lo annoderà in quattro modi."}},
"1976-suede-safari-jacket": {"pl": {"title": "Zamszowa kurtka safari", "origin": "Florencja", "fabric": "Zamsz kozi, guziki z rogu", "note": "Kieszenie na paszport. Wenus w Strzelcu jest już gdzie indziej."}, "it": {"title": "Sahariana in camoscio", "origin": "Firenze", "fabric": "Camoscio di capra, bottoni in corno", "note": "Tasche per il passaporto. La Venere in Sagittario è già altrove."}},
"1958-taffeta-cocktail-dress": {"pl": {"title": "Koktajlowa sukienka z różowej tafty", "origin": "Rzym", "fabric": "Tafta jedwabna, halka z tiulu", "note": "Proporcje haute couture i jedna idealna kokarda: Wenus w Wadze w pełnej harmonii."}, "it": {"title": "Abito da cocktail in taffetà rosa", "origin": "Roma", "fabric": "Taffetà di seta, sottogonna in tulle", "note": "Proporzioni couture e un fiocco perfetto: Venere in Bilancia, in equilibrio."}},
"1999-linen-shirt-dress": {"pl": {"title": "Lniana sukienka koszulowa, kość słoniowa", "origin": "Antwerpia", "fabric": "Gruby belgijski len", "note": "Zaprasowane szwy, uczciwy len. Wenus w Pannie nie prosi o nic więcej."}, "it": {"title": "Chemisier in lino avorio", "origin": "Anversa", "fabric": "Lino belga pesante", "note": "Cuciture stirate, lino onesto. La Venere in Vergine non chiede altro."}},
"1983-gold-lame-gown": {"pl": {"title": "Złota suknia z lamé", "origin": "Paryż", "fabric": "Lamé, jedwabna podszewka", "note": "W jeden dzień znalazła w Warszawie swoją Wenus w Lwie."}, "it": {"title": "Abito lungo in lamé oro", "origin": "Parigi", "fabric": "Lamé, fodera in seta", "note": "In un solo giorno ha trovato la sua Venere in Leone, a Varsavia."}},
"1990-cashmere-turtleneck": {"pl": {"title": "Kaszmirowy golf", "origin": "Hawick", "fabric": "Dwunitkowy kaszmir", "note": "Trafił do Wenus w Byku, w Warszawie."}, "it": {"title": "Dolcevita in cashmere", "origin": "Hawick", "fabric": "Cashmere a due fili", "note": "Ora sta con una Venere in Toro, a Varsavia."}},
"2001-chiffon-maxi": {"pl": {"title": "Długa liliowa sukienka z szyfonu", "origin": "Londyn", "fabric": "Warstwowy szyfon jedwabny", "note": "Odpłynęła do Wenus w Rybach, do Mediolanu."}, "it": {"title": "Abito lungo in chiffon lilla", "origin": "Londra", "fabric": "Chiffon di seta a strati", "note": "Volato via verso una Venere in Pesci, a Milano."}}
}$json$::jsonb)
)
update public.products p set i18n = jsonb_build_object('lang', 'en', 'check', jsonb_build_array('pl', 'it')) || t.x
from t where p.slug = t.slug and not (p.i18n ? 'pl' or p.i18n ? 'it');

-- ---------------------------------------------------------------------------------------------------------------------------
-- Security (found on 24/12/2026 with the Supabase advisors): two internal functions could be called from outside with the
-- public key. With `notify` anyone who knew a member's id could have put a made-up message, with a link, among her
-- notifications; with `admin_event` a line in the dashboard's list. Only the database and the server may call them now
-- (every function that uses them runs as the owner of the database, so nothing else changes). No made-up message was found.
revoke execute on function public.notify(uuid, text, jsonb, jsonb, text, text) from public, anon, authenticated;
revoke execute on function public.admin_event(text, text, text) from public, anon, authenticated;
grant execute on function public.notify(uuid, text, jsonb, jsonb, text, text) to service_role;
grant execute on function public.admin_event(text, text, text) to service_role;
alter function public.hov_replace_all(text, jsonb) set search_path = '';
alter function public.sign_name(text, text) set search_path = '';

select 'OK: i testi dei capi sono in tre lingue' as risultato, count(*) filter (where i18n ? 'pl' and i18n ? 'it') as capi_pronti, count(*) as capi_in_tutto from public.products;
