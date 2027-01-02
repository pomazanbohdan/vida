static void vida_theme(JNIEnv *env, jclass cls, jlong token, jboolean night) {
    (void)env;
    (void)cls;
    BloodAndroidHost *host = blood_android_host_from_token((uint64_t)token);
    if (!host || host->destroyed || host->vida_dark == (night == JNI_TRUE)) return;
    host->vida_dark = night == JNI_TRUE;
    if (!host->configured || !host->handle) return;
    blood_android_pin(host);
    (void)blood_android_dispatch_pinned(host, 0x56494454u, 0, 0, 0,
        blood_android_mono_ns(), NULL, 0, false);
    (void)blood_android_unpin(host);
}

extern uint32_t vida_recovery_policy(uint32_t, bool, const uint8_t *, size_t, const uint8_t *, size_t);
static jint vida_policy(JNIEnv *env, jclass cls, jint count, jboolean same, jobject table, jbyteArray digest) {
    (void)cls;
    if (count < 15) return 1;
    if (!table || !digest || (*env)->GetArrayLength(env, digest) != 32) return 4;
    const uint8_t *data = (*env)->GetDirectBufferAddress(env, table);
    jlong length = (*env)->GetDirectBufferCapacity(env, table);
    if (!data || length <= 0) return 4;
    uint8_t hash[32];
    (*env)->GetByteArrayRegion(env, digest, 0, 32, (jbyte *)hash);
    return (jint)vida_recovery_policy((uint32_t)count, same == JNI_TRUE, data, (size_t)length, hash, 32);
}

extern uint32_t vida_envelope(const uint8_t *, size_t);
static jint vida_classify(JNIEnv *env, jclass cls, jbyteArray data) {
    (void)cls;
    if (!data) return 0;
    jsize len = (*env)->GetArrayLength(env, data);
    if (len < 62 || len > 4194386) return 0;
    jbyte *bytes = (*env)->GetByteArrayElements(env, data, NULL);
    if (!bytes) return 0;
    jint kind = (jint)vida_envelope((const uint8_t *)bytes, (size_t)len);
    (*env)->ReleaseByteArrayElements(env, data, bytes, JNI_ABORT);
    return kind;
}

extern uint32_t vida_pick_options(uint32_t,uint8_t *,size_t);
static jstring vida_mime(JNIEnv *env,jclass cls,jint op) {
    (void)cls;
    uint8_t mime[32];
    if (!vida_pick_options(op,mime,sizeof mime)) return NULL;
    return (*env)->NewStringUTF(env,(const char *)mime);
}
static jint vida_limit(JNIEnv *env,jclass cls,jint op) {
    (void)env; (void)cls;
    uint8_t mime[32];
    return (jint)vida_pick_options(op,mime,sizeof mime);
}
extern uint32_t vida_avatar_bounds(const uint8_t *,size_t);
static jint vida_bounds(JNIEnv *env,jclass cls,jbyteArray data,jint size) {
    (void)cls;
    if (!data || size <= 0) return 0;
    jsize len=(*env)->GetArrayLength(env,data);
    if (size>len) return 0;
    jbyte *src=(*env)->GetByteArrayElements(env,data,NULL);
    if (!src) return 0;
    jint status=(jint)vida_avatar_bounds((const uint8_t *)src+(len-size),(size_t)size);
    (*env)->ReleaseByteArrayElements(env,data,src,JNI_ABORT);
    return status;
}
extern float vida_avatar_side(float,float,float);
static jfloat vida_side(JNIEnv *env,jclass cls,jfloat width,jfloat height,jfloat zoom) {
    (void)env; (void)cls;
    return vida_avatar_side(width,height,zoom);
}
extern uint64_t vida_qr_read(const uint8_t *,size_t,uint64_t,uint8_t *,size_t);
static jbyteArray vida_read_frame(JNIEnv *env,jclass cls,jbyteArray frame,jint w,jint h) {
    (void)cls;
    if (!frame || w<21 || h<21 || (int64_t)w*h>(*env)->GetArrayLength(env,frame)) return NULL;
    int edge=w<h?w:h;
    if (edge>2048) return NULL;
    uint8_t *gray=malloc((size_t)edge*edge);
    if (!gray) return NULL;
    jbyte *src=(*env)->GetByteArrayElements(env,frame,NULL);
    if (!src) { free(gray); return NULL; }
    for (int i=0;i<edge;i++) memcpy(gray+i*edge,src+((h-edge)/2+i)*w+(w-edge)/2,edge);
    (*env)->ReleaseByteArrayElements(env,frame,src,JNI_ABORT);
    uint8_t out[12288];
    uint64_t n=vida_qr_read(gray,(size_t)edge*edge,edge,out,sizeof out);
    free(gray);
    if (!n || n>sizeof out) return NULL;
    jbyteArray result=(*env)->NewByteArray(env,(jsize)n);
    if (result) (*env)->SetByteArrayRegion(env,result,0,(jsize)n,(const jbyte *)out);
    return result;
}

extern double vida_avatar_axis(double,double,double);
static jdouble vida_crop(JNIEnv *env, jclass cls, jdouble extent, jdouble side, jdouble center) {
    (void)env; (void)cls;
    return vida_avatar_axis(extent,side,center);
}

extern uint64_t vida_text(uint32_t, const uint8_t *, size_t, uint8_t *, size_t);
extern uint32_t vida_color(bool, const uint8_t *, size_t);
extern uint64_t vida_invite_address(const uint8_t *, size_t, uint64_t, uint8_t *, size_t);
extern uint32_t vida_invite_valid(const uint8_t *, size_t, uint64_t);
static jsize vida_copy(JNIEnv *env, jbyteArray data, uint8_t *out, jsize cap) {
    if (!data) return 0;
    jsize len = (*env)->GetArrayLength(env, data);
    if (len <= 0 || len > cap) return 0;
    (*env)->GetByteArrayRegion(env, data, 0, len, (jbyte *)out);
    return len;
}
static jbyteArray vida_bytes(JNIEnv *env, const uint8_t *data, uint64_t len) {
    if (!len) return NULL;
    jbyteArray result = (*env)->NewByteArray(env, (jsize)len);
    if (result) (*env)->SetByteArrayRegion(env, result, 0, (jsize)len, (const jbyte *)data);
    return result;
}
static jbyteArray vida_j_text(JNIEnv *env, jclass cls, jint lang, jbyteArray key) {
    (void)cls;
    uint8_t name[128], out[4096];
    jsize len = vida_copy(env, key, name, sizeof name);
    return len ? vida_bytes(env, out, vida_text((uint32_t)lang, name, (size_t)len, out, sizeof out)) : NULL;
}
static jint vida_j_color(JNIEnv *env, jclass cls, jboolean dark, jbyteArray token) {
    (void)cls;
    uint8_t name[64];
    jsize len = vida_copy(env, token, name, sizeof name);
    return len ? (jint)vida_color(dark == JNI_TRUE, name, (size_t)len) : 0;
}
static jbyteArray vida_j_invite(JNIEnv *env, jclass cls, jbyteArray nonce, jlong now) {
    (void)cls;
    uint8_t seed[32], out[128];
    if (vida_copy(env, nonce, seed, sizeof seed) != 32 || now < 0) return NULL;
    return vida_bytes(env, out, vida_invite_address(seed, sizeof seed, (uint64_t)now, out, sizeof out));
}
static jboolean vida_j_valid(JNIEnv *env, jclass cls, jbyteArray address, jlong now) {
    (void)cls;
    uint8_t text[128];
    jsize len = vida_copy(env, address, text, sizeof text);
    return len && now >= 0 && vida_invite_valid(text, (size_t)len, (uint64_t)now) ? JNI_TRUE : JNI_FALSE;
}

extern int64_t vida_relay_check(const uint8_t *, size_t, const uint8_t *, size_t);
// Called on a thread of its own: the check waits for the relay.
static jlong vida_j_relay(JNIEnv *env, jclass cls, jbyteArray url, jbyteArray token) {
    (void)cls;
    uint8_t address[512], secret[512];
    jsize len = vida_copy(env, url, address, sizeof address);
    jsize size = vida_copy(env, token, secret, sizeof secret);
    // A token that does not fit is refused, never dropped: an open relay would answer as if it were taken.
    if (token && !size && (*env)->GetArrayLength(env, token) > 0) return -2;
    return len ? (jlong)vida_relay_check(address, (size_t)len, secret, (size_t)size) : -1;
}

// A check's answer or a scanned value, handed to the screens on the UI thread.
static void vida_j_event(JNIEnv *env, jclass cls, jlong token, jint kind, jbyteArray data) {
    (void)cls;
    BloodAndroidHost *host = blood_android_host_from_token((uint64_t)token);
    if (!host || host->destroyed || !host->handle || !data || kind < 0x56494443 || kind > 0x56494444) return;
    jsize n = (*env)->GetArrayLength(env, data);
    if (n <= 0 || n > 4096) return;
    jbyte *bytes = (*env)->GetByteArrayElements(env, data, NULL);
    if (!bytes) return;
    blood_android_pin(host);
    (void)blood_android_dispatch_pinned(host, (uint32_t)kind, 0, 0, 0,
        blood_android_mono_ns(), (const uint8_t *)bytes, (size_t)n, false);
    (void)blood_android_unpin(host);
    (*env)->ReleaseByteArrayElements(env, data, bytes, JNI_ABORT);
}

static void vida_bind_theme(BloodAndroidHost *host) {
    JNIEnv *env = host->activity->env;
    jobject activity = host->activity->clazz;
    jclass cls = (*env)->GetObjectClass(env, activity);
    if (!cls) return;
    JNINativeMethod method[] = {{"systemTheme", "(JZ)V", (void *)vida_theme}, {"recoveryPolicy", "(IZLjava/nio/ByteBuffer;[B)I", (void *)vida_policy}, {"envelope", "([B)I", (void *)vida_classify}, {"avatarAxis","(DDD)D",(void *)vida_crop},{"avatarSide","(FFF)F",(void *)vida_side},{"qrRead","([BII)[B",(void *)vida_read_frame},{"pickMime","(I)Ljava/lang/String;",(void *)vida_mime},{"pickLimit","(I)I",(void *)vida_limit},{"avatarBounds","([BI)I",(void *)vida_bounds},{"textNative","(I[B)[B",(void *)vida_j_text},{"colorNative","(Z[B)I",(void *)vida_j_color},{"inviteAddressNative","([BJ)[B",(void *)vida_j_invite},{"inviteValidNative","([BJ)Z",(void *)vida_j_valid},{"relayCheck","([B[B)J",(void *)vida_j_relay},{"relayEvent","(JI[B)V",(void *)vida_j_event}};
    jfieldID field = (*env)->GetFieldID(env, cls, "themeHost", "J");
    if (field && (*env)->RegisterNatives(env, cls, method, sizeof method / sizeof method[0]) == 0)
        (*env)->SetLongField(env, activity, field, (jlong)host->frame_token);
    (*env)->DeleteLocalRef(env, cls);
}

static void vida_action(BloodAndroidHost *host, uint32_t flags) {
    JNIEnv *env = host->activity->env;
    jobject activity = host->activity->clazz;
    jclass cls = (*env)->GetObjectClass(env, activity);
    if (!cls) return;
    jmethodID method = (*env)->GetMethodID(env, cls, "identity", "(II[B)V");
    uint8_t name[16384];
    uint32_t op = flags >> 24;
    size_t size = (op == 2 || op == 9 || op == 14 || op == 15) ? blood_android_snapshot(host->handle, name, sizeof name) : 0;
    jbyteArray bytes = (*env)->NewByteArray(env, (jsize)size);
    if (method && bytes) {
        if (size) (*env)->SetByteArrayRegion(env, bytes, 0, (jsize)size, (const jbyte *)name);
        (*env)->CallVoidMethod(env, activity, method, (jint)(flags >> 24), (jint)((flags >> 20) & 15), bytes);
    }
    if (bytes) (*env)->DeleteLocalRef(env, bytes);
    (*env)->DeleteLocalRef(env, cls);
}

static void vida_input(JNIEnv *env, jclass cls, jlong token, jbyteArray text, jint deletes) {
    (void)cls;
    BloodAndroidHost *host = blood_android_host_from_token((uint64_t)token);
    if (!host || !host->wants_keyboard || host->destroyed) return;
    blood_android_pin(host);
    if (text) {
        jsize n = (*env)->GetArrayLength(env, text);
        if (n == 0) {
            (void)blood_android_dispatch_pinned(host, 0x56494441u, 0, -1, 0,
                blood_android_mono_ns(), NULL, 0, false);
        } else if (n <= 65536) {
            jbyte *bytes = (*env)->GetByteArrayElements(env, text, NULL);
            if (bytes) {
                (void)blood_android_dispatch_pinned(host, 0x56494441u, 0, deletes, 0,
                    blood_android_mono_ns(), (const uint8_t *)bytes, (size_t)n, false);
                (*env)->ReleaseByteArrayElements(env, text, bytes, JNI_ABORT);
            }
        }
    } else {
        for (int i = 0; i < deletes && host->wants_keyboard; ++i)
            if (!blood_android_dispatch_pinned(host, BLOOD_ANDROID_EV_KEY, 0, UI_KEY_BACKSPACE,
                    0, blood_android_mono_ns(), NULL, 0, false)) break;
    }
    (void)blood_android_unpin(host);
}

static bool vida_keyboard(ANativeActivity *activity, JNIEnv *env, bool show) {
    BloodAndroidHost *host = activity->instance;
    if (!host) return false;
    jclass cls = (*env)->GetObjectClass(env, activity->clazz);
    if (!cls) return false;
    JNINativeMethod method = {"input", "(J[BI)V", (void *)vida_input};
    jmethodID fn = (*env)->GetMethodID(env, cls, "keyboard", "(J)Z");
    bool ok = fn && (*env)->RegisterNatives(env, cls, &method, 1) == 0 &&
        (*env)->CallBooleanMethod(env, activity->clazz, fn, (jlong)(show ? host->frame_token : 0));
    (*env)->DeleteLocalRef(env, cls);
    if (blood_android_jni_clear_exception(env)) return false;
    return ok;
}
