# Engineering Review: Modul 05, Piezometarski dijagram

Datum: 22. 12. 2026. Obim: laboratorija `src/lab/Lab05.tsx`, model `src/engine/lab5.ts`.

## Korišteni izvori
- Projektni zadatak, tačka 5, sl. 3 i Tabela 2.
- Predavanje 1, sl. 39–41. Predavanje 2, sl. 13. Predavanje 11, sl. 3.

## Šta je ispravno
- Visine sve tri linije na kraju trase su ručno izračunate za 100 i 25 % protoka i jednake su modelu.
- Najmanji statički pritisak daje najvišem krovu tačno projektnu rezervu od 100 kPa.
- Statički pritisak pomjera linije paralelno. Visina terena ne ulazi u napor pumpe.
- Kod kritičnog potrošača ostaje 100 kPa na oba protoka.

## Nađene greške i ispravke
1. **Udio pada pri 25 % protoka bio je upisan kao stalan broj.** Sada se računa iz modela.
2. **Kadar potrošača nije pratio visinu stuba vode.** Sada se prilagođava statičkom pritisku.

## Nepotvrđeno
- Elevacije su iz EU-DEM-a. Zadatak traži Google Earth, pa provjeri centralu, najvišu tačku i kritičnog potrošača.
- Visina zgrada je broj etaža × 2,8 m + 1 m.
- Pad je jednako podijeljen na razvod i povrat.

## Ponovno testiranje
Svih 126 testova prolazi. Vođenje, zadaci, uzročno-posljedični lanac i prelaz u lekciju prođeni su u pregledniku, a prikaz je pregledan na 1366 i 390 px. 3D nije isproban na stvarnoj grafičkoj kartici.

## Zaključak
Modul ispunjava pravilo završetka uz provjeru elevacija.
