import { useContext, useState } from "react";
import { FiShield, FiUser } from "react-icons/fi";
import { CharacterContext } from "../../../pages/CharDetails.jsx";
import UserDataContainer from "../UserDataContainer.jsx";
import { careerPeak, getScene } from "./profile.js";
import Panorama from "./Panorama.jsx";
import crest from "./crest.png";
import crest2x from "./crest@2x.png";
import styles from "./CharacterBanner.module.css";

function Portrait() {
    const { data } = useContext(CharacterContext);
    const [failed, setFailed] = useState(null);
    const avatar = data.media?.avatar;
    const badge = data.activeSpec?.media || data.class?.media;

    return (
        <div className={styles.portrait} aria-hidden="true">
            {avatar && failed !== avatar ? (
                <img
                    src={avatar}
                    className={styles.avatar}
                    alt=""
                    decoding="async"
                    loading="lazy"
                    onError={() => setFailed(avatar)}
                />
            ) : <FiUser />}
            {badge && (
                <img
                    key={badge}
                    src={badge}
                    className={styles.badge}
                    alt=""
                    decoding="async"
                    loading="lazy"
                    onError={({ currentTarget }) => { currentTarget.hidden = true; }}
                />
            )}
        </div>
    );
}

function Laurel() {
    return (
        <svg viewBox="0 0 34 66" aria-hidden="true" fill="currentColor">
            <path d="M33 64Q-2 43 12 9" fill="none" stroke="currentColor" />
            <path d="M10 19Q9 7 19 1Q18 12 10 19M9 29Q0 24 3 12Q10 19 9 29
                M9 31Q10 20 21 17Q18 27 9 31M11 41Q1 37 0 26Q8 31 11 41
                M12 43Q10 33 21 28Q19 37 12 43M18 53Q5 51 3 40Q13 44 18 53
                M19 52Q13 44 23 38Q24 47 19 52M30 62Q16 65 11 54Q22 55 30 62
                M29 61Q21 55 28 48Q32 55 29 61" />
        </svg>
    );
}

function Peak() {
    const { data } = useContext(CharacterContext);
    const best = careerPeak(data.rating);
    if (!best) return null;

    return (
        <div className={styles.peak}>
            <span className={styles.label}>Career peak</span>
            <div className={styles.score}>
                <Laurel />
                <strong>{best.value}</strong>
                <Laurel />
            </div>
            <span className={styles.bracket}>{[best.bracket, best.spec].filter(Boolean).join(" · ")}</span>
        </div>
    );
}

// eslint-disable-next-line react/prop-types -- The existing refresh control is supplied by Details.
export default function CharacterBanner({ children }) {
    const { data } = useContext(CharacterContext);
    const spec = data.activeSpec?.name;
    const className = data.class?.name;
    const scene = getScene(className, spec);
    const level = data.level ? `Level ${data.level}` : null;
    const realm = [data.playerRealm?.name, data.server?.toUpperCase()].filter(Boolean).join(" · ");

    return (
        <section
            className={styles.banner}
            aria-label="Character summary"
            style={{ "--tint": scene?.color, "--light": scene?.highlight }}
        >
            <div className={styles.hero}>
                {scene && <Panorama key={scene.key} scene={scene} />}
                <div className={styles.identity}>
                    <Portrait />
                    <div className={styles.bio}>
                        <div className={styles.heading}>
                            <h1>{data.name}</h1>
                            {realm && <span>{realm}</span>}
                        </div>
                        <div className={styles.description}>
                            <strong>{[spec, className].filter(Boolean).join(" ")}</strong>
                            <span>{[level, data.race].filter(Boolean).join(" ")}</span>
                        </div>
                        {data.guildName && (
                            <span className={styles.guild}>
                                <FiShield aria-hidden="true" />{data.guildName}
                            </span>
                        )}
                    </div>
                </div>
                <Peak />
            </div>
            <div className={styles.toolbar}>
                <UserDataContainer compact />
                <img
                    className={styles.seal}
                    src={crest}
                    srcSet={`${crest2x} 2x`}
                    width={82}
                    height={88}
                    alt="PvP Scalpel"
                    decoding="async"
                    loading="lazy"
                />
                <div className={styles.refresh}>{children}</div>
            </div>
        </section>
    );
}
