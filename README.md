# الكتاب — AL-KITAB

A root-first scripture research project. The first release is a lightweight online roots explorer; its data model is prepared for Arabic, Hebrew, and Greek while keeping each language's root system independent.

## Current scope

- Root explorer interface.
- Separate collections for Quranic Arabic, Torah Hebrew (with Aramaic passages identified where applicable), and Gospel Greek.
- Root → derived forms → occurrences data structure.
- Cross-language links are recorded as research hypotheses with evidence status; roots are never merged.
- No dictionary definitions or ready-made Arabic translations are used as the authority for meaning.
- No corpus data is fabricated. Empty datasets remain empty until sourced and reviewed.

## Run locally

Open `index.html` in a browser. The app is static and has no backend or AI-hosted runtime.

## GitHub Pages

The GitHub Actions workflow in `.github/workflows/pages.yml` builds and deploys the repository to GitHub Pages on pushes to `main`.

After the first successful workflow run, enable GitHub Pages in repository Settings if GitHub asks for a deployment source, selecting **GitHub Actions**.

## Data model

See `data/roots.schema.json` and `data/roots.json`. Every record preserves its original language and script. Future word alignment can store original tokens and Arabic research renderings separately without overwriting the source text.

## Research integrity

Keep these distinct:
1. Exact original-language text.
2. Published translations, if ever stored as comparison artifacts.
3. Proposed Quranic-Arabic equivalents, marked with evidence status.

The Quranic Arabic equivalent is a research result to be tested against Quranic usage and the original-language context, not an automatic substitution.

## License and corpus provenance

Quran roots are now loaded from Quranic Arabic Corpus morphology v0.4 (2011). The browser groups only the source's explicit ROOT annotations, preserves case-sensitive Buckwalter root IDs, displays the source form beside its Arabic-script transliteration, and lists distinct word locations. The current source contains 1,642 distinct annotated roots and 49,967 distinct root-bearing word locations; this is not the total Quran word count. No dictionary glosses or semantic definitions are imported. Full provenance and licensing boundaries are documented in [DATA_SOURCES.md](DATA_SOURCES.md). Torah and Gospel datasets remain empty until independently sourced and reviewed.
