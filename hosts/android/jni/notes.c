// Hands notes of the game to GameActivity.note(byte[]), on the thread of the game. The way back needs no C:
// BloodView.postEvent.
#include <jni.h>
#include <stdint.h>

static JavaVM *vm;
static jclass activity;
static jmethodID note;

// Called from JNI_OnLoad, the only place where the classes of the app can be found by name.
int32_t dots_notes_open(uint64_t java_vm) {
    JNIEnv *env = NULL;
    vm = (JavaVM *)(uintptr_t)java_vm;
    if ((*vm)->GetEnv(vm, (void **)&env, JNI_VERSION_1_6) != JNI_OK) return 0;
    jclass found = (*env)->FindClass(env, "io/github/dkutko/dotsgame/GameActivity");
    if (!found) return 0;
    activity = (*env)->NewGlobalRef(env, found);
    note = (*env)->GetStaticMethodID(env, found, "note", "([B)V");
    (*env)->DeleteLocalRef(env, found);
    return activity && note;
}

void dots_notes_send(const uint8_t *text, size_t size) {
    JNIEnv *env = NULL;
    if (!vm || !note || (*vm)->GetEnv(vm, (void **)&env, JNI_VERSION_1_6) != JNI_OK) return;
    jbyteArray bytes = (*env)->NewByteArray(env, (jsize)size);
    if (bytes) {
        (*env)->SetByteArrayRegion(env, bytes, 0, (jsize)size, (const jbyte *)text);
        (*env)->CallStaticVoidMethod(env, activity, note, bytes);
        (*env)->DeleteLocalRef(env, bytes);
    }
    if ((*env)->ExceptionCheck(env)) (*env)->ExceptionClear(env);
}
