import express from "express";
import { readFileSync } from "node:fs";
import pg from "pg";
import { PGlite } from "@electric-sql/pglite";

const url = process.env.DATABASE_URL;
const db = url
  ? new pg.Client({ connectionString: url })
  : new PGlite("./data");
if (url) await db.connect();
const sql = (file) => readFileSync(file, "utf8");
const query = async (s, p) => (await db.query(s, p)).rows;
const [state] = await query(
  "SELECT to_regclass('student_demo.students') IS NULL AS fresh",
);
await db.query("BEGIN");
try {
  if (url) await db.query(sql("schema.sql"));
  else await db.exec(sql("schema.sql"));
  if (state.fresh) await query(sql("seed.sql"));
  await db.query("COMMIT");
} catch (e) {
  await db.query("ROLLBACK");
  throw e;
}

const app = express();
app.use(express.static("public"), express.json());
const route = "/api/students";
app.get(route, async ({ query: q }, res) => {
  const page = Math.max(1, parseInt(q.page) || 1);
  const sort =
    new Map([
      ["name", "surname, name, id"],
      ["young", "age, id"],
      ["old", "age DESC, id"],
    ]).get(q.sort) || "id DESC";
  const filter =
    new Map([
      ["active", "is_active"],
      ["inactive", "NOT is_active"],
      ["missing", "email IS NULL"],
    ]).get(q.filter) || "TRUE";
  const where =
    " FROM student_demo.students WHERE (name || ' ' || surname || ' ' || COALESCE(city,'') || ' ' || COALESCE(email,'')) ILIKE $1 AND " +
    filter;
  const term = "%" + (q.search || "") + "%";
  const [stats] = await query(
    "SELECT count(*)::int AS total, count(*) FILTER(WHERE is_active)::int AS active" +
      where,
    [term],
  );
  const rows = await query(
    "SELECT *" + where + " ORDER BY " + sort + " LIMIT $2 OFFSET $3",
    [term, 5, (page - 1) * 5],
  );
  res.json({ ...stats, rows });
});
app.param("id", (req, res, next) =>
  /^\d{1,9}$/.test(req.params.id) ? next() : res.sendStatus(400),
);
async function write(req, res) {
  const edit = req.method === "PUT";
  const { name, surname, age, city, email, gender, is_active } = req.body || {};
  const clean = (x) => (typeof x === "string" ? x.trim() : "");
  if (
    !clean(name) ||
    !clean(surname) ||
    !Number.isInteger(age) ||
    age < 1 ||
    age > 120 ||
    typeof is_active !== "boolean" ||
    (email && !/^\S+@\S+\.\S+$/.test(email))
  )
    return res.status(400).json({ error: "Маълумотро санҷед." });
  const values = [
    clean(name),
    clean(surname),
    age,
    clean(city) || null,
    clean(email).toLowerCase() || null,
    gender || null,
    is_active,
  ];
  if (edit) values.push(req.params.id);
  const [row] = await query(
    edit
      ? "UPDATE student_demo.students SET name=$1,surname=$2,age=$3,city=$4,email=$5,gender=$6,is_active=$7 WHERE id=$8 RETURNING *"
      : "INSERT INTO student_demo.students(name,surname,age,city,email,gender,is_active) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *",
    values,
  );
  if (!row) return res.sendStatus(404);
  res.status(edit ? 200 : 201).json(row);
}
app.post(route, write);
app.put(route + "/:id", write);
app.delete(route + "/:id", async (req, res) => {
  const rows = await query(
    "DELETE FROM student_demo.students WHERE id=$1 RETURNING id",
    [req.params.id],
  );
  res.sendStatus(rows.length ? 204 : 404);
});
app.use((e, req, res, next) => {
  console.error(e.message);
  res
    .status(e.code === "23505" ? 409 : 400)
    .json({
      error:
        e.code === "23505"
          ? "Ин email аллакай сабт шудааст."
          : "Амалиёт иҷро нашуд.",
    });
});
app.listen(3041, "127.0.0.1", () => console.log("http://127.0.0.1:3041"));
