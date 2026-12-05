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
- japoński ogród Ryukiego za wysokim płotem: staw z karpiami koi, żwir grabiony w fale, bonsai, latarnie,
- skradanie: Ryuki chodzi po ogrodzie i patrzy przed siebie (stożek widzenia na ziemi); krzaki i bambus
  zasłaniają; złapany przy skradaniu Blazer zostaje wyrzucony za płot,
- kradzież końcówki i pościg: Ryuki goni Blazera (szuka najkrótszej drogi, ma klucz do furtki, ale nie
  przeciśnie się przez obluzowaną deskę); trzeba dobiec do swoich drzwi; złapany = ekran przegranej
  i ponowienie od chwili kradzieży,
- zakończenie rozdziału i napisy.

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
