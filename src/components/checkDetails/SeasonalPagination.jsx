import { useId, useMemo, useState } from "react";
import Style from "../../Styles/modular/SeasonalPagination.module.css";
import AchievementMatrix from "./AchievementMatrix.tsx";
import { LuChevronDown, LuTrophy } from "react-icons/lu";

function cleanTooltipDescription(description) {
    if (!description) return "";

    const cleaned = description
        .replace(/\s*\([^)]*\)/g, "")
        .replace(/\s+(?:during|in)\s+[A-Za-z][A-Za-z' -]+ Season \d+\.?$/i, " in a PvP season.")
        .replace(/\s{2,}/g, " ")
        .replace(/\s+\.$/, ".")
        .trim();

    return cleaned;
}

function buildPrefixSummary(seasonalAchievesMap) {
    const grouped = new Map();

    for (const [expansionName, seasonMap] of seasonalAchievesMap) {
        if (expansionName === "noSeason" || !seasonMap) continue;

        for (const achList of Object.values(seasonMap)) {
            if (!Array.isArray(achList)) continue;

            for (const ach of achList) {
                if (!ach?.name || !ach.name.includes(":")) continue;

                const [rawPrefix] = ach.name.split(":");
                const prefix = rawPrefix?.trim();
                if (!prefix) continue;

                if (!grouped.has(prefix)) {
                    grouped.set(prefix, {
                        label: prefix,
                        count: 1,
                        media: ach.media,
                        description: cleanTooltipDescription(ach.description),
                        expansions: [],
                    });
                    grouped.get(prefix).expansions.push({
                        name: expansionName,
                        seasons: [String(ach?.expansion?.season ?? "").trim()].filter(Boolean),
                    });
                } else {
                    const currentGroup = grouped.get(prefix);
                    currentGroup.count += 1;

                    const seasonValue = String(ach?.expansion?.season ?? "").trim();
                    const existingExpansion = currentGroup.expansions.find(
                        (expansion) => expansion.name === expansionName,
                    );

                    if (!existingExpansion) {
                        currentGroup.expansions.push({
                            name: expansionName,
                            seasons: seasonValue ? [seasonValue] : [],
                        });
                    } else if (seasonValue && !existingExpansion.seasons.includes(seasonValue)) {
                        existingExpansion.seasons.push(seasonValue);
                    }
                }
            }
        }
    }

    return Array.from(grouped.values());
}

export default function SeasonalPagination({ seasonalAchievesMap }) {
    const historyId = useId();
    const renderedSections = useMemo(
        () =>
            Array.from(seasonalAchievesMap ?? [])
                .filter(([name]) => name !== "noSeason")
                .map(([name, seasons]) => {
                    const groups = Object.entries(seasons).sort(([a], [b]) => Number(b) - Number(a));
                    return {
                        name: name || "Legacy",
                        groups,
                        total: groups.reduce((sum, [, items]) => sum + items.length, 0),
                    };
                }),
        [seasonalAchievesMap],
    );
    // Mount the full list on first use and keep it available for the closing animation.
    const [historyState, setHistoryState] = useState("unopened");
    const showAllAchievements = historyState === "open";
    const [expandedSections, setExpandedSections] = useState(
        () => new Set(renderedSections.slice(0, 2).map(({ name }) => name)),
    );

    if (!renderedSections.length) return null;

    const prefixSummary = buildPrefixSummary(seasonalAchievesMap);

    const toggleSection = (sectionName) => {
        setExpandedSections((current) => {
            const next = new Set(current);
            if (next.has(sectionName)) {
                next.delete(sectionName);
            } else {
                next.add(sectionName);
            }
            return next;
        });
    };

    return (
        <>
            <section className={Style.seasonalCompactAches} aria-label="Achievements">
                <div className={Style.headerRow}>
                    <div className={Style.titleBlock}>
                        <h2>Achievements</h2>
                        <p>Compact seasonal PvP history</p>
                    </div>
                </div>

                {prefixSummary.length > 0 && (
                    <div className={Style.summaryBadges}>
                        {prefixSummary.map((item) => (
                            <article
                                key={item.label}
                                className={Style.summaryBadge}
                                tabIndex={0}>
                                <div className={Style.summaryDivider} aria-hidden="true" />
                                <div className={Style.summaryRow}>
                                    <div className={Style.summaryIconColumn}>
                                        <img
                                            src={item.media}
                                            alt={`${item.label} achievement icon`}
                                        />
                                        <span>{`x${item.count}`}</span>
                                    </div>
                                    <div className={Style.summaryTextColumn}>
                                        <strong>{item.label}</strong>
                                        {item.description && (
                                            <p className={Style.summaryDescription}>
                                                {item.description}
                                            </p>
                                        )}
                                    </div>
                                </div>
                                <div className={Style.summaryTooltip}>
                                    <div className={Style.tooltipRows}>
                                        {item.expansions.map((expansion) => (
                                            <div
                                                key={`${item.label}-${expansion.name}`}
                                                className={Style.tooltipRow}>
                                                <strong>{expansion.name}</strong>
                                                <span>
                                                    {expansion.seasons.length > 0
                                                        ? `Season${
                                                              expansion.seasons.length > 1
                                                                  ? "s"
                                                                  : ""
                                                          } ${expansion.seasons.join(", ")}`
                                                        : "PvP season"}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </section>

            <div className={Style.seasonalHistory}>
                <button
                    type="button"
                    className={Style.moduleToggle}
                    onClick={() => setHistoryState(showAllAchievements ? "closed" : "open")}
                    aria-controls={historyId}
                    aria-expanded={showAllAchievements}>
                    <LuTrophy size={16} aria-hidden="true" />
                    <span>{showAllAchievements ? "Hide" : "Show all"} PvP Achievements</span>
                    <LuChevronDown className={Style.chevron} aria-hidden="true" />
                </button>

                <div id={historyId} className={Style.disclosure} inert={!showAllAchievements}>
                    <div className={Style.pageContent}>
                        {historyState !== "unopened" &&
                            renderedSections.map(({ name, groups, total }, index) => {
                                const isExpanded = expandedSections.has(name);
                                const sectionId = `${historyId}-${index}`;
                                return (
                                    <section key={name} className={Style.seasonalMain}>
                                        <h3>
                                            <button
                                                type="button"
                                                className={Style.seasonHeader}
                                                onClick={() => toggleSection(name)}
                                                aria-controls={sectionId}
                                                aria-expanded={isExpanded}>
                                                <span>{name}</span>
                                                <span className={Style.achievementCount}>
                                                    {total} {total === 1 ? "achievement" : "achievements"}
                                                </span>
                                                <LuChevronDown className={Style.chevron} aria-hidden="true" />
                                            </button>
                                        </h3>
                                        <div id={sectionId} className={Style.disclosure} inert={!isExpanded}>
                                            <AchievementMatrix name={name} groups={groups} />
                                        </div>
                                    </section>
                                );
                            })}
                    </div>
                </div>
            </div>
        </>
    );
}
