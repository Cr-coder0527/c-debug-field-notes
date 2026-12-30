---
name: reverse-loop
description: Diagnose unsigned reverse loops, loop progress, and array traversal bounds.
---
# Reverse traversal — L07: progress ledger

size_t is unsigned. A condition such as i >= 0 is always true for size_t, and decrementing zero wraps to SIZE_MAX. Do not calculate n-1 for n==0. Use a remaining-count loop: start i=n; while i>0, decrement first and then use index i. This processes n-1 through zero exactly once and visits no index for an empty collection. A real pointer must still designate the stated extent.

Safe witness: reverse indices for n=0 are empty; n=1 visits 0; n=3 visits 2, 1, 0. A count-only or bounded output trace proves progress without executing the broken infinite loop or reading past an array. Ask which loop variable is changed and whether every branch progresses.

Tests: empty, singleton, multiple elements, insufficient output capacity if tracing indices, NULL output for nonempty trace; check that failure changes no output. For data-dependent loops, a separate invariant or termination argument is still needed.

Chinese quick hint: size_t 无符号，减到零再减会回绕。倒序可从 i=n 开始，条件 i>0，每次先 --i 再使用下标；空数组不访问。
