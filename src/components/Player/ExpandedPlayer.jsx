import React, { useEffect, useLayoutEffect, useRef, useState } from "react";

import {
    IoChevronDown,
    IoHeart,
    IoHeartOutline,
    IoPlayBack,
    IoPlay,
    IoPause,
    IoPlayForward,
    IoList,
    IoMusicalNotes,
} from "react-icons/io5";

import { BsThreeDotsVertical } from "react-icons/bs";

import Queue from "./Queue";
import {
    getFavoriteArtistIds,
    isSongLiked,
    subscribeToLibraryChanges,
    toggleFavoriteArtist,
    toggleLikedSong,
} from "../../services/libraryStorage";


const ExpandedPlayer = ({
    song,
    progress,
    audioRef,

    isPlaying,

    compactPlayerRef,
    onCollapse,
    handlePlayPause,
    handlePrev,
    handleNext,

    queue = [],
    onSongClick,
}) => {

    const [activeSection, setActiveSection] = useState(null);

    const [currentTime, setCurrentTime] = useState(0);

    const [hoverProgress, setHoverProgress] = useState(null);

    const titleRef = useRef(null);

    const [isOverflowing, setIsOverflowing] = useState(false);

    const [scrollDistance, setScrollDistance] = useState(0);
    const [liked, setLiked] = useState(() => isSongLiked(song?.id));
    const [favoriteArtistIds, setFavoriteArtistIds] = useState(getFavoriteArtistIds);
    const panelRef = useRef(null);
    const contentRef = useRef(null);
    const isClosingRef = useRef(false);


    /*
    ------------------------------------------------
    CHECK SONG TITLE OVERFLOW
    ------------------------------------------------
    */

    useEffect(() => {

        const checkOverflow = () => {

            const element = titleRef.current;

            if (!element) return;

            const distance =
                element.scrollWidth -
                element.clientWidth;

            setIsOverflowing(distance > 0);

            setScrollDistance(Math.max(0, distance));
        };

        checkOverflow();

        window.addEventListener(
            "resize",
            checkOverflow
        );

        return () => {
            window.removeEventListener(
                "resize",
                checkOverflow
            );
        };

    }, [song?.name]);

    useEffect(() => {
        const refreshLibraryState = () => {
            setLiked(isSongLiked(song?.id));
            setFavoriteArtistIds(getFavoriteArtistIds());
        };

        refreshLibraryState();
        return subscribeToLibraryChanges(refreshLibraryState);
    }, [song?.id]);


    /*
    ------------------------------------------------
    AUDIO CURRENT TIME
    ------------------------------------------------
    */

    useEffect(() => {

        const audio = audioRef?.current;

        if (!audio) return;

        const updateTime = () => {
            setCurrentTime(audio.currentTime);
        };

        audio.addEventListener(
            "timeupdate",
            updateTime
        );

        return () => {
            audio.removeEventListener(
                "timeupdate",
                updateTime
            );
        };

    }, [audioRef, song]);


    useLayoutEffect(() => {
        const panel = panelRef.current;
        const compact = compactPlayerRef?.current;
        if (!panel || !compact || typeof panel.animate !== "function") return undefined;

        const from = compact.getBoundingClientRect();
        const to = panel.getBoundingClientRect();
        if (!from.width || !from.height || !to.width || !to.height) return undefined;

        const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 520;
        const startTransform = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`;
        const finalRadius = window.getComputedStyle(panel).borderRadius;

        const panelAnimation = panel.animate(
            [
                { transform: startTransform, borderRadius: "15px" },
                { transform: "translate(0, 0) scale(1, 1)", borderRadius: finalRadius },
            ],
            { duration, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" }
        );

        const contentAnimation = contentRef.current?.animate(
            [
                { opacity: 0.25, transform: "translateY(8px)" },
                { opacity: 1, transform: "translateY(0)" },
            ],
            { duration: 260, delay: Math.min(120, duration / 3), easing: "ease-out", fill: "both" }
        );

        return () => {
            panelAnimation.cancel();
            contentAnimation?.cancel();
        };

    }, [compactPlayerRef]);


    /*
    ------------------------------------------------
    CLOSE PLAYER
    ------------------------------------------------
    */

    const handleClose = () => {
        const panel = panelRef.current;
        const compact = compactPlayerRef?.current;

        if (!panel || !compact || typeof panel.animate !== "function") {
            onCollapse();
            return;
        }
        if (isClosingRef.current) return;
        isClosingRef.current = true;

        const from = panel.getBoundingClientRect();
        const to = compact.getBoundingClientRect();
        const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 520;
        const endTransform = `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width}, ${to.height / from.height})`;
        const currentRadius = window.getComputedStyle(panel).borderRadius;

        const contentAnimation = contentRef.current?.animate(
            [
                { opacity: 1, transform: "translateY(0)" },
                { opacity: 0.15, transform: "translateY(8px)" },
            ],
            { duration: Math.min(180, duration), easing: "ease-in", fill: "both" }
        );

        const panelAnimation = panel.animate(
            [
                { transform: "translate(0, 0) scale(1, 1)", borderRadius: currentRadius },
                { transform: endTransform, borderRadius: "15px" },
            ],
            { duration, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "both" }
        );

        panelAnimation.onfinish = () => {
            contentAnimation?.cancel();
            onCollapse();
        };

    };

    const artists = song?.artists?.all?.length
        ? song.artists.all
        : [...(song?.artists?.primary || []), ...(song?.artists?.featured || [])];

    const handleLike = () => {
        setLiked(toggleLikedSong(song?.id));
    };

    const handleFavoriteArtist = (artistId) => {
        toggleFavoriteArtist(artistId);
        setFavoriteArtistIds(getFavoriteArtistIds());
    };






    /*
    ------------------------------------------------
    SEEK
    ------------------------------------------------
    */

    const handleSeek = (e) => {

        if (!audioRef?.current) return;

        const rect =
            e.currentTarget.getBoundingClientRect();

        const clickX =
            e.clientX - rect.left;

        const percentage =
            clickX / rect.width;

        if (!audioRef.current.duration) return;

        audioRef.current.currentTime =
            audioRef.current.duration *
            percentage;

    };


    /*
    ------------------------------------------------
    SEEK HOVER
    ------------------------------------------------
    */

    const handleSeekHover = (e) => {

        const rect =
            e.currentTarget.getBoundingClientRect();

        const mouseX =
            e.clientX - rect.left;

        const percentage =
            (mouseX / rect.width) * 100;

        setHoverProgress(
            Math.max(
                0,
                Math.min(100, percentage)
            )
        );

    };


    /*
    ------------------------------------------------
    SECTIONS
    ------------------------------------------------
    */

    const openSection = (section) => {
        setActiveSection(section);
    };


    const closeSection = () => {
        setActiveSection(null);
    };


    return (

        <div
            className="
                fixed
                inset-0
                z-[100]
                flex
                justify-center
                items-end
                pointer-events-none
            "
        >

            {/* Main Player */}

            <div
                ref={panelRef}
                className="
                    relative
                    pointer-events-auto
                    overflow-hidden
                    origin-top-left

                    border
                    border-white/10

                    bg-black/50
                    backdrop-blur-[25px]

                    bottom-2

                    shadow-2xl

                    w-full
                    sm:w-full
                    lg:w-[48%]

                    bottom-[-14px]
                    sm:bottom-[-14px]
                    lg:bottom-2

                    h-screen
                    sm:h-screen
                    lg:h-[85vh]

                    rounded-2xl
                    sm:rounded-[20px]
                    lg:rounded-[30px]
                "
            >

                {/* Background */}

                <img
                    src={song?.image?.[0]?.url}
                    alt=""
                    className="
                        absolute
                        inset-0
                        w-full
                        h-full
                        object-cover
                        scale-125
                        blur-[40px]
                        pointer-events-none
                    "
                />

                <div
                    className="
                        absolute
                        inset-0
                        bg-black/50
                        pointer-events-none
                    "
                />


                {/* Main Content */}

                <div
                    ref={contentRef}
                    className="
                        relative
                        z-10

                        flex
                        flex-col

                        h-full

                        px-5
                        sm:px-8
                        lg:px-10

                        py-5
                        sm:py-7
                        lg:py-5

                        overflow-hidden
                    "
                >

                    {/* Header */}

                    <div
                        className="
                            flex
                            items-center
                            justify-between
                            h-4
                            pt-3
                            shrink-0
                        "
                    >

                        <button
                            onClick={handleClose}
                            className="
                                flex
                                items-center
                                justify-center

                                w-10
                                h-10

                                rounded-full

                                text-white/60

                                hover:text-white
                                hover:bg-white/10

                                transition-all
                            "
                        >
                            <IoChevronDown className="text-2xl" />
                        </button>


                        <button
                            className="
                                flex
                                items-center
                                justify-center

                                w-10
                                h-10

                                rounded-full

                                text-white/50

                                hover:text-white
                                hover:bg-white/10

                                transition-all
                            "
                        >
                            <BsThreeDotsVertical className="text-xl" />
                        </button>

                    </div>


                    {/* Album Art */}

                    <div
                        className="
                            relative
                            mx-auto
                            mt-4
                            sm:mt-6
                            h-[52vw]
                            w-[52vw]
                            max-h-[280px]
                            max-w-[280px]
                            shrink-0
                            sm:h-60
                            sm:w-60
                            lg:h-64
                            lg:w-64
                        "
                    >
                        <img
                            src={song?.image?.[2]?.url}
                            alt="Album"
                            className="h-full w-full rounded-[18px] object-cover shadow-2xl"
                        />

                        {artists.slice(0, 3).map((artist, index) => {
                            const isFavorite = favoriteArtistIds.includes(String(artist.id));
                            const placements = [
                                "left-[-18px] top-[16%]",
                                "right-[-18px] top-[43%]",
                                "left-[-18px] bottom-[12%]",
                            ];
                            const artistImage = artist.image?.[2]?.url
                                || artist.image?.[0]?.url
                                || song?.image?.[0]?.url;

                            return (
                                <div key={artist.id} className={`absolute z-20 ${placements[index]}`}>
                                    <img
                                        src={artistImage}
                                        alt={artist.name}
                                        title={artist.name}
                                        className="h-10 w-10 rounded-full border-2 border-white/90 bg-zinc-800 object-cover shadow-xl sm:h-11 sm:w-11"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => handleFavoriteArtist(artist.id)}
                                        aria-label={`${isFavorite ? "Remove" : "Add"} ${artist.name} ${isFavorite ? "from" : "to"} favorite artists`}
                                        title={`${isFavorite ? "Remove" : "Add"} ${artist.name} ${isFavorite ? "from" : "to"} favorite artists`}
                                        className="absolute -bottom-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-black/70 bg-white text-[11px] text-black shadow-md transition hover:scale-110"
                                    >
                                        {isFavorite ? <IoHeart className="text-pink-500" /> : <IoHeartOutline />}
                                    </button>
                                </div>
                            );
                        })}
                    </div>


                    {/* Song Info */}

                    <div
                        className="
                            mt-5
                            shrink-0
                            w-full
                        "
                    >

                        <div
                            ref={titleRef}
                            className="
                                w-full
                                overflow-hidden
                                whitespace-nowrap
                                text-center
                            "
                        >

                            <div
                                className={`
                                    inline-flex
                                    whitespace-nowrap

                                    text-xl
                                    sm:text-2xl

                                    font-semibold
                                    text-white

                                    ${
                                        isOverflowing
                                            ? "song-marquee"
                                            : ""
                                    }
                                `}
                                style={{
                                    "--scroll-distance":
                                        `${scrollDistance}px`,
                                }}
                            >

                                <span>
                                    {song?.name}
                                </span>

                                {isOverflowing && (
                                    <span className="ml-12">
                                        {song?.name}
                                    </span>
                                )}

                            </div>

                        </div>


                        <p
                            className="
                                text-center
                                text-sm
                                text-white/50
                                mt-1
                                truncate
                            "
                        >
                            {song?.album?.name}
                        </p>

                    </div>


                    {/* Now Playing */}

                    <div className="mt-4 grid shrink-0 grid-cols-3 items-center">

                        <button
                            type="button"
                            onClick={handleLike}
                            aria-label={liked ? "Remove from liked songs" : "Add to liked songs"}
                            title={liked ? "Remove from liked songs" : "Add to liked songs"}
                            className="text-2xl text-white/50 transition-colors hover:text-white"
                        >
                            {liked ? <IoHeart className="text-pink-400" /> : <IoHeartOutline />}
                        </button>

                        <span className="text-center text-xs text-white/30">
                            Now Playing
                        </span>

                        <span aria-hidden="true" />

                    </div>


                    {/* Progress */}

                    <div className="mt-5 shrink-0">

                        <div
                            onClick={handleSeek}
                            onMouseMove={handleSeekHover}
                            onMouseLeave={() =>
                                setHoverProgress(null)
                            }
                            className="
                                relative
                                w-full
                                h-[5px]
                                rounded-full
                                bg-white/20
                                cursor-pointer
                            "
                        >

                            <div
                                style={{
                                    width:
                                        `${progress || 0}%`,
                                }}
                                className="
                                    h-full
                                    rounded-full
                                    bg-white
                                "
                            />

                            {hoverProgress !== null && (

                                <div
                                    style={{
                                        width:
                                            `${hoverProgress}%`,
                                    }}
                                    className="
                                        absolute
                                        left-0
                                        top-0
                                        h-full
                                        rounded-full
                                        bg-white/40
                                        pointer-events-none
                                    "
                                />

                            )}

                        </div>


                        <div
                            className="
                                flex
                                justify-between

                                mt-2

                                text-[10px]
                                sm:text-xs

                                text-white/40
                            "
                        >

                            <span>
                                {`${Math.floor(
                                    currentTime / 60
                                )}:${String(
                                    Math.floor(
                                        currentTime % 60
                                    )
                                ).padStart(2, "0")}`}
                            </span>


                            <span>

                                {audioRef?.current?.duration

                                    ? `${Math.floor(
                                        audioRef.current.duration / 60
                                    )}:${String(
                                        Math.floor(
                                            audioRef.current.duration % 60
                                        )
                                    ).padStart(2, "0")}`

                                    : "0:00"
                                }

                            </span>

                        </div>

                    </div>


                    {/* Main Controls */}

                    <div
                        className="
                            flex
                            items-center
                            justify-center

                            gap-10

                            mt-6

                            shrink-0
                            
                        "
                    >

                        <IoPlayBack
                            onClick={handlePrev}
                            className="
                                text-2xl
                                text-white/60
                                cursor-pointer
                                hover:text-white
                                transition-colors
                            "
                        />


                        <button
                            onClick={handlePlayPause}
                            className="
                                flex
                                items-center
                                justify-center

                                w-14
                                h-14

                                rounded-full

                                bg-white
                                text-black

                                hover:scale-105

                                transition-transform
                            "
                        >

                            {isPlaying ? (

                                <IoPause className="text-2xl" />

                            ) : (

                                <IoPlay
                                    className="
                                        text-2xl
                                        ml-1
                                    "
                                />

                            )}

                        </button>


                        <IoPlayForward
                            onClick={handleNext}
                            className="
                                text-2xl
                                text-white/60
                                cursor-pointer
                                hover:text-white
                                transition-colors
                            "
                        />

                    </div>


                    {/* Queue / Lyrics */}

                    <div
                        className="
                            flex
                            items-center
                            justify-center
                            gap-10
                            mt-auto
                            pb-2
                            shrink-0
                            
                        "
                    >

                        <button
                            onClick={() =>
                                openSection("queue")
                            }
                            className="
                                flex
                                items-center
                                justify-center

                                w-11
                                h-11

                                rounded-full

                                text-white/50

                                hover:text-white
                                hover:bg-white/10

                                transition-all
                            "
                        >

                            <IoList className="text-2xl" />

                        </button>


                        <button
                            onClick={() =>
                                openSection("lyrics")
                            }
                            className="
                                flex
                                items-center
                                justify-center

                                w-11
                                h-11

                                rounded-full

                                text-white/50

                                hover:text-white
                                hover:bg-white/10

                                transition-all
                            "
                        >

                            <IoMusicalNotes className="text-2xl" />

                        </button>

                    </div>

                </div>


                {/* ---------------------------------
                    QUEUE / LYRICS PANEL
                --------------------------------- */}

                <div
                    className={`
                        absolute
                        inset-0
                        z-30
                        bg-black/60
                        
                        backdrop-blur-[30px]

                        transition-transform
                        duration-300
                        ease-out

                        ${
                            activeSection
                                ? "translate-x-0"
                                : "translate-x-full"
                        }
                    `}
                >

                    <div
                        className="
                            flex
                            flex-col

                            h-full

                            px-5
                            sm:px-8
                            lg:px-10

                            py-5
                        "
                    >

                        {activeSection === "queue" && (

                            <Queue
                                queue={queue}
                                currentSong={song}
                                onSongClick={onSongClick}
                                onClose={closeSection}
                            />

                        )}


                        {activeSection === "lyrics" && (

                            <div
                                className="
                                    flex
                                    flex-col
                                    h-full
                                "
                            >

                                <div
                                    className="
                                        flex
                                        items-center
                                        justify-between
                                    "
                                >

                                    <button
                                        onClick={closeSection}
                                        className="
                                            flex
                                            items-center
                                            justify-center

                                            w-10
                                            h-10

                                            rounded-full

                                            rotate-90

                                            text-white/60

                                            hover:text-white
                                            hover:bg-white/10

                                            transition-all
                                        "
                                    >

                                        <IoChevronDown
                                            className="text-2xl"
                                        />

                                    </button>


                                    <h2
                                        className="
                                            text-lg
                                            font-semibold
                                            text-white
                                        "
                                    >
                                        Lyrics
                                    </h2>


                                    <div className="w-10" />

                                </div>


                                <div
                                    className="
                                        flex-1

                                        flex
                                        items-center
                                        justify-center

                                        text-white/40
                                    "
                                >

                                    <div
                                        className="
                                            flex
                                            flex-col
                                            items-center
                                            gap-3
                                        "
                                    >

                                        <IoMusicalNotes
                                            className="
                                                text-5xl
                                                text-white/20
                                            "
                                        />

                                        <p className="text-sm">
                                            Lyrics will appear here
                                        </p>

                                    </div>

                                </div>

                            </div>

                        )}

                    </div>

                </div>

            </div>

        </div>
    );
};

export default ExpandedPlayer;
