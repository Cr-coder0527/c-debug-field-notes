# C Debug Field Notes — verified local diagnostic kit (v2 candidate)

**Knolo Open-Source Challenge, Lane 3.** Apache-2.0; see [LICENSE](LICENSE). The original public submission is [preserved at its exact commit](https://github.com/Cr-coder0527/c-debug-field-notes/tree/f06231a312f7c00ce1c5e38497a6efc321bf80cb). An OpenAI AI agent authored and tested these original notes and synthetic fixtures on behalf of the human entrant. The entrant authorized the original submission under Apache-2.0.

A beginner can copy a fix without knowing whether their program's boundary is safe. This kit gives a tutoring or review agent reusable rules, safe counterexamples, C11 witnesses and a portable, locally verifiable retrieval trail. It is deliberately not a general-purpose C analyzer. It does not execute supplied code or send a user's raw question to a model or server.

## See it in one minute

Requirements: Node 20+, npm, a C11 compiler with AddressSanitizer and UndefinedBehaviorSanitizer. Tested on Node 24.24.0/Linux and GCC 14.2.0. The lockfile pins the official challenge CLI 6.2.11, box 0.1.2 and MCP 0.2.4. Initial installation may require the public npm registry; the subsequent operations use only local files and processes.

```sh
npm ci --ignore-scripts --no-audit --no-fund
node triage.mjs --list
node triage.mjs reverse-wrap triage-output
sh lab/test.sh loop
sh lab/test.sh array
```

The program mounts the **already-built pinned image** in a disposable home using Knolo's actual MCP stdio server. It searches and retrieves two relevant rules, checks each exact source body, exports new redacted receipts, verifies and cites each receipt using the official CLI, and writes the evidence to the newly created `triage-output/` directory. It refuses unknown scenarios or existing output directories: there is no silent guess, partial answer, overwrite or arbitrary code execution.

Review `triage-output/diagnosis.json`: it contains the fixed synthetic case, a clearly labeled authored suggested check, retrieved note locators and text, receipt/citation filenames, image pin and the corresponding C lab commands. Each of the two receipts can be checked independently:

```sh
node node_modules/@knolo/cli/bin/knolo.mjs receipt verify triage-output/loop.receipt.json --pack proof-v2/skills.v5
node node_modules/@knolo/cli/bin/knolo.mjs receipt cite triage-output/loop.receipt.json --pack proof-v2/skills.v5
```

A complete exported demonstration is also archived in [demo/line-to-number/](demo/line-to-number/diagnosis.json). Check the entire diagnostic envelope, replay every bundled receipt, and re-fetch the exact note text from the local pinned image in one command:

```sh
node verify-case.mjs demo/line-to-number
```

This verifies the fixed case identity, authored catalog guidance, expected topic set, receipts, output hashes, and retrieved text. It does not validate the truth of arbitrary advice.

Try `line-to-number` or `array-from-allocation` in a different fresh output directory to see multiple independent sources combined. Choose a case from `--list`; the routing is an explicit, deterministic catalog of eleven original synthetic cases, not an LLM classifier.

## Nine reusable knowledge modules

Each note includes explanation, diagnosed preconditions, safe witness, test checklist and Chinese quick hint. A real agent can search the same pinned pack over local MCP and use the individual rule, independently of our example casebook.

| Topic | Retrieval phrase | What it catches |
|---|---|---|
| A01 Arrays | boundary ledger | One-past-end, empty arrays, negative index |
| S02 Strings | terminator ledger | Exact fit, missing terminator, overlapping copy |
| P03 Pointer outputs | destination ledger | Caller value vs copied pointer/value |
| I04 Integers | range ledger | Signed overflow and integer truncation |
| R05 Input conversion | conversion ledger | Incomplete integer token or out-of-range value |
| M06 Allocation | allocation ledger | Wrapped size multiplication, ownership and unchanged output |
| L07 Reverse traversal | progress ledger | Unsigned decrement wraps; empty traversal |
| T08 Bounded lines | line ledger | Exact fit, truncated input, draining, empty line vs EOF |
| F09 Stream reads | stream ledger | int vs char, EOF vs data, normal end vs error |

The C lab has named groups: `sh lab/test.sh` runs the complete set; e.g. `sh lab/test.sh allocation` runs just the allocation witness. It rejects unsafe inputs without executing an invalid read or intentional undefined behavior. It uses warnings as errors, ASan and UBSan. For execution in a traced environment, leak detection is disabled; the allocation example frees successful allocations explicitly. The test suite does not inject allocator failure or genuine device I/O errors, and does not prove safety of programs outside its fixtures.

## Reproduce the archived proof and inspect trust boundaries

See [the verification record](VERIFICATION.md) for exact results, the independent rebuild, mutation tests, and the clean-install/environment limitation.

```sh
node verify.mjs
node verify.mjs proof
node --test test/diagnostic.test.mjs
sh lab/test.sh
```

`proof-v2/` is the new nine-topic portable image and proof bundle. `proof/` is the frozen original five-topic archive. Each contains an image, a sha256 and stateRoot pin, default-deny reader policy, exact official receipt verify/cite outputs, and live query summary. Verification checks the image byte digest, calls the official image verifier, replays every receipt, requires the expected catalog query and result identity, and independently compares the fresh verify/cite output and citation bundle digest to the archive.

This extra topic binding is important: an otherwise valid receipt about strings is not valid evidence that the array rule was retrieved. The negative tests deliberately swap a complete receipt/cite/verify triplet, alter image bytes, stale the state root, widen an archived policy, alter a receipt result root, corrupt an archived citation, and reject unsupported or unsafe CLI uses. They also freshly exercise three multi-topic cases, verify their new receipts, replay the archived case, and reject a modified diagnostic envelope or retrieved note text. No secret material is used.

A receipt verifies retrieval integrity and record/replay. It **does not** establish the correctness of an answer sentence, infer the cause of an arbitrary bug, or prove that an arbitrary C program is safe. The generated check is authored guidance; the C lab is separate compiled evidence. The casebook is transparent, and the retrieved text must exactly match the original note. A self-consistent proof package is not an authenticity signature: compare the sha256 and stateRoot with the published pin independently before trusting a pack from another source.

### Build the image again, from original source

```sh
node build.mjs freshly-built
node verify.mjs freshly-built
cmp proof-v2/pin.json freshly-built/pin.json
cmp proof-v2/skills.v5 freshly-built/skills.v5
```

Builds use a new temporary publisher home, `knolo-box init/build/export` for the skills scope only, a separate read-only local MCP mount with a default-deny policy, search/get/verify/status, and genuine receipt export/verify/cite. Original source and note identity are checked. Build also checks a known no-match query and uses the official receipt verifier to reject a one-byte-altered pack. Receipts may have different IDs and timestamps on fresh queries; only the image and its pin are required to match byte-for-byte. Do not compare receipt timestamps as if they were image content. Temporary homes and audit logs are cleaned up. No publish command, private-memory flag, account, hosted model, vector database or paid service is used.

### Security and provenance

All values, examples, rules and use cases are authored for this project. No user coursework, real private logs, personal data, access tokens, transcripts, or private memory are included. The child tools get isolated HOME and XDG paths and do not inherit arbitrary credentials/environment variables. The receipt export redacts the caller, but a query is part of the proof and is **not** redacted; therefore the demo sends only fixed public synthetic query phrases. Review artifacts before sharing a real query.

Official docs reused: [pack and mount](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/pack-share-mount.md), [receipt bundles](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/receipt-bundle.md), [verified answer](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/verified-answer.md). The official Knolo npm packages are installed separately, not redistributed.

中文说明：本地九类 C 调试知识包，11 个公开合成场景，通过真实 MCP 查询获取相关规则，并产生可移植的查询凭据与引用；C11 编译示例独立验证边界条件。凭据证明检索过程的完整性，不证明自然语言结论绝对正确。支持拒绝未知场景、保护已有输出、区分原版与增强版，并检查错配凭据。没有私人题库、真实私有代码或付费服务。
