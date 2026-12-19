import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { builtinModules } from 'node:module';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
const graph = new Map();
const posix = (p) => p.split(path.sep).join('/');
const relative = (p) => posix(path.relative(root, p));

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(file) : /\.(js|jsx)$/.test(entry.name) ? [file] : [];
  });
}

function exactCase(file) {
  let directory = root;
  for (const part of path.relative(root, file).split(path.sep)) {
    if (!fs.readdirSync(directory).includes(part)) return false;
    directory = path.join(directory, part);
  }
  return true;
}

const manifests = Object.fromEntries(['backend', 'frontend'].map((app) => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, app, 'package.json'), 'utf8'));
  return [app, new Set(Object.keys({ ...pkg.dependencies, ...pkg.devDependencies, ...pkg.optionalDependencies }))];
}));

const files = ['backend/src', 'frontend/src'].flatMap((dir) => walk(path.join(root, dir)));
for (const file of files) {
  const name = relative(file);
  const source = fs.readFileSync(file, 'utf8');
  const dependencies = [];
  const app = name.split('/')[0];
  for (const match of source.matchAll(/(?:from\s*|import\s*\(\s*|import\s*)['"]([^'"\r\n]+)['"]/g)) {
    const specifier = match[1];
    if (!specifier.startsWith('.')) {
      const pkg = specifier.startsWith('@') ? specifier.split('/').slice(0, 2).join('/') : specifier.split('/')[0];
      if (!specifier.startsWith('node:') && !builtinModules.includes(specifier) && !manifests[app].has(pkg)) {
        failures.push(`${name}: dependencia no declarada ${pkg}`);
      }
      continue;
    }
    const base = path.resolve(path.dirname(file), specifier);
    const target = [base, base + '.js', base + '.jsx', path.join(base, 'index.js'), path.join(base, 'index.jsx')]
      .find((candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
    if (!target) { failures.push(`${name}: import inexistente ${specifier}`); continue; }
    if (!target.startsWith(root + path.sep) || !exactCase(target)) {
      failures.push(`${name}: ruta externa o mayúsculas incorrectas ${specifier}`);
      continue;
    }
    const dependency = relative(target);
    dependencies.push(dependency);
    if (name.endsWith('.controller.js') && /(?:\.repository\.js|\/config\/db\.js)$/.test(dependency)) {
      failures.push(`${name}: el controlador debe usar un servicio`);
    }
    if (name.endsWith('.service.js') && /(?:\.controller\.js|\.routes\.js|\/config\/db\.js)$/.test(dependency)) {
      failures.push(`${name}: dependencia contraria a la dirección de capas`);
    }
    if (name.endsWith('.repository.js') && /\.(?:service|controller|routes)\.js$/.test(dependency)) {
      failures.push(`${name}: el repositorio no puede depender de capas superiores`);
    }
    if (name.startsWith('frontend/src/shared/') && /frontend\/src\/(?:features|app)\//.test(dependency)) {
      failures.push(`${name}: shared no debe depender de features ni de app`);
    }
    if (name.startsWith('frontend/src/features/') && dependency.startsWith('frontend/src/app/')) {
      failures.push(`${name}: una funcionalidad no debe depender de la composición de app`);
    }
  }
  graph.set(name, dependencies);
  if (/\.(?:controller|service)\.js$/.test(name) && /\b(?:SELECT\s|INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM)/i.test(source)) {
    failures.push(`${name}: SQL fuera del repositorio`);
  }
  if (name.endsWith('.service.js') && /\b(?:req|res)\./.test(source)) {
    failures.push(`${name}: el servicio depende de Express`);
  }
  if (name.startsWith('backend/') && /\.(?:js)$/.test(name)) {
    const syntax = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    if (syntax.status !== 0) failures.push(`${name}: ${syntax.stderr || syntax.error?.message}`);
  }
}

const visiting = new Set();
const visited = new Set();
function checkCycles(node, stack = []) {
  if (visiting.has(node)) { failures.push(`Dependencia circular: ${[...stack, node].join(' -> ')}`); return; }
  if (visited.has(node)) return;
  visiting.add(node);
  for (const dependency of graph.get(node) || []) checkCycles(dependency, [...stack, node]);
  visiting.delete(node);
  visited.add(node);
}
for (const file of graph.keys()) checkCycles(file);

if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Arquitectura verificada: ${files.length} archivos; imports, capas, dependencias, ciclos y sintaxis del backend correctos.`);
}
