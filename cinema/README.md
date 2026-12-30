# Rejtan Cinema

[Otwórz salę](https://zenyyys.github.io/timeline-rejtan/#cinema) • [Skrypt SQL](./setup.sql) • [Konfiguracja strony](../public/cinema.json)

Strona działa na GitHub Pages. Wspólne sterowanie wymaga jednego projektu Supabase Free. Przed konfiguracją działają czat Twitcha i przycisk **Sprawdź MP4**. Ten podgląd widzisz tylko Ty.

## 1. Utwórz bazę

1. W [Supabase](https://supabase.com/dashboard) utwórz osobny projekt w organizacji **Free**. Wybierz region w Europie. Hasło bazy przechowuj prywatnie.
2. Otwórz **SQL Editor → New query**. Skopiuj cały [setup.sql](https://github.com/zenyyys/timeline-rejtan/blob/main/cinema/setup.sql) przyciskiem kopiowania kodu. Wklej i kliknij **Run**. Użyj nowego projektu z domyślną konfiguracją Data API. Skrypt tworzy tabele, reguły dostępu, funkcje, publikację zmian dla sali i publiczny magazyn MP4. Można go uruchomić ponownie.
3. Z panelu **Connect** skopiuj **Project URL** oraz **Publishable key** zaczynający się od `sb_publishable_`. [Jak rozpoznać klucze](https://supabase.com/docs/guides/getting-started/api-keys).

## 2. Połącz logowanie Twitch

1. W Supabase otwórz **Authentication → Sign In / Providers → Twitch** i skopiuj **Callback URL**. Zwykle wygląda jak `https://TWOJ-PROJEKT.supabase.co/auth/v1/callback`.
2. W [Twitch Developer Console](https://dev.twitch.tv/console/apps) utwórz osobną aplikację dla Cinema. W **OAuth Redirect URLs** wklej skopiowany Callback URL, kliknij **Add** i zapisz. Jeśli widzisz wybór typu klienta, wybierz **Confidential**. W **Manage** znajdziesz Client ID i przycisk **New Secret**. Nie generuj nowego sekretu w aplikacji archiwum klipów, bo unieważniłoby to jej dotychczasowy sekret. [Instrukcja Twitcha](https://dev.twitch.tv/docs/authentication/register-app/).
3. Wklej Client ID i Client Secret tej nowej aplikacji wyłącznie w ustawieniach dostawcy Twitch w Supabase, włącz go i zapisz. W tym osobnym projekcie pozostaw włączone tylko logowanie Twitch. Wyłącz dostawcę Email, anonimowe logowanie i ręczne łączenie tożsamości. Pozostaw możliwość rejestracji przez Twitcha przy pierwszym logowaniu. [Instrukcja Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-twitch).
4. W **Authentication → URL Configuration** ustaw **Site URL** i dodaj do **Redirect URLs** dokładnie `https://zenyyys.github.io/timeline-rejtan/`. Zostaw końcowy ukośnik. Po zalogowaniu aplikacja sama otwiera Cinema. Do lokalnego testu można dodać także `http://localhost:2137/`. [Adresy powrotu](https://supabase.com/docs/guides/auth/redirect-urls).

## 3. Podłącz GitHub Pages

W [public/cinema.json](https://github.com/zenyyys/timeline-rejtan/edit/main/public/cinema.json) wstaw publiczne dane z kroku 1. Zachowaj podwójne cudzysłowy i pomiń ukośnik na końcu adresu Supabase.

```json
{
  "url": "https://TWOJ-PROJEKT.supabase.co",
  "publishableKey": "sb_publishable_TUTAJ_WKLEJ_KLUCZ"
}
```

Ten plik jest publiczny. Nie zapisuj w nim hasła bazy, klucza `service_role`, `sb_secret_`, tokenów Twitcha ani Client Secret. Zapisz zmianę na gałęzi **main**. [GitHub Actions](https://github.com/zenyyys/timeline-rejtan/actions) sam zbuduje stronę. Po sukcesie odśwież Cinema.

## 4. Pierwszy seans

1. Otwórz [Cinema](https://zenyyys.github.io/timeline-rejtan/#cinema) i wybierz **Prowadzący**. Zaloguj się przez Twitcha. Baza sprawdza identyfikatory kont **rejtan2137** (155748632) i **thezenyx** (983802396). Oba mogą dodawać i usuwać filmy, zapowiadać seanse i sterować projekcją. Pozostali oglądają bez logowania do Cinema.
2. Wejdź w **Kolejka**, wybierz źródło, wpisz tytuł i dodaj film. Używaj materiałów, które możesz udostępnić. Polecamy MP4 z obrazem H.264 i dźwiękiem AAC.
3. Wybierz **Rozpocznij**. Zapowiedź z datą tylko uruchamia odliczanie. Seans rozpoczyna prowadzący. Po projekcji kliknij **Zakończ**, aby odblokować następny film i dodać tytuł do historii.
4. Sprawdź w drugim oknie prywatnym, czy film startuje na aktualnej pozycji i reaguje na pauzę oraz przewijanie. Jeśli przeglądarka zablokuje autoodtwarzanie, kliknij **Dołącz do seansu**. Przycisk ze strzałkami wyrównuje czas. Dodatkowe opóźnienie filmu pomaga dopasować go do reakcji streamera.
5. Twitch pokazuje cały obraz i dźwięk nadawany przez Rejtana. W OBS wybierz scenę z kamerą i mikrofonem, bez przechwytywania filmu ani jego dźwięku. Widz włącza podgląd i jego dźwięk osobno. Na wąskim telefonie kamerka otwiera się w osobnej karcie ze względu na [minimalne wymiary Twitcha](https://dev.twitch.tv/docs/embed/video-and-clips/). Do pisania na [czacie](https://dev.twitch.tv/docs/embed/chat/) potrzeba sesji Twitch. Jeśli przeglądarka blokuje logowanie w ramce, kliknij **Czat Twitch**.

## Latające emotki

Przycisk **7TV** nad ekranem otwiera wyszukiwarkę emotek kanału i globalnych. Kliknięcie wysyła reakcję do widzów tej samej sali przez Supabase Realtime Broadcast. Reakcje zużywają limit wiadomości Realtime. Nie wymagają zmian w SQL ani dodatkowych kluczy. Podgląd lokalnego MP4 i tryb bez połączenia z Realtime pokazują kliknięcia tylko u Ciebie.

Cinema odczytuje też publiczny czat Rejtana przez anonimowe połączenie z Twitchem. Rozpoznaje emotki Twitcha, nazwy 7TV wpisane jako osobne słowa z zachowaniem wielkości liter oraz proste emoji. Wiadomości są analizowane lokalnie, bez zapisu i przesyłania do Supabase. Kliknięcia w Cinema nie wysyłają wiadomości na Twitcha. Gdy czat jest niedostępny, reakcje z przycisków działają niezależnie.

Ikona oka wyłącza efekty oraz odczyt czatu na potrzeby animacji. Ustawienie zostaje w przeglądarce. Przy dużej aktywności wyświetla się tylko część reakcji. Na pełnym ekranie użyj przycisku Cinema nad filmem, żeby zachować nakładkę.

## Seans z CDA

1. Wybierz **Kolejka → CDA**, podaj tytuł i wklej link do filmu w formacie `https://www.cda.pl/video/…` lub adres odtwarzacza `https://ebd.cda.pl/…`. Wklej sam adres bez kodu HTML.
2. Kliknij **Sprawdź odtwarzacz CDA**. Sprawdź dostępność i wpisz długość filmu bez reklam w formacie `07:07` albo `01:32:15`. Korzystaj z materiałów dopuszczających osadzenie i wspólny pokaz. Ograniczenia CDA nadal obowiązują.
3. Kliknij **Dodaj do kolejki → Rozpocznij**. Cinema otwiera oficjalny odtwarzacz osobno u każdego widza. Nie kopiuje filmu do Supabase. Nie musisz ponownie uruchamiać skryptu SQL.
4. Do wspólnego sterowania używaj przycisków **pod filmem**. Pauza i przerwa zamykają odtwarzacz. Wznowienie, przewinięcie oraz dołączenie w trakcie otwierają CDA od pozycji wskazanej przez zegar sali z dokładnością do pełnej sekundy. Przyciski wewnątrz CDA sterują tylko Twoją kopią.
5. Cinema nie odczytuje faktycznej pozycji wewnątrz CDA. Reklamy, buforowanie, ograniczenia autoodtwarzania i obsługa startu od wskazanego czasu mogą powodować różnice. Jeśli trzeba, kliknij ▶ w odtwarzaczu i ustaw czas widoczny pod filmem. **Wyrównaj czas u mnie** ponownie ładuje film tylko u Ciebie. **Wyrównaj wszystkim** wysyła nową pozycję do całej sali. Przeładowanie może ponownie uruchomić reklamy.

## Co mieści się w darmowym planie

| Źródło | Jak działa |
| --- | --- |
| **CDA** | Cinema zapisuje link, tytuł i długość. Sam odtwarzacz i film dostarcza CDA. Dostępność zależy od wybranego materiału oraz uprawnień widza. |
| **Link MP4** | Wklej bezpośredni, publiczny link HTTPS do pliku. Powinien obsługiwać żądania zakresowe i pozostać ważny przez cały seans. Każdy odtwarza film z tego hostingu. Sprawdź jego limity i koszty transferu. Link jest widoczny dla widzów. |
| **Wyślij MP4** | Do 50 MB na plik. Kod tworzy publiczny link Supabase Storage. Każde odtworzenie i ponowne pobranie zużywa transfer. Zakończenie seansu nie usuwa MP4. Usuń wpis z kolejki po seansie, aby skasować plik z magazynu. |
| **Kopie lokalne** | Sprawdza się przy długich filmach. Każdy musi mieć własną identyczną kopię. Widz wskazuje plik u siebie. Aplikacja porównuje jego rozmiar i czas trwania. Przesyła tylko metadane oraz polecenia. Po odświeżeniu trzeba wskazać plik ponownie. |

[Supabase Free](https://supabase.com/pricing) obejmuje 1 GB miejsca na pliki, 5 GB zwykłego transferu wychodzącego i 5 GB transferu z pamięci podręcznej. [Limit pliku](https://supabase.com/docs/guides/storage/uploads/file-limits) wynosi 50 MB, a [limit połączeń Realtime](https://supabase.com/docs/guides/realtime/limits) wynosi 200 jednocześnie. Przykładowo 40 MB × 50 widzów to około 2 GB przesłanych danych. Baza i synchronizacja także zużywają zasoby. Pozostań w planie Free i kontroluj **Usage**. Po osiągnięciu limitu usługa może przestać działać. Po tygodniu bezczynności projekt może zostać wstrzymany. Wznów go z panelu Supabase przed seansem.

## Diagnostyka

- **Brak przycisku Prowadzący**. Sprawdź [opublikowaną konfigurację](https://zenyyys.github.io/timeline-rejtan/cinema.json) i stan ostatniej publikacji.
- **Brak połączenia z salą**. Sprawdź Project URL, klucz publiczny, stan projektu i działanie zapytania `select public.cinema_read()` w SQL Editor. W edytorze bez sesji Twitcha wynik `host: false` jest prawidłowy.
- **Brak zmian po pauzie**. Sprawdź w Supabase, czy publikacja `supabase_realtime` obejmuje tabelę `public.cinema_room`. W razie utraty połączenia Realtime strona okresowo pobiera stan sali.
- **Brak panelu po logowaniu**. Sprawdź konto w Twitchu i oba różne adresy powrotu z kroku 2. Logowanie kończ w tej samej przeglądarce.
