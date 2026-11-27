# Modele 3D piłkarzy i animacje (tryb zawodnika)

Skrypty budują pliki w `www/models/`:

- `build.mjs` – 10 wariantów piłkarzy (`players/p0..p9.glb`): realistyczne ciała, twarze, oczy, brwi, rzęsy i fryzury
  z MakeHuman (licencja CC0), strój wycinany z siatki ciała gładkimi liniami (koszulka z kołnierzem i mankietami,
  nadruk nazwiska i numeru, spodenki, getry), osobny model butów, strój bramkarza z rękawicami, wersja uproszczona
  (LOD) dla zawodników daleko od kamery. Szkielet zgodny z nagraniami ruchu CMU.
- `anims_build.mjs` – animacje (`anims.glb`): nagrania ruchu CMU Graphics Lab Motion Capture Database
  (http://mocap.cs.cmu.edu, darmowe do każdego użytku) przeniesione na szkielet piłkarzy (`anim.mjs`) oraz animacje
  ręczne (`anims_hand.mjs`): wślizg, postawa i parady bramkarza, chwyt piłki, wyrzut z autu, wypad, zachwianie.

Dane źródłowe (nie w repozytorium): dodatek MPFB (dane siatki, kształtów, szkieletu i wag), pakiety MakeHuman
`makehuman_system_assets_cc0`, `skins02_cc0` oraz pliki `.asf/.amc` z bazy CMU.

```
npm install
MH_DIR=<katalog z data/ i sys/> node build.mjs
CMU_DIR=<katalog z plikami .asf/.amc> node anims_build.mjs
```

Podgląd: `viewer.html?m=...` (model), `viewer_anim.html?clip=walk` (animacja).
