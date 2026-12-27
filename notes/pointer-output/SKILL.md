---
name: pointer-output
description: Diagnose C pointer output parameters, ownership and failure postconditions.
---
# Pointer outputs — P03: destination ledger

C function arguments are passed by value. To modify the caller's integer, pass its address and write through the pointer. Assigning to the pointer variable itself changes only the local copy. The pointer must be non-null and designate a live writable int; a null check alone cannot establish lifetime, alignment, or size.

A checked function should validate arguments before writing, return success separately from the result, and document whether failure leaves output unchanged.

Safe witness: begin with value 42. A call that sets a local copy to 9 leaves the caller's value 42; a successful call using &value changes it to 9. Calling the checked function with NULL returns failure without dereference.

Tests: update the actual caller value, unchanged output on invalid operation, NULL output, aliasing only when documented. Never demonstrate a dangling pointer by dereferencing it, because that would be undefined behavior.

Chinese quick hint: &value 是调用者变量的地址；*out 表示地址指向的对象。out 本身是函数里的指针副本；修改它不等于修改调用者变量。
