# Rejtan2137 — oś czasu klipów

W katalogu projektu uruchom `npm ci` przy pierwszej instalacji, a następnie `npm run dev`. Adres strony to http://localhost:2137/. Projekt korzysta z Node.js 22.12 lub nowszego.

## Obsługa

Najnowsze klipy są po prawej. Kółko myszy w dół cofa oś w kierunku starszych klipów. Można też przeciągać oś, przesuwać palcem lub używać klawiszy ←, →, Home i End. Kliknięcie roku na dole przenosi do ostatniego klipu tego roku. Przeciąganie po podziałce pozwala szybciej przeglądać lata.

Każdy punkt oznacza jeden klip. Odległość między punktami jest stała bez względu na odstęp czasowy. Godziny i daty są podawane w strefie Europe/Warsaw. Wyszukiwarka obsługuje m.in. tytuły, autorów i daty w formacie DD.MM.RRRR. Zakładki są przechowywane w przeglądarce.

## Rejtan AI

Wpisz w wyszukiwarce „przestraszył się w horrorze” lub wybierz filtr „Tagi AI”. Przycisk Rejtan AI otwiera asystenta archiwum. Możesz zapytać „Kto zrobił najwięcej klipów w 2021?”, potem „A w 2026?” albo poprosić o podobne nagrania. Pytania są przetwarzane w przeglądarce. Odpowiedzi dotyczą archiwum i powstają z obliczeń oraz gotowych zdań. Strona nie przesyła pytań do usługi AI.

Skrypt `scripts/index-ai.py` uruchamia [multilingual E5 small](https://huggingface.co/Xenova/multilingual-e5-small) na CPU. Łączy podobieństwo tytułów z regułami dla slangu i kategorii gier. Do przeglądarki trafiają wyłącznie tagi i skompresowane wektory w indeksie. Wyszukiwanie łączy dokładne trafienia, odmiany słów i porównania wektorów. Model korzysta z ograniczonego słownika. Krótkie tytuły i brak transkrypcji mogą prowadzić do błędnych dopasowań. W AI Roast strona zestawia przygotowane puenty ze statystykami i klipami wybranymi na podstawie ich tematyki.

Indeks `src/ai-index.json` jest w repozytorium. GitHub Actions sprawdza jego aktualność po synchronizacji. Przy zmianach w klipach lub skrypcie oblicza brakujące wektory. W razie błędu pobierania modelu pozostaje poprzedni indeks, nowe klipy są nadal dostępne przez zwykłe wyszukiwanie. Do ręcznego odświeżenia użyj Pythona 3.12 w środowisku wirtualnym, zainstaluj `python -m pip install numpy==2.2.6 tokenizers==0.21.4 onnxruntime==1.22.1` i wykonaj `python scripts/index-ai.py`. Pierwszy przebieg pobiera około 135 MB do katalogu domowego. Nie wymaga kluczy do AI.

## Rejtan Cinema

[Sala kinowa](https://zenyyys.github.io/timeline-rejtan/#cinema) łączy MP4, podgląd Twitcha i czat. Wspólne seanse prowadzą rejtan2137 i thezenyx. [Konfiguracja Supabase Free, logowania Twitch i pierwszego seansu](./cinema/README.md).

## Rejtan Wrapped

[Twój Wrapped](https://zenyyys.github.io/timeline-rejtan/#wrapped/viewer) korzysta z publicznych autorów klipów w całym archiwum. Możesz wpisać nick z @ lub bez. Ranking uwzględnia najpierw liczbę klipów, potem sumę wyświetleń. Roast dobiera gotowe żarty do tematów klipów za pomocą lokalnego indeksu E5 i statystyk widza. Kliknij kartę, żeby zobaczyć progi, lub pobierz jej przód jako PNG (900 × 1260).

| Klipy od | 1 | 2 | 5 | 10 | 25 | 50 | 100 |
|---|---|---|---|---|---|---|---|
| Karta | Common | Uncommon | Rare | Epic | Legendary | Mythic | Rejtan Exclusive |

Quiz zatrzymuje pokaz do czasu odpowiedzi lub pominięcia pytania. Na gali Rejtan Awards wygrywają najczęściej oglądane klipy z odpowiednim tagiem. Krzyk rozpoznajemy po tytule, bez analizy dźwięku. Pozostałe wyróżnienia dostają najrzadziej oglądany klip, lider rankingu kliperów i najdłuższa zapisana transmisja. Kategorie bez kandydatów są pomijane.

Żartobliwy indeks bezrobocia sumuje do 45 punktów za czas na żywo (1000 godzin), 30 za średnią długość transmisji (6 godzin) i 25 za czas nocny (20 godzin). Każda składowa rośnie proporcjonalnie do swojego progu. Brak danych o transmisjach ukrywa tę planszę.

Po codziennej publikacji na Pages otwarta, widoczna karta sprawdza aktualizacje co 30 minut i po powrocie z tła, jeśli minęło pół godziny. Nowe klipy pojawiają się po powrocie na oś. Gdy zmienił się kod strony, dane transmisji lub indeks AI, kolejne otwarcie Wrapped z osi wczyta nową wersję.

Z listy lat wybierz rocznik lub [Wrapped All Time](https://zenyyys.github.io/timeline-rejtan/#wrapped/all). Każdy zachowany rocznik może zawierać klipy, pomiary transmisji albo oba rodzaje danych. W 2018 r. zachowały się dwa klipy, a najstarszy znaleziony pomiar transmisji pochodzi z 27 listopada 2019. Brak pomiaru nie oznacza, że kanał tego dnia nie nadawał.

Przy codziennym imporcie `scripts/broadcasts.mjs` pobiera publiczną [historię TwitchTracker](https://twitchtracker.com/rejtan2137/streams) i [archiwalne nagrania z Twitch Helix](https://dev.twitch.tv/docs/api/reference/videos). Zapisuje tylko metadane. Godziny w TwitchTracker są szacunkowe i mogą pomijać część transmisji. Dla tej samej sesji pierwszeństwo ma długość nagrania Twitcha. Statystyki widowni pochodzą z próbek TwitchTrackera, średnia jest ważona czasem sesji z pomiarem. Skrypt zachowuje starsze dane w razie wygaśnięcia nagrania albo niedostępności jednego ze źródeł.

Kalendarz dzieli transmisje o północy czasu warszawskiego. Kropka oznacza klipy utworzone tego dnia, bez gwarancji powiązania z konkretną sesją. Intensywność koloru oznacza kolejno poniżej 2 godz., 2–4 godz., 4–8 godz. lub co najmniej 8 godz. Czas nocny to przedział 00:00–06:00. Wybór dnia, odznaki albo zakładki wstrzymuje pokaz. Odznaki i żarty w AI Roast wykorzystują zapisane pomiary, a plakat pokazuje czas, liczbę transmisji i zdobyte odznaki.

Przycisk z gwiazdkami otwiera podsumowanie roku widocznego na osi czasu. Rok można też wybrać na górze pokazu. Adres zawiera rok, np. `/#wrapped/2026`. Po uruchomieniu prezentacja przechodzi przez kolejne rozdziały. Możesz używać strzałek, przesuwać palcem lub wybierać rozdziały na pasku u góry. Wybranie miesiąca, kategorii lub miejsca w rankingu wstrzymuje pokaz. Ostatnia plansza pozwala zapisać lokalnie plakat PNG 1080 × 1920.

Podsumowanie uwzględnia wszystkie klipy z archiwum dodane w danym roku, niezależnie od filtrów osi. Liczby wyświetleń dotyczą całego okresu od publikacji do ostatniego odczytu danego klipu. Archiwum zachowuje także wcześniej zapisane pozycje, które mogą nie być już odtwarzalne. Ranking autorów i kategorii opiera się na liczbie klipów, a przy remisie na sumie ich wyświetleń. Menu „Profile” zawiera zewnętrzne odnośniki do Twitcha, YouTube, TikToka i Instagrama.

## Dane i publikacja

### Codzienna publikacja na GitHub Pages

[Strona](https://zenyyys.github.io/timeline-rejtan/) sprawdza aktualizacje cztery razy na dobę. W Polsce terminy przypadają zimą o 00:37, 03:43, 06:17 i 16:37, a latem godzinę później. GitHub może opóźnić lub pominąć uruchomienie. Każda kolejna synchronizacja sprawdza też wcześniejsze dni. Publikację uruchamia również zmiana na gałęzi `main`. Aby zlecić dodatkową synchronizację, w zakładce [Actions](https://github.com/zenyyys/timeline-rejtan/actions/workflows/deploy.yml) wybierz **Run workflow** dla gałęzi `main`.

Workflow korzysta z sekretów repozytorium `TWITCH_CLIENT_ID` i `TWITCH_CLIENT_SECRET` tylko podczas importu. W razie zmiany kluczy zaktualizuj je w **Settings → Secrets and variables → Actions**. Źródłem publikacji w **Settings → Pages** jest **GitHub Actions**.

Po synchronizacji workflow uruchamia testy i buduje stronę. Zapisuje zmiany w `public/clips.json`, `public/thumbs`, `src/streams.json` i `src/ai-index.json` na gałęzi `main`, a na Pages wysyła wyłącznie zawartość `dist`. W przypadku błędu pozostaje ostatnia działająca wersja strony.

Przy pierwszym uruchomieniu w każdym miesiącu UTC workflow sprawdza daty, unikalność klipów i nagłówki plików WebP. Przed połączeniem z Twitchem zapisuje [raport kontroli](.github/archive-check.json) na gałęzi `main`. Dzięki temu w repozytorium pojawia się aktywność również w trakcie przerw w streamowaniu. Jeżeli przez 60 dni nie uda się zapisać żadnych zmian, [GitHub może wyłączyć harmonogram](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows). Wtedy można go wznowić przyciskiem **Enable workflow** w zakładce Actions.

### Synchronizacja całego okresu przez Twitch Helix

1. Zaloguj się na własne konto Twitch z włączonym 2FA w [konsoli deweloperskiej](https://dev.twitch.tv/console/apps). Nie musisz mieć dostępu do konta Rejtana.
2. Wybierz **Register Your Application**, podaj unikalną nazwę i dodaj `http://localhost:2137` do **OAuth Redirect URLs**. Wybierz kategorię pasującą do aplikacji i typ **Confidential**. Po rejestracji otwórz **Manage** i wygeneruj **New Secret** dla tej aplikacji.
3. W folderze projektu otwórz plik `.env`. W przypadku instalacji z ZIP utwórz go z kopii `.env.example`. Wpisz po znaku równości odpowiednio wartości **Client ID** i **Client Secret**. Nie wysyłaj ich na czat i nie publikuj pliku. Zostaw go poza katalogami `public` i `dist`.
4. Uruchom `npm run sync:all` w folderze projektu. Po zakończeniu odśwież stronę. Na Windowsie w PowerShell możesz użyć `npm.cmd run sync:all`.

Skrypt pobiera token aplikacji i przegląda klipy kanału od daty założenia konta w przedziałach po 30 dni. Dzieli okresy na mniejsze przy dużej liczbie klipów. Porównuje wyniki z rankingiem bez filtra dat i osobno sprawdza poprzednie wpisy, których brakuje w obu zestawieniach. Zachowuje poprzednie nagrania i aktualizuje je po identyfikatorze. Wypisuje osobno liczbę wyników API i liczbę wpisów zachowanych tylko w archiwum. Po aktualizacji oś czasu, tryb nostalgii i Wrapped korzystają z tej samej listy.

[Rejestracja aplikacji Twitch](https://dev.twitch.tv/docs/authentication/register-app/) · [Dokumentacja klipów](https://dev.twitch.tv/docs/api/reference/clips)

### Import bez danych aplikacji

`npm run sync` pobiera metadane z publicznych zestawień Twitcha dla kanału rejtan2137 (cały okres, miesiąc, tydzień, dzień) i zapisuje lokalnie miniatury. Pobieranie obejmuje pierwszą stronę każdego zestawienia. Skrypt zachowuje wcześniejsze wpisy, więc klip usunięty z Twitcha może pozostać na osi. Publiczny interfejs witryny może ulec zmianie. Ten wariant importu jest ręczny. Jeżeli nie powiedzie się, strona nadal korzysta z ostatniej zapisanej listy.

Można też zapisać w pliku tekstowym adresy klipów lub użyć zapisanego HTML z listy klipów kanału. Polecenie `npm run sync -- "klipy.html"` doda brakujące wpisy, jeśli Twitch udostępnia ich dane. Ta metoda uwzględnia wyłącznie odnośniki obecne w pliku.

Wideo jest odtwarzane z Twitcha i wymaga internetu. Przycisk Twitch w odtwarzaczu otwiera źródło klipu.

`npm run build` tworzy katalog `dist` dla hostingu statycznego. Ścieżki względne obsługują również strony projektów GitHub Pages w podkatalogu repozytorium. Po synchronizacji powtórz budowanie i opublikuj samą zawartość `dist`. Podgląd produkcyjny uruchamia `npm run preview`.


## Skala, krajobrazy i tryb nostalgii

Przyciski − i + lub menu skali zmieniają widok od lat przez miesiące i dni po pojedyncze klipy. Kliknięcie karty okresu przybliża oś. Zdjęcie na karcie okresu pochodzi z klipu o największej liczbie wyświetleń w tym okresie.

Sceneria, pora dnia i pogoda zależą od aktywnego roku. Podświetlony punkt i pikselowy Rejtan pokazują miejsce na osi. Ustawienie systemowe ograniczenia ruchu wyłącza animacje.

Gdy Rejtan jest offline, na osi łowi ryby i co jakiś czas przysypia. Gdy zaczyna transmisję, biegnie do komputera. Kliknięcie postaci przy monitorze otwiera Twitcha w nowej karcie. Podczas przewijania postać idzie razem z osią.

W widocznej karcie przeglądarka sprawdza status mniej więcej co minutę w publicznym API IVR, a w razie błędu korzysta z DecAPI. Odświeża go również po powrocie do karty. Obie usługi mogą zwracać dane z opóźnieniem. Zapytania nie zawierają kluczy Twitcha ani danych logowania. Jeśli status jest nieznany, na osi widać klasyczną postać z rybą.

Przycisk z kasetą uruchamia tryb nostalgii od najstarszego nagrania z aktualnych wyników. Możesz przeskakiwać między nagraniami, wstrzymać przejścia lub wrócić do osi klawiszem Esc. Po ostatnim klipie możesz zacząć od nowa.

Osadzony odtwarzacz klipów Twitcha nie udostępnia zdarzenia końca filmu. Zmiana nagrania zależy od długości z metadanych z zapasem 3 sekund. Licznik zatrzymuje się w ukrytej karcie. Przycisk wstrzymania przejść działa niezależnie od pauzy filmu w odtwarzaczu. Jeśli przeglądarka zablokuje autostart, użyj przycisku odtwarzania na filmie.

### Pełny ekran całego seansu

W trybie nostalgii użyj przycisku „Pełny ekran” w górnym pasku okna (na telefonie ma ikonę czterech narożników). Ten przycisk powiększa cały seans. Po przejściu do następnego filmu pozostają widoczne kontrolki seansu. Przycisk „Opuść pełny ekran” przywraca poprzedni widok. Jeśli przeglądarka nie zezwoli na pełny ekran, odtwarzacz wypełni okno. Wbudowany przycisk Twitcha dotyczy tylko bieżącego filmu.
