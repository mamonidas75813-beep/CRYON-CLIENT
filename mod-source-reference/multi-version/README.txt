CRYON MULTI-VERSION / FABRIC PREVIEW
====================================
Eight separate JARs:
  Fabric/1.20.5/ - CryonHUD and CryonMenu
  Fabric/1.20.6/ - CryonHUD and CryonMenu
  Fabric/1.21/   - CryonHUD and CryonMenu
  Fabric/1.21.1/ - CryonHUD and CryonMenu

Install Java 21 and a Fabric Loader version 0.16.10+ supporting your exact game version.
Use only the two JARs from your matching game version's folder.
They are independent, and other installed mods may have their own dependencies.
Block overlay retains the borderless HUD card and no icon/text separator.

Validation: version-specific metadata, ZIP integrity, ASM stack/local dataflow,
and Minecraft intermediary member name/descriptor comparison. No new missing
mapped vanilla member signatures in any of the eight JARs. These checks are
not game launch verification and do not guarantee behavioral compatibility.
The 1.20.5 and 1.20.6 ports adapt render tick signatures and texture identifier
creation. 1.21 uses compatible 1.21.1 bytecode, checked against the official
version-specific Fabric intermediary mappings; 1.21.1 is the existing preview.
Source is included per version, with the patch utility; Gradle compilation of
the versioned source trees was not performed in this environment.

NOT INCLUDED: 1.8.9 Forge, Minecraft 1.18.x/1.19.x/1.20-1.20.4/1.21.2+
and 26.x; Forge, NeoForge and Quilt have no verified native ports in this
package. Do not rename a JAR to force any unsupported configuration.
The full cross-loader/version scope remains incomplete.
