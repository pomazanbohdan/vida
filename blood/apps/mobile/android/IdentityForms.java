package dev.vida.preview;

import android.graphics.drawable.GradientDrawable;
import android.app.*;
import android.content.*;
import android.content.ClipboardManager;
import android.graphics.*;
import android.net.Uri;
import android.text.*;
import android.view.*;
import android.widget.*;
import java.io.*;
import java.nio.*;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.Arrays;

final class IdentityForms {
    private final IdentityActivity a;
    private int lang;
    private Bitmap photo;
    private LocalAccount draft;
    private ImageView thumbnail;
    private void syncPhoto() {
        thumbnail.setImageBitmap(photo);
        thumbnail.setVisibility(photo==null ? View.GONE : View.VISIBLE);
    }
    private Spinner[] audienceSelectors(IdentityActivity.Page screen,String[] options) {
        Spinner[] audience=new Spinner[2];
        for (int i=0;i<2;i++) {
            String label=i==0?t("prf.app_name"):t("msg.attach.photo");
            screen.note(label);
            Spinner select=new Spinner(a); select.setMinimumHeight(dp(48)); select.setContentDescription(label);
            select.setAdapter(new ArrayAdapter<String>(a,android.R.layout.simple_spinner_dropdown_item,options));
            select.setSelection(i==0?draft.nameAudience:draft.photoAudience);
            audience[i]=select;
            screen.body(select);
        }
        return audience;
    }
    private void settings(LocalAccount account) {
        if (a.isDestroyed() || a.isFinishing()) return;
        draft=account;
        photo=draft.image;
        LinearLayout box=panel();
        thumbnail=new ImageView(a);
        thumbnail.setContentDescription(t("prf.app_profile_photo"));
        box.addView(thumbnail,-1,dp(104)); syncPhoto();
        String[] options={t("prf.nobody"),t("nav.contacts"),t("prf.app_anyone_with_link")};
        IdentityActivity.Page screen=page(t("prf.my_profile")).body(box);
        EditText alias=field(box,t("prf.app_nickname"));
        alias.setText(draft.alias);
        alias.setFilters(new InputFilter[]{new InputFilter.LengthFilter(128)});
        screen.choices(new String[]{t("prf.app_generate_nickname"),t("prf.app_choose_photo"),t("prf.app_remove_photo")},(v,i)->{
            if (i==0) alias.setText(LocalAccount.suggest());
            if (i==1) pick(1);
            if (i==2) { photo=null; syncPhoto(); }
        });
        screen.note(t("prf.app_visibility_local"));
        Spinner[] audience=audienceSelectors(screen,options);
        screen.choices(new String[]{t("prf.how_others_see_me"),t("prf.app_backup_name_photo")},(v,i)->{
            String name=alias.getText().toString().trim();
            if (name.isEmpty()) name=draft.alias;
            if (i==1) { protect(name); return; }
            previewAudience(name,options,audience);
        });
        screen.submit(t("button.save"),(v,i)->{
            String name=alias.getText().toString().trim();
            int names=audience[0].getSelectedItemPosition(), photos=audience[1].getSelectedItemPosition();
            Runnable save=()->{
                if (a.isFinishing() || a.isDestroyed())return;
                if (!name.isEmpty()) draft.alias=name;
                draft.image=photo; draft.nameAudience=names; draft.photoAudience=photos;
                try { LocalAccount.save(a,draft); enterHome(); }
                catch(Exception e) { error(t("prf.app_save_failed")); }
            };
            if (names>account.nameAudience || photos>account.photoAudience)
                page(t("prf.app_change_visibility")).note(t("prf.app_future_sharing"))
                    .submit(t("con.confirm"),(x,y)->save.run()).navigate();
            else save.run();
        }).navigate();
    }
    private IdentityActivity.Page linkPage;
    private long readGeneration;
    private boolean currentRead(IdentityActivity.Page page,InlineQr scanner,long generation) {
        return generation==readGeneration && page!=null && page==linkPage && page.active()
            && scanner!=null && scanner==a.scanner && !a.isDestroyed();
    }
    private void link() {
        IdentityActivity.Page screen=page(t("dev.link_device"));
        TextView hint=small(t("dev.qr_profile_link_path"));
        TextView status=small("");
        status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        linkPage=screen;
        InlineQr scanner=new InlineQr(a,status,text->{
            if (screen.active() && screen==linkPage) invitation(text);
        });
        a.scanner=scanner;
        screen.cleanup=()->{
            scanner.close();
            if (linkPage==screen) { readGeneration++; linkPage=null; }
            if (a.scanner==scanner) a.scanner=null;
        };
        screen.context(t("onb.onb11.header")).body(hint).body(scanner.frame).body(status)
            .submit(t("chat.chl09.scan_qr"),(d,i)->{ readGeneration++; scanner.scan(); })
            .entry(t("dev.open_invite_file"),(d,i)->{ readGeneration++; scanner.reading(true); pick(5); })
            .entry(t("dev.paste_invite_text"),(d,i)->{ readGeneration++; scanner.reading(true); paste(); })
            .caution(t("dev.only_own_invite"));
        // With the permission already given the camera scans at once; otherwise the button asks for it.
        scanner.onScanning(()->screen.primary.setVisibility(View.GONE));
        screen.navigate();
    }
    private TextView small(String text) {
        TextView label=new TextView(a);
        label.setText(text); label.setTextSize(14); label.setTextColor(a.muted);
        label.setPadding(0,dp(4),0,dp(8));
        return label;
    }
    private void paste() {
        ClipboardManager clipboard=a.getSystemService(ClipboardManager.class);
        ClipData clip=null;
        try { if (clipboard!=null) clip=clipboard.getPrimaryClip(); }
        catch (SecurityException ignored) { /* Manual input remains available. */ }
        CharSequence raw=clip==null || clip.getItemCount()==0?null:clip.getItemAt(0).getText();
        invitation(raw==null || raw.length()>65536?"":raw.toString());
    }
    boolean picking;
    static final class Export {
        final byte[] bytes;
        final String name;
        final LocalAccount account;
        Export(byte[] data,String title,LocalAccount value) { bytes=data; name=title; account=value; }
    }
    Export retain() { return new Export(pending,pendingName,draft); }
    void resumePicker(int lang,Export saved) {
        this.lang = lang;
        picking = true;
        if (saved != null) { pending=saved.bytes; pendingName=saved.name; draft=saved.account; }
    }
    private byte[] pending;
    private String pendingName;
    IdentityForms(IdentityActivity owner) { a = owner; }
    private String t(String key) { return VidaActivity.text(lang,key); }
    private int dp(int v) { return Math.round(v * a.getResources().getDisplayMetrics().density); }
    private void error(String msg) { Toast.makeText(a,msg,Toast.LENGTH_LONG).show(); if (a.empty()) a.finish(); }
    private IdentityActivity.Page page(String title) { return a.new Page(title); }
    private LinearLayout panel() {
        LinearLayout box = new LinearLayout(a);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(dp(4),dp(12),dp(4),dp(8));
        return box;
    }
    private EditText field(LinearLayout box,String label) {
        TextView title = new TextView(a);
        title.setText(label); title.setTextSize(15);
        box.addView(title);
        EditText edit = new EditText(a);
        edit.setId(View.generateViewId()); title.setLabelFor(edit.getId());
        edit.setMinHeight(dp(52)); edit.setSingleLine(); edit.setSaveEnabled(false);
        box.addView(edit);
        return edit;
    }
    private void loadProfile(int op) {
        new Thread(()->{
            try { LocalAccount account=op==8 ? LocalAccount.draftAccount() : LocalAccount.open(a); if (account==null) throw new IOException(); a.runOnUiThread(()->{
                if (a.isFinishing() || a.isDestroyed()) return;
                if (op==7) settings(account);
                else { draft=account; photo=account.image; protect(account.alias); }
            }); }
            catch(Exception e) { a.runOnUiThread(()->error(t("prf.app_cannot_open_profile"))); }
        }).start();
    }
    void open(int op,int lang,String name) {
        this.lang = lang;
        if (op == 14) { relayScan(); return; }
        if (op == 15) { relayPick(); return; }
        if (op == 10) { devices(); return; }
        if (op == 7 || op == 8 || op == 11) {
            loadProfile(op); return;
        }
        if (op == 4 || op == 5) { link(); if(op==5)pick(5); return; }
        if (op == 2) { protect(name); return; }
        if (op == 6) { invitation(""); return; }

        pick(op);
    }
    private void pick(int op) {
        Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
            .setType(VidaActivity.pickMime(op));
        try { a.startActivityForResult(i,op); picking = true; }
        catch (ActivityNotFoundException | SecurityException ex) {
            if (op==5 && a.scanner!=null) a.scanner.reading(false);
            error(t("prf.app_no_compatible_app"));
        }
    }
    private ByteBuffer denylist;
    private int policy(String normalized, int n, boolean same) {
        try {
            java.security.MessageDigest sha = java.security.MessageDigest.getInstance("SHA-256");
            if (denylist == null && n >= 15) {
                try (DataInputStream in = new DataInputStream(a.getAssets().open("common.sha256bin"))) {
                    byte[] bytes = new byte[49233 * 32];
                    in.readFully(bytes);
                    if (in.read() != -1 || !new java.math.BigInteger(1,sha.digest(bytes)).toString(16)
                        .equals("e8e191f90d69ec347742e9286964e125eff4fd8c30eba89a5cb81eed3a744aa3")) return 4;
                    denylist = ByteBuffer.allocateDirect(bytes.length).put(bytes);
                }
            }
            byte[] raw = normalized.getBytes(StandardCharsets.UTF_8);
            try { return VidaActivity.recoveryPolicy(n,same,denylist,sha.digest(raw)); }
            finally { Arrays.fill(raw,(byte)0); }
        } catch (IOException | java.security.NoSuchAlgorithmException e) { return 4; }
    }
    private void exportCopy(String name, byte[] sealed) {
        if (a.isDestroyed() || a.isFinishing()) return;
        pending = sealed;
        pendingName = name;
        try { a.startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE).setType("application/octet-stream")
            .putExtra(Intent.EXTRA_TITLE,fileName(name)),7); picking = true; }
        catch (ActivityNotFoundException | SecurityException ex) {
            pending = null; pendingName = null;
            localOnly();
        }
    }
    private LinearLayout strengthMeter() {
        LinearLayout meter=new LinearLayout(a);
        meter.setOrientation(LinearLayout.HORIZONTAL);
        meter.setPadding(0,dp(8),0,0);
        for(int i=0;i<4;i++) {
            View segment=new View(a);
            LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,dp(6),1);
            if(i>0)lp.setMarginStart(dp(4));
            meter.addView(segment,lp);
        }
        return meter;
    }
    private void passwordFeedback(IdentityActivity.Page d,PasswordField secret,PasswordField confirmation,LinearLayout meter,TextView count) {
        String p = Normalizer.normalize(secret.input.getText(),Normalizer.Form.NFC);
        int n = p.codePointCount(0,p.length());
        String confirmed=Normalizer.normalize(confirmation.input.getText(),Normalizer.Form.NFC);
        boolean same=p.equals(confirmed);
        boolean mismatch=!same && !confirmed.isEmpty() && !p.startsWith(confirmed);
        confirmation.message(mismatch?t("prf.app_passwords_differ"):
            same && n>=15?t("prf.app_passwords_match"):"",mismatch);
        int decision=policy(p,n,same);
        secret.message(decision==2?t("prf.app_common_password"):
            decision==4?t("prf.app_password_list_unavailable"):"",decision==2 || decision==4);
        passwordStrength(meter,count,p,n,decision);
        d.primary.setEnabled(decision == 0);
        d.primary.setAlpha(decision == 0 ? 1f : 0.45f);
    }
    private void sealProfile(String name,IdentityActivity.Page d,PasswordField secret,PasswordField confirmation) {
        if (!secret.input.isEnabled() || !d.active() || picking || pending!=null) return;
        d.primary.setEnabled(false);
        byte[] pass = Normalizer.normalize(secret.input.getText(),Normalizer.Form.NFC).getBytes(StandardCharsets.UTF_8);
        Bitmap selected = photo;
        secret.busy(true); confirmation.busy(true);
        d.clear();
        d.primary.setText(t("prf.app_saving"));
        new Thread(() -> {
            try {
                ByteArrayOutputStream buffer = new ByteArrayOutputStream();
                try (DataOutputStream out = new DataOutputStream(buffer)) {
                    if (draft!=null) { out.writeUTF(""); out.writeUTF(draft.id.toString()); }
                    out.writeUTF(name);
                    if (selected != null && !selected.compress(Bitmap.CompressFormat.PNG,100,out)) throw new IOException();
                }
                byte[] sealed = ProfileArchive.process(buffer.toByteArray(),pass,true);
                a.runOnUiThread(()->{
                    if (!d.active() || a.isDestroyed()) return;
                    try { saveOrConfirm(name,sealed); }
                    catch(IOException failure) { error(t("prf.app_save_failed")); }
                });
            } catch (Exception ex) { a.runOnUiThread(()->error(t("prf.app_backup_failed"))); }
            finally {
                Arrays.fill(pass,(byte)0);
                a.runOnUiThread(()->{
                    if (a.isDestroyed() || a.isFinishing()) return;
                    secret.busy(false); confirmation.busy(false);
                    d.primary.setText(t("rcv.save_profile"));
                });
            }
        }).start();
    }
    private void protect(String name) {
        if (name.isEmpty()) { error(t("prf.app_enter_name")); return; }
        LinearLayout box = panel();
        PasswordField secret=new PasswordField(a,t("rcv.recovery_password"),true,true);
        PasswordField confirmation=new PasswordField(a,t("bkp.repeat_password"),true,false);
        EditText first=secret.input, repeat=confirmation.input;
        first.setNextFocusForwardId(repeat.getId());
        box.addView(secret,-1,-2);
        LinearLayout meter=strengthMeter();
        box.addView(meter,-1,-2);
        TextView count=new TextView(a);
        count.setGravity(Gravity.END);
        count.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE); count.setTextSize(14); count.setTextColor(a.ink);
        count.setPadding(0,dp(6),0,0); box.addView(count);
        box.addView(confirmation,-1,-2);
        secret.hint(t("rcv.min_15_characters"));
        IdentityActivity.Page d=page(t("rcv.save_profile")).body(box);
        showBoth(d,box,secret,confirmation);
        d.warning(t("rcv.forgotten_password_cannot_be_recovered"))
            .submit(t("rcv.save_profile"),null);
        boolean firstRun = a.empty() && draft!=null && a.getIntent().getIntExtra("op",0)==8;
        if (firstRun) d.secondary(t("button.not_now"),(p,i)->{
            if (!first.isEnabled() || a.isFinishing() || !d.active()) return;
            try { LocalAccount.create(a,draft); enterHome(); }
            catch(Exception ex) { error(t("prf.app_save_failed")); }
        });
        repeat.setOnEditorActionListener((v,action,event)->{
            return confirmPassword(action,d,first,repeat,confirmation);
        });
        d.bottomActions(!firstRun).navigate();
        TextWatcher watch = new TextWatcher() {
            public void beforeTextChanged(CharSequence x,int i,int n,int b) {}
            public void onTextChanged(CharSequence x,int i,int n,int b) {}
            public void afterTextChanged(Editable x) {
                passwordFeedback(d,secret,confirmation,meter,count);
            }
        };
        first.addTextChangedListener(watch); repeat.addTextChangedListener(watch); watch.afterTextChanged(null);
        d.primary.setOnClickListener(v -> sealProfile(name,d,secret,confirmation));
        d.cleanup = () -> { first.getText().clear(); repeat.getText().clear(); };
    }
    private void showBoth(IdentityActivity.Page d,LinearLayout box,PasswordField secret,PasswordField confirmation) {
        Button show=d.button(t("bkp.show_password"),false);
        show.setOnClickListener(v->{
            boolean shown=!show.isSelected();
            show.setSelected(shown);
            show.setText(t(shown?"prf.app_hide_password":"bkp.show_password"));
            secret.visible(shown); confirmation.visible(shown);
        });
        secret.bind(show); confirmation.bind(show);
        box.addView(show,-1,-2);
    }
    private void store(byte[] sealed) throws IOException {
        synchronized (LocalAccount.class) {
            writeArchive(sealed);

        }
    }
    private void writeArchive(byte[] sealed) throws IOException {
        android.util.AtomicFile file = new android.util.AtomicFile(LocalAccount.archive(a,draft.id));
        FileOutputStream stream = file.startWrite();
        try { stream.write(sealed); file.finishWrite(stream); }
        catch (IOException ex) { file.failWrite(stream); throw ex; }
    }
    private void confirmImport(byte[] sealed,java.util.UUID importedId,String name,Bitmap avatar,boolean duplicate) {
        page(duplicate?t("prf.app_profile_exists"):t("prf.app_add_local_profile")).note(name)
            .submit(duplicate?t("prf.app_switch_profile"):t("button.add"),(x,b)->{
                try {
                    if(a.isFinishing() || a.isDestroyed())return;
                    if(duplicate) LocalAccount.select(a,importedId);
                    else {
                        LocalAccount local=new LocalAccount(importedId,name);
                        local.image=avatar;
                        LocalAccount.add(a,local,sealed);
                    }
                    photo=avatar; enterHome();
                }
                catch(Exception ex) { error(t("prf.app_save_failed")); }
            }).navigate();
    }
    private void unlock(byte[] sealed,String file) {
        if (a.isDestroyed() || a.isFinishing()) return;
        LinearLayout box = panel();
        PasswordField secret=new PasswordField(a,t("rcv.recovery_password"),false,false);
        box.addView(secret,-1,-2);
        EditText password=secret.input;
        IdentityActivity.Page d = page(t("rcv.restore_profile"));
        // Removing the chosen file goes back to choosing one.
        d.chosen(file,t("rcv.file_selected"),t("button.cancel"),(p,i)->a.onBackPressed())
            .body(box).submit(t("rcv.restore"),null)
            .secondary(t("button.back"),(p,i)->a.onBackPressed()).topForm();

        d.cleanup=()->password.getText().clear();
        password.setOnEditorActionListener((field,action,key)->{
            if (action!=android.view.inputmethod.EditorInfo.IME_ACTION_DONE) return false;
            if (d.primary.isEnabled()) d.primary.performClick();
            return true;
        });
        d.navigate();
        d.primary.setOnClickListener(v -> {
            if (password.length()==0) { secret.message(t("bkp.enter_password"),true); return; }
            byte[] pass = Normalizer.normalize(password.getText(),Normalizer.Form.NFC).getBytes(StandardCharsets.UTF_8);
            secret.busy(true);
            password.getText().clear(); v.setEnabled(false);
            d.primary.setText(t("prf.app_checking"));
            new Thread(()->{
                try {
                    byte[] decoded = ProfileArchive.process(sealed,pass,false);
                    DataInputStream in = new DataInputStream(new ByteArrayInputStream(decoded));
                    String firstValue=in.readUTF();
                    boolean versioned=firstValue.isEmpty();
                    java.util.UUID importedId=versioned?java.util.UUID.fromString(in.readUTF()):java.util.UUID.nameUUIDFromBytes(sealed);
                    String name=versioned?in.readUTF():firstValue;
                    boolean duplicate=LocalAccount.contains(a,importedId);
                    if (name.trim().isEmpty()) throw new IOException();
                    Bitmap avatar=readAvatar(decoded,in);
                    a.runOnUiThread(()->{
                        if (!d.active() || a.isDestroyed()) return;
                        d.clear();
                        secret.busy(false); v.setEnabled(true);
                        d.primary.setText(t("rcv.restore"));
                        confirmImport(sealed,importedId,name,avatar,duplicate);
                    });
                } catch(Exception ex) {
                    a.runOnUiThread(()->{ if (d.active()) { secret.busy(false); v.setEnabled(true); d.primary.setText(t("rcv.restore")); secret.message(t("prf.app_wrong_password"),true); } });
                }
            }).start();
        });
    }
    private void profile(String name, Bitmap image, byte[] sealed) {
        if (a.isDestroyed() || a.isFinishing()) return;
        LinearLayout box = panel();
        if (image != null) {
            ImageView view = new ImageView(a);
            view.setImageBitmap(image); view.setAdjustViewBounds(true); view.setMaxHeight(dp(180));
            box.addView(view);
        }
        TextView label = new TextView(a); label.setText(name); label.setTextSize(22); box.addView(label);
        page(t("prf.app_local_profile")).body(box)
            .submit(t("con.create_copy"),(d,b)->{ if (sealed != null) exportCopy(name,sealed); else protect(name); }).navigate();
    }
    // A device invitation: Blood owns its format and validity; the deadline also survives clock changes.
    private static final long INVITE_TTL=300000L;
    private static final class Invite {
        final String address=VidaActivity.inviteAddress(System.currentTimeMillis());
        private final long deadline=android.os.SystemClock.elapsedRealtime()+INVITE_TTL;
        long seconds() {
            if(!VidaActivity.inviteValid(address,System.currentTimeMillis()))return 0;
            return Math.max(0,(deadline-android.os.SystemClock.elapsedRealtime()+999)/1000);
        }
        Bitmap bitmap(int side) throws com.google.zxing.WriterException {
            com.google.zxing.common.BitMatrix matrix=new com.google.zxing.qrcode.QRCodeWriter()
                .encode(address,com.google.zxing.BarcodeFormat.QR_CODE,side,side);
            int w=matrix.getWidth();
            int[] pixels=new int[w*w];
            for(int y=0;y<w;y++)for(int x=0;x<w;x++)pixels[y*w+x]=matrix.get(x,y)?0xff000000:0xffffffff;
            return Bitmap.createBitmap(pixels,w,w,Bitmap.Config.ARGB_8888);
        }
    }
    private Invite invite;
    private Invite savingInvite;
    private TextView deviceText(String label,int size) {
        TextView text=new TextView(a);
        text.setText(label); text.setTextSize(size); text.setTextColor(a.ink);
        text.setGravity(Gravity.CENTER); text.setPadding(dp(8),dp(8),dp(8),dp(8));
        return text;
    }
    private TextView deviceRow(String label, View.OnClickListener action) {
        TextView row=deviceText(label,16);
        row.setGravity(Gravity.START|Gravity.CENTER_VERTICAL);
        row.setMinHeight(dp(58)); row.setPadding(dp(16),dp(8),dp(16),dp(8));
        android.graphics.drawable.GradientDrawable bg=new android.graphics.drawable.GradientDrawable();
        bg.setColor(a.card);
        bg.setCornerRadius(dp(16));
        row.setBackground(new android.graphics.drawable.RippleDrawable(android.content.res.ColorStateList.valueOf(0x22008080),bg,null));
        if(action!=null)row.setOnClickListener(action);
        LinearLayout.LayoutParams params=new LinearLayout.LayoutParams(-1,-2);params.topMargin=dp(8);row.setLayoutParams(params);
        return row;
    }
    private void devices() {
        IdentityActivity.Page screen=page(t("nav.devices"));
        screen.content.setGravity(Gravity.TOP);
        ((TextView)screen.content.getChildAt(0)).setGravity(Gravity.START);
        LinearLayout box=panel();
        box.addView(deviceText(t("prf.scan_new"),15));
        ImageView qr=new ImageView(a);
        qr.setContentDescription(t("prf.app_invite_qr"));
        box.addView(qr,-1,dp(232));
        TextView timer=deviceText("",14);
        box.addView(timer);
        box.addView(deviceRow(android.os.Build.MODEL+"\n"+t("set.set04.this_device"),null));
        box.addView(deviceRow(t("prf.invite_address"),v->shareAddress()));
        box.addView(deviceRow(t("dev.save_invite_file"),v->saveAddress()));
        screen.body(box).navigate();
        Runnable tick=new Runnable() {
            public void run() {
                if(!screen.active() || a.isDestroyed())return;
                if(invite==null || invite.seconds()==0) {
                    invite=new Invite();
                    try { qr.setImageBitmap(invite.bitmap(dp(232))); }
                    catch(com.google.zxing.WriterException ex) { qr.setImageDrawable(null); error(t("prf.app_qr_error")); return; }
                }
                long left=invite.seconds();
                timer.setText(t("prf.app_expires_in")+" "+String.format(java.util.Locale.ROOT,"%d:%02d",left/60,left%60));
                timer.postDelayed(this,1000);
            }
        };
        screen.cleanup=()->{ timer.removeCallbacks(tick);invite=null; };
        tick.run();
    }
    private boolean activeInvite(Invite token) {
        if(token!=null && token.seconds()>0)return true;
        error(t("prf.app_invite_expired"));return false;
    }
    private void shareAddress() {
        if(!activeInvite(invite))return;
        try { a.startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,invite.address),t("prf.invite_address"))); }
        catch(ActivityNotFoundException ex){error(t("prf.app_no_share_target"));}
    }
    private void saveAddress() {
        if(!activeInvite(invite))return;
        savingInvite=invite;
        try { a.startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
            .setType("text/plain").putExtra(Intent.EXTRA_TITLE,"VIDA-invite.txt"),12); }
        catch(ActivityNotFoundException ex){savingInvite=null;error(t("prf.app_no_file_manager"));}
    }
    private void writeAddress(Intent result) {
        Invite token=savingInvite;savingInvite=null;
        if(result==null || !activeInvite(token))return;
        Uri file=result.getData();
        if(file==null || !"content".equals(file.getScheme()))return;
        new Thread(()->{
            try(OutputStream stream=a.getContentResolver().openOutputStream(file,"wt")) {
                if(stream==null || token.seconds()==0)throw new IOException();
                stream.write(token.address.getBytes(StandardCharsets.UTF_8));
            } catch(IOException|RuntimeException e){a.runOnUiThread(()->error(t("prf.app_write_failed")));}
        }).start();
    }
    private void invitation(String value) {
        if (a.isDestroyed() || a.isFinishing()) return;
        if (a.scanner!=null) a.scanner.stop();
        LinearLayout box = panel();
        EditText text = field(box,t("dev.invitation"));
        text.setSingleLine(false);
        text.setMinLines(3); text.setMaxLines(6);
        text.setFilters(new InputFilter[]{new InputFilter.LengthFilter(65536)});
        text.setText(value);
        text.setHint("vida:enroll:\u2026"); text.setHintTextColor(a.muted); text.setTextColor(a.ink);
        GradientDrawable frame=new GradientDrawable();
        frame.setColor(a.card); frame.setCornerRadius(dp(14)); frame.setStroke(dp(1),a.muted);
        text.setBackground(frame); text.setPadding(dp(12),dp(10),dp(12),dp(10));
        IdentityActivity.Page d = page(t("dev.invite_text")).body(box)
            .submit(t("dev.link"),null)
            .secondary(t("button.back"),(p,i)->a.onBackPressed()).topForm();
        d.navigate();
        if (a.scanner!=null) a.scanner.reading(false);
        d.primary.setOnClickListener(v -> {
            String input = text.getText().toString().trim();
            text.setError(!VidaActivity.inviteValid(input,System.currentTimeMillis()) ? t("prf.app_invalid_invite") :
                t("prf.app_trust_unavailable"));
        });
    }
    private void abandonExport() {
        String name=pendingName;
        pending=null; pendingName=null;
        if (creating()) retryCreate(name); else localOnly();
    }
    private void noDocument(int op) {
        if (op==7) abandonExport(); else error(t("prf.app_missing_file"));
    }
    private void consume(int op,Uri uri,byte[] export,String savedName,IdentityActivity.Page origin,InlineQr scanner,long generation) {
        try {
            if (op == 7) {
                writeExport(uri,export,savedName);
                return;
            }
            if (op == 1) {
                readPhoto(uri);
                return;
            }
            readDocument(uri,op,origin,scanner,generation);
        } catch (IOException | RuntimeException ex) {
            readFailure(op,origin,scanner,generation);
        }
    }
    // A relay address from a QR goes back to the screens that asked for it.
    static final int RELAY_FILE=14;
    private void relayFound(String value) {
        a.setResult(android.app.Activity.RESULT_OK,new Intent().putExtra("relay",value));
        a.finish();
    }
    private void relayScan() {
        IdentityActivity.Page screen=page(t("chat.chl09.scan_qr"));
        TextView status=small("");
        status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        InlineQr scanner=new InlineQr(a,status,value->{ if (screen.active()) relayFound(value); });
        a.scanner=scanner;
        screen.cleanup=()->{ scanner.close(); if (a.scanner==scanner) a.scanner=null; };
        screen.body(scanner.frame).body(status).navigate();
        scanner.scan();
    }
    private void relayPick() {
        try { a.startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"),RELAY_FILE); picking=true; }
        catch (ActivityNotFoundException | SecurityException e) { error(t("prf.app_no_compatible_app")); }
    }
    void relayPicked(Intent result) {
        android.net.Uri uri=result==null?null:result.getData();
        if (uri==null || !"content".equals(uri.getScheme())) { a.finish(); return; }
        new Thread(()->{
            String value=pictureQr(uri);
            a.runOnUiThread(()->{
                if (a.isFinishing() || a.isDestroyed()) return;
                if (value!=null) { relayFound(value); return; }
                error(t("prf.app_unsupported_file"));
                a.finish();
            });
        }).start();
    }
    private String pictureQr(android.net.Uri uri) {
        android.graphics.BitmapFactory.Options bounds=new android.graphics.BitmapFactory.Options();
        bounds.inJustDecodeBounds=true;
        try {
            try (InputStream in=a.getContentResolver().openInputStream(uri)) { android.graphics.BitmapFactory.decodeStream(in,null,bounds); }
            if (bounds.outWidth<=0 || bounds.outHeight<=0) return null;
            bounds.inSampleSize=Math.max(1,Math.max(bounds.outWidth,bounds.outHeight)/1600);
            bounds.inJustDecodeBounds=false;
            android.graphics.Bitmap image;
            try (InputStream in=a.getContentResolver().openInputStream(uri)) { image=android.graphics.BitmapFactory.decodeStream(in,null,bounds); }
            if (image==null) return null;
            int w=image.getWidth(), h=image.getHeight();
            int[] pixels=new int[w*h];
            image.getPixels(pixels,0,w,0,0,w,h);
            return new com.google.zxing.qrcode.QRCodeReader().decode(new com.google.zxing.BinaryBitmap(
                new com.google.zxing.common.HybridBinarizer(new com.google.zxing.RGBLuminanceSource(w,h,pixels)))).getText();
        } catch (IOException | com.google.zxing.ReaderException | RuntimeException unreadable) { return null; }
    }
    void receive(int op,Intent result) {
        if(op==12){writeAddress(result);return;}
        final IdentityActivity.Page origin=linkPage;
        final InlineQr scanner=a.scanner;
        final long generation=op==5 ? ++readGeneration : readGeneration;
        if (op==5 && !currentRead(origin,scanner,generation)) return;
        if (op==5 && missingDocument(result))
            scanner.reading(false);
        if (op==7 && (result==null || pending==null)) {
            abandonExport();
            return;
        }
        if (result==null) return;
        Uri uri = result.getData();
        if (uri == null || !"content".equals(uri.getScheme())) { noDocument(op); return; }
        if (op==5) scanner.reading(true);
        byte[] export = pending;
        String savedName = pendingName;
        if (op == 7) { pending = null; pendingName = null; }
        new Thread(() -> consume(op,uri,export,savedName,origin,scanner,generation)).start();
    }

    private void previewAudience(String name, String[] options, Spinner[] audience) {
        IdentityActivity.Page preview=page(t("prf.how_others_see_me"));
        for (int j=1;j<=2;j++) {
            preview.note(options[j]+" · "+(audience[0].getSelectedItemPosition()>=j?name:t("prf.app_anonymous")));
            if (photo!=null && audience[1].getSelectedItemPosition()>=j) {
                ImageView image=new ImageView(a); image.setAdjustViewBounds(true); image.setMaxHeight(dp(100));
                image.setImageBitmap(photo); preview.body(image);
            }
        }
        preview.navigate();
    }

    static String fileName(String name) {
        String clean=Normalizer.normalize(name,Normalizer.Form.NFC).trim()
            .replaceAll("[\\p{Cc}\\p{Cf}\\\\/:*?\\x22<>|]+","_");
        if(clean.isEmpty()) clean="profile";
        int end=clean.offsetByCodePoints(0,Math.min(54,clean.codePointCount(0,clean.length())));
        return "VIDA-"+clean.substring(0,end)+".vida";
    }

    private int strengthLevel(String p,int n,int decision) {
        long distinct=p.codePoints().distinct().limit(10).count();
        boolean weak=distinct<5 || (p+p).indexOf(p,1)<p.length() || decision==2;
        int level=n==0||decision==4?0:weak||n<8?1:n<15?2:n<20||distinct<10?3:4;
        return level;
    }
    private String strengthLabel(int level) {
        String label=level==0?"":level==1?t("prf.app_weak"):level==2?t("prf.app_short"):
            level==3?t("task.priority_medium"):t("prf.app_strong");
        return label;
    }
    private void passwordStrength(LinearLayout meter,TextView count,String p,int n,int decision) {
        int level=strengthLevel(p,n,decision);
        for(int i=0;i<4;i++){
            android.graphics.drawable.GradientDrawable bar=new android.graphics.drawable.GradientDrawable();
            bar.setCornerRadius(dp(3));
            bar.setColor(i<level?a.accent:(a.ink&0x00ffffff)|0x26000000);
            meter.getChildAt(i).setBackground(bar);
        }
        String label=strengthLabel(level);
        count.setText((label.isEmpty()?"":label+"  ·  ")+(n<15?n+" / 15":n+" "+t("prf.app_characters")));
    }

    private boolean creating() { return a.getIntent().getIntExtra("op",0)==8; }
    // Cancelling the system picker must not discard the new profile draft.
    private void retryCreate(String name) {
        if (draft==null || name==null) { a.finish(); return; }
        a.replaceRoot();
        protect(name);
        error(t("prf.app_backup_not_saved"));
    }
    private void localOnly() {
        if (creating()) {
            error(t("prf.app_save_failed"));
            a.finish();
            return;
        }
        error(t("prf.app_copy_on_device_only"));
    }
    private void enterHome() {
        a.setResult(android.app.Activity.RESULT_OK);
        a.finish();
    }
    private void saveOrConfirm(String name, byte[] sealed) throws IOException {
        if (draft==null) throw new IOException();
        if (creating() || !LocalAccount.archive(a,draft.id).exists()) {
            if (!creating()) store(sealed);
            a.runOnUiThread(()->exportCopy(name,sealed));
        } else {
            a.runOnUiThread(()->{
                if (a.isFinishing() || a.isDestroyed()) return;
                page(t("prf.app_replace_local_copy"))
                    .note(t("prf.app_old_copy_replaced"))
                    .submit(t("prf.app_replace"),(x,b)->new Thread(()->{
                        try { store(sealed); a.runOnUiThread(()->exportCopy(name,sealed)); }
                        catch (IOException ex) { a.runOnUiThread(()->error(t("prf.app_write_failed"))); }
                    }).start()).navigate();
            });
        }
    }

    private Bitmap readAvatar(byte[] decoded, DataInputStream in) throws IOException {
        int size = in.available();
        if (size>0) {
            if (VidaActivity.avatarBounds(decoded,size)==2) throw new IOException();
            BitmapFactory.Options bounds = new BitmapFactory.Options();
            bounds.inJustDecodeBounds = true;
            BitmapFactory.decodeByteArray(decoded,decoded.length-size,size,bounds);
            if (bounds.outWidth<1 || bounds.outHeight<1 || bounds.outWidth>1024 || bounds.outHeight>1024)
                throw new IOException();
        }
        Bitmap avatar = size==0 ? null : BitmapFactory.decodeByteArray(decoded,decoded.length-size,size);
        if (size!=0 && avatar==null) throw new IOException();
        return avatar;
    }

    private void writeExport(Uri uri, byte[] export, String savedName) throws IOException {
        if (export == null) throw new IOException();
        try (OutputStream out = a.getContentResolver().openOutputStream(uri,"wt")) {
            if (out == null) throw new IOException();
            out.write(export);
        }
        try (InputStream check = a.getContentResolver().openInputStream(uri)) {
            if (check == null) throw new IOException();
            byte[] actual = new byte[export.length];
            new DataInputStream(check).readFully(actual);
            if (check.read()!=-1 || !Arrays.equals(export,actual)) throw new IOException();
        }
        a.runOnUiThread(()->{
            if (a.isFinishing() || a.isDestroyed()) return;
            if (creating()) {
                if (draft==null) { localOnly(); return; }
                try { LocalAccount.add(a,draft,export); }
                catch(Exception failure) { localOnly(); return; }
                enterHome();
                return;
            }
            if (savedName == null || savedName.isEmpty()) {
                error(t("prf.app_copy_saved")); return;
            }
            profile(savedName,photo,export);
        });
    }

    private void readPhoto(Uri uri) throws IOException {
        Bitmap image = ImageDecoder.decodeBitmap(ImageDecoder.createSource(a.getContentResolver(),uri),
            (decoder,info,src) -> {
                int w = info.getSize().getWidth(), h = info.getSize().getHeight();
                if (Math.max(w,h)>2048) decoder.setTargetSampleSize((Math.max(w,h)+2047)/2048);
                decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
            });
        a.runOnUiThread(() -> {
            if (a.isDestroyed() || a.isFinishing()) return;
            SeekBar zoom=new SeekBar(a); zoom.setMinimumHeight(dp(48));
            AvatarCrop crop=new AvatarCrop(a,image,zoom);
            page(t("prf.app_crop_photo")).body(crop).body(zoom)
                .choices(new String[]{t("prf.app_rotate"),t("prf.app_reset")},(v,i)->{
                    if (i==0) crop.rotate(); else crop.reset();
                }).submit(t("prf.app_use_photo"),(d,b)->{
                    photo=crop.result();
                    if (thumbnail!=null) { syncPhoto(); a.onBackPressed(); }
                    else a.finish();
                }).navigate();
        });
    }

    private String fileName(Uri uri) {
        try (android.database.Cursor found = a.getContentResolver().query(uri,
                new String[]{android.provider.OpenableColumns.DISPLAY_NAME},null,null,null)) {
            if (found != null && found.moveToFirst() && found.getString(0) != null) return found.getString(0);
        }
        return "vida-recovery.vida";
    }

    private void readDocument(Uri uri, int op, IdentityActivity.Page origin, InlineQr scanner, long generation) throws IOException {
        try (InputStream stream = a.getContentResolver().openInputStream(uri)) {
            if (stream == null) throw new IOException();
            int limit = VidaActivity.pickLimit(op);
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] part = new byte[8192];
            for (int n; (n=stream.read(part))!=-1;) {
                if (out.size()+n>limit) throw new IOException();
                out.write(part,0,n);
            }
            byte[] data = out.toByteArray();
            int format = op == 3 ? VidaActivity.envelope(data) : 0;
            if (op == 3 && format == 1) {
                String file = fileName(uri);
                a.runOnUiThread(()->unlock(data,file));
            } else if (op == 3) {
                if (format != 2) throw new IOException();
                a.runOnUiThread(()->error(t("prf.app_vdbn_unavailable")));
            } else {
                String text = StandardCharsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(data)).toString();
                if (text.trim().isEmpty()) throw new IOException();
                a.runOnUiThread(()->{ if (currentRead(origin,scanner,generation)) invitation(text); });
            }
        }
    }

    private void readFailure(int op, IdentityActivity.Page origin, InlineQr scanner, long generation) {
        if (op==5) {
          a.runOnUiThread(()->{
              if (!currentRead(origin,scanner,generation)) return;
              scanner.reading(false);
              error(t("prf.app_unsupported_file"));
          });
          return;
        }
        if (op == 7) { a.runOnUiThread(this::localOnly); return; }
        a.runOnUiThread(()->error(t("prf.app_unsupported_file")));
    }

    private boolean confirmPassword(int action, IdentityActivity.Page d, EditText first, EditText repeat, PasswordField confirmation) {
        if(action!=android.view.inputmethod.EditorInfo.IME_ACTION_DONE) return false;
        if(d.primary.isEnabled()) d.primary.performClick();
        else if (repeat.length()==0) confirmation.message(t("bkp.repeat_password"),true);
        else if (!Normalizer.normalize(first.getText(),Normalizer.Form.NFC).equals(Normalizer.normalize(repeat.getText(),Normalizer.Form.NFC)))
            confirmation.message(t("prf.app_passwords_differ"),true);
        return true;
    }

    private static boolean missingDocument(Intent result) {
        return result==null || result.getData()==null || !"content".equals(result.getData().getScheme());
    }
}
