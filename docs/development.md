# Разработка и проверка

Вход для агента: [AGENTS.md](../AGENTS.md). Эта страница содержит только текущую карту проекта и рабочие процедуры.

## Карта кода

| Область | Где смотреть |
| --- | --- |
| Запуск, сцена, жесты и сохранение состояния | [index.html](../index.html), [game.js](../game.js), [style.css](../style.css), [garage-ui.js](../garage-ui.js) |
| Каталог машин, визуальные части и сервис | [vehicles-v12.js](../vehicles-v12.js), [service.js](../service.js), [service-lift-rack.js](../service-lift-rack.js), [model-suspension.js](../model-suspension.js), [vinish-service.js](../vinish-service.js), [offroad-wheels.js](../offroad-wheels.js) |
| Окраска и наклейки | [spray-paint.js](../spray-paint.js), [surface-decal.js](../surface-decal.js), [gallery-spray-surfaces.js](../gallery-spray-surfaces.js) |
| Навеска, задания | [field-gear.js](../field-gear.js), [mission-catalog.js](../mission-catalog.js), [mission-runtime.js](../mission-runtime.js), `mission-*.js` |
| AR, модель движения, якорь | [ar-live](../ar-live/) |
| Фото и сканирование | [lab/photo](../lab/photo/), [tools/websfm-scanner](../tools/websfm-scanner/); статическая сборка сканера — [lab/scan-sfm](../lab/scan-sfm/) |
| Границы данных, каталог выставки, резервные копии | [data-and-deployment.md](data-and-deployment.md) |
| 3D-модели | [assets/models](../assets/models/), [vehicle-authoring.md](vehicle-authoring.md) |

Основная игра — ES-модули JavaScript, HTML/CSS и локально включённый Three.js, без обязательного npm-билда и стороннего CDN. Из корня запусти:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Открой `http://localhost:8000/` (не `file://`). Не используй профиль с настоящими сохранениями. Камера и AR требуют поддерживаемого браузера и защищённого контекста; локальный Chromium с эмуляцией не заменяет устройство.

**WebSfM локально:** в готовой сборке пути JS/CSS начинаются с `/garage/`. Для проверки сканера обслуживай родительскую папку отдельного checkout с именем `garage` той же командой и открой `http://localhost:8000/garage/` (или смонтируй checkout по `/garage/`). Пройди обычный маршрут «гараж → сканер → Обойти камерой» и проверь, что JS/CSS сканера возвращают HTTP 200. Не меняй базовый путь сборки ради локального теста.

## Рабочий цикл

1. Сопоставь запрос с [актуальными спецификациями](../openspec/specs/). Исправление, сохраняющее существующий контракт, не требует нового комплекта документов; изменение поведения опиши в `openspec/changes/<name>/change.md` с коротким списком работ `tasks.md` и критериями приёмки. Сложный или межкомпонентный риск опиши там же. Не вводи новый формат планов параллельно OpenSpec.
2. Реализуй изменения, запусти относящиеся к ним проверки. Для изменений поведения обнови спецификацию и сохрани результаты `verification.md` с точной границей проверенного, затем архивируй change. Для небольших правок документации достаточно проверить факты, ссылки и diff.
3. После проверки сравни все изменённые файлы, убедись, что рабочие данные и артефакты не попали в коммит. Действующие требования держи в спецификации, повторяемые процедуры — в профильном документе; одноразовые результаты — в архиве. При изменении поведения обновляй только его источник истины. Не накапливай заметки о каждой версии в README.

## Проверки

Для браузерных прогонов нужен Node.js и доступные пакеты Playwright. Рекомендуем Node 24+ (в том числе `registerHooks` в AR-тесте), Python 3 и совместимый Chromium. В отдельном тестовом worktree можно установить `npm install --no-save --no-package-lock playwright playwright-core` и браузер командой `npx playwright install chromium`; не добавляй `node_modules` и случайные lock-файлы в репо. Для `playwright-core` при системном браузере укажи `CHROMIUM_PATH`.

| Изменение | Проверка из корня |
| --- | --- |
| Мастерская, меню, сохранения и жесты | `CHROMIUM_PATH=/path/to/chromium GARAGE_SHOTS=.tmp/workshop node tools/check-workshop.cjs` |
| Полевые задания, прогресс, выход | `CHROMIUM_PATH=/path/to/chromium node tools/check-field.cjs` |
| AR — геометрия каталога, повороты и прицеп | `node qa/ar-catalog.mjs`; `node qa/ar-trailer-stability.mjs` |
| AR — браузерный вход и синтетические XR-позы | `node qa/ar-browser.mjs` (можно `QA_AR_UI_ONLY=1` для UI без перебора каталога) |
| Колёса, стеллаж, арки | `node qa/browser-rack-wells-qa.mjs` только в одноразовом checkout: тест временно меняет game.js |
| Новые Tesla/кемпер | `node qa/new-models-browser-qa.mjs`, `node qa/camper-camera-browser.mjs`; геометрическая проверка `qa/new-models-mechanics.mjs` требует разрешения импорта `three` (r180) |
| Авторская GLB | [vehicle-authoring.md](vehicle-authoring.md), независимый `tools/<model>/check.mjs`, glTF Validator |
| Облако/выставка | `npm test` из `garage-cf-cloud/` в отдельном worktree ветки cloudflare, локальная БД; [совместимость](data-and-deployment.md) |

Не выдавай существование теста за его успешный запуск. Для изменения UX проверь обычный маршрут, 320×568, 390×844, 844×390 и планшет 820×1180 / 1180×820 (CSS-пиксели), по возможности обе ориентации и реальные устройства. Для взаимодействий сопоставляй до/после при одной камере, кадры промежуточных положений, реальные точки креплений, отсутствие пересечений с соседними деталями, прерывание, повторный вход и сохранение после reload. У моделей и механизмов покрывай все затронутые конфигурации; не заявляй полный каталог, если проверена выборка.

[Детский UX](preschool-ux.md) задаёт проверку понятности, а не только DOM. Синтетические AR-позы и фиксированный шаг не доказывают пространственный трекинг или FPS на телефоне. Для фотогаража отдельно проверяй маску, неприкосновенность стекла/шин и исходные цвета, повторные штрихи, реальные сложные фото; для сканера — стадии, прогресс, отмену, фактические принятые кадры и восстановление, при равном качестве сравнивай скорость. Не выдавай импорт готовых фото за тест живой камеры.

## Почему такая структура

[GitHub](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes) рекомендует краткий README с входом в проект. [AGENTS.md](https://agents.md/) выделяет отдельное место для инструкций агентам. [OpenAI Harness Engineering](https://openai.com/index/harness-engineering/) описывает компактную карту контекста с углублёнными документами по необходимости. [Codex Prompting Guide](https://developers.openai.com/cookbook/examples/codex/codex_prompting_guide) и [GitHub Copilot](https://docs.github.com/en/copilot/concepts/prompting-and-context/custom-instructions) рекомендуют предметные, повторно применимые правила и проверки. Разделение актуальных требований и архива следует [OpenSpec Concepts](https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md). Это обоснование структуры, не отдельный обязательный процесс.

Исторические результаты ранних выпусков до перехода на OpenSpec доступны в [прежнем README на закреплённом коммите](https://github.com/tenderfire/garage/blob/001cb538710166d368578fa22c4ab4a41a59cd5d/README.md); их нельзя использовать как подтверждение текущей версии.
