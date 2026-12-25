# Engineering Review: Modul 01, Toplotni gubici i izbor izmjenjivača

Datum: 22. 12. 2026. Obim: 3D laboratorija (`src/lab`), `src/engine/envelope.ts`, `src/engine/lab1.ts`.

## Korišteni izvori
- Projektni zadatak, tačke 1 i 6, str. 3–4 i 9.
- Predavanje 7, sl. 19, 49 i 51. Predavanje 10, sl. 3–6. Predavanje 1, sl. 31–33.
- Tipologija stambenih zgrada BiH, tipovi D5 i E5, str. 220–229 (slojevi i U-vrijednosti).
- Pretražen je tekst svih 11 predavanja. Prolaz toplote kroz konstrukciju, U-vrijednosti i izmjena zraka nisu obrađeni, pa je taj dio označen kao dopuna opštom teorijom.

## Šta je ispravno
| Provjera | Nezavisan postupak | Rezultat |
|---|---|---|
| Fluks kroz zid | numeričko provođenje u 1D, 18 ćelija | odstupanje < 0,01 % |
| Izmjenjivač, nominalno | integracija duž ploča, 20.000 koraka | odstupanje < 0,2 % |
| Izmjenjivač na −7, 2 i 11 °C | ista integracija | odstupanje < 1 % |
| Obim 10 zgrada | zbir stranica i Shapely | isto |
| Obim JN 4 i 12 | Shapely, pukotine zatvorene do 0,3 m | 265,3 prema 267,1 m |
| Ukupni gubici JN 4 i 12 | ručni zbir | 408 kW, isto |
| Toplotna pumpa | bilans snage i protoka | isto |

Specifično opterećenje iz ovojnice je 61 W/m². Leži između dvije procjene iz računa (47 i 76 W/m²), a dobijeno je bez računa.

## Nađene greške i ispravke
1. **Bilans toplotne pumpe je pokazivao pogrešne postotke.** Udjeli su računati od zbira ulaza i izlaza, pa je kondenzator imao 50 % umjesto 100 %. Osnova je sada snaga predana zgradi.
2. **Dijagram uz prozor je prikazivao zid.** Sada prati izabrani element.
3. **Oznake iz scene su prelazile preko teksta vođenja.** Popravljen je redoslijed slojeva.
4. **Podrum i tlo na presjeku nisu bili zatvoreni.** Dodani su zidovi podruma i tlo na ravni presjeka.
5. **Prva kontrola obima za JN 4 i 12 dala je 286 m.** Greška je bila u kontroli: brojala je pukotine između lamela u OSM-u kao vanjske zidove. Model nije mijenjan.
6. **Osa dijagrama je zaokruživala 2,5 cm na 3 cm.** Oznake sada imaju decimalu kad je potrebna. Greška je bila u zajedničkoj komponenti, pa je ispravljena na svim dijagramima.

## Nepotvrđeno
- Tip i godina gradnje na Breki. Drugi tip (1981–1991) daje oko 47 W/m² umjesto 61.
- Udio prozora (25 %), izmjena zraka (0,5 1/h) i faktor podruma (0,5) su procjene.
- U krova za tip E5 nije nađen u izvoru, pa je uzeta vrijednost tipa D5.
- Model je stacionaran. Ne sadrži jutarnje zagrijavanje ni dobitke od sunca i ljudi. Godišnja energija bez dobitaka je 109 kWh/m², a računi pokazuju 84.
- 3D prikaz nije isproban na stvarnoj grafičkoj kartici.

## Ponovno testiranje
82 od 82 testa prolazi, od toga 19 u nezavisnoj provjeri (`npm run review`). Provjera tipova i build su bez greške. Ručno su prođeni svi pogledi, vođeni režim, zadaci, pauza i hlađenje na 1366 px, te prikaz na 390 px.

## Zaključak
Modul 01 ispunjava pravilo završetka uz navedene pretpostavke. Vrijednost iz ovojnice koristi kao dodatni argument, a ne kao zamjenu za račune.
