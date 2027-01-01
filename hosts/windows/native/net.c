// HTTPS through WinHTTP, the client that Windows itself keeps up to date, with the system's certificates and
// proxy. Each request runs on its own thread; answers wait here until the game takes them between frames.
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <winhttp.h>
#include <shellapi.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>

enum { MAX_ANSWER = 1 << 20 };

typedef struct Job {
    struct Job *next;
    uint64_t id;
    uint64_t status; // 0: no answer
    char *url, *headers, *body;
    size_t size;
} Job;

static SRWLOCK lock = SRWLOCK_INIT;
static Job *answers;

static char *copy(const uint8_t *text, size_t size) {
    char *out = malloc(size + 1);
    if (!out) return NULL;
    if (size) memcpy(out, text, size);
    out[size] = 0;
    return out;
}

static wchar_t *wide(const char *text) {
    int n = MultiByteToWideChar(CP_UTF8, 0, text, -1, NULL, 0);
    wchar_t *out = n > 0 ? malloc((size_t)n * sizeof *out) : NULL;
    if (out) MultiByteToWideChar(CP_UTF8, 0, text, -1, out, n);
    return out;
}

static void release(Job *job) {
    free(job->url);
    free(job->headers);
    free(job->body);
    free(job);
}

// Replaces the body of the job with the answer. The status stays 0 unless everything has come.
static void talk(Job *job) {
    wchar_t *url = wide(job->url), *headers = wide(job->headers);
    char *sent = job->body, *got = NULL;
    size_t size = 0;
    DWORD status = 0, width = sizeof status;
    HINTERNET session = NULL, server = NULL, request = NULL;
    wchar_t host[256];
    URL_COMPONENTS parts = {.dwStructSize = sizeof parts, .lpszHostName = host, .dwHostNameLength = 256, .dwUrlPathLength = (DWORD)-1};
    job->body = NULL;
    if (!url || !headers || !sent || !WinHttpCrackUrl(url, 0, 0, &parts)) goto done;
    session = WinHttpOpen(L"dots", WINHTTP_ACCESS_TYPE_AUTOMATIC_PROXY, NULL, NULL, 0);
    if (!session) goto done;
    WinHttpSetTimeouts(session, 8000, 8000, 10000, 12000);
    server = WinHttpConnect(session, host, parts.nPort, 0);
    if (!server) goto done;
    request = WinHttpOpenRequest(server, L"POST", parts.lpszUrlPath, NULL, NULL, NULL,
                                 parts.nScheme == INTERNET_SCHEME_HTTPS ? WINHTTP_FLAG_SECURE : 0);
    if (!request) goto done;
    DWORD n = (DWORD)strlen(sent);
    if (!WinHttpSendRequest(request, headers, (DWORD)-1, sent, n, n, 0) || !WinHttpReceiveResponse(request, NULL)) goto done;
    if (!WinHttpQueryHeaders(request, WINHTTP_QUERY_STATUS_CODE | WINHTTP_QUERY_FLAG_NUMBER, NULL, &status, &width, NULL)) goto done;
    got = malloc(MAX_ANSWER);
    if (!got) goto done;
    for (;;) {
        DWORD part = 0;
        if (size == MAX_ANSWER || !WinHttpReadData(request, got + size, (DWORD)(MAX_ANSWER - size), &part)) goto done;
        if (!part) break;
        size += part;
    }
    job->status = status;
    job->body = got;
    job->size = size;
    got = NULL;
done:
    free(got);
    free(sent);
    free(url);
    free(headers);
    if (request) WinHttpCloseHandle(request);
    if (server) WinHttpCloseHandle(server);
    if (session) WinHttpCloseHandle(session);
}

static DWORD WINAPI work(void *arg) {
    Job *job = arg;
    talk(job);
    AcquireSRWLockExclusive(&lock);
    Job **end = &answers;
    while (*end) end = &(*end)->next;
    *end = job;
    ReleaseSRWLockExclusive(&lock);
    return 0;
}

// `headers`: lines that end with CR LF. 0 when the request could not even start.
int32_t dots_net_post(uint64_t id, const uint8_t *url, size_t url_size, const uint8_t *headers, size_t headers_size,
                      const uint8_t *body, size_t body_size) {
    Job *job = calloc(1, sizeof *job);
    if (!job) return 0;
    job->id = id;
    job->url = copy(url, url_size);
    job->headers = copy(headers, headers_size);
    job->body = copy(body, body_size);
    HANDLE thread = CreateThread(NULL, 0, work, job, 0, NULL);
    if (!thread) {
        release(job);
        return 0;
    }
    CloseHandle(thread);
    return 1;
}

// Takes the oldest answer: words are its id, status and size. When `out` is too small, the answer stays and
// only the size is told. 0 when there is none.
int32_t dots_net_take(uint64_t *words, size_t count, uint8_t *out, size_t room) {
    if (count < 3) return 0;
    AcquireSRWLockExclusive(&lock);
    Job *job = answers;
    if (job) {
        words[0] = job->id;
        words[1] = job->status;
        words[2] = job->size;
        if (job->size <= room) answers = job->next;
    }
    ReleaseSRWLockExclusive(&lock);
    if (!job) return 0;
    if (job->size <= room) {
        if (job->size) memcpy(out, job->body, job->size);
        release(job);
    }
    return 1;
}

/* Opens a page in the player's browser. Anything but a web address is refused: the shell would run it. */
void dots_open_page(const uint8_t *address, size_t size) {
    char *text = copy(address, size);
    if (text && strncmp(text, "https://", 8) == 0) {
        wchar_t *page = wide(text);
        if (page) ShellExecuteW(NULL, L"open", page, NULL, NULL, SW_SHOWNORMAL);
        free(page);
    }
    free(text);
}
