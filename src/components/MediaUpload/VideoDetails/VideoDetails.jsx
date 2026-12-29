/* eslint-disable react/prop-types */

import { FiChevronRight } from "react-icons/fi";

import FormBracketSelect from "./FormBracketSelect/FormBracketSelect.jsx";
import FormCharSelect from "./FormCharSelect/FormCharSelect.jsx";
import Style from "./VideoDetails.module.css";
import { useVideoDetailsContext } from "./VideoDetailsProvider.js";
import { useCallback, useContext, useEffect, useState } from "react";
import { UserContext } from "../../../hooks/ContextVariables.jsx";
import { useMediaUploadContext } from "../MediaUploadContext.js";

function validateVideoDetails({ title, description, bracket }) {
    const nextErrors = {};
    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
        nextErrors.title = "Add a title before continuing.";
    } else if (title.length > 120) {
        nextErrors.title = "Title must be 120 characters or fewer.";
    }

    if (description.length > 1200) {
        nextErrors.description = "Description must be 1200 characters or fewer.";
    }

    if (bracket === undefined || bracket === null || String(bracket) === "") {
        nextErrors.bracket = "Select a bracket before continuing.";
    }

    return nextErrors;
}

export default function VideoDetails({ setStage }) {
    const { title, description, bracket, isPrivate, setIsPrivate, setTitle, setDescription, characters } =
        useVideoDetailsContext();
    const { mediaMetaDocRef, mergeMediaMetaDoc } = useMediaUploadContext();
    const [saveError, setSaveError] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const [errors, setErrors] = useState({});
    const [hasSubmitted, setHasSubmitted] = useState(false);
    const { httpFetch } = useContext(UserContext);
    

    const titleErrorId = "media-video-title-error";
    const descriptionErrorId = "media-video-description-error";
    const bracketErrorId = "media-video-bracket-error";

    const runValidation = useCallback(() => {
        return validateVideoDetails({ title, description, bracket });
    }, [bracket, description, title]);

    async function onContinue(event) {
        event.preventDefault();
        if (isSaving) return;

        const nextErrors = runValidation();
        setHasSubmitted(true);
        setErrors(nextErrors);
        setSaveError("");
        if (Object.keys(nextErrors).length > 0) return;

        const mediaId = mediaMetaDocRef.current?._id;
        if (!mediaId) {
            setSaveError("Reopen the upload page to select your uploaded video.");
            return;
        }

        setIsSaving(true);
        try {
            const { status, data } = await httpFetch("/media", {
                method: "PATCH",
                body: JSON.stringify({ _id: mediaId, title, description, bracket, characters, isPrivate }),
            });

            if (status !== 200 || data?._id !== mediaId) {
                setSaveError(data?.message || "Could not save video details. Please try again.");
                return;
            }
            if (data.state !== "await_data") {
                setSaveError("This video is no longer waiting for details. Refresh to see your uploads.");
                return;
            }

            mergeMediaMetaDoc(data);
            setStage(3);
        } catch {
            setSaveError("Could not save video details. Please try again.");
        } finally {
            setIsSaving(false);
        }
    }

    useEffect(() => {
        if (!hasSubmitted) return;
        setErrors(runValidation());
    }, [hasSubmitted, runValidation]);

    return (
        <form className={Style.detailsForm} aria-labelledby="media-upload-title" onSubmit={onContinue}>
            <div className={Style.fieldGrid}>
                <div className={Style.field}>
                    <label htmlFor="media-video-title">Title</label>
                    <input
                        id="media-video-title"
                        name="title"
                        type="text"
                        maxLength={120}
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        aria-invalid={Boolean(errors.title)}
                        aria-describedby={errors.title ? titleErrorId : undefined}
                        placeholder="Example: Solo Shuffle comeback on Blade's Edge"
                    />
                    {errors.title && (
                        <p id={titleErrorId} className={Style.fieldError}>
                            {errors.title}
                        </p>
                    )}
                </div>

                <FormBracketSelect
                    error={errors.bracket}
                    ariaDescribedBy={errors.bracket ? bracketErrorId : undefined}
                />
            </div>

            <div className={Style.field}>
                <label htmlFor="media-video-description">Description</label>
                <textarea
                    id="media-video-description"
                    name="description"
                    rows={5}
                    maxLength={1200}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    aria-invalid={Boolean(errors.description)}
                    aria-describedby={errors.description ? descriptionErrorId : undefined}
                    placeholder="Add match context, comp notes, timestamps, or anything useful for review."
                />
                {errors.description && (
                    <p id={descriptionErrorId} className={Style.fieldError}>
                        {errors.description}
                    </p>
                )}
            </div>

            <FormCharSelect />

            <div className={Style.footerRow}>
                <label className={Style.privacyToggle} htmlFor="media-video-private">
                    <input
                        id="media-video-private"
                        name="isPrivate"
                        type="checkbox"
                        checked={isPrivate}
                        onChange={(e) => setIsPrivate(e.target.checked)}
                    />
                    <span className={Style.toggleVisual} aria-hidden="true">
                        <span />
                    </span>
                    <span>
                        <strong>Private video</strong>
                        <small>Only approved viewers can access it after publishing.</small>
                    </span>
                </label>

                <button type="submit" className={Style.continueButton} disabled={isSaving}>
                    <span>{isSaving ? "Saving..." : "Continue"}</span>
                    <FiChevronRight aria-hidden="true" />
                </button>
            </div>
            {saveError && <p className={Style.fieldError} role="alert">{saveError}</p>}
        </form>
    );
}
