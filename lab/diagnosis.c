#include <assert.h>
#include <ctype.h>
#include <errno.h>
#include <limits.h>
#include <stdbool.h>
#include <stddef.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static bool read_at(const int *a, size_t n, ptrdiff_t i, int *out) {
    if (!a || !out || i < 0 || (size_t)i >= n) return false;
    *out = a[(size_t)i];
    return true;
}

static bool copy_string(char *dest, size_t cap, const char *src, size_t extent) {
    if (!dest || !src || !extent || !cap) return false;
    const char *end = memchr(src, '\0', extent);
    if (!end) return false;
    size_t len = (size_t)(end - src);
    if (len >= cap) return false;
    memmove(dest, src, len + 1);
    return true;
}

static int set_local(int x, int replacement) {
    x = replacement;
    return x;
}
static bool set_output(int *out, int replacement) {
    if (!out) return false;
    *out = replacement;
    return true;
}

static bool add_int(int a, int b, int *out) {
    if (!out || (b > 0 && a > INT_MAX - b) || (b < 0 && a < INT_MIN - b)) {
        return false;
    }
    *out = a + b;
    return true;
}

static bool parse_int(const char *src, int *out) {
    if (!src || !out) return false;
    errno = 0;
    char *end;
    long value = strtol(src, &end, 10);
    if (end == src || errno == ERANGE || value < INT_MIN || value > INT_MAX) return false;
    while (isspace((unsigned char)*end)) ++end;
    if (*end != '\0') return false;
    *out = (int)value;
    return true;
}

static unsigned count;
#define CHECK(condition) do { assert(condition); ++count; } while (0)

int main(void) {
    int output = 99;
    int numbers[] = {13, -4, 27};
    CHECK(read_at(numbers, 3, 0, &output) && output == 13);
    CHECK(read_at(numbers, 3, 2, &output) && output == 27);
    CHECK(!read_at(numbers, 3, 3, &output) && output == 27);
    CHECK(!read_at(numbers, 3, -1, &output) && output == 27);
    CHECK(!read_at(numbers, 0, 0, &output) && output == 27);
    CHECK(!read_at(NULL, 3, 0, &output) && output == 27);
    CHECK(!read_at(numbers, 3, 0, NULL));

    char dest[4] = "old";
    CHECK(copy_string(dest, sizeof dest, "sun", 4) && strcmp(dest, "sun") == 0);
    CHECK(!copy_string(dest, sizeof dest, "moon", 5) && strcmp(dest, "sun") == 0);
    CHECK(!copy_string(dest, 0, "", 1) && strcmp(dest, "sun") == 0);
    CHECK(copy_string(dest, 1, "", 1) && dest[0] == '\0');
    char unterminated[] = {'x','y','z'};
    CHECK(!copy_string(dest, sizeof dest, unterminated, sizeof unterminated));
    char overlap[6] = "abcde";
    CHECK(copy_string(overlap, sizeof overlap, overlap + 1, 5) && strcmp(overlap, "bcde") == 0);
    CHECK(!copy_string(NULL, 4, "sun", 4));
    CHECK(!copy_string(dest, sizeof dest, NULL, 4));

    output = 42;
    CHECK(set_local(output, 9) == 9 && output == 42);
    CHECK(set_output(&output, 9) && output == 9);
    CHECK(!set_output(NULL, 9));

    CHECK(add_int(INT_MAX, 0, &output) && output == INT_MAX);
    CHECK(!add_int(INT_MAX, 1, &output) && output == INT_MAX);
    CHECK(add_int(INT_MIN, 0, &output) && output == INT_MIN);
    CHECK(!add_int(INT_MIN, -1, &output) && output == INT_MIN);
    CHECK(add_int(-7, 7, &output) && output == 0);
    CHECK(add_int(0, -1, &output) && output == -1);
    CHECK(!add_int(1, 2, NULL));
    CHECK(7/2 == 3 && (double)7/2 == 3.5);
    CHECK(-7/2 == -3);

    CHECK(parse_int("  -12 ", &output) && output == -12);
    CHECK(parse_int("0", &output) && output == 0);
    CHECK(!parse_int("12x", &output) && output == 0);
    CHECK(!parse_int("   ", &output) && output == 0);
    CHECK(!parse_int("99999999999999999999999999999999999999999", &output));
    CHECK(!parse_int(NULL, &output));
    CHECK(!parse_int("1", NULL));
    char boundary[sizeof(int) * CHAR_BIT + 3];
    CHECK(snprintf(boundary, sizeof boundary, "%d", INT_MAX) > 0);
    CHECK(parse_int(boundary, &output) && output == INT_MAX);
    CHECK(snprintf(boundary, sizeof boundary, "%d", INT_MIN) > 0);
    CHECK(parse_int(boundary, &output) && output == INT_MIN);
    printf("%u independent C assertions passed\n", count);
    return 0;
}
