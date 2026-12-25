# Engineering Review: Modul 03, Pad pritiska i izbor pumpe

Datum: 22. 12. 2026. Obim: laboratorija `src/lab/Lab03.tsx`, model `src/engine/lab3.ts`.

## Korišteni izvori
- Projektni zadatak, tačka 3 i str. 4.
- Predavanje 2, sl. 7 i 9–13. Predavanje 11, sl. 3.

## Šta je ispravno
- Cijela tabela s Predavanja 11, sl. 3 je ponovo izračunata preko Σξ: 386,0 kPa, svaki red do 0,15 kPa.
- Zadnji red te tabele (114,8 kPa) sadrži i 100 kPa podstanice. To potvrđuje sastav napora u aplikaciji.
- Svih 16 podstanica ima najmanje 100 kPa na 25, 50 i 100 % protoka, a kritična tačno 100.
- Pad raste s protokom na stepen između 1,75 i 2.

## Nađene greške i ispravke
1. **Redoslijed dionica na dijagramu nije pratio put vode.** Bile su poredane po veličini, sada idu od centrale do potrošača.
2. **Oznake fitinga su se preklapale.** Razmaknute su po visini.

## Nepotvrđeno
- Koeficijent koljena (0,3) nije na slajdu, uzeta je uobičajena vrijednost.
- Broj fitinga po dionici nije izbrojan na trasi. Na kratkim dionicama procjena od 15–20 % može biti premala.

## Ponovno testiranje
Svih 126 testova prolazi. Vođenje, zadaci, uzročno-posljedični lanac i prelaz u lekciju prođeni su u pregledniku, a prikaz je pregledan na 1366 i 390 px. 3D nije isproban na stvarnoj grafičkoj kartici.

## Zaključak
Modul ispunjava pravilo završetka. Za tačniji projekat treba izbrojati fitinge na kritičnom putu.
