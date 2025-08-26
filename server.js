const express = require("express");
const sql = require("mssql");
const cors = require("cors");

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());

// ================= Test Routes =================
app.get("/", (req, res) => {
  res.send("🚀 Server is running successfully on Railway!");
});

app.get("/api/test", (req, res) => {
  res.json({ message: "Hello from Railway API" });
});

// ================= SQL Server Connection =================
const config = {
  user: process.env.DB_USER || "we25",
  password: process.env.DB_PASS || "r1@25",
  server: process.env.DB_HOST || "41.38.154.186",
  database: process.env.DB_NAME || "WEAS 2025 SQL",
  options: {
    encrypt: false,
    enableArithAbort: true,
  },
  connectionTimeout: 30000,
  requestTimeout: 30000,
};

async function connectDB() {
  try {
    if (!sql.pool) {
      await sql.connect(config);
    }
  } catch (err) {
    console.error("Database connection error:", err.message);
    throw err;
  }
}

// ================= Example API Endpoints =================

// 1. Salaries & Additions
app.post("/salaries_additions", async (req, res) => {
  const { empcode } = req.body;
  if (!empcode) return res.status(400).json({ error: "empcode is required" });

  try {
    await connectDB();
    const result = await sql.query`
      SELECT 
        si.[Salary Item] AS Salary_Item_Name, 
        sa.Add_Amount, 
        sa.Add_Describtion, 
        CONVERT(varchar, sa.Add_Date, 23) AS Add_Date
      FROM Salaries_Additions sa
      INNER JOIN [Salary Items] si 
        ON sa.Salary_Item = si.[Salary Item Ref]
      WHERE sa.Add_Empolyee_Id = ${empcode}
        AND MONTH(sa.Add_Date) = MONTH(GETDATE()) 
        AND YEAR(sa.Add_Date) = YEAR(GETDATE())
    `;
    res.json(result.recordset);
  } catch (err) {
    console.error("Query error:", err.message);
    res.status(500).json({ error: "Database error", details: err.message });
  }
});

// 2. Vacation
app.post("/vacation", async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: "name is required" });

  try {
    await connectDB();
    const result = await sql.query`
      SELECT 
        [Holiday Starting Date] AS Start_Date,
        [Hoiday Period] AS Period,
        Notes
      FROM Agazat
      WHERE [Hoiday Empolyee] = ${name}
    `;

    const data = result.recordset.map((r) => ({
      Start_Date: r["Start_Date"] ? r["Start_Date"].toISOString().split("T")[0] : null,
      Period: r["Period"],
      Notes: r["Notes"],
    }));

    res.json(data);
  } catch (err) {
    console.error("Query error:", err.message);
    res.status(500).json({ error: "Database error", details: err.message });
  }
});

// 3. Service Order
app.post("/service_order", async (req, res) => {
  const { jobId } = req.body;
  if (!jobId) return res.status(400).json({ error: "jobId is required" });

  try {
    await connectDB();
    const result = await sql.query`
      SELECT 
        ServiceOrderNo,
        JobDate,
        InDate,
        [Proformance Date],
        [Date Of Send to Customer],
        [Performance Accept Date],
        [Receive Time],
        OutDate,
        [Return Date] as ReturnDate,
        CustomerName,
        WarantyStatus,
        EngID,
        CAST(Closed AS BIT) AS Closed,
        CAST(Printed AS BIT) AS Printed,
        [Service Order Status],
        SerialNo 
      FROM [Service Orders 2024]
      WHERE JobId = ${jobId}
    `;

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: "JobID not found" });
    }

    const row = result.recordset[0];
    row.Closed = row.Closed === true || row.Closed === 1;
    row.Printed = row.Printed === true || row.Printed === 1;
    res.json(row);
  } catch (err) {
    console.error("Query error:", err.message);
    res.status(500).json({ error: "Database error", details: err.message });
  }
});

// ================= Start Server =================
const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log(`✅ API running on port ${PORT}`));
