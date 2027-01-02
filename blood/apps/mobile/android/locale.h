// Private settings: language (0 follows the OS), then four format choices.
// A one-byte file written by an older build holds only the language.
#define VIDA_SETTINGS 5
#include <stdio.h>
#include <string.h>
#include <stdint.h>
#include <sys/stat.h>
#include <limits.h>

static bool vida_locale_path(ANativeActivity *activity, char *path) {
    if (!activity || !activity->internalDataPath) return false;
    int n = snprintf(path, PATH_MAX, "%s/vida.language", activity->internalDataPath);
    return n > 0 && n < PATH_MAX;
}

static bool vida_locale_load(ANativeActivity *activity, uint8_t *choice) {
    char path[PATH_MAX];
    if (!vida_locale_path(activity, path)) return false;
    FILE *f = fopen(path, "rb");
    if (!f) return false;
    uint8_t data[VIDA_SETTINGS + 1] = {0};
    size_t n = fread(data, 1, sizeof data, f);
    bool valid = (n == 1 || n == VIDA_SETTINGS) && data[0] <= 6 && !ferror(f);
    fclose(f);
    if (!valid) return false;
    memcpy(choice, data, VIDA_SETTINGS);
    return true;
}

static void vida_locale_save(ANativeActivity *activity, const uint8_t *choice) {
    char path[PATH_MAX], tmp[PATH_MAX + 5];
    if (!vida_locale_path(activity, path) || choice[0] > 6) return;
    uint8_t previous[VIDA_SETTINGS];
    if (vida_locale_load(activity, previous) && !memcmp(choice, previous, VIDA_SETTINGS)) return;
    mkdir(activity->internalDataPath, 0700);
    snprintf(tmp, sizeof tmp, "%s.tmp", path);
    FILE *f = fopen(tmp, "wb");
    if (!f) return;
    bool ok = fwrite(choice, 1, VIDA_SETTINGS, f) == VIDA_SETTINGS;
    if (fclose(f) != 0 || !ok || rename(tmp, path) != 0) remove(tmp);
}

static uint32_t vida_profile_status(ANativeActivity *activity) {
    JNIEnv *env=activity->env;
    jclass cls=(*env)->GetObjectClass(env,activity->clazz);
    jfieldID field=(*env)->GetFieldID(env,cls,"profileStatus","I");
    (*env)->DeleteLocalRef(env,cls);
    return (uint32_t)(*env)->GetIntField(env,activity->clazz,field);
}

uint32_t blood_android_event(uint64_t, uint32_t, uint32_t, int32_t, int32_t, uint64_t, bool, bool, const uint8_t *, size_t);
// The stored relays, handed to the screens right after they open.
static void vida_relays_load(ANativeActivity *activity, uint64_t handle, bool night) {
    JNIEnv *env=activity->env;
    jclass cls=(*env)->GetObjectClass(env,activity->clazz);
    jfieldID field=(*env)->GetFieldID(env,cls,"relayData","[B");
    jbyteArray data=(jbyteArray)(*env)->GetObjectField(env,activity->clazz,field);
    (*env)->DeleteLocalRef(env,cls);
    if(!data)return;
    jsize n=(*env)->GetArrayLength(env,data);
    jbyte *bytes=n>0?(*env)->GetByteArrayElements(env,data,NULL):NULL;
    if(bytes){
        (void)blood_android_event(handle,0x56494442u,0,0,0,0,false,night,(const uint8_t *)bytes,(size_t)n);
        (*env)->ReleaseByteArrayElements(env,data,bytes,JNI_ABORT);
    }
    (*env)->DeleteLocalRef(env,data);
}

static uint8_t *vida_catalog(ANativeActivity *activity,const uint8_t *settings,size_t *length) {
    JNIEnv *env=activity->env;
    jclass cls=(*env)->GetObjectClass(env,activity->clazz);
    jfieldID field=(*env)->GetFieldID(env,cls,"profileList","[B");
    jbyteArray data=(jbyteArray)(*env)->GetObjectField(env,activity->clazz,field);
    (*env)->DeleteLocalRef(env,cls);
    if(!data)return NULL;
    jsize n=(*env)->GetArrayLength(env,data);
    uint8_t *copy=malloc((size_t)n+VIDA_SETTINGS);
    if(copy){
        memcpy(copy,settings,VIDA_SETTINGS);
        if(n)(*env)->GetByteArrayRegion(env,data,0,n,(jbyte *)(copy+VIDA_SETTINGS));
        *length=(size_t)n+VIDA_SETTINGS;
    }
    (*env)->DeleteLocalRef(env,data);
    return copy;
}
