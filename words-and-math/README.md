# Words & Math

Offline-friendly educational web app for iPad Safari.

- **Math Trainer** — ~6 years old (Grade 1–2): 20 leveled worlds from numbers 1–100 through 1×1, bonds, division shares, story sums, and Galaxy Boss — with Merktricks / Eselbrücken
- **Letters** — ~4 years old: alphabet recognition & sounds (with picture cues), then first 2–4 letter words

## Open on iPad

1. Publish or host the `words-and-math` folder over HTTPS (or open locally).
2. In Safari, open the app URL.
3. Optional: Share → **Add to Home Screen** for a full-screen icon.
4. After the first load (fonts), it works offline for gameplay; voice uses the device Web Speech API.

## Local run

```bash
cd words-and-math
python3 -m http.server 8765 --bind 127.0.0.1
# open http://127.0.0.1:8765
```

## Player bot (math)

```bash
node bot-test.mjs
```

Simulates a 6-year-old playing Math Trainer and scores clarity, difficulty fit, engagement, and bugs.
