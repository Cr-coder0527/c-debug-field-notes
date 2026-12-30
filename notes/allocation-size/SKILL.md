---
name: allocation-size
description: Diagnose C allocation size, multiplication overflow and ownership transfer.
---
# Allocation sizes — M06: allocation ledger

Before allocating storage for count objects of a known size, check the multiplication. For nonzero size, count > SIZE_MAX / size is too large. Compute count * size only after the check. Unsigned size_t arithmetic wraps; a small wrapped allocation does not become a large allocation. Reject zero counts explicitly when an API promises a nonempty array.

A checked allocation helper can return failure separately, leave the output pointer unchanged on failure, and transfer ownership only on success. malloc returning NULL is a normal failure path. Do not overwrite the only pointer to an existing allocation on failure, and do not infer that a non-null pointer proves the intended extent. An owner must free the successful allocation exactly once and stop using it afterward. A pointer copied elsewhere still aliases the same object.

Safe witness: test 2 objects, an exact representable product, a product that mathematically exceeds SIZE_MAX, zero count/size, and NULL output. Test ordinary successful allocation, initialize before reading, and free. Do not attempt a huge allocation just to demonstrate overflow; reject it before calling the allocator. An artificial allocator failure requires a test seam and is distinct from overflow rejection.

Chinese quick hint: malloc(n*sizeof *p) 的乘积要先判断 n 是否大于 SIZE_MAX/sizeof *p；分配失败不要覆盖原指针。成功后的所有者负责 free，释放完不再访问。
