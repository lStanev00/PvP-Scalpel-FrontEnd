/// <reference types="vite/client" />

import { useContext, useState } from "react";
import { FiChevronDown } from "react-icons/fi";
import { Link } from "react-router-dom";
import { publicAssetUrl } from "../../helpers/assets.js";
import { CharacterContext } from "../../pages/CharDetails.jsx";
import type { Bracket, CharacterRating, WarbandCharacter } from "./types/warband.types.ts";
import "../../Styles/warband.style.css";

type SortColumn = "rating" | "xp";

const brackets: Bracket[] = [
    "2v2",
    "3v3",
    "rbg",
    "shuffle",
    "blitz"
];
const fallbackClassImage = publicAssetUrl("item_fallback.png");

function matchesBracket(key: string, bracket: Bracket) {
    return key === bracket || key.startsWith(`${bracket}-`);
}

function getMostPlayedBracket(ratings: CharacterRating): Bracket {
    const entries = Object.entries(ratings);
    let mostPlayed: Bracket = "blitz";
    let highestCount = 0;

    for (const bracket of brackets) {
        const totalPlayed = entries.reduce((total, [key, rating]) => {
            if (!matchesBracket(key, bracket)) return total;

            const season = rating?.currentSeason;
            const played = Number(season?.seasonMatchStatistics?.played ?? season?.weeklyMatchStatistics?.played ?? 0);
            return Number.isFinite(played) && played > 0 ? total + played : total;
        }, 0);

        if (totalPlayed > highestCount) {
            mostPlayed = bracket;
            highestCount = totalPlayed;
        }
    }

    return mostPlayed;
}

export default function Warband() {
    const {
        data: {
            rating: profileRatings,
            warband
        },
        location
    } = useContext(CharacterContext);

    const [selection, setSelection] = useState<{ location: string; bracket: Bracket } | null>(null);
    const [sortColumn, setSortColumn] = useState<SortColumn | null>(null);
    const members: WarbandCharacter[] = warband?.members ?? [];

    if (members.length === 0) {
        return (
            <section className="warband" aria-label="Warband">
                <header className="warband-header">
                    <h2 className="warband-title">Warband</h2>
                    <p className="warband-status" role="status">
                        Your warband is still being prepared. Check back in 2 minutes.
                    </p>
                </header>
            </section>
        );
    }

    const bracket = selection && selection.location === location
        ? selection.bracket
        : getMostPlayedBracket(profileRatings);

    const rows = members.map(character => {
        const { id, name, server, playerRealm } = character;
        const realm = playerRealm?.slug;
        const profilePath = server && realm && name
            ? `/check/${encodeURIComponent(server)}/${encodeURIComponent(realm)}/${encodeURIComponent(name)}`
            : undefined;
        const ratings = Object.entries(character.rating)
            .filter(([key]) => matchesBracket(key, bracket))
            .map(([, value]) => value);

        return {
            id,
            name,
            profilePath,
            classImage: character.class?.media?.trim() || fallbackClassImage,
            className: character.class?.name,
            rating: Math.max(0, ...ratings.map(value => value.currentSeason.rating)),
            xp: Math.max(0, ...ratings.map(value => value.record))
        };
    });

    if (sortColumn) {
        rows.sort((a, b) => b[sortColumn] - a[sortColumn]);
    }

    return (
        <section className="warband" aria-label="Warband">
            <header className="warband-header">
                <h2 className="warband-title">Warband</h2>
                <div className="warband-picker">
                    <select
                        aria-label="PvP bracket"
                        value={bracket}
                        onChange={(event) =>
                            setSelection({
                                location,
                                bracket: event.currentTarget.value as Bracket,
                            })
                        }>
                        {brackets.map((value) => (
                            <option key={value} value={value}>
                                {value.toUpperCase()}
                            </option>
                        ))}
                    </select>
                    <FiChevronDown aria-hidden="true" />
                </div>
            </header>

            <div className="warband-scroll" tabIndex={0} role="region" aria-label="Warband ratings">
                <table className="warband-table">
                    <colgroup>
                        <col />
                        <col className="warband-stat-column" span={2} />
                    </colgroup>
                    <thead>
                        <tr>
                            <th scope="col">Character</th>
                            <th
                                scope="col"
                                aria-sort={sortColumn === "xp" ? "descending" : undefined}>
                                <button type="button" onClick={() => setSortColumn("xp")}>
                                    XP{sortColumn === "xp" && <FiChevronDown aria-hidden="true" />}
                                </button>
                            </th>
                            <th
                                scope="col"
                                aria-sort={sortColumn === "rating" ? "descending" : undefined}>
                                <button type="button" onClick={() => setSortColumn("rating")}>
                                    Rating
                                    {sortColumn === "rating" && (
                                        <FiChevronDown aria-hidden="true" />
                                    )}
                                </button>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map(
                            ({ id, name, profilePath, classImage, className, rating, xp }) => {
                                const identity = (
                                    <>
                                        <img
                                            className="warband-class-icon"
                                            src={classImage}
                                            alt={className ?? ""}
                                            loading="lazy"
                                            onError={({ currentTarget: image }) => {
                                                if (
                                                    image.getAttribute("src") !== fallbackClassImage
                                                ) {
                                                    image.src = fallbackClassImage;
                                                }
                                            }}
                                        />
                                        <span>{name}</span>
                                    </>
                                );

                                return (
                                    <tr key={id}>
                                        <th scope="row" title={name}>
                                            {profilePath ? (
                                                <Link
                                                    className="warband-character warband-character-link"
                                                    to={profilePath}>
                                                    {identity}
                                                </Link>
                                            ) : (
                                                <div className="warband-character">{identity}</div>
                                            )}
                                        </th>
                                        <td className="warband-xp">{xp}</td>
                                        <td className="warband-rating">{rating}</td>
                                    </tr>
                                );
                            },
                        )}
                    </tbody>
                </table>
            </div>

            {warband.isUpdateing && (
                <p className="warband-status" role="status" style={{textAlign: "center"}}>
                    <br />
                    This warband is still updating, some characters can be missing.
                </p>
            )}
        </section>
    );
}
