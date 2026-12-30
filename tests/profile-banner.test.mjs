import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { careerPeak, getScene } from "../src/components/checkDetails/banner/profile.js";
import scenes from "../src/components/checkDetails/banner/scenes.json" with { type: "json" };

test("the banner compares character records, not current ratings or achievements", () => {
    const ratings = {
        "2v2": { record: 768 },
        "3v3": { record: 2790, currentSeason: { rating: 3100 } },
        "shuffle-hunter-marksmanship": { record: "3263", currentSeason: { rating: 3191 } },
        "blitz-hunter-beast-mastery": { record: 3103, currentSeason: { rating: 3200 } },
        rbg: { record: 2700 },
        achievements: { record: 3600 },
    };
    assert.deepEqual(careerPeak(ratings), { value: 3263, bracket: "Solo Shuffle", spec: "Marksmanship" });
    ratings["blitz-hunter-beast-mastery"].record = 3301;
    assert.deepEqual(careerPeak(ratings), { value: 3301, bracket: "BG Blitz", spec: "Beast Mastery" });
});

test("brackets without a recorded specialization never borrow the active spec", () => {
    for (const [key, bracket] of [["2v2", "Arena 2v2"], ["3v3", "Arena 3v3"], ["rbg", "Rated Battleground"]]) {
        assert.deepEqual(careerPeak({ [key]: { record: 2721 } }), { value: 2721, bracket, spec: null });
    }
    assert.equal(careerPeak({ "shuffle-death-knight-frost": { record: 2000 } }).spec, "Frost");
    assert.equal(careerPeak({ "blitz-unknown": { record: 2100 } }).spec, null);
});

test("missing and invalid records never become a career claim", () => {
    assert.equal(careerPeak(), null);
    assert.equal(careerPeak({ "3v3": { currentSeason: { rating: 2499 } } }), null);
    for (const record of ["0", 0, -1, null, NaN, "2500+", Infinity, "", "N/A"]) {
        assert.equal(careerPeak({ "2v2": { record } }), null);
    }
});

test("scene lookup disambiguates classes, respects compound names and handles unknowns", () => {
    assert.notEqual(getScene("Paladin", "Protection").key, getScene("Warrior", "Protection").key);
    assert.equal(getScene("Death Knight", "Frost").key, "deathknight-frost");
    assert.equal(getScene("HUNTER", "Beast Mastery").key, "hunter-beastmastery");
    assert.equal(getScene("Warrior", undefined), null);
    assert.equal(getScene("Unknown", "Frost"), null);
});

test("every specialization has a WebP, palette, motion and matching rating label", () => {
    assert.equal(Object.keys(scenes).length, 40);
    for (const key of Object.keys(scenes)) {
        const profile = getScene(...key.split("-"));
        assert.match(profile.highlight, /^#[a-f0-9]{6}$/);
        assert.ok(Number.isFinite(profile.wind) && Number.isFinite(profile.lift));
        assert.ok(["arrow", "meteor", "ward", "storm", "cleave", "rays"].includes(profile.effect));
        assert.ok(careerPeak({ [`shuffle-${key}`]: { record: 100 } }).spec);
        const file = new URL(`../src/components/checkDetails/banner/art/${key}.webp`, import.meta.url);
        assert.equal(readFileSync(file).toString("ascii", 8, 12), "WEBP");
    }
});
