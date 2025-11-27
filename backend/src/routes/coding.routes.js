const express = require("express");
const router = express.Router();

const codingController = require("../controllers/coding.controller");

const { authenticate } = require("../middlewares/auth.middleware");
const { exec } = require("child_process");
const fs = require("fs");
const path = require("path");

/* =========================================================
   🔐 AUTH REQUIRED
========================================================= */
router.use(authenticate);

/* =========================================================
   🧪 QUICK SANDBOX RUNNER (SAFER AND PRIORITIZED)
   MUST COME BEFORE /:sessionId/run
========================================================= */
router.post("/run", async (req, res) => {
  try {
    const { language, code, stdin } = req.body;

    if (!code) {
      return res.status(400).json({
        ok: false,
        stdout: "",
        stderr: "Code is required",
      });
    }

    const tmpDir = path.join(__dirname, "..", "..", "tmp");
    if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });

    const timestamp = Date.now();
    let filePath = "";
    let command = "";

    /* =========================================================
       🐍 PYTHON
    ========================================================= */
    if (language === "python") {
      filePath = path.join(tmpDir, `code_${timestamp}.py`);
      fs.writeFileSync(filePath, code);
      command = process.platform === "win32" ? `py "${filePath}"` : `python "${filePath}"`;
    }

    /* =========================================================
       🟨 JAVASCRIPT
    ========================================================= */
    else if (["javascript", "node", "nodejs"].includes(language)) {
      filePath = path.join(tmpDir, `code_${timestamp}.js`);
      fs.writeFileSync(filePath, code);
      command = `node "${filePath}"`;
    }

    /* =========================================================
       🇨 C & C++
    ========================================================= */
    else if (language === "c" || language === "cpp" || language === "c++") {
      const ext = language === "c" ? "c" : "cpp";
      filePath = path.join(tmpDir, `code_${timestamp}.${ext}`);
      fs.writeFileSync(filePath, code);
      const exe = path.join(tmpDir, `exec_${timestamp}${process.platform === "win32" ? ".exe" : ""}`);
      command = `${language === "c" ? "gcc" : "g++"} "${filePath}" -o "${exe}" && "${exe}"`;
    }

    /* =========================================================
       ☕ JAVA
    ========================================================= */
    else if (language === "java") {
      const workDir = path.join(tmpDir, `java_${timestamp}`);
      fs.mkdirSync(workDir, { recursive: true });
      filePath = path.join(workDir, "Main.java");
      fs.writeFileSync(filePath, code);
      command = `cd "${workDir}" && javac Main.java && java Main`;
    }

    /* =========================================================
       ❌ UNSUPPORTED LANGUAGE
    ========================================================= */
    else {
      return res.status(400).json({
        ok: false,
        stdout: "",
        stderr: `Unsupported language: ${language}`,
      });
    }
    
    /* =========================================================
       ▶ EXECUTE CODE
    ========================================================= */
    exec(
      command,
      { timeout: 8000, maxBuffer: 1024 * 500 },
      (err, stdout, stderr) => {
        try {
          fs.existsSync(filePath) && fs.unlinkSync(filePath);
        } catch {}

        if (err) {
          return res.json({
            ok: true,
            stdout: stdout || "",
            stderr: stderr || err.message || "Execution error",
          });
        }

        res.json({
          ok: true,
          stdout: stdout || "",
          stderr: stderr || "",
        });
      }
    );
  } catch (error) {
    console.error("Runner error:", error);
    res.status(500).json({
      ok: false,
      stdout: "",
      stderr: error.message || "Failed to run code",
    });
  }
});

/* =========================================================
   🧑‍💻 Coding Workspace API
========================================================= */
router.get("/", codingController.getCodingSessions);
router.post("/", codingController.createCodingSession);

router.post("/:sessionId/run", codingController.runCode);
router.post("/:sessionId/submit", codingController.submitCode);

router.post("/:sessionId/ai-assist", codingController.getAIAssistance);

module.exports = router;
