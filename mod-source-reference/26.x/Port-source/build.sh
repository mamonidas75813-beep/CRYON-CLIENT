#!/bin/bash
cd "$(dirname "$0")"
cp=$(printf '%s:' tools/*.jar)
java -m jdk.compiler/com.sun.tools.javac.Main -cp "$cp" Port26.java || exit 1
for v in 26.1 26.1.1 26.1.2 26.2 26.3 26.4 26.4.1; do
 mkdir -p out/$v
 for j in ../all121/out/Fabric/1.21.11/*.jar; do java -cp ".:$cp" Port26 "$v" "$j" "out/$v/$(basename "$j" | sed "s/1.21.11/$v/")"; done > "missing$v.txt" 2>&1
done
