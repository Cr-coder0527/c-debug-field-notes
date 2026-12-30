#include <assert.h>
#include <ctype.h>
#include <errno.h>
#include <limits.h>
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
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

static bool checked_product(size_t count, size_t size, size_t *out) {
    if (!out || count == 0 || size == 0 || count > SIZE_MAX / size) return false;
    *out = count * size;
    return true;
}

static bool allocate_ints(size_t n, int **out) {
    size_t bytes;
    if (!out || !checked_product(n, sizeof(int), &bytes)) return false;
    int *p = malloc(bytes);
    if (!p) return false;
    *out = p;
    return true;
}

static bool reverse_indices(size_t n, size_t *out, size_t cap) {
    if (n > cap || (n && !out)) return false;
    size_t pos = 0;
    for (size_t i = n; i > 0;) {
        --i;
        out[pos++] = i;
    }
    return true;
}

enum read_result { READ_BYTE, READ_END, READ_ERROR, READ_INVALID };
static enum read_result read_byte(FILE *stream, unsigned char *out) {
    if (!stream || !out) return READ_INVALID;
    int ch = fgetc(stream);
    if (ch == EOF) return ferror(stream) ? READ_ERROR : READ_END;
    *out = (unsigned char)ch;
    return READ_BYTE;
}

enum line_result { LINE_OK, LINE_END, LINE_TRUNCATED, LINE_NUL, LINE_ERROR, LINE_INVALID };
static enum line_result read_text_line(FILE *stream, char *out, size_t cap, size_t *len) {
    if (!stream || !out || !cap || !len) return LINE_INVALID;
    size_t used = 0;
    enum line_result result = LINE_OK;
    for (;;) {
        unsigned char ch;
        enum read_result next = read_byte(stream, &ch);
        if (next == READ_ERROR) { result = LINE_ERROR; break; }
        if (next == READ_END) {
            if (used == 0 && result == LINE_OK) result = LINE_END;
            break;
        }
        if (next == READ_INVALID) { result = LINE_INVALID; break; }
        if (ch == (unsigned char)'\n') break;
        if (ch == 0) {
            if (result == LINE_OK) result = LINE_NUL;
            continue;
        }
        if (result != LINE_OK) continue;
        if (used == cap - 1) {
            result = LINE_TRUNCATED;
            continue;
        }
        out[used++] = (char)ch;
    }
    if (result == LINE_OK) {
        out[used] = '\0';
        *len = used;
    } else {
        out[0] = '\0';
    }
    return result;
}

static unsigned count;
#define CHECK(condition) do { assert(condition); ++count; } while (0)

static void test_array(void) {
    int output = 99;
    int numbers[] = {13, -4, 27};
    CHECK(read_at(numbers, 3, 0, &output) && output == 13);
    CHECK(read_at(numbers, 3, 2, &output) && output == 27);
    CHECK(!read_at(numbers, 3, 3, &output) && output == 27);
    CHECK(!read_at(numbers, 3, -1, &output) && output == 27);
    CHECK(!read_at(numbers, 0, 0, &output) && output == 27);
    CHECK(!read_at(NULL, 3, 0, &output) && output == 27);
    CHECK(!read_at(numbers, 3, 0, NULL));
}

static void test_string(void) {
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
}

static void test_pointer(void) {
    int output = 42;
    CHECK(set_local(output, 9) == 9 && output == 42);
    CHECK(set_output(&output, 9) && output == 9);
    CHECK(!set_output(NULL, 9));
}

static void test_integer(void) {
    int output = 99;
    CHECK(add_int(INT_MAX, 0, &output) && output == INT_MAX);
    CHECK(!add_int(INT_MAX, 1, &output) && output == INT_MAX);
    CHECK(add_int(INT_MIN, 0, &output) && output == INT_MIN);
    CHECK(!add_int(INT_MIN, -1, &output) && output == INT_MIN);
    CHECK(add_int(-7, 7, &output) && output == 0);
    CHECK(add_int(0, -1, &output) && output == -1);
    CHECK(!add_int(1, 2, NULL));
    CHECK(7/2 == 3 && (double)7/2 == 3.5);
    CHECK(-7/2 == -3);
}

static void test_input(void) {
    int output = 99;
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
}

static void test_allocation(void) {
    size_t bytes = 123;
    CHECK(checked_product(2, sizeof(int), &bytes) && bytes == 2 * sizeof(int));
    CHECK(checked_product(SIZE_MAX, 1, &bytes) && bytes == SIZE_MAX);
    CHECK(!checked_product(SIZE_MAX, 2, &bytes) && bytes == SIZE_MAX);
    CHECK(!checked_product(0, 2, &bytes) && bytes == SIZE_MAX);
    CHECK(!checked_product(2, 0, &bytes) && bytes == SIZE_MAX);
    CHECK(!checked_product(2, 2, NULL));
    int sentinel = 19;
    int *p = &sentinel;
    CHECK(!allocate_ints(0, &p) && p == &sentinel);
    if (sizeof(int) > 1) {
        CHECK(!allocate_ints(SIZE_MAX, &p) && p == &sentinel);
    }
    CHECK(!allocate_ints(2, NULL));
    CHECK(allocate_ints(2, &p));
    p[0] = 6; p[1] = -3;
    CHECK(p[0] == 6 && p[1] == -3);
    free(p);
}

static void test_loop(void) {
    size_t trace[] = {99, 99, 99};
    CHECK(reverse_indices(0, NULL, 0));
    CHECK(reverse_indices(1, trace, 3) && trace[0] == 0 && trace[1] == 99);
    CHECK(reverse_indices(3, trace, 3) && trace[0] == 2 && trace[1] == 1 && trace[2] == 0);
    CHECK(!reverse_indices(4, trace, 3) && trace[0] == 2 && trace[2] == 0);
    CHECK(!reverse_indices(1, NULL, 1));
    CHECK(!reverse_indices(1, trace, 0) && trace[0] == 2);
}

static FILE *fixture(const unsigned char *bytes, size_t len) {
    FILE *f = tmpfile();
    assert(f != NULL);
    assert(fwrite(bytes, 1, len, f) == len);
    assert(fflush(f) == 0);
    assert(fseek(f, 0, SEEK_SET) == 0);
    return f;
}

static void test_line(void) {
    const unsigned char sample[] = "sun\nmoon\nok\n\nlast";
    FILE *f = fixture(sample, sizeof sample - 1);
    char line[5] = "old";
    size_t len = 99;
    CHECK(read_text_line(f, line, 4, &len) == LINE_OK && len == 3 && strcmp(line, "sun") == 0);
    CHECK(read_text_line(f, line, 4, &len) == LINE_TRUNCATED && len == 3 && line[0] == '\0');
    CHECK(read_text_line(f, line, 4, &len) == LINE_OK && len == 2 && strcmp(line, "ok") == 0);
    CHECK(read_text_line(f, line, 1, &len) == LINE_OK && len == 0 && line[0] == '\0');
    CHECK(read_text_line(f, line, sizeof line, &len) == LINE_OK && len == 4 && strcmp(line, "last") == 0);
    CHECK(read_text_line(f, line, sizeof line, &len) == LINE_END && len == 4 && line[0] == '\0');
    CHECK(fclose(f) == 0);
    const unsigned char nul[] = {'1', 0, '2', '\n', '3', '\n'};
    f = fixture(nul, sizeof nul);
    strcpy(line, "old");
    CHECK(read_text_line(f, line, 0, &len) == LINE_INVALID && strcmp(line, "old") == 0);
    CHECK(read_text_line(f, line, sizeof line, NULL) == LINE_INVALID && strcmp(line, "old") == 0);
    CHECK(read_text_line(NULL, line, sizeof line, &len) == LINE_INVALID && strcmp(line, "old") == 0);
    CHECK(read_text_line(f, line, sizeof line, &len) == LINE_NUL && len == 4 && line[0] == '\0');
    CHECK(read_text_line(f, line, sizeof line, &len) == LINE_OK && len == 1 && strcmp(line, "3") == 0);
    CHECK(fclose(f) == 0);
    const unsigned char tiny[] = "x\n\n";
    f = fixture(tiny, sizeof tiny - 1);
    CHECK(read_text_line(f, line, 1, &len) == LINE_TRUNCATED && len == 1 && line[0] == '\0');
    CHECK(read_text_line(f, line, 1, &len) == LINE_OK && len == 0);
    CHECK(fclose(f) == 0);
}

static void test_file(void) {
    const unsigned char bytes[] = {0, 'Q', UCHAR_MAX};
    FILE *f = fixture(bytes, sizeof bytes);
    unsigned char val = 44;
    CHECK(!feof(f));
    CHECK(read_byte(f, &val) == READ_BYTE && val == 0);
    CHECK(read_byte(f, &val) == READ_BYTE && val == (unsigned char)'Q');
    CHECK(read_byte(f, &val) == READ_BYTE && val == UCHAR_MAX);
    CHECK(!feof(f));
    CHECK(read_byte(f, &val) == READ_END && val == UCHAR_MAX && feof(f));
    CHECK(read_byte(f, &val) == READ_END && val == UCHAR_MAX);
    CHECK(read_byte(NULL, &val) == READ_INVALID && val == UCHAR_MAX);
    CHECK(read_byte(f, NULL) == READ_INVALID);
    CHECK(fclose(f) == 0);
}

static const struct { const char *name; void (*test)(void); } groups[] = {
    {"array", test_array}, {"string", test_string}, {"pointer", test_pointer},
    {"integer", test_integer}, {"input", test_input}, {"allocation", test_allocation},
    {"loop", test_loop}, {"line", test_line}, {"file", test_file}
};

int main(int argc, char **argv) {
    if (argc > 2) { fprintf(stderr, "usage: diagnosis [group]\n"); return 2; }
    bool matched = false;
    for (size_t i = 0; i < sizeof groups / sizeof groups[0]; ++i) {
        if (argc == 1 || strcmp(argv[1], groups[i].name) == 0) {
            groups[i].test();
            matched = true;
        }
    }
    if (!matched) { fprintf(stderr, "unknown group\n"); return 2; }
    printf("%u independent C assertions passed\n", count);
    return 0;
}
