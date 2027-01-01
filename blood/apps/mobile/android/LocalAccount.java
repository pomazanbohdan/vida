package dev.vida.preview;

import android.content.Context;
import android.graphics.*;
import android.security.keystore.*;
import android.util.AtomicFile;
import java.io.*;
import java.security.*;
import java.util.UUID;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;

// Local preferences only. This identifier is never advertised as a Persona or DeviceGrant.
final class LocalAccount {
    private static final String KEY="vida.local.account.v1";
    private static final SecureRandom RANDOM=new SecureRandom();
    final UUID id;
    String alias;
    Bitmap image;
    int nameAudience, photoAudience;
    static String suggest() { return "Anon-"+(100000+RANDOM.nextInt(900000)); }
    LocalAccount(UUID id,String name) { this.id=id; alias=name; }
    private static AtomicFile file(Context c,String name) { return new AtomicFile(new File(c.getNoBackupFilesDir(),name)); }
    private static boolean exists(AtomicFile f) {
        return f.getBaseFile().exists() || new File(f.getBaseFile()+".bak").exists();
    }
    private static void atomic(AtomicFile f,byte[] bytes) throws IOException {
        // API 28/29 AtomicFile exposes a partial base on the first write.
        // Publish the first complete record by a same-directory rename instead.
        if (!exists(f)) {
            File target=f.getBaseFile(), stage=new File(target+".stage");
            try (FileOutputStream out=new FileOutputStream(stage)) {
                out.write(bytes);
                out.getFD().sync();
            }
            if (!stage.renameTo(target)) throw new IOException("Cannot publish profile record");
            return;
        }
        FileOutputStream stream=f.startWrite();
        try { stream.write(bytes); f.finishWrite(stream); }
        catch(IOException ex) { f.failWrite(stream); throw ex; }
        if (!java.util.Arrays.equals(bytes,f.readFully())) throw new IOException();
    }
    private static final String INDEX="profiles.v2";
    private static byte[] crypt(byte[] data,boolean seal) throws Exception {
        Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
        if (seal) cipher.init(Cipher.ENCRYPT_MODE,key(true));
        else cipher.init(Cipher.DECRYPT_MODE,key(false),new GCMParameterSpec(128,data,0,12));
        cipher.updateAAD(INDEX.getBytes("UTF-8"));
        if (!seal) return cipher.doFinal(data,12,data.length-12);
        ByteArrayOutputStream b=new ByteArrayOutputStream();
        b.write(cipher.getIV()); b.write(cipher.doFinal(data)); return b.toByteArray();
    }
    private static void commit(Context c,java.util.List<UUID> ids) throws Exception {
        ByteArrayOutputStream b=new ByteArrayOutputStream();
        DataOutputStream out=new DataOutputStream(b);
        for(UUID id:ids){out.writeLong(id.getMostSignificantBits());out.writeLong(id.getLeastSignificantBits());}
        atomic(file(c,INDEX),crypt(b.toByteArray(),true));
    }
    // An unfinished legacy import can leave local.profile belonging to a different account.
    // Keep that file untouched and never attach it to an unverified identity.
    private static java.util.List<UUID> bootstrap(Context c,AtomicFile marker) throws Exception {
        java.util.List<UUID> ids=new java.util.ArrayList<>();
        String[] records=c.getNoBackupFilesDir().list((dir,name)->
            name.endsWith(".account") || name.endsWith(".account.bak"));
        if(records==null)throw new IOException();
        AtomicFile old=file(c,"account.v1");
        if(!exists(old)){
            if(records.length!=0)throw new IOException("Profile index unavailable");
            return ids;
        }
        LocalAccount first=decode(old);
        String target=first.id+".account";
        for(String record:records)
            if(!record.equals(target) && !record.equals(target+".bak"))throw new IOException("Profile index unavailable");
        // A previous migration may have written this record but not published its index.
        if(!exists(file(c,target))) first.write(c,false);
        read(c,first.id);
        AtomicFile archive=file(c,"local.profile"), copy=file(c,first.id+".profile");
        if(!exists(marker) && exists(archive) && !exists(copy)) atomic(copy,archive.readFully());
        ids.add(first.id);
        commit(c,ids);
        marker.delete();
        return ids;
    }
    private static UUID recoverAdd(Context c,AtomicFile pending) throws Exception {
        if(!exists(pending))return null;
        UUID id=UUID.fromString(new String(pending.readFully(),"UTF-8"));
        AtomicFile record=file(c,id+".account");
        if(exists(record))return id;
        // No committed account. Discard only temporary files owned by this journal.
        record.delete();
        file(c,id+".profile").delete();
        pending.delete();
        return null;
    }
    // The first UUID is active. Publish the index only after its records are durable.
    private static java.util.List<UUID> ids(Context c) throws Exception {
        AtomicFile marker=file(c,"profile-import.pending");
        java.util.List<UUID> ids=new java.util.ArrayList<>();
        AtomicFile index=file(c,INDEX);
        AtomicFile pending=file(c,"profiles.adding");
        UUID interrupted=recoverAdd(c,pending);
        if(!exists(index)){
            if(interrupted==null)return bootstrap(c,marker);
            String[] records=c.getNoBackupFilesDir().list((dir,name)->name.endsWith(".account") || name.endsWith(".account.bak"));
            if(records==null || records.length!=1 || exists(file(c,"account.v1")))throw new IOException("Incomplete profile registration");
            read(c,interrupted);
            ids.add(interrupted);
            commit(c,ids);
            pending.delete();
            marker.delete();
            return ids;
        }
        byte[] raw=crypt(index.readFully(),false);
        if (raw.length==0 || raw.length%16!=0) throw new IOException();
        DataInputStream in=new DataInputStream(new ByteArrayInputStream(raw));
        while(in.available()>0){
            UUID id=new UUID(in.readLong(),in.readLong());
            if(ids.contains(id)) throw new IOException();
            ids.add(id);
        }
        if(interrupted!=null){
            if(!ids.contains(interrupted)){
                read(c,interrupted);
                ids.add(interrupted);
                commit(c,ids);
            }
            pending.delete();
        }
        if(exists(marker)){ read(c,ids.get(0)); marker.delete(); }
        return ids;
    }
    private static LocalAccount read(Context c,UUID id) throws Exception {
        LocalAccount account=decode(file(c,id+".account"));
        if(!id.equals(account.id)) throw new IOException();
        return account;
    }
    static synchronized byte[] catalog(Context c) throws Exception {
        org.json.JSONArray list=new org.json.JSONArray();
        java.util.Map<UUID,String> names=new java.util.LinkedHashMap<>();
        java.util.Map<String,Integer> counts=new java.util.HashMap<>();
        for(UUID id:ids(c)){
            String alias=read(c,id).alias;
            names.put(id,alias);
            counts.put(alias,counts.getOrDefault(alias,0)+1);
        }
        for(UUID id:names.keySet()){
            String label=names.get(id);
            if(counts.get(label)>1)label+=" · "+id.toString().substring(0,8);
            list.put(new org.json.JSONObject().put("id",id.toString()).put("label",label));
        }
        return list.toString().getBytes("UTF-8");
    }
    static synchronized void select(Context c,UUID id) throws Exception {
        java.util.List<UUID> list=ids(c);
        if (!list.remove(id)) throw new IOException();
        read(c,id); list.add(0,id); commit(c,list);
    }
    static synchronized boolean contains(Context c,UUID id) throws Exception { return ids(c).contains(id); }
    static synchronized void add(Context c,LocalAccount account,byte[] archive) throws Exception {
        java.util.List<UUID> list=ids(c);
        if(list.contains(account.id))throw new IOException();
        AtomicFile pending=file(c,"profiles.adding");
        atomic(pending,account.id.toString().getBytes("UTF-8"));
        if(archive!=null)atomic(file(c,account.id+".profile"),archive);
        account.write(c,list.isEmpty());
        read(c,account.id);
        list.add(0,account.id);commit(c,list); pending.delete();
    }
    static File archive(Context c,UUID id) { return file(c,id+".profile").getBaseFile(); }

    private static SecretKey key(boolean create) throws GeneralSecurityException,IOException {
        KeyStore keys=KeyStore.getInstance("AndroidKeyStore"); keys.load(null);
        if (keys.containsAlias(KEY)) return (SecretKey)keys.getKey(KEY,null);
        if (!create) throw new KeyStoreException();
        KeyGenerator generator=KeyGenerator.getInstance("AES","AndroidKeyStore");
        generator.init(new KeyGenParameterSpec.Builder(KEY,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
        return generator.generateKey();
    }
    static LocalAccount draftAccount() { return new LocalAccount(UUID.randomUUID(),suggest()); }
    static synchronized int startup(Context c) {
        try { return open(c)==null ? 0 : 1; }
        catch(Exception unreadable) { return 2; }
    }
    static synchronized void create(Context c,LocalAccount draft) throws Exception {
        add(c,draft,null);
    }
    static synchronized LocalAccount open(Context c) throws Exception {
        java.util.List<UUID> list=ids(c);
        return list.isEmpty()?null:read(c,list.get(0));
    }
    private static LocalAccount decode(AtomicFile f) throws Exception {
        byte[] data=f.readFully();
        if (data.length<29 || data.length>5000000) throw new IOException();
        Cipher aes=Cipher.getInstance("AES/GCM/NoPadding");
        aes.init(Cipher.DECRYPT_MODE,key(false),new GCMParameterSpec(128,data,0,12));
        DataInputStream in=new DataInputStream(new ByteArrayInputStream(aes.doFinal(data,12,data.length-12)));
        LocalAccount account=new LocalAccount(new UUID(in.readLong(),in.readLong()),in.readUTF());
        account.nameAudience=in.readUnsignedByte(); account.photoAudience=in.readUnsignedByte();
        if (account.nameAudience>2 || account.photoAudience>2) throw new IOException();
        if (in.available()>0) {
            account.image=BitmapFactory.decodeStream(in);
            if (account.image==null) throw new IOException();
        }
        return account;
    }
    static synchronized void save(Context c,LocalAccount next) throws Exception {
        if (!ids(c).get(0).equals(next.id)) throw new IOException();
        next.write(c,false);
    }
    private void write(Context c,boolean create) throws Exception {
        ByteArrayOutputStream bytes=new ByteArrayOutputStream();
        DataOutputStream out=new DataOutputStream(bytes);
        out.writeLong(id.getMostSignificantBits()); out.writeLong(id.getLeastSignificantBits()); out.writeUTF(alias);
        out.writeByte(nameAudience); out.writeByte(photoAudience);
        if (image!=null && !image.compress(Bitmap.CompressFormat.PNG,100,out)) throw new IOException();
        Cipher aes=Cipher.getInstance("AES/GCM/NoPadding");
        aes.init(Cipher.ENCRYPT_MODE,key(create));
        byte[] sealed=aes.doFinal(bytes.toByteArray());
        ByteArrayOutputStream data=new ByteArrayOutputStream();
        data.write(aes.getIV()); data.write(sealed);
        atomic(file(c,id+".account"),data.toByteArray());
    }
}
