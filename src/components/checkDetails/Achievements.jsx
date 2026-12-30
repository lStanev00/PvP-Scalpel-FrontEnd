import { useContext, useMemo } from "react";
import { CharacterContext } from "../../pages/CharDetails";
import filterAchieves from "../../helpers/achviesCheckers.js";
import SeasonalPagination from "./SeasonalPagination.jsx";

export default function AchevementsSection() {
    const { data } = useContext(CharacterContext);
    const seasonalAchList = data?.listAchievements;
    const seasonalAchives = useMemo(() => {
        const shadowSeasonMap = new Map();
        shadowSeasonMap.set("noSeason", []);

        if (seasonalAchList) {
            for (const sAch of seasonalAchList) {
                if (sAch?.expansion) {
                    const existing = shadowSeasonMap.get(sAch.expansion.name) || {};
                    const existingSeason = existing[sAch.expansion.season] || [];
                    existingSeason.push(sAch);
                    existing[sAch.expansion.season] = existingSeason;
                    shadowSeasonMap.set(sAch.expansion.name, existing);
                } else {
                    const fallback = shadowSeasonMap.get("noSeason") || {};
                    fallback.push(sAch);
                    shadowSeasonMap.set("noSeason", fallback);
                }
            }
        }

        return filterAchieves(shadowSeasonMap);
    }, [seasonalAchList]);

    if (!data?.achieves || seasonalAchives.size <= 1) return null;
    return <SeasonalPagination seasonalAchievesMap={seasonalAchives} />;
}
