import { useEffect, useState } from "react";
import hero from "../../assets/hero.png";

const getSongImage = (song) => (
    Array.isArray(song?.image)
        ? song.image[2]?.url || song.image[0]?.url
        : song?.image?.url || song?.image || song?.images?.[0]?.url
);

const HeroSection = ({ songs = [], onPlay }) => {
    const [slidePosition, setSlidePosition] = useState(0);
    const [transitionEnabled, setTransitionEnabled] = useState(true);

    useEffect(() => {
        setSlidePosition(0);
        setTransitionEnabled(true);
    }, [songs.length]);

    useEffect(() => {
        if (songs.length < 2) return undefined;

        const timer = window.setInterval(() => {
            setSlidePosition((position) => position + 1);
        }, 3000);

        return () => window.clearInterval(timer);
    }, [songs.length]);

    const currentSong = songs.length ? songs[slidePosition % songs.length] : null;
    const slides = songs.length > 1 ? [...songs, songs[0]] : songs;

    const handleSlideTransitionEnd = (event) => {
        if (
            event.propertyName !== "transform"
            || !transitionEnabled
            || slidePosition !== songs.length
        ) return;

        setTransitionEnabled(false);
        setSlidePosition(0);
        requestAnimationFrame(() => {
            requestAnimationFrame(() => setTransitionEnabled(true));
        });
    };

    return (
        <section
            className="
                relative
                isolate
                w-full
                h-[280px]
                sm:h-[340px]
                overflow-hidden
                rounded-[28px]
                border
                border-white/10
            "
        >
            {/* Trending song slides */}
            {slides.length > 0 ? (
                <div
                    aria-hidden="true"
                    onTransitionEnd={handleSlideTransitionEnd}
                    className={`absolute inset-0 z-0 flex ${transitionEnabled ? "transition-transform duration-700 ease-in-out" : ""}`}
                    style={{
                        width: `${slides.length * 100}%`,
                        transform: `translateX(-${slidePosition * (100 / slides.length)}%)`,
                    }}
                >
                    {slides.map((song, index) => (
                        <div
                            key={`${song.id}-${index}`}
                            className="h-full shrink-0 bg-cover bg-center"
                            style={{
                                width: `${100 / slides.length}%`,
                                backgroundImage: getSongImage(song)
                                    ? `url("${getSongImage(song)}")`
                                    : `url("${hero}")`,
                            }}
                        />
                    ))}
                </div>
            ) : (
                <img
                    src={hero}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 z-0 h-full w-full object-cover"
                />
            )}

            {/* Dark overlay */}
            <div
                className="
                    absolute
                    inset-0
                    z-10
                    bg-gradient-to-r
                    from-black/85
                    via-black/50
                    to-transparent
                "
            />

            {/* Content */}
            <div
                className="
                    absolute
                    inset-0
                    z-20
                    flex
                    flex-col
                    justify-end
                    p-6
                    sm:p-10
                "
            >
                <p className="mb-2 text-sm text-white/60">{currentSong ? "NOW TRENDING" : "WELCOME BACK"}</p>

                <h1
                    className="
                        text-3xl
                        sm:text-5xl
                        font-bold
                        leading-tight
                        text-white
                    "
                >
                    {currentSong?.title || currentSong?.name || "Find your sound."}
                </h1>

                <p
                    className="
                        mt-3
                        max-w-md
                        text-sm
                        sm:text-base
                        leading-relaxed
                        text-white/70
                    "
                >
                    {currentSong?.subtitle || currentSong?.album?.name || "Discover music, explore new artists and listen to something you love."}
                </p>

                <button
                    type="button"
                    onClick={() => onPlay?.(currentSong)}
                    disabled={!currentSong}
                    className="
                        mt-6
                        w-fit
                        rounded-full
                        bg-white
                        px-6
                        py-3
                        text-sm
                        font-semibold
                        text-black
                        transition-transform
                        duration-200
                        hover:scale-105
                        disabled:cursor-not-allowed
                        disabled:opacity-60
                    "
                >
                    Start listening
                </button>
            </div>
        </section>
    );
};

export default HeroSection;
