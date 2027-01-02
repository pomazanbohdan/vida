package dev.vida.preview;

import android.util.Base64;

import android.app.NativeActivity;
import android.os.Bundle;
import android.content.res.Configuration;
import android.text.InputType;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.inputmethod.*;
import java.nio.charset.StandardCharsets;

// The Vulkan scene owns the caret and value. This view only bridges the system IME.
public final class VidaActivity extends NativeActivity {
    static boolean nativeReady;
    // Logic and tables live in Blood; these only move bytes across JNI.
    static String text(int language,String key) {
        byte[] value=textNative(language,key.getBytes(java.nio.charset.StandardCharsets.UTF_8));
        return value==null?key:new String(value,java.nio.charset.StandardCharsets.UTF_8);
    }
    static int color(boolean dark,String token) {
        int value=colorNative(dark,token.getBytes(java.nio.charset.StandardCharsets.UTF_8));
        if(value==0)throw new IllegalStateException(token);
        return value;
    }
    static String inviteAddress(long now) {
        byte[] nonce=new byte[32];
        new java.security.SecureRandom().nextBytes(nonce);
        return new String(inviteAddressNative(nonce,now),java.nio.charset.StandardCharsets.UTF_8);
    }
    static boolean inviteValid(String value,long now) {
        return inviteValidNative(value.getBytes(java.nio.charset.StandardCharsets.UTF_8),now);
    }
    private static native byte[] textNative(int language,byte[] key);
    private static native int colorNative(boolean dark,byte[] token);
    private static native byte[] inviteAddressNative(byte[] nonce,long now);
    private static native boolean inviteValidNative(byte[] address,long now);
    static native String pickMime(int op);
    static native int pickLimit(int op);
    static native int avatarBounds(byte[] data,int size);
    static native float avatarSide(float width,float height,float zoom);
    static native byte[] qrRead(byte[] frame,int width,int height);
    static native double avatarAxis(double extent,double side,double center);
    private int profileStatus;
    private byte[] profileList = new byte[0];
    private boolean switching;
    private void switchProfile(byte[] name,int language) {

        try {
            LocalAccount.select(this,java.util.UUID.fromString(new String(name,StandardCharsets.UTF_8)));
            recreate();
        } catch(Exception e){
            switching=false;
            android.widget.Toast.makeText(this,text(language,"prf.app_profile_unavailable"),android.widget.Toast.LENGTH_LONG).show();
        }
    }
    @Override protected void onActivityResult(int request,int result,android.content.Intent data) {
        super.onActivityResult(request,result,data);
        if (request==41) { if(result==RESULT_OK) recreate(); else switching=false; }
        String value=request==42 && result==RESULT_OK && data!=null ? data.getStringExtra("relay") : null;
        if (value!=null) offered=value.getBytes(StandardCharsets.UTF_8);
    }
    private void identity(int op, int language, byte[] name) {
        if(switching || isFinishing() || isDestroyed())return;
        if(op==12) {
            try { startActivity(new android.content.Intent(android.provider.Settings.ACTION_DISPLAY_SETTINGS)); }
            catch(android.content.ActivityNotFoundException ex) { startActivity(new android.content.Intent(android.provider.Settings.ACTION_SETTINGS)); }
            return;
        }
        if(relay(op,language,name))return;
        switching=true;
        if(op==9){switchProfile(name,language);return;}
        startActivityForResult(new android.content.Intent(this,IdentityActivity.class)
            .putExtra("op",op).putExtra("lang",language).putExtra("name",new String(name, StandardCharsets.UTF_8)),41);
    }
    private long session;
    private long themeHost;
    static native int envelope(byte[] data);
    static native long relayCheck(byte[] url,byte[] token);
    private static native void relayEvent(long host,int kind,byte[] data);
    private static final int CHECKED=0x56494443, OFFERED=0x56494444;
    // Read by the native host when it opens the screens.
    private byte[] relayData = new byte[0];
    private byte[] offered;

    // url, then "plain" or "sealed", then the token. A typed token is sealed before it goes back to be kept.
    private void checkRelay(String job) {
        String[] part=job.split("\n",-1);
        if (part.length!=4) return;
        new Thread(()->{
            long ms=-1;
            String sealed="";
            try {
                byte[] token=new byte[0];
                if (part[1].equals("plain")) {
                    token=part[2].getBytes(StandardCharsets.UTF_8);
                    sealed=Base64.encodeToString(LocalAccount.crypt(token,true),Base64.NO_WRAP);
                } else if (!part[2].isEmpty()) {
                    token=LocalAccount.crypt(Base64.decode(part[2],Base64.NO_WRAP),false);
                    sealed=part[2];
                }
                ms=relayCheck(part[0].getBytes(StandardCharsets.UTF_8),token);
            } catch (Exception unreadable) { ms=-1; }
            String answer=ms+"\n"+sealed+"\n"+part[0]+"\n"+part[3];
            runOnUiThread(()->{
                if (!isDestroyed()) relayEvent(themeHost,CHECKED,answer.getBytes(StandardCharsets.UTF_8));
            });
        }).start();
    }
    private boolean relay(int op,int language,byte[] data) {
        if (op==14) {
            relayData=data;
            getSharedPreferences("relays",MODE_PRIVATE).edit().putString("data",new String(data,StandardCharsets.UTF_8)).apply();
        } else if (op==15) checkRelay(new String(data,StandardCharsets.UTF_8));
        else if (op==16 || op==17) startActivityForResult(new android.content.Intent(this,IdentityActivity.class)
            .putExtra("op",op-2).putExtra("lang",language),42);
        else return false;
        return true;
    }
    // The window is back: a scanned value can reach the screens.
    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused && offered!=null) {
            byte[] value=offered;
            offered=null;
            getWindow().getDecorView().post(()->relayEvent(themeHost,OFFERED,value));
        }
    }
    static native int recoveryPolicy(int count, boolean same, java.nio.ByteBuffer table, byte[] digest);
    private static native void systemTheme(long host, boolean dark);
    private View editor;
    private static native void input(long session, byte[] utf8, int deletes);

    @Override protected void onCreate(Bundle state) {
        profileStatus=LocalAccount.startup(this);
        if (profileStatus==1) {
            try { profileList=LocalAccount.catalog(this); }
            catch(Exception e) { profileStatus=2; }
        }
        relayData=getSharedPreferences("relays",MODE_PRIVATE).getString("data","").getBytes(StandardCharsets.UTF_8);
        super.onCreate(state);
        nativeReady = true;
        applySystemBars(getResources().getConfiguration());
        editor = new View(this) {
            @Override public boolean onCheckIsTextEditor() { return session != 0; }
            @Override public InputConnection onCreateInputConnection(EditorInfo info) {
                if (session == 0) return null;
                info.inputType = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS;
                info.imeOptions = EditorInfo.IME_ACTION_DONE | EditorInfo.IME_FLAG_NO_EXTRACT_UI
                    | EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING;
                return new Connection(this, session);
            }
        };
        editor.setFocusableInTouchMode(true);
        editor.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        addContentView(editor, new ViewGroup.LayoutParams(1, 1));
    }

    @Override public void onConfigurationChanged(Configuration config) {
        super.onConfigurationChanged(config);
        applySystemBars(config);
    }

    private void applySystemBars(Configuration config) {
        boolean night = (config.uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        if (themeHost != 0) systemTheme(themeHost, night);
        View decor = getWindow().getDecorView();
        int mask = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        int flags = decor.getSystemUiVisibility();
        decor.setSystemUiVisibility(night ? flags & ~mask : flags | mask);
    }

    private boolean keyboard(long token) {
        if (editor == null) return false;
        session = token;
        InputMethodManager ime = getSystemService(InputMethodManager.class);
        if (token == 0) {
            ime.hideSoftInputFromWindow(editor.getWindowToken(), 0);
            editor.clearFocus();
        } else {
            editor.requestFocus();
            ime.restartInput(editor);
            editor.post(() -> {
                if (session == token) ime.showSoftInput(editor, 0);
            });
        }
        return true;
    }

    private final class Connection extends BaseInputConnection {
        private final long token;
        Connection(View view, long value) { super(view, true); token = value; }
        @Override public boolean setComposingText(CharSequence text, int position) {
            if (token != session || !super.setComposingText(text, position)) return false;
            input(token, text.toString().getBytes(StandardCharsets.UTF_8), -1);
            return true;
        }
        @Override public boolean commitText(CharSequence text, int position) {
            if (token != session) return false;
            getEditable().clear();
            input(token, text.toString().getBytes(StandardCharsets.UTF_8), 0);
            return true;
        }
        @Override public boolean finishComposingText() {
            if (getEditable().length() > 0) return commitText(getEditable().toString(), 1);
            return true;
        }
        @Override public boolean deleteSurroundingText(int before, int after) {
            if (token != session || after != 0 || before < 0 || before > 1024) return false;
            if (getEditable().length() > 0) {
                if (!super.deleteSurroundingText(before, after)) return false;
                input(token, getEditable().toString().getBytes(StandardCharsets.UTF_8), -1);
                return true;
            }
            input(token, null, before);
            return true;
        }
        @Override public boolean sendKeyEvent(KeyEvent event) {
            if (event.getKeyCode() == KeyEvent.KEYCODE_DEL)
                return event.getAction() != KeyEvent.ACTION_DOWN || deleteSurroundingText(1, 0);
            return super.sendKeyEvent(event);
        }
        @Override public boolean performEditorAction(int action) {
            finishComposingText();
            getSystemService(InputMethodManager.class).hideSoftInputFromWindow(editor.getWindowToken(), 0);
            return true;
        }
    }
}
