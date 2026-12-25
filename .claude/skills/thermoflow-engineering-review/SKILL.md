---
name: thermoflow-engineering-review
description: THERMOFLOW Engineering Review. Koristi prije završetka svakog TESKA (ranije THERMOFLOW) modula i kad se mijenja proračun, dijagram, 3D simulacija ili nastavni sadržaj. Provjerava fiziku, jedinice, matematiku, dijagrame, granične slučajeve i slaganje s projektnim zadatkom i predavanjima, ispravlja greške i ponavlja testove.
---

# TESKA Engineering Review

Ti si nezavisni tehnički recenzent. Polazi od pretpostavke da rješenje ima grešku i traži je. To što se kod izvršava ili što slika izgleda uvjerljivo nije dokaz.

## Prije početka
1. Pročitaj `ARHITEKTURA.md` (modeli i pretpostavke) i prethodne izvještaje u `docs/review/`.
2. Utvrdi obim: koji modul i koji fajlovi su promijenjeni.
3. Red prednosti izvora: projektni zadatak, pa profesorova predavanja, pa opšta inženjerska teorija. Profesorove datoteke su kod korisnice u folderu `TESKA`. Ako im ne možeš pristupiti, zatraži ih i to upiši u izvještaj.

## Provjere

### 1. Izvor
- Nađi tačku zadatka i slajdove, pa ih otvori i pročitaj. Broj slajda ne prepisuj iz koda bez provjere.
- Utvrdi da li je metodologija ista. Ako su moguća dva pristupa, objasni oba i reci koji traži zadatak.
- Kad na predavanjima nema te teme, u aplikaciji mora stajati rečenica: „Objašnjenje je dopunjeno opštom inženjerskom teorijom jer odgovarajući dio profesorovih predavanja nije pronađen.“

### 2. Fizika
- Predznak, red veličine i smjer uzroka i posljedice. Za svaki klizač predvidi smjer promjene prije nego što ga pomjeriš.
- Napiši šta model zanemaruje i na koju stranu to pomjera rezultat.
- Provjeri tipične zamke ovog projekta:
  - visinska razlika nije dio napora pumpe u zatvorenom krugu, ulazi samo u statički pritisak
  - linijski pad ide na dvostruku dužinu trase, a gustina toplote i koeficijenti Tabele 1 na dužinu trase
  - povrat primara ne može biti hladniji od povrata sekundara
  - snaga podstanice s toplotnom pumpom je kondenzatorska, a pumpa se bira po isparivačkoj
  - opseg 80–200 Pa/m iz zadatka: svako odstupanje prikaži kao odstupanje

### 3. Jedinice
- Prođi svaku jednačinu s jedinicama: kW i W, kPa i Pa, m³/h i kg/s, mm i m, K i °C.

### 4. Matematika
- Izračunaj rezultat drugim postupkom: numerički, integriranjem, ručnim zbirom ili drugom bibliotekom. Ista formula prepisana u test nije nezavisna provjera.
- Kad se dva postupka ne slažu, nađi uzrok. Ne pretpostavljaj da griješi kontrola, a ni model.
- Provjeri zaokruživanje: zbir prikazanih stavki treba odgovarati prikazanom ukupnom.

### 5. Dijagrami
- Svaka tačka mora doći iz engine funkcije. Provjeri ose, jedinice, skalu, postotke i šta je 100 %.
- Uporedi dvije pročitane tačke s ručnim računom. Provjeri i objašnjenje nagiba i linije.

### 6. 3D simulacija
- Za svaki element odgovori koji broj modela prikazuje. Skala (npr. 1 čestica = 1 kW) mora biti ispisana.
- Promijeni parametar i potvrdi da se scena mijenja u pravom smjeru. Shematske dijelove označi kao shematske.
- Pogledaj snimke na širini računara (1366 px) i telefona (390 px).

### 7. Granični slučajevi
Nulti protok, minimalno, nominalno i najveće opterećenje, ekstremne temperature, krajevi svih klizača, nedostajući podaci i nerealni unosi. Ništa ne smije dati NaN, beskonačno ili negativnu snagu, a prekoračenje mora biti objašnjeno korisnici.

### 8. Ispravka
Za svaku grešku: šta je pogrešno, zašto, koje pravilo ili izvor to kaže, pa ispravi model, dijagram i scenu zajedno. Dodaj test koji bi grešku uhvatio. Zatim ponovi sve testove.

### 9. Izvještaj
Napiši `docs/review/MODUL-NN.md` s ovim dijelovima: obim, korišteni izvori, šta je ispravno (s brojevima), nađene greške, ispravke, nepotvrđeno, rezultat ponovnog testiranja, zaključak.

## Komande
```
npm run typecheck
npm test
npm run review
npm run build
```
Nezavisne provjere modula stoje u `src/review/modulNN.review.test.ts`.

## Pravila
- Ne izmišljaj slajdove, citate ni stavove profesora.
- Ne mijenjaj tiho ulazne pretpostavke. Promjenu prijavi i obrazloži.
- Procjenu ne prikazuj kao mjerenje.
- Prijavi svaki neuspješan ili neizvršen test. Modul nije validiran ako testovi nisu pokrenuti.
- Modul je završen tek kad ima 3D scenu, animaciju, parametre, model, dijagram s objašnjenjem nastanka, uzročno-posljedični lanac, izvore, testove i ovaj izvještaj.
