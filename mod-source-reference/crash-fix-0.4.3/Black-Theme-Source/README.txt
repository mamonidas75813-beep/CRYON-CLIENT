Incremental ASM palette update. Inputs: previous Cryon All Versions FPS Splash Update
Fabric folder; ASM core, tree and analysis dependencies; Java 21 compiler.
Compile ThemeBlack.java and BlackThemePatch.java; run:
java -cp "<compiled classes>:<ASM jars>" BlackThemePatch <old Fabric> <new Fabric> <compiled ThemeBlack.class>
On Windows use ; as the classpath separator. TestTheme.java is a pure configuration
test; compile against one new HUD JAR and run with each HUD JAR separately.
