# OCR pipeline — "ดุอาอมุสตะญาบ" (doamustajab.pdf)

The printed book that ships as \`/dua/mustajab/\` is an image-only PDF (139 pages, no text layer), so it
was transcribed with an OCR model and rebuilt into \`data/doa-mustajab.json\`.

| Step | Where | Notes |
| --- | --- | --- |
| Render pages | \`../.ocr/run_ocr_all.py\` (PyMuPDF, 300 dpi) | 2550×3300 PNG per page, kept outside the repo |
| OCR | [iapp/OpenThai2.2-OCR-Text-20261127](https://huggingface.co/iapp/OpenThai2.2-OCR-Text-20261127) | 2.02M-param ONNX Thai/English line model, CPU, ~0.4–1.8 s/page; output \`../.ocr/raw_ocr.json\` (text + line boxes + confidence) |
| Rebuild | \`node scripts/ocr/build-doa-mustajab.mjs [raw_ocr.json]\` | writes \`data/doa-mustajab.json\` (pages, printed page labels, running captions as \`toc\`, citation footnotes) |

Result: 139 pages, 59,819 body characters, 55 contents entries (book numbering 15–69), mean line
confidence 0.91, zero Arabic code points. The PDF contains Arabic, but the Thai/English OCR model did not capture it.

Manual transcription lives separately in `data/doa-mustajab-manual.json`, an array of `{ "page": 24, "arabic": "...", "thai": "..." }`. `page` is the 1-based PDF page number (not a printed page label), unique within the array and between 1 and 139. Either text may be empty when unavailable; missing pages and fields are not claimed complete. Preserve line breaks and verify transcription against the scan. The reader displays these separately from OCR and does not replace OCR data.

The PDF and the page renders are **not** committed (\`doamustajab.pdf\` is ignored; renders are 196 MB).
