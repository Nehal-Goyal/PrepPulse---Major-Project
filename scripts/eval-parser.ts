import fs from "node:fs";
import path from "node:path";
import { parseResumeText } from "../src/lib/parser";
import {
  DOCX_MIME_TYPE,
  PDF_MIME_TYPE,
  extractTextFromBuffer,
} from "../src/lib/parser/extract-text";

interface EvalRow {
  file: string;
  tp: number;
  fp: number;
  fn: number;
  precision: number;
  recall: number;
  f1: number;
}

function getArg(flag: string, fallback: string): string {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) {
    return process.argv[idx + 1];
  }
  return fallback;
}

async function readResumeText(filePath: string): Promise<string> {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".txt" || ext === ".md") {
    return fs.readFileSync(filePath, "utf8");
  }
  const buffer = fs.readFileSync(filePath);
  if (ext === ".pdf") {
    const { text } = await extractTextFromBuffer(buffer, PDF_MIME_TYPE);
    return text;
  }
  if (ext === ".docx") {
    const { text } = await extractTextFromBuffer(buffer, DOCX_MIME_TYPE);
    return text;
  }
  throw new Error(`Unsupported file extension for ${filePath}`);
}

async function main() {
  const resumesDir = path.resolve(
    getArg("--dir", path.join("tests", "fixtures"))
  );
  const labelsPath = path.resolve(
    getArg("--labels", path.join("scripts", "eval-data", "labels.json"))
  );
  const outCsvPath = path.resolve(
    getArg("--out", path.join("scripts", "eval-results.csv"))
  );

  const labelsRaw = fs.readFileSync(labelsPath, "utf8");
  const labels: Record<string, string[]> = JSON.parse(labelsRaw);

  const rows: EvalRow[] = [];

  for (const [filename, trueSkills] of Object.entries(labels)) {
    const filePath = path.join(resumesDir, filename);
    if (!fs.existsSync(filePath)) {
      console.warn(`Skipping missing file: ${filePath}`);
      continue;
    }

    const text = await readResumeText(filePath);
    const parsed = parseResumeText(text);

    const predictedSet = new Set(parsed.skills.map((s) => s.name.toLowerCase()));
    const truthSet = new Set(trueSkills.map((s) => s.toLowerCase()));

    let tp = 0;
    for (const sk of predictedSet) {
      if (truthSet.has(sk)) tp += 1;
    }
    const fp = predictedSet.size - tp;
    const fn = truthSet.size - tp;

    const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
    const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1 =
      precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

    rows.push({
      file: filename,
      tp,
      fp,
      fn,
      precision,
      recall,
      f1,
    });
  }

  if (rows.length === 0) {
    console.error("No resumes evaluated.");
    process.exit(1);
  }

  const avg = {
    tp: rows.reduce((s, r) => s + r.tp, 0) / rows.length,
    fp: rows.reduce((s, r) => s + r.fp, 0) / rows.length,
    fn: rows.reduce((s, r) => s + r.fn, 0) / rows.length,
    precision: rows.reduce((s, r) => s + r.precision, 0) / rows.length,
    recall: rows.reduce((s, r) => s + r.recall, 0) / rows.length,
    f1: rows.reduce((s, r) => s + r.f1, 0) / rows.length,
  };

  const lines = [
    "file,TP,FP,FN,precision,recall,F1",
    ...rows.map(
      (r) =>
        `${r.file},${r.tp},${r.fp},${r.fn},${r.precision.toFixed(4)},${r.recall.toFixed(
          4
        )},${r.f1.toFixed(4)}`
    ),
    `AVERAGE,${avg.tp.toFixed(2)},${avg.fp.toFixed(2)},${avg.fn.toFixed(
      2
    )},${avg.precision.toFixed(4)},${avg.recall.toFixed(4)},${avg.f1.toFixed(4)}`,
  ];

  fs.mkdirSync(path.dirname(outCsvPath), { recursive: true });
  fs.writeFileSync(outCsvPath, lines.join("\n") + "\n", "utf8");

  console.log(lines.join("\n"));
  console.log(`\nWrote evaluation CSV to ${outCsvPath}`);
}

main().catch((err) => {
  console.error("Evaluation failed:", err);
  process.exit(1);
});
