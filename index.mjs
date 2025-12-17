import 'dotenv/config'; // Load environment variables first
import express from "express";
import pool from "./db.js";
import expressLayouts from "express-ejs-layouts";

const app = express();

app.set("view engine", "ejs");
app.use(expressLayouts);
app.set("layout", "layout");

app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));


// HOME → redirect
app.get("/", (req, res) => {
  res.redirect("/authors");
});


// ----------------------------
// AUTHORS LIST
// ----------------------------
app.get("/authors", async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM q_authors ORDER BY lastName");
  res.render("authors/list", { authors: rows });
});

// NEW AUTHOR FORM
app.get("/authors/new", (req, res) => {
  res.render("authors/new");
});

// ADD AUTHOR
app.post("/authors/new", async (req, res) => {
  const sql = `
    INSERT INTO q_authors (firstName, lastName, dob, dod, sex, profession, country, portrait, biography)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  const params = [
    req.body.firstName, req.body.lastName, req.body.dob,
    req.body.dod || null, req.body.sex, req.body.profession,
    req.body.country, req.body.portrait, req.body.biography
  ];

  await pool.query(sql, params);
  res.redirect("/authors");
});


// EDIT AUTHOR FORM
app.get("/authors/edit/:id", async (req, res) => {
  const [rows] = await pool.query(
    `SELECT *,
      DATE_FORMAT(dob, '%Y-%m-%d') AS dobISO,
      DATE_FORMAT(dod, '%Y-%m-%d') AS dodISO
     FROM q_authors WHERE authorId = ?`,
    [req.params.id]
  );

  res.render("authors/edit", { author: rows[0] });
});

// UPDATE AUTHOR
app.post("/authors/edit/:id", async (req, res) => {
  const sql = `
    UPDATE q_authors
    SET firstName=?, lastName=?, dob=?, dod=?, sex=?, profession=?, country=?, portrait=?, biography=?
    WHERE authorId=?
  `;
  const params = [
    req.body.firstName, req.body.lastName, req.body.dob,
    req.body.dod || null, req.body.sex, req.body.profession,
    req.body.country, req.body.portrait, req.body.biography,
    req.params.id
  ];

  await pool.query(sql, params);
  res.redirect("/authors");
});

// DELETE AUTHOR
app.get("/authors/delete/:id", async (req, res) => {
  await pool.query("DELETE FROM q_authors WHERE authorId = ?", [req.params.id]);
  res.redirect("/authors");
});


// ----------------------------
// QUOTES LIST 
// ----------------------------
app.get("/quotes", async (req, res) => {
  const [rows] = await pool.query(`
    SELECT q.quoteId, q.quote, q.category,
           a.firstName, a.lastName
    FROM q_quotes q
    JOIN q_authors a ON q.authorId = a.authorId
    ORDER BY q.quoteId DESC
  `);

  res.render("quotes/list", { quotes: rows });
});

// NEW QUOTE FORM
app.get("/quotes/new", async (req, res) => {
  const [authors] = await pool.query("SELECT * FROM q_authors ORDER BY lastName");
  const [categories] = await pool.query("SELECT * FROM q_categories");

  res.render("quotes/new", { authors, categories });
});

// ADD QUOTE
app.post("/quotes/new", async (req, res) => {
  await pool.query(
    "INSERT INTO q_quotes (quote, authorId, category, likes) VALUES (?, ?, ?, 0)",
    [req.body.quote, req.body.authorId, req.body.category]
  );
  res.redirect("/quotes");
});

// EDIT QUOTE FORM
app.get("/quotes/edit/:id", async (req, res) => {
  const [[quote]] = await pool.query("SELECT * FROM q_quotes WHERE quoteId = ?", [req.params.id]);
  const [authors] = await pool.query("SELECT * FROM q_authors ORDER BY lastName");
  const [categories] = await pool.query("SELECT * FROM q_categories");

  res.render("quotes/edit", { quote, authors, categories });
});

// UPDATE QUOTE
app.post("/quotes/edit/:id", async (req, res) => {
  await pool.query(
    "UPDATE q_quotes SET quote=?, authorId=?, category=? WHERE quoteId=?",
    [req.body.quote, req.body.authorId, req.body.category, req.params.id]
  );
  res.redirect("/quotes");
});

// DELETE QUOTE
app.get("/quotes/delete/:id", async (req, res) => {
  await pool.query("DELETE FROM q_quotes WHERE quoteId = ?", [req.params.id]);
  res.redirect("/quotes");
});


// START SERVER
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
