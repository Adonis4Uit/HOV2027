# HOV APP: areas, deep readings, promotions (owner guide)

Everything here is set in **Admin › HOV APP** (also inside the app: shield icon › Admin). Three languages.

## Areas & levels (tab «Areas & levels»)
Each section of the app (Scanner, Self scan, Venus, Oracle, Birth chart, Card diary, Rituals, Card studio, Fitting
room, Course, Boards, Weekly audio, Venus twins, Solar return) has one level:

| Level | What the member sees |
| --- | --- |
| Open to everyone | the page, also without an account |
| With a free account | the page after signing in (or joining) |
| Venus Point (once for good) | a card with the price over a blurred preview; one tap opens it for ever |
| Premium only | the card with «Discover Premium» |
| Premium or Venus Point | open with Premium, otherwise for good with Venus Point |
| Coming soon | the card «coming soon», nothing opens |
| Hidden | gone from the menus and from «More»; the address shows «not available» |

«Card texts» changes the title and text of the card in pl / en / it (empty = the default text), switches the blurred
preview off and adds a picture on top. «Everything open (default)» puts every area back. The payment is checked on the
server (`app_gate` / `app_unlock` with the kind `area.<key>`): nobody opens a paid area by changing the page.
On the tiles of «More» a small label shows the level (Premium, Venus Point, Soon).

To see the app as a member, use the **Tests** tab (test profiles): as administrator you always see everything open.

### Links to the site
In the same tab: **All / Shop only / None**. «Shop only» keeps the links to the shop and the drops, «None» removes every
link from the app to the site (passports, readings of the site, calculator, Venus pages, the site tiles of «More»).
Shop links still disappear when the shop is off. The site banner keeps its own switches (Design › «Link to the site»).

## Deep readings (tab «Access» › group «Deep readings»)
Under the Matrix (once it is open), the compatibility (after the couple styling), the tarot spread, the solar return and
the colour scan the member finds «Go deeper»: a long personal reading (900–1400 words) written by the AI from the data
of that reading. Price and rule per kind in Access (default: Venus Point at every use — Matrix 15, Compatibility 12,
Tarot 8, Solar return 12, Scan 10). Testers and administrators read for free. If the AI cannot write it, the Venus Point
are given back. Readings are saved in the profile («My deep readings»), can be saved as PDF and deleted. At most 6 a
day per member. Models: the «write» chain of AI settings.

## Promotions (tab «Promotions»)
* **Premium days at the start**: given once to every new member.
* **Birthday gift**: Venus Point once a year, in the 7 days from the birthday (on the first visit).
* **Invite a friend**: each member has a 10-character code and a share button in the profile; the friend enters it (or
  arrives with the link) in her first 14 days. Venus Point to both; a maximum of rewarded invites per member.
* 0 = off. The welcome Venus Point stay in Prices & payments.

## Explore and «More» (from 20/12/2026)
**Today** has an «Explore» block with the app's four rooms (Oracle, Style, Sky, House) and the highlighted features;
**More** has a search, the highlighted features and every room. The block is moved or switched off in Admin › HOV APP ›
Today page (block «Explore»). New design «Venere 2026» (Silk palette, couture cards) and a new gold-on-plum icon: the
old icon stays in the `legacy` folder, and the icon can always be changed in Admin › HOV APP › Design.
