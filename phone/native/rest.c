// Between Rest.java and the thread that keeps the connection while the app isn't on screen (rest.blood).
#include <errno.h>
#include <jni.h>
#include <limits.h>
#include <poll.h>
#include <pthread.h>
#include <stdlib.h>
#include <string.h>
#include <sys/socket.h>
#include <time.h>
#include <unistd.h>

#include "phone.h"

typedef struct Note { struct Note *next; uint32_t what; int64_t channel, seq, more; uint64_t len; uint8_t text[]; } Note;

static pthread_mutex_t lock = PTHREAD_MUTEX_INITIALIZER;
static Note *first, **last = &first;
// Java puts a byte in one end for each note, which ends whatever the thread waits for on the other.
static int ends[2] = {-1, -1};
static jclass rest;
static jmethodID m_show, m_drop, m_unsent, m_line, m_alarm, m_hold;

int32_t blood_thread_enter(void);
void blood_thread_leave(void);

static void *run(void *none) {
    (void)none;
    if (blood_thread_enter() == 0) { coven_rest_run(); blood_thread_leave(); }
    // The service is stopped, and its process has nothing else to do.
    _exit(0);
}

static void JNICALL begin(JNIEnv *env, jclass c) {
    rest = (*env)->NewGlobalRef(env, c);
    m_show = (*env)->GetStaticMethodID(env, c, "show", "(JJJJZZ[B[B[B)V");
    m_drop = (*env)->GetStaticMethodID(env, c, "drop", "(J)V");
    m_unsent = (*env)->GetStaticMethodID(env, c, "unsent", "(J[B[B)V");
    m_line = (*env)->GetStaticMethodID(env, c, "line", "([B)V");
    m_alarm = (*env)->GetStaticMethodID(env, c, "alarm", "(J)V");
    m_hold = (*env)->GetStaticMethodID(env, c, "hold", "(Z)V");
    if (!m_show || !m_drop || !m_unsent || !m_line || !m_alarm || !m_hold) return;
    if (socketpair(AF_UNIX, SOCK_STREAM | SOCK_NONBLOCK | SOCK_CLOEXEC, 0, ends) != 0) return;
    coven_thread(run, NULL);
}

static void JNICALL tell(JNIEnv *env, jclass c, jint what, jlong channel, jlong seq, jlong more, jbyteArray text) {
    (void)c;
    jsize len = text ? (*env)->GetArrayLength(env, text) : 0;
    Note *n = malloc(sizeof *n + (size_t)len);
    if (!n) return;
    *n = (Note){.what = (uint32_t)what, .channel = channel, .seq = seq, .more = more, .len = (uint64_t)len};
    if (len) (*env)->GetByteArrayRegion(env, text, 0, len, (jbyte *)n->text);
    pthread_mutex_lock(&lock);
    *last = n;
    last = &n->next;
    pthread_mutex_unlock(&lock);
    if (ends[1] >= 0) (void)!write(ends[1], ".", 1);
}

// The library shows Java nothing by name, so Java is told.
int coven_rest_known(JNIEnv *env) {
    jclass c = (*env)->FindClass(env, "im/coven/android/Rest");
    const JNINativeMethod all[] = {{"begin", "()V", (void *)begin}, {"tell", "(IJJJ[B)V", (void *)tell}};
    return c && (*env)->RegisterNatives(env, c, all, 2) == 0;
}

int32_t coven_rest_wake(void) { return ends[0]; }

// The oldest note, or 0 when there is none. A text that doesn't fit is cut off.
uint32_t coven_rest_take(int64_t *channel, int64_t *seq, int64_t *more, uint8_t *text, uint64_t cap, uint64_t *len) {
    pthread_mutex_lock(&lock);
    Note *n = first;
    if (n) { first = n->next; if (!first) last = &first; }
    pthread_mutex_unlock(&lock);
    if (!n) return 0;
    uint32_t what = n->what;
    *channel = n->channel; *seq = n->seq; *more = n->more;
    *len = n->len < cap ? n->len : cap;
    memcpy(text, n->text, *len);
    free(n);
    return what;
}

// Waits for a note, at most `ms`, or with -1 as long as it takes.
void coven_rest_wait(int64_t ms) {
    struct pollfd w = {.fd = ends[0], .events = POLLIN};
    (void)poll(&w, 1, ms < 0 ? -1 : ms > INT_MAX ? INT_MAX : (int)ms);
    char bytes[256];
    while (read(ends[0], bytes, sizeof bytes) > 0) {}
}

// Goes on while the phone sleeps, as Android's alarms do.
int64_t coven_rest_now(void) {
    struct timespec t;
    clock_gettime(CLOCK_BOOTTIME, &t);
    return (int64_t)t.tv_sec * 1000 + t.tv_nsec / 1000000;
}

static jbyteArray bytes_of(JNIEnv *env, const uint8_t *text, uint64_t len) {
    jbyteArray a = (*env)->NewByteArray(env, (jsize)len);
    if (a) (*env)->SetByteArrayRegion(env, a, 0, (jsize)len, (const jbyte *)text);
    return a;
}

void coven_rest_show(int64_t channel, int64_t seq, int64_t unread, int64_t answers, uint32_t loud, uint32_t can, const uint8_t *title, uint64_t title_len, const uint8_t *text, uint64_t text_len, const uint8_t *before, uint64_t before_len) {
    JNIEnv *env = coven_env();
    if ((*env)->PushLocalFrame(env, 8) != 0) { coven_forget(env); return; }
    jbyteArray t = bytes_of(env, title, title_len), x = bytes_of(env, text, text_len), b = bytes_of(env, before, before_len);
    if (t && x && b) (*env)->CallStaticVoidMethod(env, rest, m_show, (jlong)channel, (jlong)seq, (jlong)unread, (jlong)answers, (jboolean)(loud != 0), (jboolean)(can != 0), t, x, b);
    coven_forget(env);
    (*env)->PopLocalFrame(env, NULL);
}

void coven_rest_unsent(int64_t channel, const uint8_t *text, uint64_t text_len, const uint8_t *why, uint64_t why_len) {
    JNIEnv *env = coven_env();
    if ((*env)->PushLocalFrame(env, 8) != 0) { coven_forget(env); return; }
    jbyteArray t = bytes_of(env, text, text_len), w = bytes_of(env, why, why_len);
    if (t && w) (*env)->CallStaticVoidMethod(env, rest, m_unsent, (jlong)channel, t, w);
    coven_forget(env);
    (*env)->PopLocalFrame(env, NULL);
}

void coven_rest_line(const uint8_t *text, uint64_t len) {
    JNIEnv *env = coven_env();
    if ((*env)->PushLocalFrame(env, 8) != 0) { coven_forget(env); return; }
    jbyteArray t = bytes_of(env, text, len);
    if (t) (*env)->CallStaticVoidMethod(env, rest, m_line, t);
    coven_forget(env);
    (*env)->PopLocalFrame(env, NULL);
}

void coven_rest_drop(int64_t channel) { JNIEnv *env = coven_env(); (*env)->CallStaticVoidMethod(env, rest, m_drop, (jlong)channel); coven_forget(env); }
void coven_rest_alarm(int64_t ms) { JNIEnv *env = coven_env(); (*env)->CallStaticVoidMethod(env, rest, m_alarm, (jlong)ms); coven_forget(env); }
void coven_rest_hold(uint32_t on) { JNIEnv *env = coven_env(); (*env)->CallStaticVoidMethod(env, rest, m_hold, (jboolean)(on != 0)); coven_forget(env); }
