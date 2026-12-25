// What the phone app needs from Android: its threads, light or dark, emoji, and a call later on.
#include <jni.h>
#include <poll.h>
#include <pthread.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

#include "phone.h"

static JavaVM *vm;
static pthread_key_t attached;
static jclass phone, tls;
static jmethodID m_news, m_later, m_dark, m_emoji, m_bars, m_shown, m_open, m_copy, m_buzz, m_rests, m_rest, m_seen, m_language;

int32_t blood_android_register_view(uint64_t java_vm);

static void leave_java(void *env) { (void)env; (*vm)->DetachCurrentThread(vm); }

JNIEnv *coven_env(void) {
    JNIEnv *env = NULL;
    if ((*vm)->GetEnv(vm, (void **)&env, JNI_VERSION_1_6) != JNI_EDETACHED) return env;
    (*vm)->AttachCurrentThread(vm, &env, NULL);
    // Android stops the app when a thread ends without having said goodbye to Java.
    pthread_setspecific(attached, env);
    return env;
}

jclass coven_tls(void) { return tls; }

// A thread that Java didn't start finds only the system's classes, so ours are looked up here.
JNIEXPORT jint JNI_OnLoad(JavaVM *java_vm, void *reserved) {
    (void)reserved;
    vm = java_vm;
    if (pthread_key_create(&attached, leave_java) != 0) return JNI_ERR;
    JNIEnv *env = coven_env();
    jclass c = (*env)->FindClass(env, "im/coven/android/Phone");
    if (!c) return JNI_ERR;
    phone = (*env)->NewGlobalRef(env, c);
    jclass t = (*env)->FindClass(env, "im/coven/android/Tls");
    if (!t) return JNI_ERR;
    tls = (*env)->NewGlobalRef(env, t);
    m_news = (*env)->GetStaticMethodID(env, phone, "news", "()V");
    m_later = (*env)->GetStaticMethodID(env, phone, "later", "(J)V");
    m_dark = (*env)->GetStaticMethodID(env, phone, "dark", "()Z");
    m_emoji = (*env)->GetStaticMethodID(env, phone, "emoji", "([BI)[B");
    m_bars = (*env)->GetStaticMethodID(env, phone, "bars", "(Z)V");
    m_shown = (*env)->GetStaticMethodID(env, phone, "shown", "()V");
    m_open = (*env)->GetStaticMethodID(env, phone, "open", "([B)V");
    m_copy = (*env)->GetStaticMethodID(env, phone, "copy", "([B)V");
    m_buzz = (*env)->GetStaticMethodID(env, phone, "buzz", "()V");
    m_language = (*env)->GetStaticMethodID(env, phone, "language", "()[B");
    m_rests = (*env)->GetStaticMethodID(env, phone, "rests", "()I");
    m_rest = (*env)->GetStaticMethodID(env, phone, "rest", "(I)V");
    m_seen = (*env)->GetStaticMethodID(env, phone, "seen", "(J)V");
    if (!m_language || !m_rests || !m_rest || !m_seen || !m_open || !m_copy || !m_buzz || !m_shown || !m_bars || !m_news || !m_later || !m_dark || !m_emoji) return JNI_ERR;
    if (!coven_rest_known(env)) return JNI_ERR;
    return blood_android_register_view((uint64_t)(uintptr_t)java_vm);
}

void coven_forget(JNIEnv *env) {
    if ((*env)->ExceptionCheck(env)) { (*env)->ExceptionDescribe(env); (*env)->ExceptionClear(env); }
}

// ---- The thread behind the window

int32_t blood_thread_enter(void);
void blood_thread_leave(void);

static void *run(void *mail) {
    if (blood_thread_enter() == 0) { coven_phone_run((uint64_t)(uintptr_t)mail); blood_thread_leave(); }
    return NULL;
}

void coven_thread(void *(*body)(void *), void *with) {
    pthread_t t;
    pthread_attr_t a;
    pthread_attr_init(&a);
    pthread_attr_setdetachstate(&a, PTHREAD_CREATE_DETACHED);
    pthread_attr_setstacksize(&a, 4 << 20);
    pthread_create(&t, &a, body, with);
    pthread_attr_destroy(&a);
}

void coven_phone_start(uint64_t mail) { coven_thread(run, (void *)(uintptr_t)mail); }

void coven_phone_wait(int32_t fd) {
    struct pollfd w = {.fd = fd, .events = POLLIN};
    while (poll(&w, 1, -1) < 0) {}
    char bytes[256];
    while (read(fd, bytes, sizeof bytes) > 0) {}
}

void coven_phone_poke(int32_t fd) { (void)!write(fd, ".", 1); }

void coven_phone_news(void) {
    JNIEnv *env = coven_env();
    (*env)->CallStaticVoidMethod(env, phone, m_news);
    coven_forget(env);
}

// ---- What the desktop app asks of its system

void coven_phone_later(uint64_t ms) {
    JNIEnv *env = coven_env();
    (*env)->CallStaticVoidMethod(env, phone, m_later, (jlong)ms);
    coven_forget(env);
}

uint32_t coven_look_dark(void) {
    JNIEnv *env = coven_env();
    jboolean d = (*env)->CallStaticBooleanMethod(env, phone, m_dark);
    coven_forget(env);
    return d ? 1 : 0;
}

uint32_t coven_look_solid(void) { return 1; }

uint32_t coven_look_emoji(const uint8_t *text, uint64_t len, uint32_t side, uint8_t *out, uint64_t cap) {
    JNIEnv *env = coven_env();
    if ((uint64_t)side * side * 4 > cap || len > 256) return 0;
    jbyteArray said = (*env)->NewByteArray(env, (jsize)len);
    if (!said) { coven_forget(env); return 0; }
    (*env)->SetByteArrayRegion(env, said, 0, (jsize)len, (const jbyte *)text);
    jbyteArray got = (*env)->CallStaticObjectMethod(env, phone, m_emoji, said, (jint)side);
    coven_forget(env);
    uint32_t ok = 0;
    if (got && (uint64_t)(*env)->GetArrayLength(env, got) == (uint64_t)side * side * 4) {
        (*env)->GetByteArrayRegion(env, got, 0, (jsize)(side * side * 4), (jbyte *)out);
        ok = 1;
    }
    if (got) (*env)->DeleteLocalRef(env, got);
    (*env)->DeleteLocalRef(env, said);
    return ok;
}

uint64_t coven_look_fonts(uint8_t *out, uint64_t cap) { (void)out; (void)cap; return 0; }

void coven_phone_bars(uint32_t dark) {
    JNIEnv *env = coven_env();
    (*env)->CallStaticVoidMethod(env, phone, m_bars, (jboolean)(dark != 0));
    coven_forget(env);
}

static void give(jmethodID to, const uint8_t *text, uint64_t len) {
    JNIEnv *env = coven_env();
    jbyteArray said = (*env)->NewByteArray(env, (jsize)len);
    if (!said) { coven_forget(env); return; }
    (*env)->SetByteArrayRegion(env, said, 0, (jsize)len, (const jbyte *)text);
    (*env)->CallStaticVoidMethod(env, phone, to, said);
    coven_forget(env);
    (*env)->DeleteLocalRef(env, said);
}

void coven_phone_open(const uint8_t *url, uint64_t len) { give(m_open, url, len); }
void coven_phone_copy(const uint8_t *text, uint64_t len) { give(m_copy, text, len); }

void coven_phone_buzz(void) {
    JNIEnv *env = coven_env();
    (*env)->CallStaticVoidMethod(env, phone, m_buzz);
    coven_forget(env);
}

uint64_t coven_phone_language(uint8_t *out, uint64_t cap) {
    JNIEnv *env = coven_env();
    jbyteArray got = (*env)->CallStaticObjectMethod(env, phone, m_language);
    coven_forget(env);
    if (!got) return 0;
    uint64_t n = (uint64_t)(*env)->GetArrayLength(env, got);
    if (n > cap) n = 0;
    (*env)->GetByteArrayRegion(env, got, 0, (jsize)n, (jbyte *)out);
    (*env)->DeleteLocalRef(env, got);
    return n;
}

void coven_phone_shown(void) {
    JNIEnv *env = coven_env();
    (*env)->CallStaticVoidMethod(env, phone, m_shown);
    coven_forget(env);
}

// ---- Notifications while the app isn't on screen

uint32_t coven_phone_rests(void) {
    JNIEnv *env = coven_env();
    jint how = (*env)->CallStaticIntMethod(env, phone, m_rests);
    coven_forget(env);
    return (uint32_t)how;
}

void coven_phone_rest(uint32_t what) {
    JNIEnv *env = coven_env();
    (*env)->CallStaticVoidMethod(env, phone, m_rest, (jint)what);
    coven_forget(env);
}

void coven_phone_seen(int64_t channel) {
    JNIEnv *env = coven_env();
    (*env)->CallStaticVoidMethod(env, phone, m_seen, (jlong)channel);
    coven_forget(env);
}

// ---- What Blood's Android host lacks. A `ui.Window` can only measure text and take pictures with a host's
// handle, which it gets by adopting one, and then sets these.

uint64_t blood_ui_adopt(uint64_t host) { return host; }
uint64_t blood_ui_capabilities(void) { return 0; }
uint64_t blood_ui_set_theme(uint64_t host, uint64_t light) { (void)host; (void)light; return 1; }
uint64_t blood_ui_set_min_size(uint64_t host, float w, float h) { (void)host; (void)w; (void)h; return 1; }
uint64_t blood_ui_set_glass(uint64_t host, const void *knobs, uint64_t len) { (void)host; (void)knobs; (void)len; return 0; }
uint64_t blood_ui_panel_origin(uint64_t host, float *xy, uint64_t len) { (void)host; (void)xy; (void)len; return 0; }
