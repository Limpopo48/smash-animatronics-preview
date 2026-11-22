# Smash the Animatronics — Browser Preview

Полная тестовая версия HTML5-игры **Smash the Animatronics**.

После однократной первоначальной загрузки и включения GitHub Pages игра будет доступна по адресу:

**https://limpopo48.github.io/smash-animatronics-preview/**

> До успешной публикации этот адрес может показывать 404. Это ожидаемо.

## Как обновляется игра

Каждый push в ветку `main` запускает `.github/workflows/deploy-pages.yml`: GitHub Actions собирает `public/runtime.js` из `src/runtime_parts/` и публикует всю папку `public/` на GitHub Pages. Игровые картинки, звуки и .bin-бандлы также включаются в сайт. Сборка не требует Vercel.

## Структура

- `src/runtime_parts/` — 82 модуля JavaScript; менять здесь;
- `scripts/build.cjs` — сборка runtime и проверки;
- `public/` — HTML, CSS, assets; опубликованная игра;
- `.github/workflows/deploy-pages.yml` — GitHub Pages CI/CD;
- `UPLOAD_TO_GITHUB_WINDOWS.bat` — первая загрузка проекта с Windows.

## Инструкция по первоначальной публикации

Смотри файл `ИНСТРУКЦИЯ_GITHUB_PAGES.txt`.

⚠️ **Репозиторий Public**, поэтому исходные файлы и материалы игры становятся общедоступными. Это отдельная тестовая сборка, SDK CrazyGames в ней отключён, реальные объявления/облачные сохранения не проверяются.
