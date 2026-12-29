Incremental source for this release. Compile with Java 21 and ASM 9.9.1 core,
tree, and analysis. Put the previous Crash Fix release in base/Fabric and
the matching official client.jar, mapping.txt and intermediary.jar (for older
versions) under deps/<version>/. Official game binaries/mappings are not included.
Run startup_map.py to construct the version-specific startup mapping table, then
java -cp "<compiled classes>:<ASM jars>" StartupPatch <exact version>.
Run PostAudit with the same classpath, exact version and the output tree present.
This audit checks direct method/field access, static/interface flags, bootstrap
handles, final overrides, inherited abstract methods and (26.x) known-type
assignability, not all runtime Mixin transformations or every reflective call.
