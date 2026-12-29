Build this incremental patch using Java 21 and ASM core/tree/analysis.
Compile CrashFix.java, execute CrashFix <previous Black UI Fabric folder> <output Fabric folder>.
Audit.java checks the matching official client class hierarchies and direct method/field
references, using official-to-intermediary mappings for 1.20/1.21 versions. It requires
the corresponding deps/<version>/client.jar and intermediary.jar (where applicable).
Use -Dcryon.audit.root=<output Fabric folder> and pass the exact game version.
Game binaries/mappings are not redistributed.
