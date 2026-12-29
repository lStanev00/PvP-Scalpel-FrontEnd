import { useState } from "react";
import { FiUser } from "react-icons/fi";
import Style from "./WeeklyRender/WeeklyRender.module.css";

type Player = {
    media?: { charImg?: string; avatar?: string; banner?: string };
    activeSpec?: { name?: string; media?: string };
    class?: { name?: string; media?: string };
};

type PortraitSource = { url: string; className: string | undefined };

// Blizzard updates the image in place. Share a cache key across cards and visits
// for six hours, leaving other hosts and URLs with existing parameters untouched.
function characterUrl(url?: string) {
    const source = typeof url === "string" ? url.trim() : "";
    if (!source || !/^https:\/\/render\.worldofwarcraft\.com\/[^?#]+\/character\/[^?#]+$/i.test(source)) {
        return source || "";
    }
    return `${source}?v=${Math.floor(Date.now() / (6 * 60 * 60 * 1000))}`;
}

function Portrait({ sources }: { sources: PortraitSource[] }) {
    const [index, setIndex] = useState(0);
    const source = sources[index];

    if (!source) return <FiUser className={Style.placeholder} aria-hidden="true" />;

    return (
        <img
            key={source.url}
            className={source.className}
            src={source.url}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setIndex(index + 1)}
        />
    );
}

export default function CharacterBanner({ player }: { player: Player }) {
    // Older inset images can stay unchanged for months or return a 403.
    const sources = [
        { url: characterUrl(player.media?.charImg), className: Style.characterArt },
        { url: characterUrl(player.media?.avatar), className: Style.avatar },
        { url: characterUrl(player.media?.banner), className: Style.inset },
    ].filter((source) => source.url);

    const icon = player.activeSpec?.media || player.class?.media;
    const label = player.activeSpec?.name || player.class?.name || "";

    return (
        <div className={Style.banner}>
            {icon && (
                <div
                    className={Style.backdrop}
                    style={{ backgroundImage: `url("${icon}")` }}
                    aria-hidden="true"
                />
            )}
            <Portrait key={sources.map(({ url }) => url).join("|")} sources={sources} />
            {icon && (
                <img
                    key={icon}
                    className={Style.spec}
                    src={icon}
                    alt={label}
                    loading="lazy"
                    onError={({ currentTarget }) => { currentTarget.hidden = true; }}
                />
            )}
        </div>
    );
}
