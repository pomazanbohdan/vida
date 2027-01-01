package dev.vida.preview;

import java.nio.ByteBuffer;
import java.security.*;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.spec.*;
import org.bouncycastle.crypto.generators.SCrypt;

// Local profile only. Never treat this as a Persona controller or a device grant.
final class ProfileArchive {
    private static final byte[] MAGIC = {'V','D','P','F',1};
    private static final int HEADER = 5+16+12+12;
    static final int LIMIT = 4194304;
    static boolean accepts(byte[] b) {
        return b.length > HEADER+16 && b.length <= LIMIT &&
            Arrays.equals(Arrays.copyOf(b,5),MAGIC);
    }
    static byte[] process(byte[] input,byte[] password,boolean save) throws GeneralSecurityException {
        byte[] key = null;
        try {
            if (save ? input.length == 0 || input.length > LIMIT-HEADER-16 : !accepts(input))
                throw new GeneralSecurityException();
            byte[] header = new byte[HEADER];
            if (save) {
                new SecureRandom().nextBytes(header);
                ByteBuffer.wrap(header).put(MAGIC).putInt(32768).putInt(8).putInt(3);
            } else System.arraycopy(input,0,header,0,HEADER);
            ByteBuffer params = ByteBuffer.wrap(header,5,12);
            if (params.getInt()!=32768 || params.getInt()!=8 || params.getInt()!=3) throw new GeneralSecurityException();
            key = SCrypt.generate(password,Arrays.copyOfRange(header,17,33),32768,8,3,32);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(save ? Cipher.ENCRYPT_MODE : Cipher.DECRYPT_MODE,new SecretKeySpec(key,"AES"),
                new GCMParameterSpec(128,header,33,12));
            cipher.updateAAD(header);
            if (!save) return cipher.doFinal(input,HEADER,input.length-HEADER);
            byte[] result = Arrays.copyOf(header,HEADER+cipher.getOutputSize(input.length));
            cipher.doFinal(input,0,input.length,result,HEADER);
            return result;
        } finally {
            Arrays.fill(password,(byte)0);
            if (key!=null) Arrays.fill(key,(byte)0);
        }
    }
}
