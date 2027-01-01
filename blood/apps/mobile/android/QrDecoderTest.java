package dev.vida.preview;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import java.util.Arrays;

public final class QrDecoderTest {
    public static void main(String[] args) throws Exception {
        String token="vida:local-test-only";
        BitMatrix qr=new QRCodeWriter().encode(token,BarcodeFormat.QR_CODE,320,320);
        byte[] frame=new byte[640*480];
        if (QrDecoder.tryFrame(frame,640,480,(y,w,h)->{throw new IllegalStateException();})!=null)
            throw new AssertionError("decoder exception escaped");
        if (QrDecoder.decode(frame,640,480)!=null || QrDecoder.decode(frame,1280,720)!=null)
            throw new AssertionError();
        for(int angle=0;angle<4;angle++) {
            Arrays.fill(frame,(byte)255);
            for(int y=0;y<320;y++) for(int x=0;x<320;x++)
                if(qr.get(x,y)) frame[(y+80)*640+x+160]=0;
            if(!token.equals(QrDecoder.tryFrame(frame,640,480,QrDecoder::decode))) throw new AssertionError(angle);
            qr.rotate90();
        }
        System.out.println("PASS QR: 4 orientations, blank and truncated frames");
    }
}
