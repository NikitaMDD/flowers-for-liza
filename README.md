# flowers-for-liza

Node.js 24, npm, Vite, TypeScript, Three.js и GSAP.

После клонирования выполни `npm ci`. Запусти `npm run dev` и открой адрес из терминала.
Точка входа — `src/main.ts`. Для файлов из `public/` используй `import.meta.env.BASE_URL`.

- `npm run typecheck` проверяет типы.
- `npm run build` проверяет типы и собирает проект в `dist/`.
- `npm run preview` запускает локальный просмотр сборки по пути `/flowers-for-liza/`.

## GitHub Pages

В репозитории flowers-for-liza выбери Settings → Pages → Build and deployment → Source → GitHub Actions.
После push в main workflow собирает и публикует dist. Его также можно запустить вручную через Actions.
При переименовании репозитория обнови base в vite.config.ts.
