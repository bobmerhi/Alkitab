# Data sources and research boundaries

## Quran — Arabic morphology

- Primary annotation: **Quranic Arabic Corpus (QAC), morphology v0.4**, copyright © 2011 Kais Dukes.
- Official project and data terms: https://corpus.quran.com/ and https://corpus.quran.com/download/
- Public mirror used by the browser loader: https://github.com/bnjasim/quranic-corpus/blob/master/quranic-corpus-morphology-0.4.txt
- Format: tab-separated location, Buckwalter form, part-of-speech tag, and morphological features. Root identity is taken only from the corpus `ROOT:` annotation.
- The browser preserves the exact Buckwalter root as its identity key (case-sensitive), groups annotated forms under it, and counts distinct word locations. The Arabic-script display is a transliteration layer; the source form is shown alongside it for audit.
- This corpus supplies morphological annotations and locations, **not the meaning or interpretation of a root**. No dictionary gloss, tafsir, hadith, or theological claim is imported through this source.

## Source terms

The QAC download page states GNU General Public License and also includes a specific condition that verbatim source data must not be changed, requires attribution and a link to the QAC project, and requires its copyright notice to accompany copies and substantial derived works. The official download page also gates the file behind an email form. Al-Kitab therefore does not redistribute or edit the raw source file in this initial browser build; it reads the public mirror at runtime and keeps the source link visible here. The mirror is not represented as the official publisher.

Before bundling, mirroring, or making a commercial distribution of QAC-derived data, review the current upstream terms carefully. The corpus is version 0.4 (2011), so its annotations are a starting point for research, not a final authority. Any correction or disagreement will be recorded separately rather than silently overwriting the source annotation.

## Torah and Gospel

No Torah or Gospel datasets have been imported yet. Hebrew roots (and Aramaic passages where applicable) and Koine Greek roots will be sourced and versioned independently. Cross-language links will remain research hypotheses with explicit evidence status; roots will never be merged across languages.
