# Candidate v2 verification record

Verified on Linux, Node 24.24.0, GCC 14.2.0 (C11), with the previously installed lockfile dependency set; all 11 installed package versions match the committed lockfile, including official @knolo/box 0.1.2, @knolo/cli 6.2.11, and @knolo/mcp 0.2.4. Fresh cache-only npm installation on this machine was blocked by a missing cached zod tarball; an attempted clean public-registry install was blocked by DNS (EAI_AGAIN). No install scripts, npm publishing, paid services, or user secrets were used. This is not a claim that fresh dependency installation was retested successfully. The initial npm installation for the original submission was already completed; the upgraded test and build steps themselves run locally with the same installed versions.

## Results

| Check | Result |
|---|---|
| Original published base f06231a312f7c00ce1c5e38497a6efc321bf80cb | 35/35 Git file blob identities matched; the original five archived bundles still replay |
| Fresh candidate build | Nine actual topic queries via official MCP stdio; each exact note body matched; all nine redacted receipt export/verify/cite workflows passed |
| Independent new build in another temporary directory | Pin JSON and V5 image byte-for-byte identical, all nine fresh receipts replayed |
| New archive verification | 9/9 topic-bound receipt bundles; exact official verify/cite JSON and bundle digest matched |
| CLI integration / integrity suite | 17/17 passed, 0 skipped, 0 failed |
| Portable demo | Two real topic receipts for line-to-number independently replayed, exact note objects re-fetched from the pinned image, diagnostic envelope verified |
| C11 lab | 81 independent assertions passed with warnings as errors, ASan and UBSan, versus original 38 |
| Safe C mutations | Four disposable independently modified implementations rejected by intended assertions: allocation overflow precheck, reverse order, line rejection status, stream EOF status. No mutant deliberately performs an invalid read. |
| Misbound receipt negative example | The original verifier accepted a genuine string receipt/cite/verify triplet renamed as array evidence; the new verifier rejected the identical disposable legacy mutation before replay. |

The Node suite includes original and new archive replay, stale-pin and changed-image rejection, widened-policy rejection, corrupted receipt result root rejected by official replay, corrupted archived citation detection, valid-but-mislabelled receipt rejection, unknown case and output overwrite refusal, three genuine live two-topic diagnoses, legacy image refusal for a new topic with partial-output cleanup, complete multi-topic envelope replay, and rejection of altered guidance or retrieved note text.

```text
node --test test/diagnostic.test.mjs
tests 17
pass 17
fail 0
cancelled 0
skipped 0
todo 0

sh lab/test.sh
81 independent C assertions passed
```

## Candidate pin

- SHA-256: `5db643604edd6840146b222aa8870f1465608192782372f4b8cc5384dc19c262`
- State root: `sha256-e87f9298add44e7622dfc0d29ab50b46908d2c0457edab91a9e6915f681c355c`

The original image, proof files and pin under `proof/` remain byte-for-byte unchanged. Candidate proof is in `proof-v2/`, and a complete independently checkable two-rule demonstration lives in `demo/line-to-number/`. No claim is made that receipts prove the truth of advice, that every C program is safe, or that these tests ran on Windows or macOS. Device I/O error and allocator failure were not artificially injected; sanitizers ran with leak detection disabled in the traced environment.

## Reproduction

Follow [README](README.md), including the actual Knolo packages, initial dependency install, local proof replay and C lab. The casebook only routes fixed public synthetic queries. It never executes or exports a learner's private code. No upstream Knolo code was changed, no open PR or submission was created by this candidate work.
