package com.mittimoney.seo.web;

import com.mittimoney.shared.storage.StorageService;
import com.mittimoney.shared.storage.StoredFile;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.MemoryCacheImageOutputStream;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.time.Duration;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Link-preview copies of site and offering photos: 1200×630 JPEG, the size WhatsApp, LinkedIn, Facebook and X show
 * best (uploads are often WebP, which several of them won't show). Under {@code /api/media/} so the nginx edge cache
 * keeps them; the source files never change, so neither does a copy.
 */
@RestController
@RequiredArgsConstructor
public class ShareImageController {

    public static final int WIDTH = 1200;
    public static final int HEIGHT = 630;
    private static final Pattern IMAGE_FILE = Pattern.compile("^[0-9a-f-]{36}\\.(jpg|png|webp)$");

    static {
        // Spring Boot's nested jars hide the WebP reader from ImageIO's first scan.
        ImageIO.scanForPlugins();
    }

    private final StorageService storageService;

    @GetMapping("/api/media/share/properties/{propertyId}/images/{fileName}.jpg")
    public ResponseEntity<byte[]> propertyImage(@PathVariable UUID propertyId, @PathVariable String fileName) {
        return IMAGE_FILE.matcher(fileName).matches()
                ? render("properties/%s/images/%s".formatted(propertyId, fileName))
                : ResponseEntity.notFound().build();
    }

    @GetMapping("/api/media/share/site/{fileName}.jpg")
    public ResponseEntity<byte[]> siteImage(@PathVariable String fileName) {
        return IMAGE_FILE.matcher(fileName).matches() ? render("site/" + fileName) : ResponseEntity.notFound().build();
    }

    private ResponseEntity<byte[]> render(String key) {
        BufferedImage source;
        StoredFile file = storageService.get(key);
        try (InputStream in = file.content()) {
            source = ImageIO.read(in);
        } catch (IOException unreadable) {
            source = null;
        }
        if (source == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable())
                .contentType(MediaType.IMAGE_JPEG)
                .body(jpeg(cover(source)));
    }

    /** Fills the frame, cropping the overflow evenly; transparency lands on white. */
    private static BufferedImage cover(BufferedImage source) {
        double scale = Math.max((double) WIDTH / source.getWidth(), (double) HEIGHT / source.getHeight());
        int w = (int) Math.round(source.getWidth() * scale);
        int h = (int) Math.round(source.getHeight() * scale);
        BufferedImage out = new BufferedImage(WIDTH, HEIGHT, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = out.createGraphics();
        try {
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            g.setColor(Color.WHITE);
            g.fillRect(0, 0, WIDTH, HEIGHT);
            g.drawImage(source, (WIDTH - w) / 2, (HEIGHT - h) / 2, w, h, null);
        } finally {
            g.dispose();
        }
        return out;
    }

    private static byte[] jpeg(BufferedImage image) {
        ImageWriter writer = ImageIO.getImageWritersByFormatName("jpeg").next();
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        try (var out = new MemoryCacheImageOutputStream(bytes)) {
            ImageWriteParam param = writer.getDefaultWriteParam();
            param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            param.setCompressionQuality(0.84f);
            writer.setOutput(out);
            writer.write(null, new IIOImage(image, null, null), param);
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        } finally {
            writer.dispose();
        }
        return bytes.toByteArray();
    }
}
