import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FiPause, FiPlay } from "react-icons/fi";
import styles from "./CharacterBanner.module.css";

/* eslint-disable react/prop-types -- A normalized profile from getScene. */
export default function Panorama({ scene }) {
    const art = new URL(`./art/${scene.key}.webp`, import.meta.url).href;
    const image = useRef(null);
    const canvas = useRef(null);
    const [ready, setReady] = useState(false);
    const [paused, setPaused] = useState(false);
    const [renderer, setRenderer] = useState(null);
    const [requested, setRequested] = useState(false);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (!window.IntersectionObserver || !window.ResizeObserver) return;
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        let inView = false;
        const update = () => {
            const active = inView && !document.hidden && !motion.matches;
            setVisible(active);
            if (active) setRequested(true);
        };
        const observer = new IntersectionObserver(([entry]) => {
            inView = entry.isIntersecting;
            update();
        });
        observer.observe(image.current);
        document.addEventListener("visibilitychange", update);
        motion.addEventListener("change", update);
        return () => {
            observer.disconnect();
            document.removeEventListener("visibilitychange", update);
            motion.removeEventListener("change", update);
        };
    }, []);

    useEffect(() => {
        // Keep the program and texture across visibility changes, release on spec change.
        if (!ready || !requested) return;
        let cancelled = false;
        let instance;
        import("./motion.js").then(({ createRenderer }) => {
            if (cancelled) return;
            instance = createRenderer(canvas.current, image.current, scene, () => setRenderer(null));
            setRenderer(instance);
        }).catch((error) => console.warn("Using static profile art", error));

        return () => {
            cancelled = true;
            instance?.dispose();
        };
    }, [scene, ready, requested]);

    useLayoutEffect(() => {
        if (renderer && visible && !paused) {
            renderer.play();
            return renderer.pause;
        }
    }, [renderer, visible, paused]);

    return (
        <>
            <div className={styles.panorama} aria-hidden="true">
                <img
                    ref={image}
                    src={art}
                    alt=""
                    decoding="async"
                    loading="lazy"
                    onLoad={() => setReady(true)}
                    onError={({ currentTarget }) => { currentTarget.hidden = true; }}
                />
                <canvas ref={canvas} hidden={!renderer || !visible} />
            </div>
            {renderer && visible && (
                <button
                    className={styles.motion}
                    type="button"
                    aria-label={paused ? "Play background animation" : "Pause background animation"}
                    onClick={() => setPaused(!paused)}
                >
                    {paused ? <FiPlay /> : <FiPause />}
                </button>
            )}
        </>
    );
}
