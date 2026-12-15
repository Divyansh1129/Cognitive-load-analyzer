import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("../bin/index.js", import.meta.url));

function run(cwd, ...args) {
  const result = spawnSync(process.execPath, [cli, ...args], { cwd, encoding: "utf8", timeout: 10_000 });
  if (result.error) throw result.error;
  return result;
}

test("the installed entrypoint advertises the documented options", () => {
  const result = run(tmpdir(), "--help");
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Usage: cla/);
  assert.match(result.stdout, /--verbose/);
  assert.match(result.stdout, /--max-lines/);
});

test("cla analyzes a local fixture and forwards verbose and max-lines options", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "cla-test-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  writeFileSync(join(cwd, "short.js"), "function greet() { return 1; }");
  writeFileSync(join(cwd, "longer.js"), "function longer() {\n  return 2;\n}");

  const plain = run(cwd);
  assert.equal(plain.status, 0, plain.stderr);
  assert.match(plain.stdout, /short\.js/);
  assert.match(plain.stdout, /longer\.js/);
  assert.doesNotMatch(plain.stdout, /Suggestions:/);

  const filtered = run(cwd, "--verbose", "--max-lines=1");
  assert.equal(filtered.status, 0, filtered.stderr);
  assert.match(filtered.stdout, /short\.js/);
  assert.match(filtered.stdout, /Functions: 1/);
  assert.match(filtered.stdout, /Suggestions:/);
  assert.doesNotMatch(filtered.stdout, /longer\.js/);
});

test("invalid line limits are rejected before files are analyzed", () => {
  for (const value of ["0", "-1", "1.5", "nope", "9007199254740992"]) {
    const result = run(tmpdir(), `--max-lines=${value}`);
    assert.notEqual(result.status, 0, value);
    assert.match(result.stderr, /positive integer/, value);
  }
});
