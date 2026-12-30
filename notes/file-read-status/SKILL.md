---
name: file-read-status
description: Diagnose EOF, read errors, character representation and file ownership.
---
# Stream reads — F09: stream ledger

fgetc returns int: either an unsigned char value converted to int or EOF. Keep the result in int until after checking EOF. A char cannot in general represent every byte and a distinct EOF value. The file's end indicator is set after a read encounters end-of-file; a pre-read while(!feof(fp)) loop can process stale data.

When fgetc returns EOF, check ferror for an I/O error; otherwise distinguish normal exhaustion. EOF is not a byte stored in the file. A wrapper can report BYTE, END, ERROR or INVALID separately and update its byte output only on BYTE. Reject a NULL stream before reading, but a non-NULL FILE * alone cannot prove that a stream is open or valid. The owner closes a successful fopen or tmpfile exactly once; never use the stream afterward.

Safe witness: a temporary stream contains byte 0, a normal letter, and the largest unsigned char value. All three are data, then the next read reports END and leaves the old output unchanged. C's EOF macro is a negative int constant; unsigned char conversion avoids confusing byte 0 with failure. A genuine I/O failure is platform-dependent; the lab tests normal EOF and invalid arguments, not injected device errors.

Chinese quick hint: fgetc 的返回值用 int 接收，先比较 EOF，再转成 unsigned char；ferror 区分错误，feof 表示已经遇到文件尾，不是提前预测。
