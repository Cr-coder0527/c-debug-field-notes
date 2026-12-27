---
name: array-boundary
description: Diagnose array indexing and length boundaries in novice C programs.
---
# Array indexing — A01: boundary ledger

When an array contains n elements, legal indices are 0 through n-1. The index n is not a valid element. Before using a[i], first check that the pointer designates an array of at least n elements and that i is within that interval. An empty array has no valid indices. A length parameter is a contract, not evidence that the allocation is that large.

Safe witness: let a hold {13, -4, 27}. Index 2 yields 27; index 3 is rejected. An out-of-bounds read has undefined behavior, not a deterministic fourth value. The diagnostic should never deliberately read a[3] to demonstrate the error.

A checked function can return success/failure and place the value through an output pointer only on success. Preserve the output value on rejection. Do not substitute a sentinel value that could also be a legitimate array element.

Tests: first index, last index, one-past-end index, negative index before conversion to size_t, empty length, null input and output. A warning-free compiler run is not proof that every access is in bounds.

Chinese quick hint: 数组长度不等于最后一个下标。n 个元素的最大合法下标为 n-1；无元素时不能读取 a[0]。先判空、判下标，再读取。
