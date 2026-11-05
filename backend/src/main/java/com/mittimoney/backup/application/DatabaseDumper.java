package com.mittimoney.backup.application;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import java.util.zip.GZIPOutputStream;

/**
 * Writes a gzip-compressed SQL dump of the whole database with {@code pg_dump} (the API image ships the client that
 * matches the server). Restore with {@code gunzip -c file.sql.gz | psql <database>}.
 */
@Component
public class DatabaseDumper {

    private static final Duration TIMEOUT = Duration.ofMinutes(30);

    private final String pgDump;
    private final String host;
    private final String port;
    private final String database;
    private final String username;
    private final String password;

    public DatabaseDumper(@Value("${app.backup.pg-dump:pg_dump}") String pgDump,
                          @Value("${spring.datasource.url}") String url,
                          @Value("${spring.datasource.username}") String username,
                          @Value("${spring.datasource.password}") String password) {
        // jdbc:postgresql://db:5432/mittimoney
        URI uri = URI.create(url.substring("jdbc:".length()));
        this.pgDump = pgDump;
        this.host = uri.getHost();
        this.port = String.valueOf(uri.getPort() < 0 ? 5432 : uri.getPort());
        this.database = uri.getPath().substring(1);
        this.username = username;
        this.password = password;
    }

    /** Dumps into {@code target}; throws with pg_dump's own message if it fails. */
    public void dump(Path target) throws IOException, InterruptedException {
        ProcessBuilder builder = new ProcessBuilder(pgDump, "-h", host, "-p", port, "-U", username, "--no-password", database);
        builder.environment().put("PGPASSWORD", password);
        Process process = builder.start();
        CompletableFuture<String> errors = CompletableFuture.supplyAsync(() -> read(process.getErrorStream()));
        try (InputStream out = process.getInputStream();
             OutputStream file = new GZIPOutputStream(Files.newOutputStream(target), 1 << 16)) {
            out.transferTo(file);
        }
        if (!process.waitFor(TIMEOUT.toMinutes(), TimeUnit.MINUTES)) {
            process.destroyForcibly();
            throw new IOException("pg_dump took longer than " + TIMEOUT.toMinutes() + " minutes");
        }
        if (process.exitValue() != 0) {
            throw new IOException("pg_dump failed: " + errors.join().trim());
        }
    }

    private static String read(InputStream in) {
        try {
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException ex) {
            return "";
        }
    }
}
