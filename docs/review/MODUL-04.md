# Engineering Review: Modul 04, Karakteristika i regulacija pumpe

Datum: 22. 12. 2026. Obim: laboratorija `src/lab/Lab04.tsx`, model `src/engine/lab4.ts`.

## Korišteni izvori
- Projektni zadatak, tačke 3, 4 i 9.
- Predavanje 2, sl. 9–13. Predavanje 4, sl. 4–9. Predavanje 5, sl. 2–5. Predavanje 6, sl. 4, 5 i 9.

## Šta je ispravno
- Radna tačka je potvrđena gustim pretraživanjem za pet slučajeva, do 0,05 m³/h.
- Zakoni sličnosti: napor pri n·V je tačno n² puta veći.
- Šest radnih tačaka s Predavanja 6 je ranije reproducirano.
- Regulacija ni na jednom protoku ne daje manje nego što mreža traži.

## Nađene greške i ispravke
1. **Dodavanje pumpe je mijenjalo veličinu postojećih pumpi.** Pri tri pumpe model je na 40 % protoka uključivao dvije, a dovoljna je jedna. Pogrešni su bili i efikasnost i snaga. Veličina pumpe sada ostaje ona iz projekta, a dodan je i test.
2. **Prelaz iz stanja bez protoka davao je dijeljenje s nulom u tekstu.** Dodan je poseban zaključak.

## Nepotvrđeno
- Pumpa je fiktivna. Efikasnost 78 % i motor 93 % su procjene.
- Oblik kola i put vode su shematski.
- Pri malom opterećenju je stvarna efikasnost motora niža od pretpostavljene.

## Ponovno testiranje
Svih 126 testova prolazi. Vođenje, zadaci, uzročno-posljedični lanac i prelaz u lekciju prođeni su u pregledniku, a prikaz je pregledan na 1366 i 390 px. 3D nije isproban na stvarnoj grafičkoj kartici.

## Zaključak
Modul ispunjava pravilo završetka za fiktivnu pumpu. Za stvarnu treba upisati četiri tačke i efikasnost iz kataloga.
