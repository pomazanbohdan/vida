package dev.vida.preview;

import java.security.GeneralSecurityException;
import java.util.Arrays;
import java.nio.charset.StandardCharsets;

public final class ProfileArchiveTest {
    static byte[] pass() { return "тестовий приклад 123".getBytes(StandardCharsets.UTF_8); }
    static void reject(byte[] data,byte[] key) throws Exception {
        try { ProfileArchive.process(data,key,false); throw new AssertionError("invalid backup accepted"); }
        catch (GeneralSecurityException expected) {}
    }
    public static void main(String[] args) throws Exception {
        byte[] plain = "Ім’я та фото".getBytes(StandardCharsets.UTF_8);
        byte[] archive = ProfileArchive.process(plain,pass(),true);
        if (!Arrays.equals(plain,ProfileArchive.process(archive,pass(),false))) throw new AssertionError();
        if (Arrays.equals(archive,ProfileArchive.process(plain,pass(),true))) throw new AssertionError();
        reject(archive,new byte[]{42});
        reject(Arrays.copyOf(archive,10),pass());
        archive[archive.length-1]^=1;
        reject(archive,pass());
        System.out.println("PASS: roundtrip, fresh salt, wrong password, truncated and altered file");
    }
}
