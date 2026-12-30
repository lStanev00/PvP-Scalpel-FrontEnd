import scenes from "./scenes.json" with { type: "json" };

const bracketLabels = {
    "2v2": "Arena 2v2",
    "3v3": "Arena 3v3",
    rbg: "Rated Battleground",
    shuffle: "Solo Shuffle",
    blitz: "BG Blitz",
};

const slug = (name) => String(name ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");

const profiles = new Map();
const specNames = new Map();
for (const [key, config] of Object.entries(scenes)) {
    const [, , , color, highlight, wind, lift, effect] = config;
    profiles.set(key, { key, color: `#${color}`, highlight: `#${highlight}`, wind, lift, effect });
    const spec = key.split("-")[1];
    specNames.set(spec, spec === "beastmastery" ? "Beast Mastery" : spec[0].toUpperCase() + spec.slice(1));
}

// A specialization like Frost or Protection does not identify a class on its own.
export function getScene(className, specName) {
    return profiles.get(`${slug(className)}-${slug(specName)}`) ?? null;
}

function recordSpec(key) {
    // Solo keys may contain hyphens inside either the class or the spec.
    const parts = key.split("-").slice(1);
    for (let i = 0; i < parts.length; i++) {
        const name = specNames.get(slug(parts.slice(i).join("")));
        if (name) return name;
    }
    return null;
}

export function careerPeak(ratings) {
    let best = null;
    for (const [rawKey, entry] of Object.entries(ratings ?? {})) {
        const key = rawKey.toLowerCase();
        const bracket = key.split("-")[0];
        const record = entry?.record;
        if (!Object.hasOwn(bracketLabels, bracket) || !/^\d+$/.test(String(record))) continue;

        const value = Number(record);
        if (!Number.isSafeInteger(value) || value <= (best?.value ?? 0)) continue;
        best = {
            value,
            bracket: bracketLabels[bracket],
            spec: bracket === "shuffle" || bracket === "blitz" ? recordSpec(key) : null,
        };
    }
    return best;
}
