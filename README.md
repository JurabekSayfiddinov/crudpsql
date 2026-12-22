# Дониш — CRUD барои машқи D1 ва D2

Node.js 22 ё 24. Дар Terminal аз папкаи лоиҳа npm ci иҷро кунед.
Баъд яке аз се роҳро интихоб кунед. Сайтро дар http://127.0.0.1:3041 кушоед.
Барои қатъ кардани сервер Ctrl+C пахш кунед.

## 1. PGlite
```sh
npm start
```
Маълумот дар папкаи data мемонад. Барои psql яке аз ду роҳи поёнро интихоб кунед. Ҳар база маълумоти алоҳида дорад.

## 2. PostgreSQL 17 дар Mac (Homebrew)
```sh
brew services start postgresql@17
createdb student_crud_lab
DATABASE_URL="postgresql://$(whoami)@localhost:5432/student_crud_lab" npm start
```
createdb танҳо бори аввал лозим аст. Агар сервер парол талаб кунад, URL-ро бо номи корбар ва пароли худ танзим кунед.

Дар Terminal-и дуюм psql student_crud_lab нависед.

## 3. Docker Desktop
```sh
docker run --name student-lab -e POSTGRES_PASSWORD=localdemo -e POSTGRES_DB=student_crud_lab -p 127.0.0.1:5433:5432 -v student_lab_data:/var/lib/postgresql/data -d postgres:17
docker exec student-lab pg_isready -U postgres
```
Вақте ки accepting connections баромад, иҷро кунед.
```sh
DATABASE_URL=postgresql://postgres:localdemo@127.0.0.1:5433/student_crud_lab npm start
```
Барои запускҳои баъдӣ агар контейнер хомӯш бошад docker start student-lab нависед. Барои psql дар Terminal-и дуюм иҷро кунед.
```sh
docker exec -it student-lab psql -U postgres -d student_crud_lab
```

## Машқ
Дар psql фармонҳои зеринро санҷед.
```sql
\d student_demo.students
SELECT * FROM student_demo.students WHERE email IS NULL ORDER BY id LIMIT 5 OFFSET 0;
```
schema.sql ҷадвалро месозад. seed.sql ҳангоми сохтани ҷадвал 8 сабти намунавӣ илова мекунад.
Дар public/app.js функсияи request бо API кор мекунад. Дар server.mjs амалиёти GET, POST, PUT, DELETE ва SQL-ро бинед.
Ин лоиҳа барои машқи маҳаллӣ аст ва авторизатсия надорад.
