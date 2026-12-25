#ifndef COVEN_PHONE_H
#define COVEN_PHONE_H
#include <jni.h>
#include <stdint.h>

// This thread's Java, which is made known to it if needed.
JNIEnv *coven_env(void);
jclass coven_tls(void);
// Forgets what went wrong in Java, after writing it to the log.
void coven_forget(JNIEnv *env);
// Runs a function of Blood on a thread of its own.
void coven_thread(void *(*body)(void *), void *with);

// Makes the functions of Rest.java known; 0 when that fails.
int coven_rest_known(JNIEnv *env);

// In android.blood: the connection and the fetchers, until the app closes.
void coven_phone_run(uint64_t mail);
// In rest.blood: the service behind the notifications, until it is stopped.
void coven_rest_run(void);
#endif
