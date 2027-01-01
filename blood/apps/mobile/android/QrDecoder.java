package dev.vida.preview;

import com.google.zxing.*;
import com.google.zxing.common.HybridBinarizer;
import com.google.zxing.qrcode.QRCodeReader;

final class QrDecoder {
    interface Reader { String scan(byte[] frame,int width,int height); }
    static String tryFrame(byte[] frame,int width,int height,Reader reader) {
        try { return reader.scan(frame,width,height); }
        catch (RuntimeException malformedFrame) { return null; }
    }
    static String decode(byte[] y,int width,int height) {
        if (width<=0 || height<=0 || (long)width*height>y.length) return null;
        int edge=Math.min(width,height);
        try {
            PlanarYUVLuminanceSource input=new PlanarYUVLuminanceSource(y,width,height,
                (width-edge)/2,(height-edge)/2,edge,edge,false);
            return new QRCodeReader().decode(new BinaryBitmap(new HybridBinarizer(input))).getText();
        } catch (ReaderException | IllegalArgumentException ignored) { return null; }
    }
}
