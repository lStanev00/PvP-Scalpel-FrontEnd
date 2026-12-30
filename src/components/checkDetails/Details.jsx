// That's the entry have 1 upper element that is for the provider

import { useContext, useState } from "react";
import Style from "../../Styles/modular/charDetails.module.css";
import ReloadBTN from "./reloadBTN.jsx";
import { CharacterContext } from "../../pages/CharDetails.jsx";
import UserDataContainer from "./UserDataContainer.jsx";
import StatsChart from "./StatsChart.jsx";
import AchevementsSection from "./Achievements.jsx";
import TalentsSection from "./TallentsSection.jsx";
import Armory from "./Armory.jsx";
import PvPRatingsSection from "./PvPRatingsSection.jsx";
import Comments from "./Comments.jsx";
import { CommentsProvider } from "./CommentsContext.js";
import Warband from "./Warband.jsx";

export function Details() {
    const { data, location } = useContext(CharacterContext);
    const [isUpdating, setUpdating] = useState(false);
    const characterImage = data?.media?.charImg;

    // Missing data case on brute tests appearing 0/1000 so wont overengineer this case
    if (data?.errorMSG) return <h1>{data.errorMSG}</h1>;

    // Sort PvP Ratings into Categories
    const shuffleRatings = {};
    const blitzRatings = {};
    const otherRatings = {};

    Object.entries(data.rating).forEach(([bracketKey, bracketData]) => {
        if (bracketKey.includes("shuffle")) {
            shuffleRatings[bracketKey] = bracketData;
        } else if (bracketKey.includes("blitz")) {
            blitzRatings[bracketKey] = bracketData;
            const { listAchievements } = data;

            if (
                listAchievements &&
                Array.isArray(listAchievements) &&
                listAchievements.length > 0
            ) {
                const strategistExist = listAchievements.find((entry) =>
                    entry.name.includes("Strategist"),
                );
                if (strategistExist) {
                    if (blitzRatings[bracketKey]) {
                        blitzRatings[bracketKey].achieves = {
                            name: "Strategist",
                            media: strategistExist?.media,
                        };
                    }
                }
            }
        } else if (bracketKey == `2v2` || bracketKey == `3v3` || bracketKey == `rbg`) {
            // const rating = bracketData?.currentSeason?.rating;
            // const shouldSkip =
            //     (!bracketData?.achieves && rating === 0) || rating === undefined;

            // if (!shouldSkip) {
            // }
            otherRatings[bracketKey] = bracketData;
        }
    });

    return (
        <CommentsProvider initialPosts={data?.posts} entryID={data?._id}>
            <div className={Style.detailsPage}>
                <div
                    className={`${Style.characterStage} ${
                        characterImage ? Style.hasCharacterArt : ""
                    }`}
                    style={{
                        backgroundImage: characterImage
                            ? `linear-gradient(rgba(8, 11, 24, 0.28), rgba(8, 11, 24, 0.58)), url("${characterImage}")`
                            : "none",
                        filter: isUpdating ? "blur(5px)" : "none",
                    }}>
                    <section className={Style.characterBanner} aria-label="Character summary">
                        <img
                            className={Style.characterAvatar}
                            src={data?.media?.avatar}
                            alt="Character Avatar"
                        />
                        <div className={Style.bannerContent}>
                            <h3 className={Style.bannerCharName}>
                                {data.name} - {data.playerRealm.name}
                            </h3>
                            <span>
                                {data.race} | Level {data.level} |{" "}
                                {data.class.name ? data.class.name : null} {data?.activeSpec?.name}
                                {data?.activeSpec?.name ? `(${data?.activeSpec?.name})` : null}
                                {data.guildName && <>| Guild: {data.guildName}</>}
                            </span>
                        </div>
                        <div className={Style.refreshControls}>
                            <ReloadBTN isUpdating={isUpdating} setUpdating={setUpdating} />
                        </div>
                    </section>

                    {/* <div className={Style.engagement}> */}
                    <UserDataContainer contextWindow={{ data, location }} />
                    {/* </div> */}

                    <section className={Style.statsFeed}>
                        <PvPRatingsSection
                            otherRatings={otherRatings}
                            blitzRatings={blitzRatings}
                            shuffleRatings={shuffleRatings}
                            data={data}
                            Style={Style}
                        />
                        <div className={Style.pvpOverview}>
                            <AchevementsSection />
                            <Warband />
                        </div>
                    </section>

                    {/* Section talets, stats, armory  */}
                    <section className={Style["armoryLayout"]}>
                        <div className={Style["armoryRight"]}>
                            <TalentsSection />
                            <StatsChart />
                        </div>
                        <Armory />
                    </section>
                    <Comments />
                </div>
            </div>
        </CommentsProvider>
    );
}
