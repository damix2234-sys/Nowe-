// Dane gry: przedmioty, prędkości ruchu, mapa tła ekranu tytułowego.

export const DATA = {
  titleMap: 'ulica',
  // prędkości w kafelkach na sekundę
  speed: { walk: 3.7, run: 6.1, ryukiPatrol: 1.9, ryukiChase: 5.4, cat: 1.6 },
  items: {
    konewka: { name: 'Konewka Blazera', desc: 'Blaszana konewka bez końcówki. Leje się z niej jak z wiadra.' },
    koncowka: { name: 'Końcówka od konewki', desc: 'Mosiężne sitko z konewki Ryukiego. Lśni jak skarb. Ryuki chyba bardzo je lubił.' },
    ulotka: { name: 'Ulotka pizzerii', desc: 'Pizzeria „U Grubego Tony’ego”. Druga pizza gratis we wtorki.' },
  },
};
