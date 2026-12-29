# Rejtan2137 — oś czasu klipów

Strona jest hostowana za darmo na GitHub Pages: https://zenyyys.github.io/timeline-rejtan/
Każdy push na gałąź `main` oraz codzienny harmonogram w GitHub Actions odświeżają archiwum klipów, budują stronę i publikują ją automatycznie.

W katalogu projektu uruchom `npm ci` przy pierwszej instalacji, a następnie `npm run dev`. Adres strony to http://localhost:2137/. Projekt korzysta z Node.js 22.12 lub nowszego.

## Obsługa

Najnowsze klipy są po prawej. Kółko myszy w dół cofa oś w kierunku starszych klipów. Można też przeciągać oś, przesuwać palcem lub używać klawiszy ←, →, Home i End. Kliknięcie roku na dole przenosi do ostatniego klipu tego roku. Przeciąganie po podziałce pozwala szybciej przeglądać lata.

Każdy punkt oznacza jeden klip. Odległość między punktami jest stała bez względu na odstęp czasowy. Godziny i daty są podawane w strefie Europe/Warsaw. Wyszukiwarka obsługuje m.in. tytuły, autorów i daty w formacie DD.MM.RRRR. Zakładki są przechowywane w przeglądarce.

## Rejtan Wrapped

Przycisk z gwiazdkami otwiera podsumowanie roku widocznego na osi czasu. Rok można też wybrać na górze pokazu. Adres zawiera rok, np. `/#wrapped/2026`. Po uruchomieniu prezentacja przechodzi przez kolejne rozdziały. Możesz używać strzałek, przesuwać palcem lub wybierać rozdziały na pasku u góry. Wybranie miesiąca, kategorii lub miejsca w rankingu wstrzymuje pokaz. Ostatnia plansza pozwala zapisać lokalnie plakat PNG 1080 × 1920.

Podsumowanie uwzględnia wszystkie klipy z archiwum dodane w danym roku, niezależnie od filtrów osi. Liczby wyświetleń dotyczą całego okresu od publikacji do ostatniego odczytu danego klipu. Archiwum zawiera tylko część klipów z Twitcha. Ranking autorów i kategorii opiera się na liczbie klipów, a przy remisie na sumie ich wyświetleń. Menu „Profile” zawiera zewnętrzne odnośniki do Twitcha, YouTube, TikToka i Instagrama.

## Dane i publikacja

`npm run sync` pobiera metadane z publicznych zestawień Twitcha dla kanału rejtan2137 (cały okres, miesiąc, tydzień, dzień) i zapisuje lokalnie miniatury. Pobieranie obejmuje pierwszą stronę każdego zestawienia. Skrypt zachowuje wcześniejsze wpisy, więc klip usunięty z Twitcha może pozostać na osi. Publiczny interfejs witryny może ulec zmianie. Synchronizacja jest ręczna. Jeżeli nie powiedzie się, strona nadal korzysta z ostatniej zapisanej listy.

Wideo jest odtwarzane z Twitcha i wymaga internetu. Przycisk Twitch w odtwarzaczu otwiera źródło klipu.

`npm run build` tworzy katalog `dist` dla hostingu statycznego; ścieżki zasobów są względne, więc strona działa też pod ścieżką projektu GitHub Pages. Publikacją zajmuje się workflow `.github/workflows/deploy.yml`. Podgląd produkcyjny uruchamia `npm run preview`.


## Skala, krajobrazy i tryb nostalgii

Przyciski − i + lub menu skali zmieniają widok od lat przez miesiące i dni po pojedyncze klipy. Kliknięcie karty okresu przybliża oś. Zdjęcie na karcie okresu pochodzi z klipu o największej liczbie wyświetleń w tym okresie.

Sceneria, pora dnia i pogoda zależą od aktywnego roku. Podświetlony punkt i pikselowy Rejtan pokazują miejsce na osi. Ustawienie systemowe ograniczenia ruchu wyłącza animacje.

Przycisk z kasetą uruchamia tryb nostalgii od najstarszego nagrania z aktualnych wyników. Możesz przeskakiwać między nagraniami, wstrzymać przejścia lub wrócić do osi klawiszem Esc. Po ostatnim klipie możesz zacząć od nowa.

Osadzony odtwarzacz klipów Twitcha nie udostępnia zdarzenia końca filmu. Zmiana nagrania zależy od długości z metadanych z zapasem 3 sekund. Licznik zatrzymuje się w ukrytej karcie. Przycisk wstrzymania przejść działa niezależnie od pauzy filmu w odtwarzaczu. Jeśli przeglądarka zablokuje autostart, użyj przycisku odtwarzania na filmie.

### Pełny ekran całego seansu

W trybie nostalgii użyj przycisku „Pełny ekran” w górnym pasku okna (na telefonie ma ikonę czterech narożników). Ten przycisk powiększa cały seans. Po przejściu do następnego filmu pozostają widoczne kontrolki seansu. Przycisk „Opuść pełny ekran” przywraca poprzedni widok. Jeśli przeglądarka nie zezwoli na pełny ekran, odtwarzacz wypełni okno. Wbudowany przycisk Twitcha dotyczy tylko bieżącego filmu.
