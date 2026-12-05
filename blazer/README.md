# Blazer

Przygodowa gra RPG 2D z widokiem z góry, w klasycznym stylu gier z RPG Makera (kafelki 16 px, postacie
z animacją chodu w czterech kierunkach, okna rozmów z portretami, menu, scenki). Osobny projekt, niezależny
od gry „Selekcjoner” z głównego folderu repozytorium.

## Rozdział 1: „Sprawa końcówki od konewki”

Blazer – długowłosy, nieschludny blondyn z brzuszkiem – budzi się w sobotę przed południem i odkrywa, że jego
sadzonka pomidora, Zbyszek, usycha. Jego konewka nie ma końcówki, a sąsiad z naprzeciwka, Ryuki, ma piękną
mosiężną końcówkę na swojej zielonej konewce…

- dom Blazera: rozmowy, oglądanie przedmiotów (kanapa, lodówka, góra prania, telewizor…),
- ulica Lipowa: zarośnięte podwórko Blazera, dom sąsiadów, park, zaułek z kotem Mruczkiem,
- zadbany ogród Ryukiego za wysokim płotem (zwykły, otynkowany dom z szarym dachem): trawnik w pasy,
  oczko wodne ze złotymi rybkami, szklarnia, podwyższone grządki, grill, stolik z parasolem, tuje, lampy,
- skradanie: Ryuki chodzi po ogrodzie i patrzy przed siebie (stożek widzenia na ziemi); krzaki i tuje
  zasłaniają; złapany przy skradaniu Blazer zostaje wyrzucony za płot,
- kradzież końcówki i pościg: Ryuki goni Blazera (szuka najkrótszej drogi, ma klucz do furtki, ale nie
  przeciśnie się przez obluzowaną deskę); trzeba dobiec do swoich drzwi; złapany = ekran przegranej
  i ponowienie od chwili kradzieży,
- po kradzieży Blazer podlewa Zbyszka (pomidory nie wyrastają od razu), jest głodny po ucieczce, a w domu
  nie ma nic do jedzenia, więc idzie spać; po dwóch godzinach budzi go zapach – przez okno widzi „Rudego”
  (wcale nie rudego) w marynarce i kaszkiecie, jedzącego hot-doga,
- finał: Blazer powala Rudego i kradnie hot-doga, a zza krzaka wyskakuje Ryuki z kijem bejsbolowym –
  zamglona ciemność, koniec rozdziału 1 i napisy.

Grafika: ręcznie rysowane postacie pikselowe 24×32 (Blazer, Ryuki, Rudy, kot) z pozami do scenek oraz
wektorowe portrety 256×256 z cieniowaniem i wieloma minami (podgląd: `tools/preview.html`, `tools/faces.html`).

## Rozdział 2: „Zbyszek urósł”

Blazer siedzi przywiązany do krzesła w piwnicy Ryukiego, który „resocjalizuje” go maratonem kucyków w telewizorze.
Ryuki wychodzi odzyskać końcówkę, grożąc, że po powrocie puści mu Boku no Pico. Na ulicy Rudy zbiera się z chodnika
i narzeka na Blazera; razem z Ryukim wyważają drzwi Blazera – w środku dom jest zdemolowany, a zmutowany pomidor
Zbyszek wielkości Hulka zjada Ryukiego. Rudy ucieka i budzi na ławce w parku wiecznie pijanego kumpla, Ashera.

- gra Rudym, Asher chodzi za nim (rozmowa z nim = podpowiedzi),
- klucze Ryukiego (wyplute przez roślinę) otwierają furtkę i dom Ryukiego: dziennik ogrodnika z przepisem,
  sól kamienna w kuchni, piwnica (Blazer wciąż ogląda kucyki),
- szopa w ogrodzie Ryukiego: opryskiwacz i Herbicyd 3000; spirytus Ashera ukryty w krzaku w parku,
- mieszanie mikstury ANTY-WZROST, walka w zdemolowanym domu: czerwone znaki na podłodze = uderzenie pnącza,
  3 serca, dwa węzły korzeni, potem doniczka; przegrana = ponowienie walki,
- finał: Zbyszek więdnie, wypluwa Ryukiego, z ziemi ucieka mały pomidorek; napisy.
- po ukończeniu rozdziału 1 na ekranie tytułowym pojawia się „Rozdział 2”.

Nowa grafika: Asher (postać i portret), Zbyszek-mutant (6 klatek), piwnica, dom Ryukiego, zrujnowany dom
(podgląd: `tools/objs.html`).

## Grafika HD (import gotowych obrazków)

Postać może mieć grafikę z pliku PNG zamiast rysowanej w kodzie (na razie: Blazer i Rudy). Źródła leżą w `assets_src/`,
a `tools/hd_import.py` wycina zielone tło, wyrównuje klatki do stóp i zapisuje do `www/img/`:

    python3 tools/hd_import.py sheet assets_src/blazer_sheet_src.png www/img/blazer_walk.png
    python3 tools/hd_import.py face  assets_src/blazer_portrait_src.png www/img/blazer_face.png

Arkusz: 3 klatki (stoi, krok, krok) x 4 kierunki (dół, lewo, prawo, góra) na jednolitym zielonym tle.
Pozy do scenek (sen, rzut, nokaut, krzesło, hot-dog) silnik buduje z tych klatek (`www/js/art/hd.js`).
Świat jest rysowany w pełnej rozdzielczości ekranu, więc szczegóły postaci HD nie giną.

## Sterowanie

| | Telefon | Klawiatura |
|---|---|---|
| Ruch | krzyżak (lewy dół) | strzałki / WASD |
| Akcja, dalej w rozmowie | A albo dotknięcie ekranu | Z, Spacja, Enter |
| Bieg | przytrzymaj B | przytrzymaj Shift |
| Menu (przedmioty, cel, opcje, zapis) | ☰ | Esc / X |

Gra zapisuje się sama przy przejściu między mapami (nie w czasie pościgu); w menu można zapisać ręcznie.
Opcje: głośność muzyki i efektów, tempo tekstu, „zawsze biegnij”, dźwięk pisania.

## Budowa projektu

```
www/
  index.html, css/style.css
  js/engine/   silnik: gra i sceny (game.js), świat i postacie (world.js), okna (ui.js), sterowanie (input.js),
               dźwięk syntetyzowany na żywo (audio.js), wyszukiwanie drogi i pole widzenia (path.js)
  js/art/      grafika rysowana kodem: postacie i portrety (chars.js), mapy i obiekty (paint.js)
  js/game/     treść: mapy (maps.js), fabuła i sztuczna inteligencja (story.js), dane (data.js)
android/       projekt Capacitor (pl.blazer.gra), poziomo, pełny ekran, własny klucz podpisu
tools/         logic-test.mjs (mapy, drogi, symulacja pościgu), podglądy grafiki
```

Cała grafika (kafelki, postacie, portrety, logo) i muzyka (chiptune) powstają w kodzie, bez plików zewnętrznych.

## Uruchomienie

- w przeglądarce: `npm run serve` i otwórz `http://localhost:8090`,
- testy logiki: `npm test`,
- APK: GitHub Actions „Blazer APK” (`.github/workflows/blazer-apk.yml`) przy każdej zmianie w folderze `blazer/`,
  artefakt `blazer-apk`.
