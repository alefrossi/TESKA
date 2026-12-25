# TESKA: arhitektura i proračunski modeli

## Slojevi
| Sloj | Folder | Pravilo |
|---|---|---|
| Proračun | `src/engine` | Čisti TypeScript, bez Reacta. Pokriven testovima. |
| Podaci i nastavni sadržaj | `src/data` | `breka.json` prostorna baza, `modules.ts` 12 tačaka i izvori, `components.ts` dijelovi podstanice. |
| Stanje | `src/store.ts` | Jedan projekat (Zustand). Mreža se rješava jednom i koristi je cijela aplikacija. |
| 3D | `src/scene` | `City` naselje, `Section` presjek ulaza, `Viewport` kamera i svjetla, `flow` animacija toka. |
| 3D laboratorije | `src/lab` | `Stage` kamera, sat i čestice, `Plot` interaktivni dijagrami, `state` animacija i izbor. `def.ts` opis modula, `Shell` okvir koji taj opis prikazuje, `registry.ts` popis. Novi modul je jedan `LabNN.tsx` i jedan `engine/labN.ts`. |
| Recenzija | `src/review`, `docs/review` | Nezavisne provjere i izvještaj po modulu. Postupak je u `.claude/skills/thermoflow-engineering-review`. |
| Interfejs | `src/ui`, `src/academy` | Paneli, stranice, lekcije. |

Dizajn tokeni (`tailwind.config.js`, `index.css`) prate vizuelni jezik ENERGYLAB-a. Naziv, logo i sadržaj su novi.

## Tok podataka
Modul 01 → snage podstanica i režim primara → mreža (DN, padovi, kritični potrošač) → piezometar, 3D model i izvještaj.

## Modeli
- **Trenje:** Haalandov izraz. Reproducira tabelu i alat s Predavanja 11 unutar 0,1 %. Implicitni izraz s Predavanja 2 daje 2–3 % veće λ i u testu služi kao kontrola.
- **DN:** najmanji prečnik s R ≤ 200 Pa/m i v ≤ 3 m/s. Ispod 100 Pa/m se prihvata samo ako manji DN prelazi 200 Pa/m.
- **Pad pritiska:** `Δp = 2L·R/(1 − x_lok)`, x = 0,20 na početku.
- **Pumpa:** `Δp do kritičnog + 100 kPa podstanica + 100 kPa rezerva`. Visinska razlika ne ulazi.
- **Statički pritisak:** `p_min + ρg(z_max − z_TC)`, zaokruženo naviše na 50 kPa. z_max je krov ako su izmjenjivači u krovnim kotlovnicama.
- **Ovojnica (laboratorija 01):** `Φ = (ΣU·A + b·U·A_pod + 0,34·n·V)(tu − tok)`, stacionarno, bez dobitaka. Obim je iz stvarnog tlocrta; ivice s drugom lamelom na 0,5 m ne računaju se kao vanjske.
- **Izmjenjivač:** ΔTln, kA = const, Bošnjakovićeva karakteristika Φ. Provjereno prema tabeli s Predavanja 10.
- **Kriva grijanja:** konstantan protok, eksponent radijatora n = 1,3 (pretpostavka).
- **Gubici cijevi:** koeficijent iz Tabele 1 po metru trase, za par razvod i povrat. Potvrđeno računom: vrijednosti su oko 2,1 puta veće od koeficijenta jedne cijevi istih dimenzija.
- **Opterećenje iz potrošnje:** `q = e·36/G`, G su stepen-sati četiri sezone (ERA5), odvojeno za cijeli dan i za 6–22 h.
- **Lokalni otpori (laboratorija 03):** ξ ogranka i protočnog ventila su s Predavanja 2, sl. 7; koljeno 0,3 je uobičajena vrijednost.
- **Pumpa:** polinom trećeg reda kroz četiri tačke, zakoni sličnosti, N paralelnih pumpi, četiri regulacije. Provjereno na svih šest radnih tačaka s Predavanja 6.
- **Kriva trajanja:** `Φ = k(20 − t)` od 6 do 22 h, dodatak u prvom satu; k slijedi iz uslova da je površina jednaka isporučenoj energiji.
- **Sezonski gubici:** srednje temperature iz krive klizanja i povrata po satima, U iz Tabele 1, +10 %.
- **Ventil:** autoritet prema Δp koji drži regulator diferencijalnog pritiska.

`src/engine/results.ts` povezuje svih 12 tačaka u jedan lanac. `sig()` daje potpis rezultata, pa upisana tačka postaje zastarjela kad se promijeni nešto prije nje.

## Prostorna baza
Lokalni metarski sistem, ishodište 43,8712° N, 18,4180° E. Zgrade i ulice OSM, teren EU-DEM 25 m zaglađen bikubno na 5 m. Profesorove konture su prevedene transformacijom sličnosti na 10 OSM zgrada (odstupanje težišta 0,3–5,4 m).

## Šta je urađeno, šta slijedi
- **Urađeno:** 3D Breka, presjek zgrade, svih 12 tačaka kao lekcije s primjerom, proračunom, provjerom i testom, kompletan izvještaj za PDF.
- **Laboratorije:** moduli 01–05 završeni i recenzirani (`docs/review`). Slijede 06–10, zatim 11–12.
- **Slijedi i:** automatski prijedlog trase po ulicama, Σξ po dionici umjesto udjela, stvarna pumpa i izmjenjivač iz kataloga, službeni LoD1 i DMT.
