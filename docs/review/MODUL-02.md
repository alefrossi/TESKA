# Engineering Review: Modul 02, Cjevovod i izolacija

Datum: 22. 12. 2026. Obim: laboratorija `src/lab/Lab02.tsx`, model `src/engine/lab2.ts`.

## Korišteni izvori
- Projektni zadatak, Tabela 1, Tabela 2, str. 6–8.
- Predavanje 2, sl. 3, 4 i 6. Predavanje 7, sl. 43–45. Predavanje 11, sl. 2.

## Šta je ispravno
- Trenje se slaže s Colebrook–Whiteovim izrazom do 2 % za sve DN-ove i četiri snage.
- Neprekidna kriva prolazi tačno kroz standardne DN-ove.
- Raspored brzine po zakonu 1/7 ima istu srednju brzinu kao proračun.
- Koeficijenti Tabele 1 odgovaraju paru cijevi: 1,8–2,3 puta su veći od koeficijenta jedne cijevi u tlu.

## Nađene greške i ispravke
1. **Odstupanje je bilo prikazano kao ispunjeno.** Izvještaj je prihvatao dionice ispod 80 Pa/m kad bi manji DN prešao 200 Pa/m. Sada ih navodi kao odstupanje koje treba obrazložiti.
2. **Oznake k/d i Re nisu bile čitljive.** Sada su ispisane kao 1,8·10⁻⁴.
3. **Opseg dijagrama je bio preširok za male cijevi.** Sada prati izabrani prečnik.

## Nepotvrđeno
- Raspored brzine po presjeku nije s predavanja i tako je označen.
- Temperatura zemlje je ovdje zadana, a sezonska se računa u tački 10.

## Ponovno testiranje
Svih 126 testova prolazi. Vođenje, zadaci, uzročno-posljedični lanac i prelaz u lekciju prođeni su u pregledniku, a prikaz je pregledan na 1366 i 390 px. 3D nije isproban na stvarnoj grafičkoj kartici.

## Zaključak
Modul ispunjava pravilo završetka. Devet od 29 dionica s korigovanim snagama ostaje ispod 80 Pa/m i to treba riješiti s profesorom.
