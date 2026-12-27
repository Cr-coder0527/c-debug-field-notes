# C Debug Field Notes — verified local knowledge pack

**Knolo Open-Source Challenge, Lane 3.** Released under Apache-2.0; see [LICENSE](LICENSE). An OpenAI AI agent authored and tested the original notes and synthetic fixtures on behalf of the human entrant, who authorized this submission under Apache-2.0.

## Why this pack

A beginning C programmer may fix an example without understanding the boundary condition that made it fail. These five independent notes give a tutoring or code-review agent a specific, safe diagnostic, a counterexample, a repair contract, an English explanation and a concise Chinese hint. A separate C11 demonstration proves representative behavior through compiled assertions without deliberately executing undefined behavior.

An agent can retrieve a specific rule from a pinned image using local MCP over stdio. The portable receipt allows another machine to recheck the retrieval and authorization independently. Receipt verification checks integrity and replay, **not** the correctness of natural-language advice; the compiled C lab is separate evidence. Neither system promises a general C program is free of errors.

| Topic | Search phrase | Practical question |
|---|---|---|
| Arrays A01 | "boundary ledger" | Why must index 3 fail on a 3-element array? |
| Strings S02 | "terminator ledger" | Why does a 4-byte buffer fit sun but not moon? |
| Pointers P03 | "destination ledger" | Why does changing a copied int not update the caller? |
| Integers I04 | "range ledger" | Why must signed overflow be checked before addition? |
| Input R05 | "conversion ledger" | Why is 12x not a complete integer token? |

## Reproduce the archived proof

Requires Node 20+ (tested on Node 24.24.0), npm, and a C11 compiler with AddressSanitizer and UndefinedBehaviorSanitizer. The pinned package-lock records the official challenge CLI 6.2.11, box 0.1.2 and MCP 0.2.4. Npm may need the public registry for the initial dependency installation; the proof replay, build and C test thereafter are local. No account, hosted model, vector database, private memory, or paid service is needed.

```sh
npm ci --ignore-scripts --no-audit --no-fund
node verify.mjs
sh lab/test.sh
```

The verification script checks the full image digest, calls the official image verifier, replays all five exported query receipts, and compares official cite/verify outputs to the archived JSON and to the bundle digest. The C lab compiles with warnings as errors, ASan and UBSan enabled. Leak detection is disabled because this environment prevents LeakSanitizer running under tracing; the lab does not allocate dynamically. It does not test allocation/free behavior.

To generate a fresh image and five new receipts from the original notes:

```sh
node build.mjs freshly-built
node verify.mjs freshly-built
cmp proof/pin.json freshly-built/pin.json
cmp proof/skills.v5 freshly-built/skills.v5
```

Choose a new output directory every build. The script creates temporary publisher and reader homes, uses knolo-box init/build/export for the skills scope only, pins a copy using knolo mount add, starts the official MCP stdio server, tests search/get/verify/status, checks the exact returned note body against the original source, exports redacted receipts, and verifies/cites them locally. It also checks a no-match query and rejects a one-byte-altered image. The temporary publisher/reader configs, logs and homes are not packaged. No publish command is called.

### Inspect a receipt manually

```sh
node node_modules/@knolo/cli/bin/knolo.mjs receipt verify proof/array.receipt.json --pack proof/skills.v5
node node_modules/@knolo/cli/bin/knolo.mjs receipt cite proof/array.receipt.json --pack proof/skills.v5
```

The `proof/` directory contains exact command outputs, the image, the pin and policy, and the script's query-check summary. All five bundles have their caller redacted and queries contain only synthetic diagnostic labels.

## Scope and provenance

The notes and C example are original; all values and programs are authored for this example, not copied from tests, textbooks, private code, user coursework or transcripts. The Knolo packages are installed separately from the public registry and are not redistributed here.

Official command references: [pack and mount guide](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/pack-share-mount.md), [receipt bundles](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/receipt-bundle.md), [verified answer](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/verified-answer.md). The original replay script follows these documented public commands; no upstream source code is bundled.

参赛作品：五类 C 语言常见错误可通过本地知识镜像查证，逐条返回知识来源及可验证的 receipt。编译后的 C 示例另行验证知识规则。没有使用任何私人记忆、真实题库、个人数据或付费服务。作品采用 Apache-2.0 许可，由 AI 智能体编写和测试；参赛主体为授权投稿的个人。
