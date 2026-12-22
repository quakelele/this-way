<div align="center">

# ThisWay

**Коран, время молитвы и 99 имён Аллаха в одном месте**

Чтение по аятам и страницам мусхафа, звук каждого слова, светлая и тёмная тема.<br>
Работает в браузере на телефоне и компьютере. Без регистрации.

### [Открыть приложение →](https://this-way.vercel.app)

![React](https://img.shields.io/badge/React_19-b4560a?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-b4560a?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite_6-b4560a?style=flat-square&logo=vite&logoColor=white)
![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-b4560a?style=flat-square&logo=redux&logoColor=white)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/hero-dark.webp">
  <img src="docs/hero.webp" alt="Главный экран: время молитвы" width="900">
</picture>

</div>

## Экраны

| Аяты | Мусхаф | Плеер | Имена Аллаха |
| :---: | :---: | :---: | :---: |
| <img src="docs/reader.webp" alt="Чтение по аятам" width="210"> | <img src="docs/mushaf.webp" alt="Страница мусхафа" width="210"> | <img src="docs/player.webp" alt="Аудиоплеер" width="210"> | <img src="docs/names.webp" alt="Имена Аллаха" width="210"> |

## Возможности

**Чтение**
- Аяты с переводом, транскрипцией и цветным таджвидом.
- Режим «Перевод»: только перевод, без арабского текста.
- Тафсир ас-Саади на русском к каждому аяту.
- Мусхаф: 604 страницы, строки стоят так же, как в печатном издании.
- Нажмите на слово, чтобы услышать, как оно читается.
- Переход к любой суре, аяту или странице по номеру.
- Место чтения запоминается, продолжить можно одним нажатием.

**Прослушивание**
- Чтецы: Аль-Афаси, Аш-Шатри, Аль-Хусари.
- Слова подсвечиваются вслед за чтецом, страницы мусхафа листаются сами.
- В мусхафе отмечены джуз, хизб и начало каждой четверти.
- Сура целиком или с выбранного аята, очередь, повтор и скорость.

**Каждый день**
- Время молитвы для вашего города и время до следующей молитвы.
- 99 имён Аллаха со значением и произношением.
- Закладки для аятов и имён, поиск по Корану.

Интерфейс на русском и азербайджанском. Переводы Корана: русский (Кулиев, Абу Адель), азербайджанский, турецкий, английский.

## Запуск

Нужен [Node.js](https://nodejs.org) 20 или новее.

```bash
git clone https://github.com/quakelele/this-way.git
cd this-way
npm install
npm run dev
```

Откройте адрес, который появится в терминале, обычно `http://localhost:5173`.

| Команда | Что делает |
| --- | --- |
| `npm run dev` | запускает проект для разработки |
| `npm run build` | собирает готовую версию в `dist` |
| `npm run preview` | показывает собранную версию |
| `npm run lint` | проверяет код |

## Структура

```text
src/
├── app/        запуск, маршруты, хранилище, темы
├── pages/      страницы
├── widgets/    крупные блоки: шапка, прослушивание
├── features/   чтение, плеер, поиск, закладки, настройки
├── entities/   аят, мусхаф, время молитвы, имена
└── shared/     общие компоненты, хуки и функции
api/            серверные функции для Vercel
```

## Источники данных

- [Quran.com](https://api-docs.quran.com): текст, переводы, мусхаф, звук аятов и слов
- [Al Quran Cloud](https://alquran.cloud/api): транскрипция
- [Islamic Network](https://alquran.cloud/cdn): чтение Аль-Хусари
- [AlAdhan](https://aladhan.com/prayer-times-api): время молитвы и имена Аллаха
- [OpenStreetMap Nominatim](https://nominatim.org): поиск города

---

<div align="center">

Автор: [quakelele](https://github.com/quakelele)

</div>
