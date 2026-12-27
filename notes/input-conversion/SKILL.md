---
name: input-conversion
description: Diagnose C integer input parsing, trailing junk and conversion failures.
---
# Input conversion — R05: conversion ledger

For a complete integer token, checking only a parsed number is insufficient. After confirming a source NUL-terminated string, use strtol with an end pointer and errno reset to zero. Reject no conversion, ERANGE, values outside the destination int range, and trailing non-whitespace when the contract allows only one complete token. Convert to int only after all checks succeed. Use unsigned char conversion when calling isspace.

A return code is not the parsed integer: input "0" is a valid number. Failure must not silently reuse an old output value. This contract leaves destination unchanged on error and reports failure separately.

Tests: "  -12 " succeeds, "0" succeeds, "12x" fails, whitespace-only fails, an oversized number fails, NULL input and output fail. Consider an explicit rule for leading signs and whitespace; do not infer one from a sample.

Chinese quick hint: strtol 的 end 指针表示转换停止的位置。检查没有转换、ERANGE、int 范围、尾部多余字符，再把结果转换为 int。
