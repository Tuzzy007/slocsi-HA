# Locsi öntözés – Home Assistant integráció

A Locsi (ESP32) öntözővezérlő helyi, felhő nélküli vezérlése. A vezérlő a hálózaton automatikusan megjelenik (mDNS).

[![Telepítés HACS-ból](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=FELHASZNALO&repository=locsi-homeassistant&category=integration)

## Kell hozzá
- Locsi vezérlő **3.6.0** vagy újabb firmware-rel
- Home Assistant **2025.8** vagy újabb, [HACS](https://hacs.xyz)-szel
- A HA és a vezérlő ugyanazon a helyi hálózaton

## Telepítés
1. Kattints a fenti gombra, majd **Letöltés**.
2. Indítsd újra a Home Assistantot.
3. **Beállítások → Eszközök és szolgáltatások** → a felfedezett „Locsi” kártyán add meg az eszköz PIN-jét
   (Locsi app → Beállítások → Eszközök és zónák → WiFi gomb).

Ha nem jelenik meg magától: *Integráció hozzáadása → Locsi öntözés*, majd IP-cím, port (80), PIN.

## Entitások
Zónakapcsolók, Összes leállítása, Indítási időtartam, hőmérséklet, páratartalom, eső.
Egy zóna indítása a többit leállítja.

## Biztonság
A helyi kapcsolat sima HTTP, a PIN titkosítatlanul megy a hálózaton. Csak megbízható hálózaton használd,
és a vezérlő 80-as portját ne tedd ki az internetre.

## Kártya és naptár
Műszerfal → Kártya hozzáadása → **Locsi öntözés**. A szerkesztőben állítható a téma, a sorrend, a zónák neve és ikonja. A naptár helyben az ütemezéseket mutatja.
Kihagyások, előzmények és okos öntözés: az integráció *Beállítás* gombjánál add meg a Locsi appban generált API tokent.
