const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");

const values = new Map();

const memoryStorage = {
  async getItem(key) {
    return values.get(key) ?? null;
  },
  async setItem(key, value) {
    values.set(key, value);
  },
  async removeItem(key) {
    values.delete(key);
  },
  async multiGet(keys) {
    return keys.map((key) => [key, values.get(key) ?? null]);
  },
  async multiSet(entries) {
    for (const [key, value] of entries) values.set(key, value);
  },
  reset() {
    values.clear();
  },
};

const originalLoad = Module._load;
Module._load = function loadWithMemoryStorage(request, parent, isMain) {
  if (request === "@react-native-async-storage/async-storage") {
    return { __esModule: true, default: memoryStorage };
  }
  return originalLoad.call(this, request, parent, isMain);
};

const originalResolve = Module._resolveFilename;
Module._resolveFilename = function resolveTypeScript(request, parent, isMain, options) {
  if (request.startsWith(".") && parent) {
    const base = path.resolve(path.dirname(parent.filename), request);
    const candidates = path.extname(base)
      ? [base]
      : [`${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
    }
  }
  return originalResolve.call(this, request, parent, isMain, options);
};

function compileTypeScript(module, filename) {
  const source = fs.readFileSync(filename, "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: {
      esModuleInterop: true,
      jsx: ts.JsxEmit.ReactJSX,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: filename,
  }).outputText;
  module._compile(output, filename);
}

require.extensions[".ts"] = compileTypeScript;
require.extensions[".tsx"] = compileTypeScript;

module.exports = { memoryStorage };
