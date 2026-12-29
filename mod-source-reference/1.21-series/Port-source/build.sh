#!/bin/bash
set -u
cd "$(dirname "$0")"
flags=(--add-exports java.base/jdk.internal.org.objectweb.asm=ALL-UNNAMED --add-exports java.base/jdk.internal.org.objectweb.asm.tree=ALL-UNNAMED --add-exports java.base/jdk.internal.org.objectweb.asm.tree.analysis=ALL-UNNAMED)
mkdir -p classes
java -m jdk.compiler/com.sun.tools.javac.Main "${flags[@]}" -d classes Port121.java || exit
cp -r base/Fabric/{1.21,1.21.1} out/Fabric/
for v in {2..11}; do
 mkdir -p out/Fabric/1.21.$v
 for j in base/Fabric/1.21.1/*.jar; do
  n=$(basename "$j" | sed "s/1.21.1-Fabric/1.21.$v-Fabric/")
  java "${flags[@]}" -cp classes Port121 "$v" "$j" "out/Fabric/1.21.$v/$n" || rm -f "out/Fabric/1.21.$v/$n"
 done
done
