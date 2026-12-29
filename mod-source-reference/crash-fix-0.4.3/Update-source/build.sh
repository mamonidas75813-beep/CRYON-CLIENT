#!/bin/bash
set -e
cd "$(dirname "$0")"
cp=$(printf '%s:' tools/*.jar)
java -m jdk.compiler/com.sun.tools.javac.Main -cp "$cp" Patch.java
for d in baseold/Fabric/1.20.* base121/Fabric/* base26/Fabric/*; do
 v=$(basename "$d"); mkdir -p "out/Fabric/$v"
 for j in "$d"/*.jar; do n=$(basename "$j"|sed 's/0.4.0/0.4.1/;s/0.2.0/0.2.1/'); if java -cp ".:$cp" Patch "$v" "$j" "out/Fabric/$v/$n"; then :; else rm -f "out/Fabric/$v/$n"; fi; done
done
