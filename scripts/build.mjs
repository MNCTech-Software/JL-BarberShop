import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const isGitHubActions = process.env.GITHUB_ACTIONS === "true";
const repoName = "JL-BarberShop";
const basePath = `/${repoName}`;

const nextBin = path.join(rootDir, "node_modules", "next", "dist", "bin", "next");

function runNextBuild() {
  const result = spawnSync(process.execPath, [nextBin, "build"], {
    cwd: rootDir,
    stdio: "inherit",
    env: process.env,
  });

  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

if (!isGitHubActions) {
  runNextBuild();
  process.exit(0);
}

const backupDir = path.join(rootDir, ".static-export-backup");
const isolatedEntries = [
  {
    src: path.join(rootDir, "src", "app", "api"),
    backup: path.join(backupDir, "api"),
  },
  {
    src: path.join(rootDir, "src", "middleware.ts"),
    backup: path.join(backupDir, "middleware.ts"),
  },
];

let restored = false;

function restoreIsolatedEntries() {
  if (restored) return;
  restored = true;

  for (const entry of isolatedEntries) {
    if (fs.existsSync(entry.backup) && !fs.existsSync(entry.src)) {
      fs.renameSync(entry.backup, entry.src);
    }
  }

  if (fs.existsSync(backupDir)) {
    fs.rmSync(backupDir, { recursive: true, force: true });
  }
}

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    restoreIsolatedEntries();
    process.exit(1);
  });
}

function prefixPath(rawPath) {
  if (typeof rawPath !== "string" || !rawPath) return rawPath;
  if (/^(https?:)?\/\//i.test(rawPath)) return rawPath;
  const normalized = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
  if (normalized === basePath || normalized.startsWith(`${basePath}/`)) {
    return normalized;
  }
  return `${basePath}${normalized}`;
}

try {
  // Garante isolamento limpo de rotas de API e middleware durante o export estático
  if (fs.existsSync(backupDir)) {
    fs.rmSync(backupDir, { recursive: true, force: true });
  }
  fs.mkdirSync(backupDir, { recursive: true });

  for (const entry of isolatedEntries) {
    if (fs.existsSync(entry.src)) {
      fs.renameSync(entry.src, entry.backup);
    }
  }

  // Limpa artefatos anteriores de .next para evitar tipos gerados apontando para src/app/api
  const nextDir = path.join(rootDir, ".next");
  if (fs.existsSync(nextDir)) {
    fs.rmSync(nextDir, { recursive: true, force: true });
  }

  runNextBuild();

  const outDir = path.join(rootDir, "out");
  if (!fs.existsSync(outDir)) {
    throw new Error("Diretório 'out' não foi gerado pelo Next.js.");
  }

  // Ajusta manifest.json da saída estática para respeitar o basePath do GitHub Pages
  const outManifestPath = path.join(outDir, "manifest.json");
  if (fs.existsSync(outManifestPath)) {
    const manifest = JSON.parse(fs.readFileSync(outManifestPath, "utf8"));
    manifest.start_url = `${basePath}/`;
    manifest.scope = `${basePath}/`;
    if (Array.isArray(manifest.icons)) {
      manifest.icons = manifest.icons.map((icon) => ({
        ...icon,
        src: prefixPath(icon.src),
      }));
    }
    fs.writeFileSync(outManifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  }

  // Garante arquivo vazio .nojekyll na pasta final para servir /_next/* no GitHub Pages
  fs.writeFileSync(path.join(outDir, ".nojekyll"), "", "utf8");
} finally {
  restoreIsolatedEntries();
}
