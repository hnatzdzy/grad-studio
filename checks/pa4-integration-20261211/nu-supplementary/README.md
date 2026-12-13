# Supplementary Nu validation of the saved HTML (11 December 2026)

Brief: `docs/brief/entries/pa4/2026-12-11T10-08-hang-correct-integration-record-and-complete-nu.md`, committed in `4f357a2`. Run by Claude Code (Claude Opus 5.5) on Hằng's machine. This is a **separate, later run** over HTML files that the integration turn had already saved. It does not change the browser results: guard `results.json` stays 47/48 with its Nu failure, and `catalogue-32` 78/78 and `catalogue-16` 77/77 stay without a Nu check.

## Inputs

The 26 rendered documents saved by the integration turn, read in place and not modified. Their path and SHA-256 are listed in `nu-results.json` (`files`).

- 9 in `customer/catalogue-32/html/`.
- 9 in `customer/catalogue-16/html/`.
- 8 in `focus-guard/guard/html/`.

## Runtime and checker

- **Java:** Eclipse Temurin JRE 21.0.13.1+2 (`openjdk version "21.0.13.1" 2026-11-17 LTS`). The archive `OpenJDK21U-jre_x64_windows_hotspot_21.0.13.1_2.zip` came from the Adoptium release on GitHub (`adoptium/temurin21-binaries`, tag `jdk-21.0.13.1+2`), located through `api.adoptium.net/v3/assets/latest/21/hotspot`. Its SHA-256 `e15ee1e54a5a3b38027a09cedfa87bc3348d7dd3ce50866dd3d9671d7fffc6c1` equals both the API's checksum and the release's `.sha256.txt`. It was unpacked in the session scratchpad and called by absolute path. Nothing was installed, and neither PATH nor JAVA_HOME was changed.
- **Why:** before this run, the only Java on the machine was Temurin 11.0.33, and vnu 26.12.9 refused it with `UnsupportedClassVersionError`. A search of the usual tool folders found no Java 17 or later.
- **Checker:** `vnu.jar` 26.12.9 (`e927f78`), SHA-256 `92b0cb708e011d7e3267f53746291a56149b1b355d6eca209b5252fdae534191`. This is the same file and hash recorded in the earlier customer evidence (`checks/customer-final-verification/**/w3c.json`). It runs locally; nothing was uploaded.

## Command and result

```sh
node checks/pa4-integration-20261211/nu-supplementary/run-nu.mjs <abs java.exe> <abs vnu.jar> checks/pa4-integration-20261211/nu-supplementary
# runs: <java> -jar vnu.jar --format json --html <the 26 paths>
```

| | Value |
| --- | --- |
| Exit code | 0 |
| Documents | 26 (18 customer, 8 Admin guard) |
| Errors | 0 |
| Warnings | 0 |
| Messages in total | 0 |

Files:

- `nu-raw-output.json`: vnu's JSON output (Prettier-formatted);
- `nu-results.json`: the summary, per file;
- `run-nu.mjs`: the script. It was run first in a scratchpad copy that differed only by `console.log`, then saved here, linted, and run again from here. The files above are from the second run.

## Control

A document with three deliberate errors, `control/control-bad.html.txt`, was checked with the same Java, the same vnu and the same flags. vnu exited 1 and reported the 3 errors (`control/control-nu-output.json`). So 0 messages on the 26 inputs does not come from files that were not read.

## Limits

This validates markup only. It is not a check of a screen reader, contrast, cross-browser behaviour or touch.
