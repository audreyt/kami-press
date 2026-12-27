#!/usr/bin/env bun
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { BROWSER_QA_VIEWPORTS, resolveChrome, runBrowserQa } from "../engine/browser_qa";
import { accentHexOf } from "../engine/color";
import { deskCheck } from "../engine/desk_check";
import { verifyIssue } from "../engine/gates";
import type { DeliveryProof, EvidenceBundle, IssueStructure } from "../engine/types";
import {
  assertRunSeal,
  collectEvidence,
  composeDesk,
  confirmSend,
  initWorkspace,
  loadPriorArchiveHtmls,
  loadPressConfig,
  prepareDesk,
  recordDelivery,
  stageIssue,
} from "../engine/workspace";
import { auditDirectory, loadDenylist } from "../scripts/pii-audit";

function usage(exitCode = 2): never {
  console.error(
    [
      "Usage: kami-press <command> [args]",
      "",
      "Commands:",
      "  init <home> [--name <title>] [--motto <text>] [--lang <code>] [--cadence daily|weekly|custom]",
      "  collect <home> --target YYYY-MM-DD [--run <id>]",
      "  desk <home> --run <id> [--evidence <file>]",
      "  compose <home> --run <id> [--copy <file>] [--structure <file>]",
      "  verify <home> <html-file> [--run <id>] [--evidence <file>] [--preflight] [--json]",
      "  browser-qa <home> <html-file> [--chrome <path>] [--jobs <1-5>] [--timeout <seconds>] [--json]",
      "  stage <home> <html-file> --target YYYY-MM-DD --issue <N> [--evidence <file>] [--run <id>]",
      "  confirm-send <home> --staged <file> --i-am-the-keeper --confirm SEND-ISSUE-<N>",
      "  record-delivery <home> --issue <N> --target YYYY-MM-DD --sha256 <hex> [--send-receipt <id>] [--platform-record <id>] [--endpoint-confirm <id>] [--evidence <file>]",
      "  audit-pii [dir] [--denylist <file>]",
    ].join("\n"),
  );
  process.exit(exitCode);
}

function argValue(args: readonly string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx < 0 || idx + 1 >= args.length) return undefined;
  return args[idx + 1];
}

function requireArg(args: readonly string[], flag: string): string {
  const val = argValue(args, flag);
  if (!val) {
    console.error(`Missing required option: ${flag}`);
    usage(2);
  }
  return val;
}

async function main(): Promise<number> {
  const argv = process.argv.slice(2);
  const cmd = argv[0];
  if (!cmd || cmd === "--help" || cmd === "-h") usage(0);

  const rest = argv.slice(1);

  switch (cmd) {
    case "init": {
      const home = rest[0];
      if (!home) usage(2);
      const name = argValue(rest, "--name");
      const motto = argValue(rest, "--motto");
      const language = argValue(rest, "--lang");
      const cadenceRaw = argValue(rest, "--cadence");
      const cadence =
        cadenceRaw === "daily" || cadenceRaw === "weekly" || cadenceRaw === "custom"
          ? cadenceRaw
          : undefined;
      const res = initWorkspace(home, {
        ...(name !== undefined ? { name } : {}),
        ...(motto !== undefined ? { motto } : {}),
        ...(language !== undefined ? { language } : {}),
        ...(cadence !== undefined ? { cadence } : {}),
      });
      console.log(JSON.stringify({ ok: true, home: resolve(home), created: res.created }));
      return 0;
    }

    case "collect": {
      const home = rest[0];
      if (!home) usage(2);
      const targetDate = requireArg(rest, "--target");
      const runId = argValue(rest, "--run");
      const res = collectEvidence(home, {
        targetDate,
        ...(runId !== undefined ? { runId } : {}),
      });
      console.log(
        JSON.stringify({
          ok: true,
          issue: res.issue,
          cutoff_ms: res.bundle.cutoff_ms,
          items: res.bundle.items.length,
          outPath: res.outPath,
        }),
      );
      return 0;
    }

    case "desk": {
      const home = rest[0];
      if (!home) usage(2);
      const runId = requireArg(rest, "--run");
      const evidencePath = argValue(rest, "--evidence");
      const res = prepareDesk(home, {
        runId,
        ...(evidencePath !== undefined ? { evidencePath } : {}),
      });
      console.log(JSON.stringify({ ok: true, ...res }));
      return 0;
    }

    case "compose": {
      const home = rest[0];
      if (!home) usage(2);
      const runId = requireArg(rest, "--run");
      const copyPath = argValue(rest, "--copy");
      const structurePath = argValue(rest, "--structure");
      const res = composeDesk(home, {
        runId,
        ...(copyPath !== undefined ? { copyPath } : {}),
        ...(structurePath !== undefined ? { structurePath } : {}),
      });
      // The writer hears of everything at once: the gates' failures and the desk check's lines.
      const ok = res.report.mayShip && res.desk.went !== "returned";
      console.log(
        JSON.stringify({
          ok,
          draftPath: res.draftPath,
          structurePath: res.structurePath,
          copyPath: res.copyPath,
          passed: res.report.passed,
          mayShip: res.report.mayShip,
          failures: res.report.failures,
          desk_check: res.desk,
        }),
      );
      return ok ? 0 : 1;
    }

    case "verify": {
      const home = rest[0];
      const htmlPath = rest[1];
      if (!home || !htmlPath || !existsSync(htmlPath)) {
        console.error("verify requires <home> and an existing <html-file>");
        return 2;
      }
      const homeRoot = resolve(home);
      const runId = argValue(rest, "--run");
      if (runId !== undefined) {
        assertRunSeal(homeRoot, runId);
      }
      const explicitEvPath = argValue(rest, "--evidence");
      if (explicitEvPath && !existsSync(resolve(explicitEvPath))) {
        console.error(`Missing evidence bundle: ${resolve(explicitEvPath)}`);
        return 2;
      }
      const autoEvPath =
        !explicitEvPath && runId ? join(homeRoot, "runs", runId, "evidence", "index.json") : undefined;
      if (autoEvPath && !existsSync(autoEvPath)) {
        console.error(`Missing frozen evidence bundle for run "${runId}": ${autoEvPath}`);
        return 2;
      }
      const evPath = explicitEvPath ? resolve(explicitEvPath) : autoEvPath;
      const config = loadPressConfig(homeRoot);
      const issueHtml = readFileSync(resolve(htmlPath), "utf8");
      const evidence = evPath
        ? (JSON.parse(readFileSync(evPath, "utf8")) as EvidenceBundle)
        : undefined;
      const priorHtmls = loadPriorArchiveHtmls(homeRoot);
      const structurePath =
        runId !== undefined ? join(homeRoot, "runs", runId, "desk", "structure.json") : undefined;
      const structure =
        structurePath !== undefined && existsSync(structurePath)
          ? (JSON.parse(readFileSync(structurePath, "utf8")) as IssueStructure)
          : undefined;
      const allowPreflight = rest.includes("--preflight");
      const jsonOut = rest.includes("--json");

      const report = verifyIssue({
        issueHtml,
        config,
        priorHtmls,
        allowPreflight,
        ...(evidence !== undefined ? { evidence } : {}),
        ...(structure !== undefined ? { structure } : {}),
      });

      const desk = evidence !== undefined ? deskCheck(issueHtml, config, evidence) : undefined;

      if (jsonOut) {
        console.log(
          JSON.stringify({ ...report, ...(desk ? { desk_check: { verdict: desk.verdict, lines: desk.lines } } : {}) }, null, 2),
        );
      } else {
        for (const check of report.checks) {
          console.log(`${check.passed ? "PASS" : "FAIL"}  ${check.name} — ${check.detail}`);
        }
        // The desk check advises. Whether a version is returned to the writer is decided by compose.
        for (const line of desk?.lines ?? []) console.log(`DESK  ${line}`);
        console.log(`\nmayShip=${report.mayShip} identity=${report.artifactIdentity.slice(0, 16)}...`);
      }
      return report.mayShip ? 0 : 1;
    }

    case "browser-qa": {
      const home = rest[0];
      const htmlPath = rest[1];
      if (!home || !htmlPath || !existsSync(htmlPath)) {
        console.error("browser-qa requires <home> and an existing <html-file>");
        return 2;
      }
      const jobs = Number(argValue(rest, "--jobs") ?? 2);
      if (!Number.isInteger(jobs) || jobs < 1 || jobs > BROWSER_QA_VIEWPORTS.length) {
        console.error(`Invalid --jobs (1-${BROWSER_QA_VIEWPORTS.length})`);
        return 2;
      }
      const timeoutSeconds = Number(argValue(rest, "--timeout") ?? 60);
      if (!Number.isFinite(timeoutSeconds) || timeoutSeconds <= 0 || timeoutSeconds > 3600) {
        console.error("Invalid --timeout seconds (above 0, at most 3600)");
        return 2;
      }
      const homeRoot = resolve(home);
      const config = loadPressConfig(homeRoot);
      const priorAccents = loadPriorArchiveHtmls(homeRoot)
        .slice(-config.design.reuse_after_issues)
        .map(accentHexOf)
        .filter((hex): hex is string => hex !== null);
      const report = await runBrowserQa({
        htmlPath,
        config,
        priorAccents,
        chromePath: resolveChrome(argValue(rest, "--chrome")),
        jobs,
        timeoutMs: timeoutSeconds * 1000,
      });

      if (rest.includes("--json")) {
        console.log(JSON.stringify(report, null, 2));
      } else {
        for (const { viewport, passed, problems, evidence } of report.viewports) {
          const detail = passed
            ? `gate PASS, ${evidence!.settled.images.length} image(s) decoded, ${evidence!.settled.fonts.length} font face(s) settled`
            : problems.join("; ");
          console.log(`${passed ? "PASS" : "FAIL"}  ${viewport.width}x${viewport.height} — ${detail}`);
        }
        const passedCount = report.viewports.filter((verdict) => verdict.passed).length;
        const browser = report.viewports.find((verdict) => verdict.evidence)?.evidence?.browser ?? "no browser answered";
        console.log(`\nbrowser-qa=${report.passed ? "PASS" : "FAIL"} ${passedCount}/${report.viewports.length} viewports (${browser})`);
      }
      return report.passed ? 0 : 1;
    }

    case "stage": {
      const home = rest[0];
      const htmlPath = rest[1];
      if (!home || !htmlPath) usage(2);
      const targetDate = requireArg(rest, "--target");
      const issue = Number(requireArg(rest, "--issue"));
      if (!Number.isSafeInteger(issue) || issue < 1) {
        console.error("Invalid --issue number");
        return 2;
      }
      const evidencePath = argValue(rest, "--evidence");
      const runId = argValue(rest, "--run");
      const res = stageIssue(home, {
        draftPath: htmlPath,
        targetDate,
        issue,
        ...(evidencePath !== undefined ? { evidencePath } : {}),
        ...(runId !== undefined ? { runId } : {}),
      });
      console.log(
        JSON.stringify({
          ok: true,
          staged: res.stagedHtmlPath,
          receipt: res.stageReceiptPath,
          sha256: res.receipt.sha256,
          artifact_identity: res.receipt.artifact_identity,
        }),
      );
      return 0;
    }

    case "confirm-send": {
      const home = rest[0];
      if (!home) usage(2);
      const stagedPath = requireArg(rest, "--staged");
      const confirm = requireArg(rest, "--confirm");
      const iAmTheKeeper = rest.includes("--i-am-the-keeper");
      const res = confirmSend(home, { stagedPath, iAmTheKeeper, confirm });
      console.log(JSON.stringify({ ok: true, ...res }));
      return 0;
    }

    case "record-delivery": {
      const home = rest[0];
      if (!home) usage(2);
      const issue = Number(requireArg(rest, "--issue"));
      if (!Number.isSafeInteger(issue) || issue < 1) {
        console.error("Invalid --issue number");
        return 2;
      }
      const targetDate = requireArg(rest, "--target");
      const sha256 = requireArg(rest, "--sha256");
      const send_receipt = argValue(rest, "--send-receipt");
      const platform_record = argValue(rest, "--platform-record");
      const endpoint_confirm = argValue(rest, "--endpoint-confirm");
      const evidencePath = argValue(rest, "--evidence");
      const proof: DeliveryProof = {
        ...(send_receipt !== undefined ? { send_receipt } : {}),
        ...(platform_record !== undefined ? { platform_record } : {}),
        ...(endpoint_confirm !== undefined ? { endpoint_confirm } : {}),
      };
      const res = recordDelivery(home, {
        issue,
        targetDate,
        sha256,
        proof,
        ...(evidencePath !== undefined ? { evidencePath } : {}),
      });
      console.log(JSON.stringify({ ok: true, status: res.record.status, recordPath: res.recordPath }));
      return 0;
    }

    case "audit-pii": {
      const dir = rest[0] && !rest[0].startsWith("-") ? rest[0] : ".";
      const denyFile = argValue(rest, "--denylist") ?? process.env["KAMI_PRESS_PII_DENYLIST"];
      const denylist = denyFile ? loadDenylist(denyFile) : [];
      const findings = auditDirectory(resolve(dir), { denylist });
      if (findings.length > 0) {
        for (const f of findings) {
          console.error(`PII/LEAK  ${f.file}:${f.line} [${f.rule}] ${f.excerpt}`);
        }
        return 1;
      }
      console.log(`audit-pii: clean (0 findings across ${resolve(dir)})`);
      return 0;
    }

    default:
      console.error(`Unknown command: ${cmd}`);
      usage(2);
  }
}

try {
  process.exit(await main());
} catch (error: unknown) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
