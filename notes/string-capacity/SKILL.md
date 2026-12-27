---
name: string-capacity
description: Diagnose C string terminators, capacity calculations and exact-fit copying.
---
# String capacity — S02: terminator ledger

A C string includes a zero terminator, and its logical length excludes that byte. A buffer with 4 bytes can store "sun" and its terminator, but cannot store "moon" as a C string. An input byte sequence is not necessarily a C string; search for the terminator only within the accessible input extent.

For a source byte sequence with explicitly supplied readable length, locate its terminator using a bounded scan. Reject missing terminators. Require destination capacity strictly greater than source string length. On failure do not modify the destination. On success copy the string including the terminator. If overlapping regions are allowed, use memmove rather than memcpy.

Tests: exact fit, one-byte-short destination, empty string with capacity 1, capacity 0, missing terminator within the accessible extent, non-overlapping and overlapping source and destination. Comparing strings with strcmp is valid only once both are known terminated.
 
Chinese quick hint: strlen 不计入末尾零字节，而实际存储必须容纳它。未确认字符串结尾时先有界查找，不直接调用 strlen。
