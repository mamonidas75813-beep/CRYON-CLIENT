package dev.cryon.menu;
import java.io.IOException;
import java.nio.file.*;
import java.util.Properties;
import java.io.InputStream;
import java.io.OutputStream;

final class MenuPreference {
    private final Path file;
    private boolean custom = true;
    MenuPreference(Path file) { this.file = file; }
    boolean custom() { return custom; }
    void load() throws IOException {
        if (!Files.exists(file)) return;
        Properties p = new Properties();
        try (InputStream in = Files.newInputStream(file)) { p.load(in); }
        custom = !"false".equalsIgnoreCase(p.getProperty("customMenu"));
    }
    void set(boolean value) throws IOException {
        custom = value;
        Files.createDirectories(file.toAbsolutePath().getParent());
        Path temp = Files.createTempFile(file.toAbsolutePath().getParent(), "cryonmenu-", ".tmp");
        try {
            Properties p = new Properties();
            p.setProperty("customMenu", Boolean.toString(custom));
            try (OutputStream out = Files.newOutputStream(temp)) { p.store(out, "Cryon Menu"); }
            try { Files.move(temp, file, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE); }
            catch (AtomicMoveNotSupportedException e) { Files.move(temp, file, StandardCopyOption.REPLACE_EXISTING); }
        } finally { Files.deleteIfExists(temp); }
    }
}
