package dev.vida.preview;

import android.app.*;
import android.os.Bundle;
import android.content.*;
import java.io.*;
import java.lang.reflect.*;
import java.nio.file.*;
import java.util.UUID;

public final class ProfileRegression extends Instrumentation {
    private Context context;
    private int passed;
    public void onCreate(Bundle args) { super.onCreate(args); start(); }
    private void fresh() throws IOException {
        final File dir=Files.createTempDirectory(getTargetContext().getCacheDir().toPath(),"case").toFile();
        context=new ContextWrapper(getTargetContext()){
            public File getNoBackupFilesDir(){return dir;}
        };
    }
    private Path path(String name){return context.getNoBackupFilesDir().toPath().resolve(name);}
    private void check(boolean value,String name){if(!value)throw new AssertionError(name);passed++;}
    private LocalAccount account() throws Exception {
        LocalAccount row=LocalAccount.draftAccount();
        LocalAccount.create(context,row);
        return row;
    }
    private void storage() throws Exception {
        fresh();
        LocalAccount first=account();
        Files.createFile(path("profile-import.pending"));
        check(LocalAccount.contains(context,first.id) && !Files.exists(path("profile-import.pending")),"existing index");
        fresh();
        first=account();
        Files.move(path(first.id+".account"),path("account.v1"));
        Files.delete(path("profiles.v2"));
        Files.write(path("local.profile"),new byte[]{1});
        Files.createFile(path("profile-import.pending"));
        check(LocalAccount.open(context).id.equals(first.id) && !Files.exists(path(first.id+".profile")),"stale archive isolated");
        fresh();
        first=account();
        Files.copy(path(first.id+".account"),path("account.v1"));
        first.alias="Current";
        LocalAccount.save(context,first);
        Files.delete(path("profiles.v2"));
        check(LocalAccount.open(context).alias.equals("Current") && LocalAccount.startup(context)==1,"interrupted migration");
        fresh();
        UUID id=UUID.randomUUID();
        Files.write(path("profiles.adding"),id.toString().getBytes("UTF-8"));
        Files.write(path(id+".account.new"),new byte[]{0});
        check(LocalAccount.startup(context)==0 && !Files.exists(path(id+".account.new")),"incomplete first write");
        first=account();
        Files.write(path("profiles.adding"),first.id.toString().getBytes("UTF-8"));
        Files.delete(path("profiles.v2"));
        check(LocalAccount.open(context).id.equals(first.id) && LocalAccount.startup(context)==1,"first record before index");
        account();
        Files.delete(path("profiles.v2"));
        check(LocalAccount.startup(context)==2,"ambiguous records fail closed");
    }
    private void cancellation() throws Exception {
        Context c=getTargetContext();
        LocalAccount old=LocalAccount.open(c);
        if(old==null)old=accountFor(c);
        LocalAccount draft=LocalAccount.draftAccount();
        VidaActivity.nativeReady=true;
        Intent launch=new Intent(c,IdentityActivity.class).putExtra("op",6).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        IdentityActivity a=(IdentityActivity)startActivitySync(launch);
        IntentFilter filter=new IntentFilter(Intent.ACTION_CREATE_DOCUMENT);
        filter.addCategory(Intent.CATEGORY_OPENABLE);
        filter.addDataType("application/octet-stream");
        ActivityMonitor picker=addMonitor(filter,new ActivityResult(Activity.RESULT_CANCELED,null),true);
        final Throwable[] failure={null};
        runOnMainSync(()->{
            try {
                a.setIntent(new Intent().putExtra("op",8));
                Field f=IdentityActivity.class.getDeclaredField("forms");f.setAccessible(true);
                IdentityForms forms=(IdentityForms)f.get(a);
                Field d=IdentityForms.class.getDeclaredField("draft");d.setAccessible(true);d.set(forms,draft);
                Method save=IdentityForms.class.getDeclaredMethod("saveOrConfirm",String.class,byte[].class);
                save.setAccessible(true);save.invoke(forms,draft.alias,new byte[]{1,2,3});
            } catch(Throwable e){failure[0]=e;}
        });
        waitForIdleSync();
        removeMonitor(picker);
        if(failure[0]!=null)throw new AssertionError(failure[0]);
        check(picker.getHits()==1 && a.isFinishing(),"picker cancelled hits="+picker.getHits()+" finishing="+a.isFinishing());
        check(LocalAccount.open(c).id.equals(old.id) && !LocalAccount.contains(c,draft.id)
            && !LocalAccount.archive(c,draft.id).exists(),"cancel leaves previous active");
    }
    private LocalAccount accountFor(Context c)throws Exception{context=c;return account();}
    private void invites()throws Exception{
        String token=VidaActivity.inviteAddress(System.currentTimeMillis());
        long now=System.currentTimeMillis();
        check(VidaActivity.inviteValid(token,now),"fresh invitation");
        check(!VidaActivity.inviteValid(token,now+300000L),"expired invitation");
        check(!VidaActivity.inviteValid(token+"/",now),"malformed invitation");
        check(!token.equals(VidaActivity.inviteAddress(System.currentTimeMillis())),"distinct invitations");
        Intent send=token.share();
        check(Intent.ACTION_SEND.equals(send.getAction()) && "text/plain".equals(send.getType()) &&
            token.address.equals(send.getStringExtra(Intent.EXTRA_TEXT)),"share exact address");
        android.graphics.Bitmap qr=token.bitmap(420);
        byte[] frame=new byte[420*420];
        for(int y=0;y<420;y++)for(int x=0;x<420;x++)frame[y*420+x]=(byte)qr.getPixel(x,y);
        check(token.address.equals(QrDecoder.decode(frame,420,420)),"QR round trip");
    }
    public void onStart(){
        Bundle result=new Bundle();
        try { storage(); cancellation(); invites();
            check(IdentityForms.fileName("Anon-123456").equals("VIDA-Anon-123456.vida"),"generated name");
            check(IdentityForms.fileName(" Марта ").equals("VIDA-Марта.vida"),"renamed profile");
            check(IdentityForms.fileName("a/b:c").equals("VIDA-a_b_c.vida"),"safe document title");
             result.putString("result","PASS "+passed);finish(Activity.RESULT_OK,result); }
        catch(Throwable e){result.putString("failure",android.util.Log.getStackTraceString(e));finish(Activity.RESULT_CANCELED,result);}
    }
}
