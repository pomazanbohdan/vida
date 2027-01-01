// Private, version-independent language choice. 0 follows the OS.
#include <stdio.h>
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
    int c = fgetc(f);
    bool valid = c >= 0 && c <= 6 && fgetc(f) == EOF && !ferror(f);
    fclose(f);
    if (!valid) return false;
    *choice = (uint8_t)c;
    return true;
}

static void vida_locale_save(ANativeActivity *activity, uint8_t choice) {
    char path[PATH_MAX], tmp[PATH_MAX + 5];
    if (!vida_locale_path(activity, path) || choice > 6) return;
    uint8_t previous;
    if (vida_locale_load(activity, &previous) && choice == previous) return;
    mkdir(activity->internalDataPath, 0700);
    snprintf(tmp, sizeof tmp, "%s.tmp", path);
    FILE *f = fopen(tmp, "wb");
    if (!f) return;
    bool ok = fputc(choice, f) != EOF;
    if (fclose(f) != 0 || !ok || rename(tmp, path) != 0) remove(tmp);
}

static uint32_t vida_profile_status(ANativeActivity *activity) {
    JNIEnv *env=activity->env;
    jclass cls=(*env)->GetObjectClass(env,activity->clazz);
    jfieldID field=(*env)->GetFieldID(env,cls,"profileStatus","I");
    (*env)->DeleteLocalRef(env,cls);
    return (uint32_t)(*env)->GetIntField(env,activity->clazz,field);
}

static uint8_t *vida_catalog(ANativeActivity *activity,uint8_t pref,size_t *length) {
    JNIEnv *env=activity->env;
    jclass cls=(*env)->GetObjectClass(env,activity->clazz);
    jfieldID field=(*env)->GetFieldID(env,cls,"profileList","[B");
    jbyteArray data=(jbyteArray)(*env)->GetObjectField(env,activity->clazz,field);
    (*env)->DeleteLocalRef(env,cls);
    if(!data)return NULL;
    jsize n=(*env)->GetArrayLength(env,data);
    uint8_t *copy=malloc((size_t)n+1);
    if(copy){
        copy[0]=pref;
        if(n)(*env)->GetByteArrayRegion(env,data,0,n,(jbyte *)(copy+1));
        *length=(size_t)n+1;
    }
    (*env)->DeleteLocalRef(env,data);
    return copy;
}
