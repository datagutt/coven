#ifndef COVEN_PHONE_H
#define COVEN_PHONE_H
#include <jni.h>
#include <stdint.h>

// This thread's Java, which is made known to it if needed.
JNIEnv *coven_env(void);
jclass coven_tls(void);

// In android.blood: the connection and the fetchers, until the app closes.
void coven_phone_run(uint64_t mail);
#endif
