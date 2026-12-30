/// <reference types="vite/client" />

import { useMemo, useState } from "react";
import { LuCheck } from "react-icons/lu";
import Style from "../../Styles/modular/AchSection.module.css";

type Achievement = {
    name: string;
    media?: string;
    description?: string;
};

type Season = [string, Achievement[]];
type Row = {
    title: string;
    requirement: string;
    media: string | undefined;
    earned: Map<string, Achievement[]>;
};

function groupAchievements(groups: Season[]) {
    const rows = new Map<string, Row>();
    for (const [season, items] of groups) {
        for (const item of items) {
            // Compare the actual requirements, including thresholds and parenthetical qualifiers.
            // Blizzard gives the same achievement different IDs across seasons.
            const match = item.name.match(/^(.+): ((?:.+ )?Season (\d+))$/i);
            let title = item.name;
            let requirement = item.description ?? "";
            if (match && match[3] === season) {
                title = match[1]!;
                const period = match[2]!;
                requirement = requirement
                    .replace(` in ${period}.`, ".")
                    .replace(` during ${period}.`, ".")
                    .replace(period, "the season");
            }

            const key = JSON.stringify([title, requirement]);
            let row = rows.get(key);
            if (!row) {
                row = { title, requirement, media: item.media, earned: new Map() };
                rows.set(key, row);
            }
            row.media ||= item.media;
            const earned = row.earned.get(season) ?? [];
            earned.push(item);
            row.earned.set(season, earned);
        }
    }
    return Array.from(rows.entries());
}

function seasonLabel(season: string) {
    return /^\d+$/.test(season) ? `S${season}` : "Other";
}

function originalText(items: Achievement[]) {
    return items
        .map(({ name, description }) => [name, description].filter(Boolean).join("\n"))
        .join("\n\n");
}

export default function AchievementMatrix({ name, groups }: { name: string; groups: Season[] }) {
    const rows = useMemo(() => groupAchievements(groups), [groups]);
    const [highlight, setHighlight] = useState<string | null>(null);
    // Long legacy histories use the same wrapping badges as narrow profiles.
    const columns = groups.length <= 6 ? groups.map(([season]) => season) : [];

    return (
        <div className={Style.frame}>
            <table className={Style.matrix} aria-label={`${name} achievements by season`}>
                <colgroup>
                    <col className={Style.titleColumn} />
                    <col />
                    {!columns.length && <col className={Style.badgeColumn} />}
                    {columns.map((season) => (
                        <col
                            key={season}
                            className={Style.seasonColumn}
                            data-highlight={season === highlight}
                        />
                    ))}
                </colgroup>
                <thead>
                    <tr>
                        <th scope="col">Achievement</th>
                        <th scope="col">Requirement</th>
                        {!columns.length && <th scope="col">Seasons</th>}
                        {columns.map((season) => (
                            <th
                                key={season}
                                scope="col"
                                className={Style.seasonCell}
                                onMouseEnter={() => setHighlight(season)}
                                onMouseLeave={() => setHighlight(null)}>
                                {seasonLabel(season)}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map(([key, row]) => (
                        <tr key={key}>
                            <th scope="row">
                                <div className={Style.identity}>
                                    {row.media && <img src={row.media} alt="" loading="lazy" />}
                                    <span>{row.title}</span>
                                </div>
                            </th>
                            <td className={Style.requirement}>{row.requirement}</td>
                            {columns.map((season) => {
                                const items = row.earned.get(season);
                                return (
                                    <td
                                        key={season}
                                        className={Style.seasonCell}
                                        onMouseEnter={() => setHighlight(season)}
                                        onMouseLeave={() => setHighlight(null)}
                                        title={items ? originalText(items) : "No record shown"}>
                                        {items ? (
                                            <span
                                                className={Style.earned}
                                                role="img"
                                                aria-label={items.length > 1 ? `Earned ×${items.length}` : "Earned"}>
                                                <LuCheck strokeWidth={3} aria-hidden="true" />
                                                {items.length > 1 && `×${items.length}`}
                                            </span>
                                        ) : (
                                            <span className={Style.missing} role="img" aria-label="No record shown">
                                                —
                                            </span>
                                        )}
                                    </td>
                                );
                            })}
                            <td className={columns.length ? Style.mobileOnly : undefined}>
                                <span className={Style.badges}>
                                    {Array.from(row.earned, ([season, items]) => (
                                        <span key={season} title={originalText(items)}>
                                            {seasonLabel(season)}
                                            {items.length > 1 && ` ×${items.length}`}
                                        </span>
                                    ))}
                                </span>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
