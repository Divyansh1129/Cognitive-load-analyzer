#!/usr/bin/env node
import { Command, InvalidArgumentError } from "commander";
import { analyzeProject } from "../lib/analyzer.js";

function positiveInteger(value) {
  const count = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(count) || count < 1) {
    throw new InvalidArgumentError("expected a positive integer");
  }
  return count;
}

const cli = new Command();
cli
  .name("cla")
  .description("Analyze JavaScript code complexity in the current directory")
  .option("--verbose", "show improvement suggestions")
  .option("--max-lines <count>", "skip files above this line count", positiveInteger)
  .action(options => analyzeProject(options))
  .parse(process.argv);
