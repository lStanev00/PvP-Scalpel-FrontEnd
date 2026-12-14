import { useContext, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FiChevronLeft, FiChevronRight, FiEye, FiVideo } from "react-icons/fi";
import { FaPlay } from "react-icons/fa6";
import { GiCrossedSwords } from "react-icons/gi";
import { RiLiveLine } from "react-icons/ri";
import VideoCard from "../components/VideoCard/VideoCard.jsx";

import { UserContext } from "../hooks/ContextVariables.jsx";
import Style from "../Styles/modular/ScalpelTV.module.css";
import {
    GAME_DATA_STORAGE_EVENT,
    getGameBrackets,
} from "../helpers/storageOperations/gameData.js";
import mappedVideos from "../helpers/normalizeVideoObj.js";
import SEOTV from "../SEO/SEOTV.jsx";

const SKELETON_ITEMS = Array.from({ length: 8 }, (_, index) => index);
const FEATURE_LIMIT = 5;

/* eslint-disable react/prop-types -- Uses the normalized video model documented below. */
/** @param {{ videos: import("../helpers/normalizeVideoObj.js").NormalizedVideo[] }} props */
function VideoLibrary({ videos }) {
    const [featuredIndex, setFeaturedIndex] = useState(0);
    const featureCount = Math.min(videos.length, FEATURE_LIMIT);
    const currentIndex = featuredIndex < featureCount ? featuredIndex : 0;
    const featured = videos[currentIndex];

    return (
        <>
            <section className={Style.spotlight} aria-label="Featured videos">
                <Link
                    className={Style.featureLink}
                    to={`/watch/${encodeURIComponent(featured.id)}`}
                    aria-label={`Watch ${featured.title}`}
                >
                    {featured.thumbnail && (
                        <img
                            key={featured.thumbnail}
                            className={Style.featureImage}
                            src={featured.thumbnail}
                            alt=""
                            fetchPriority="high"
                            onError={(event) => { event.currentTarget.hidden = true; }}
                        />
                    )}
                    <div className={Style.featureCopy} aria-live="polite" aria-atomic="true">
                        <div className={Style.featureMeta}>
                            <span><GiCrossedSwords aria-hidden="true" />{featured.bracket.name}</span>
                            {featured.views && <span><FiEye aria-hidden="true" />{featured.views}</span>}
                        </div>
                        <h2>{featured.title}</h2>
                        <span className={Style.watchButton}>
                            <FaPlay aria-hidden="true" /> Watch now
                        </span>
                    </div>
                </Link>
                {featureCount > 1 && (
                    <div className={Style.featureControls}>
                        <div className={Style.indicators}>
                            {videos.slice(0, featureCount).map((video, index) => (
                                <button
                                    key={video.id}
                                    type="button"
                                    aria-label={`Feature ${video.title}`}
                                    aria-current={index === currentIndex ? "true" : undefined}
                                    onClick={() => setFeaturedIndex(index)}
                                />
                            ))}
                        </div>
                        <button
                            type="button"
                            aria-label="Previous featured video"
                            onClick={() => setFeaturedIndex((currentIndex + featureCount - 1) % featureCount)}
                        >
                            <FiChevronLeft aria-hidden="true" />
                        </button>
                        <button
                            type="button"
                            aria-label="Next featured video"
                            onClick={() => setFeaturedIndex((currentIndex + 1) % featureCount)}
                        >
                            <FiChevronRight aria-hidden="true" />
                        </button>
                    </div>
                )}
            </section>

            {videos.length > 1 && (
                <ul className={Style.grid} aria-label="More videos">
                    {videos.map(video => video.id !== featured.id && (
                        <li className={Style.card} key={video.id}>
                            <VideoCard video={video} variant="catalogue" />
                        </li>
                    ))}
                </ul>
            )}
        </>
    );
}

/* eslint-enable react/prop-types */

export default function ScalpelTV() {
    const { httpFetch } = useContext(UserContext);
    const [videosMeta, setVideosMeta] = useState(null);
    const [error, setError] = useState("");
    const [activeBracket, setActiveBracket] = useState("all");
    const [retryCount, setRetryCount] = useState(0);
    const [brackets, setBrackets] = useState(() => {
        const initialBrackets = getGameBrackets();
        return Array.isArray(initialBrackets) ? initialBrackets : [];
    });

    useEffect(() => {
        const syncBrackets = () => {
            const nextBrackets = getGameBrackets();
            setBrackets(Array.isArray(nextBrackets) ? nextBrackets : []);
        };

        window.addEventListener(GAME_DATA_STORAGE_EVENT, syncBrackets);
        return () => window.removeEventListener(GAME_DATA_STORAGE_EVENT, syncBrackets);
    }, []);

    useEffect(() => {
        let cancelled = false;

        const retrieveVideoMeta = async () => {
            try {
                const request = await httpFetch("/videos");
                if (cancelled) return;

                if (request.status === 200 && Array.isArray(request.data)) {
                    setError("");
                    setVideosMeta(request.data);
                    return;
                }

                setVideosMeta([]);
                setError("The video feed could not be loaded right now.");
            } catch {
                if (cancelled) return;
                setVideosMeta([]);
                setError("The video feed could not be loaded right now.");
            }
        };

        retrieveVideoMeta();

        return () => {
            cancelled = true;
        };
    }, [httpFetch, retryCount]);

    const videos = useMemo(() => mappedVideos(videosMeta, brackets), [videosMeta, brackets]);
    const bracketFilters = useMemo(() => {
        const representedBrackets = new Map();

        videos.forEach((video) => {
            if (!representedBrackets.has(video.bracket.key)) {
                representedBrackets.set(video.bracket.key, video.bracket);
            }
        });

        return [...representedBrackets.values()];
    }, [videos]);
    const selectedBracket = bracketFilters.some((bracket) => bracket.key === activeBracket)
        ? activeBracket
        : "all";
    const visibleVideos = selectedBracket === "all"
        ? videos
        : videos.filter((video) => video.bracket.key === selectedBracket);

    return (
        <section className={Style.page} aria-labelledby="scalpel-tv-title">
            <SEOTV />
            <header className={Style.head}>
                <h1 id="scalpel-tv-title" className={Style.wordmark}>
                    <RiLiveLine aria-hidden="true" />Scalpel <span>TV</span>
                </h1>
                {bracketFilters.length > 0 && (
                    <div className={Style.filters} role="group" aria-label="Filter videos by bracket">
                        {[{ key: "all", name: "All videos" }, ...bracketFilters].map(bracket => (
                            <button
                                type="button"
                                className={Style.filterButton}
                                aria-pressed={selectedBracket === bracket.key}
                                onClick={() => setActiveBracket(bracket.key)}
                                key={bracket.key}
                            >
                                {bracket.name}
                            </button>
                        ))}
                    </div>
                )}
            </header>

            {videosMeta === null && (
                <div className={Style.loading} role="status" aria-live="polite">
                    <span className={Style.visuallyHidden}>Loading videos</span>
                    <div className={Style.skeletonFeature} aria-hidden="true" />
                    <ul className={Style.grid} aria-hidden="true">
                        {SKELETON_ITEMS.map((item) => (
                            <li className={Style.skeletonCard} key={item}>
                                <span className={Style.skeletonThumbnail} />
                                <span className={`${Style.skeletonLine} ${Style.skeletonTitle}`} />
                                <span className={`${Style.skeletonLine} ${Style.skeletonMeta}`} />
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {videosMeta !== null && error && (
                <div className={Style.status} role="alert">
                    <FiVideo aria-hidden="true" />
                    <h2>Feed unavailable</h2>
                    <p>{error}</p>
                    <button
                        type="button"
                        onClick={() => {
                            setVideosMeta(null);
                            setError("");
                            setRetryCount((count) => count + 1);
                        }}
                    >
                        Try again
                    </button>
                </div>
            )}

            {videosMeta !== null && !error && videos.length === 0 && (
                <div className={Style.status} role="status">
                    <FiVideo aria-hidden="true" />
                    <h2>No videos yet</h2>
                    <p>New community uploads will appear here.</p>
                </div>
            )}

            {videos.length > 0 && !error && (
                <VideoLibrary key={selectedBracket} videos={visibleVideos} />
            )}
        </section>
    );
}
