---
name: line-reading
description: Diagnose C bounded text line input, exact-fit lines and truncation recovery.
---
# Bounded line input — T08: line ledger

Choose the unit being read: a whole line is different from a whitespace-delimited token. Reserve one byte for the NUL terminator. A line of exactly capacity-1 bytes fits if the next byte is newline or EOF; a line with another data byte is too long. Merely finding no newline in an fgets buffer does not establish truncation: the line may fit exactly or end at EOF.

A line reader must distinguish a complete line, end-of-input with no bytes, overflow, invalid embedded NUL, and I/O error. For rejected long text, drain the rest of that line through newline or EOF so the next call starts at the next record. Do not parse a truncated prefix as a complete value. Specify what happens to the output buffer on failure.

Safe witness: with capacity 4, read "sun\n", then "moon\n", then "ok\n": first succeeds, second rejects and drains, third succeeds. Also cover a final nonempty line without newline, an empty line, capacity 1, and embedded NUL. The reference lab sets a valid rejected destination to the empty string and leaves the length output unchanged; invalid arguments change neither. This is a text-line reader, not a general binary record parser.

Chinese quick hint: 先明确按行还是按词读取；缓冲区需留出末尾零字节。超长行拒绝并读完余下整行，避免把余下内容当成下一次输入。空行和 EOF 不同。
