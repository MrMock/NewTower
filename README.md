# NewTower

Szkic tower defense w przeglądarce. Gra rysuje się przez WebGL (PixiJS). Ten sam build da się później włożyć w okno `.exe` bez przepisywania rozgrywki.

## Uruchomienie

```bash
npm install
npm run dev
```

Build pod przyszłe opakowanie:

```bash
npm run build
```

Wynik ląduje w `dist/`. To kompletna gra jako pliki statyczne.

## Co już działa

- Menu: Start, Opcje, Wyjście
- Po starcie wybór frakcji: krasnoludy, elfy, orki
- Mapa kampanii z punktami misji
- Opcje zapisują głośność muzyki i efektów w przeglądarce
- Pełny ekran
- Klik przycisku (dźwięk generowany, bez plików)
- Plansza poziomu „Brama północna” rysowana z danych
- Enter idzie do wyboru frakcji, Esc wraca o ekran wstecz

Wyjście w karcie przeglądarki zwykle nie zamyka okna. To ograniczenie przeglądarki. W wersji `.exe` podmieniasz jedną funkcję, opis niżej.

## Układ

```text
src/main.ts              start
src/core/Game.ts         okno WebGL i pętla klatek
src/core/SceneManager.ts menu / frakcje / mapa / gra
src/scenes/              ekrany
src/ui/                  przyciski i tło menu
src/audio/AudioBus.ts    muzyka i efekty
src/platform/quit.ts     zamknięcie gry
src/config/              kolory i zapis ustawień
src/i18n/pl.ts           napisy
src/data/                wieże, wrogowie, fale, poziom
src/game/grid.ts         pola planszy na piksele
public/assets/           przyszłe dźwięki i grafiki
```

Nowe wieże i wrogowie dopisujesz w `src/data/`, nie w kodzie rysowania. `src/data/validate.ts` przy starcie sprawdza, czy fale wołają istniejących wrogów i czy ścieżka się nie rwie.

## Czego szkic jeszcze nie robi

Na planszy widać mapę, złoto, życia i katalog wież. Nie ma jeszcze stawiania, chodzenia wrogów ani strzałów. Kolejność przyszłej klatki jest zaznaczona w `GameScene.update`: fale, ruch, wieże, pociski, życie bazy.

Jednostki w danych:

- zasięg wieży i prędkość wroga są w polach planszy, nie w pikselach
- `gap` i `delayAfter` są w sekundach
- pierwsze pole ścieżki to wejście, ostatnie to baza

## Droga do .exe

1. `npm run build`
2. Okno desktopowe (Tauri albo Electron) ładuje katalog `dist/`
3. Przed startem gry ustaw zamknięcie okna:

```js
window.newtower = {
  quit() {
    // tu wyjście z Tauri albo Electron
  },
};
```

Samą grę zostawiasz. Zmienia się tylko to, jak okno się zamyka i skąd jest otwierane.
