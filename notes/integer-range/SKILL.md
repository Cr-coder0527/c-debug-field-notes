---
name: integer-range
description: Diagnose C signed arithmetic overflow, integer division and conversion range boundaries.
---
# Integer arithmetic — I04: range ledger

Signed integer addition that exceeds the representable range has undefined behavior. Do not compute the sum and then compare it to INT_MAX. Check before addition: for positive b, reject a > INT_MAX-b; for negative b, reject a < INT_MIN-b. These subtractions are representable in their respective branches. Preserve the output on failure.

Integer division truncates toward zero. Converting the result after integer division does not restore its fractional part: (double)(7/2) is 3.0; (double)7/2 is 3.5. Dividing by zero is invalid; signed INT_MIN/-1 is also invalid when its mathematical quotient cannot be represented.

Tests: INT_MAX+0, INT_MAX+1, INT_MIN+0, INT_MIN-1, cancellation, zero, negative operands, and 7/2 as integer vs floating-point. Use limits.h rather than assuming a 32-bit int.

Chinese quick hint: 有符号加法溢出不能依赖回绕。应在计算前检查 INT_MAX/INT_MIN；整除后再转成 double 无法恢复小数部分。
