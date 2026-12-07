# Аналіз bundle size (rollup-plugin-visualizer)

Запуск аналізу:

```bash
bun run analyze
```

Результат: `stats/client.html` (treemap, gzip/brotli) і `stats/client.json` (сирі дані).
Аналізується тільки **клієнтський** bundle (ssr / nitro відфільтровано через `applyToEnvironment`).

## 1. Найважчі бібліотеки (клієнт, після мініфікації)

| Пакет | Розмір | gzip | Як вантажиться |
|---|---:|---:|---|
| `pdfmake` (+ `vfs_fonts`) | 2 874 KB | **888 KB** | lazy (`import()` при експорті PDF) |
| `xlsx` 0.18.5 | 700 KB | **171 KB** | lazy (`import()` при експорті Excel) |
| `mqtt` (+ polyfills `readable-stream`, `bl`, `buffer`…) | 460 KB | **120 KB** | **одразу** на `/` і `/table` |
| `react-dom` | 450 KB | 85 KB | одразу (неминуче) |
| `date-fns` (було 2 копії) | 150 KB | 56 KB | одразу (date-time-range-picker) |
| `@tanstack/table-core` | 141 KB | 40 KB | одразу |
| `@tanstack/router-core` | 136 KB | 36 KB | одразу |
| `uplot` | 119 KB | 32 KB | тільки `/journal` |
| `zod` (classic API) | 118 KB | 27 KB | **одразу на всіх сторінках** |
| `@tanstack/form-core` | 94 KB | 21 KB | одразу |
| `react-day-picker` | 89 KB | 34 KB | одразу на всіх сторінках |
| `tailwind-merge`, `vaul`, `sonner` | ~50 KB кожен | ~11 KB | одразу |

Початковий JS (gzip) після дедуплікації: `/` — **405 KB**, `/table` — **412 KB**, `/journal` — **325 KB**.

## 2. Що вже зроблено в цій гілці

1. Підключено `rollup-plugin-visualizer` (лише при `ANALYZE=true`, скрипт `bun run analyze`).
2. **Дедуплікація залежностей** через `overrides` у `package.json`:
   - `date-fns`: `react-day-picker` тягнув власну копію 4.2.1 поруч із 4.4.0 (+48 KB).
   - `@radix-ui/react-dialog`: `vaul`/`cmdk` використовували 1.1.15, а `radix-ui` — 1.1.21,
     разом з усім деревом (`dismissable-layer`, `focus-scope`, `presence`…).
   - Ефект: −10 KB gzip на кожній сторінці (`date-time-range-picker` 46→41 KB,
     `separator` 30→27 KB, `switch` 31→30 KB). Тести: 59/59 pass.

## 2.1. Результати гілки `develop` (етапи 1–4)

| Етап | Зміна | Ефект (gzip) |
|---|---|---|
| 1 | `mqtt` через `await import()` в `initializeTanksAndMqtt` | −107 KB з початкового JS на `/` і `/table` |
| 2 | Власний VFS для pdfmake: Roboto Regular + Medium, latin + cyrillic (`bun run build:pdf-fonts`) | шрифти 469 → 111 KB при експорті PDF |
| 3 | `xlsx` 0.18.5 → `write-excel-file` | 144 → 21 KB при експорті Excel, без вразливої залежності |
| 4 | `zod` → `zod/mini` (`src/lib/zod.ts`), одна копія `@tanstack/store` | zod 27 → 8.6 KB; store ×4 → ×1 |
| 5 | Вміст `MoreDrawer` через `React.lazy` (`more-drawer-content.tsx`), prefetch при наведенні | `/` −77 KB, `/table` −61 KB, `/journal` −20 KB |

Початковий JS після всіх етапів: `/` **405 → 200 KB**, `/table` **412 → 233 KB**, `/journal` **325 → 288 KB**.

Що лишилось із рекомендацій нижче: 3.6 (date-time-range-picker),
серверна генерація PDF / заміна pdfmake (сам `pdfmake.js` — 364 KB gzip).

## 3. Рекомендації (за пріоритетом)

### 🔴 Високий пріоритет

**3.1. MQTT: ліниве завантаження або легший клієнт (−120 KB gzip з першого рендеру)**
`mqtt` імпортується статично в `src/lib/mqtt.ts` і в роутах `index.tsx` / `table.tsx`
(там потрібен лише тип — замінити на `import type`). Варіанти:
- `const { default: mqtt } = await import("mqtt")` всередині `initializeTanksAndMqtt` —
  з'єднання все одно встановлюється після гідратації, тож UX не зміниться;
- замінити на легкий WebSocket-клієнт без Node-поліфілів (напр. `u8-mqtt`, ~10 KB) —
  у браузері `mqtt.js` завжди тягне `readable-stream`, `buffer`, `events` (~110 KB gzip навіть у `dist/mqtt.esm.js`).

Також у той самий чанк потрапили `tank-drawer.tsx` і `@tanstack/form-core` (~25 KB gzip),
бо вони спільні для `/` і `/table`. Drawer варто рендерити через `React.lazy` лише при відкритті.

**3.2. pdfmake: 888 KB gzip при першому експорті PDF**
- `vfs_fonts` (469 KB gzip) — це base64 Roboto у 4 начертаннях. Згенерувати власний VFS
  тільки з потрібними шрифтами (Regular + Bold) і subset (latin + cyrillic) → ~100–150 KB.
- Альтернатива: генерувати PDF на сервері (server function), клієнт отримує лише файл.
- Обидва звіти (`createSnapshotReportPdf.ts`, `createDiffReportPdf.ts`) окремо імпортують
  pdfmake — винести в один спільний `loadPdfMake()` з кешем.

**3.3. xlsx 0.18.5 — застаріла і вразлива версія**
Версія з npm більше не оновлюється (CVE-2023-30533 prototype pollution, CVE-2024-22363 ReDoS).
Оновити на 0.20.x з `cdn.sheetjs.com`, або — оскільки потрібен тільки експорт —
замінити на `write-excel-file` (~15 KB gzip) чи CSV.

### 🟡 Середній пріоритет

**3.4. `MoreDrawer` вантажиться в layout на всіх сторінках.**
`navigation-dock.tsx` → `more-drawer.tsx` статично тягне `molar-mass-caluclator.tsx`,
`editable-table.tsx`, `report-selection.tsx` (а з ними `zod`, `react-day-picker`,
`date-fns`, `@radix-ui/react-select`). Вміст drawer'а варто завантажувати через
`React.lazy` при відкритті — це прибере ~70–90 KB gzip з кожної сторінки.

**3.5. zod → `zod/mini`** (−~20 KB gzip). Схеми прості (`object`, `string`, `min`, `superRefine`),
`zod/mini` має той самий core, але tree-shakeable функціональний API.

**3.6. date-time-range-picker (41 KB gzip) на всіх сторінках**, включно з головною —
перевірити, чи він потрібен до першої взаємодії; інакше lazy.

### 🟢 Низький пріоритет

- `@tanstack/store` присутній у 4 копіях (0.9.3 / 0.11.0 / 0.11.1) — оновити
  `@tanstack/react-router` і `@tanstack/react-table` до версій з однаковим store (~20 KB).
- `@fontsource/inter-tight` генерує і `.woff`, і `.woff2` — браузери вантажать тільки woff2,
  тож це не впливає на користувача; можна перейти на `@fontsource-variable/inter-tight` (1 файл замість 3 ваг).
- `chunkSizeWarningLimit: 2000` маскує проблему з pdfmake — після оптимізації повернути ~600.

## 4. Окремо: безпека

✅ Вирішено (етап 6): браузер більше не підключається до MQTT-брокера напряму.
Сервер Nitro тримає одне з'єднання з брокером (`src/server/mqtt-bridge.server.ts`)
з обліковими даними зі змінних оточення під час запуску (`MQTT_URL`, `MQTT_USERNAME`,
`MQTT_PASSWORD`, `MQTT_TOPIC`, `MQTT_RECONNECT_PERIOD`, `MQTT_REJECT_UNAUTHORIZED`)
і передає дані в браузер через SSE (`/api/tanks/stream`). Бібліотеки `mqtt` у клієнті немає.
