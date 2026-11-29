import React, { useEffect, useRef, useState } from 'react'
import { IoHeart, IoHeartOutline } from 'react-icons/io5'
import { BsThreeDotsVertical } from 'react-icons/bs'
import {
    isSongLiked,
    subscribeToLibraryChanges,
    toggleLikedSong,
} from '../../services/libraryStorage'

const svgs =
    "text-white/[0.47] text-[22px] sm:text-[26px] cursor-pointer hover:text-white transition-colors"

const PlayerProgress = ({ song, progress, audioRef, onExpand, compactRef, isVisible = true }) => {
    const [progressPreview, setProgressPreview] = useState(0)
    const titleContainerRef = useRef(null);
    const titleRef = useRef(null);

    const [isOverflowing, setIsOverflowing] = useState(false);
    const [scrollDistance, setScrollDistance] = useState(0);
    const [liked, setLiked] = useState(() => isSongLiked(song?.id));

    useEffect(() => {
        const refreshLikedState = () => setLiked(isSongLiked(song?.id));
        refreshLikedState();
        return subscribeToLibraryChanges(refreshLikedState);
    }, [song?.id]);

    const handleLike = (event) => {
        event.stopPropagation();
        setLiked(toggleLikedSong(song?.id));
    };

    useEffect(() => {
        const checkOverflow = () => {
            const container = titleContainerRef.current;
            const title = titleRef.current;

            if (!container || !title) return;

            const distance = title.scrollWidth - container.clientWidth;

            setIsOverflowing(distance > 0);
            setScrollDistance(Math.max(0, distance));
        };

        checkOverflow();

        window.addEventListener("resize", checkOverflow);

        return () => {
            window.removeEventListener("resize", checkOverflow);
        };
    }, [song?.name]);

    const handleSeekHover = (e) => {
        const rect = e.currentTarget.getBoundingClientRect()
        const hoverX = e.clientX - rect.left
        const percentage = (hoverX / rect.width) * 100
        setProgressPreview(percentage)
    }

    const handleSeek = (e) => {
        const rect = e.currentTarget.getBoundingClientRect()
        const clickX = e.clientX - rect.x
        const percentage = clickX / rect.width * 100
        const newTime = audioRef.current.duration / 100 * percentage
        audioRef.current.currentTime = newTime
    }

    return (
        <div
            ref={compactRef}
            onClick={isVisible ? onExpand : undefined}
            aria-hidden={!isVisible}
            className={`relative flex items-center h-[80%] w-[46%] sm:w-[38%] rounded-[15px] overflow-hidden px-2 ${isVisible ? "" : "pointer-events-none opacity-0"}`}
        >

            <img
                className="absolute inset-0 h-full w-full object-cover blur-[10px] pointer-events-none"
                src={song?.image?.[0]?.url}
                alt=""
            />
            <div
                className="
                        absolute
                        inset-0
                        bg-black/50
                        pointer-events-none
                    "
            />

            <div className="relative z-[1] shrink-0 h-[45px] w-[45px] rounded-[5px] overflow-hidden">
                <img
                    className="h-full w-full object-cover filter-none"
                    src={song?.image?.[0]?.url}
                    alt="Track Art"
                />

            </div>

            <div
                ref={titleContainerRef}
                className="relative z-[1] pl-1 flex flex-col justify-center ml-2 min-w-0 pr-18 overflow-hidden"
            >
                <div className="w-full overflow-hidden whitespace-nowrap">
                    <div
                        ref={titleRef}
                        className={`inline-flex whitespace-nowrap ${isOverflowing ? "song-marquee" : ""
                            }`}
                        style={{
                            "--scroll-distance": `${scrollDistance}px`,
                        }}
                    >
                        <span className="font-['title'] text-white/[0.80] text-xs sm:text-sm font-semibold">
                            {song?.name}
                        </span>

                        {isOverflowing && (
                            <>
                                <span className="mx-5">
                                   
                                </span>

                                <span className="font-['title'] text-white/[0.80] text-xs sm:text-sm font-semibold">
                                    {song?.name}
                                </span>
                            </>
                        )}
                    </div>
                </div>

                <h6 className="font-['title'] text-white/[0.47] text-[10px] sm:text-xs truncate">
                    {song?.album?.name}
                </h6>
            </div>

            <div className="absolute right-3 top-1/2 -translate-y-1/2 z-[1] flex items-center gap-1.5 sm:gap-2">
                <button
                    type="button"
                    onClick={handleLike}
                    aria-label={liked ? "Remove from liked songs" : "Add to liked songs"}
                    title={liked ? "Remove from liked songs" : "Add to liked songs"}
                >
                    {liked ? <IoHeart className={`${svgs} text-pink-400`} /> : <IoHeartOutline className={svgs} />}
                </button>
                <BsThreeDotsVertical className={svgs} />
            </div>

            {/* Progress bar */}
            <div
                onClick={handleSeek}
                onMouseMove={handleSeekHover}
                onMouseLeave={() => { setProgressPreview(0) }}
                className="absolute bottom-0 left-0 w-full h-[5px] cursor-pointer"
            >
                <div
                    style={{ width: `${progress || 0}%` }}
                    className="h-full rounded-[3px] bg-white"
                />
                {progressPreview !== null && (
                    <div
                        style={{ width: `${progressPreview}%` }}
                        className="absolute top-0 left-0 h-full rounded-[3px] bg-white/[0.537] pointer-events-none transition-[width] duration-150 ease-out "
                    />
                )}
            </div>

        </div>
    )
}

export default PlayerProgress
