// Dane gry: przedmioty, prędkości ruchu, mapa tła ekranu tytułowego.

export const DATA = {
  titleMap: 'ulica',
  // prędkości w kafelkach na sekundę
  speed: { walk: 3.7, run: 6.1, ryukiPatrol: 1.9, ryukiChase: 5.4, cat: 1.6, asher: 5 },
  items: {
    konewka: { name: 'Konewka Blazera', desc: 'Blaszana konewka bez końcówki. Leje się z niej jak z wiadra.' },
    koncowka: { name: 'Końcówka od konewki', desc: 'Mosiężne sitko z konewki Ryukiego. Lśni jak skarb. Ryuki chyba bardzo je lubił.' },
    klucze: { name: 'Klucze Ryukiego', desc: 'Pęk kluczy z breloczkiem w kształcie konewki. Furtka, dom, szopa… i coś jeszcze.' },
    dziennik: { name: 'Dziennik ogrodnika', desc: 'Notatki Ryukiego o nawozie TURBO-WZROST X. I o tym, jak go zatrzymać.' },
    opryskiwacz: { name: 'Opryskiwacz', desc: 'Ciśnieniowy opryskiwacz z szopy Ryukiego. Pięć litrów, pompka, lanca z dyszą.' },
    chwastobojca: { name: 'Chwastobójca „Herbicyd 3000”', desc: 'Butelka z trupią czaszką. „Nie stosować w pobliżu roślin, które chcesz zachować.”' },
    sol: { name: 'Sól kamienna', desc: 'Worek soli drogowej z szafki Ryukiego. Ryuki solił nią podjazd, żeby nikt się nie poślizgnął. Oprócz listonosza.' },
    spirytus: { name: 'Spirytus Ashera', desc: 'Ostatnia butelka z zapasu Ashera. 95%. Asher pożegnał się z nią ze łzami w oczach.' },
    kije: { name: 'Kije z szopy', desc: 'Bejsbolowy, hokejowy, trzonek od grabi i kij od szczotki. Każdy z obrysem na ścianie szopy Ryukiego.' },
    mikstura: { name: 'Mikstura ANTY-WZROST', desc: 'Opryskiwacz pełen mieszanki: chwastobójca, sól i spirytus. Śmierdzi jak piekło. Wlać prosto w korzenie.' },
    ulotka: { name: 'Ulotka pizzerii', desc: 'Pizzeria „U Grubego Tony’ego”. Druga pizza gratis we wtorki.' },
  },
};
