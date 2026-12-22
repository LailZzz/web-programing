# Лабораторна робота №11 — REST API

Муханов Володимир, КН-42. Дисципліна «Веб-програмування».

Розвиток роботи №10: CRUD, розділення app/server/routes, валідація, фільтрація за статусом і районом, статистика. Дані навчальні, зберігаються в оперативній пам'яті процесу.

## Запуск

```sh
npm ci
npm start
```

Сервер: http://localhost:3000. Для розробки: `npm run dev`. Для тестів: `npm test`. Запити для REST Client або Postman містяться в requests.http.

| Метод | Шлях | Результат |
|---|---|---|
| GET | /api/sensors | 200, масив, необов'язкові status та district |
| GET | /api/sensors/stats | 200, статистика |
| GET | /api/sensors/:id | 200 / 400 / 404 |
| POST | /api/sensors | 201 / 400 |
| PUT | /api/sensors/:id | 200 / 400 / 404 |
| DELETE | /api/sensors/:id | 204 / 400 / 404 |

Доданий датчик отримує ID на сервері. Поля name і district мають бути непорожніми, noiseLevel — числом 0–120, status — active або inactive. PUT замінює всі чотири поля, ID не змінюється.

## Render

Після додавання lab_11 до репозиторію у наявному Web Service змінити Root Directory на `lab_11` (Build Command `npm ci`, Start Command `npm start`). Перевірити CRUD через HTTPS. Після перезапуску зміни в масиві зникають. Локальні перевірки виконано; публічний URL не налаштовано.
