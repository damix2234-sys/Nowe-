# Modele 3D piłkarzy i animacje (tryb zawodnika)

Skrypty budują pliki w `www/models/`:

- `build.mjs` – 10 wariantów piłkarzy (`players/p0..p9.glb`): realistyczne ciała, twarze, oczy, brwi, rzęsy i fryzury
  z MakeHuman (licencja CC0), strój wycinany z siatki ciała gładkimi liniami (koszulka z kołnierzem i mankietami,
  nadruk nazwiska i numeru, spodenki, getry), osobny model butów, strój bramkarza z rękawicami, wersja uproszczona
  (LOD) dla zawodników daleko od kamery. Szkielet zgodny z nagraniami ruchu CMU.
- `anims_build.mjs` – animacje (`anims.glb`) według listy `clips.json`: nagrania ruchu CMU Graphics Lab Motion
  Capture Database (http://mocap.cs.cmu.edu, darmowe do każdego użytku) przeniesione na szkielet piłkarzy przez
  `retarget.mjs` oraz animacje ręczne (`anims_hand.mjs`): wślizg, postawa i parady bramkarza, chwyt piłki, wyrzut
  z autu. Obsługiwane są też pliki BVH (np. 100STYLE, CC BY 4.0: źródło `s100:NAZWA`).
- `retarget.mjs` – przenoszenie ruchu: wspólna poza T obu szkieletów (kończyny: kierunki kości z nagrania, skręt
  z budowy ciała), kręgosłup, szyja, obojczyki i stawy biodrowe jako zmiana postawy (bez podciągania barków
  i przesuwania stawów biodrowych), rozluźnione dłonie, IK nóg (bez krzyżowania stóp) i rąk (praca rąk przód–tył).
- `clip.mjs` – cięcie siatki, wygładzanie, układanie tkaniny (`drape`, `hullWrap`: koszulka bez zarysu mięśni,
  spływająca z klatki piersiowej).

Wybrane nagrania (CMU): chód 35_01, trucht 35_22, bieg 102_10, sprint 143_01, prowadzenie piłki 16_35, cofanie
141_31, krok boczny 102_27, strzał 10_05, podanie 10_03, główka 13_39, upadek 90_16, wstawanie 111_06, radość
79_69, odbiór (wypad) 144_17, zachwianie 104_13, stanie 77_02.

Dane źródłowe (nie w repozytorium): dodatek MPFB (dane siatki, kształtów, szkieletu i wag), pakiety MakeHuman
`makehuman_system_assets_cc0`, `skins02_cc0` oraz pliki `.asf/.amc` z bazy CMU.

```
npm install
MH_DIR=<katalog z data/ i sys/> node build.mjs
CMU_DIR=<katalog z plikami .asf/.amc> [S100_DIR=<.bvh>] node anims_build.mjs
```

Podgląd: `viewer.html?m=...` (model), `viewer_anim.html?clip=walk` (animacja).
