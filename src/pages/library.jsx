import { createElement, useEffect, useMemo, useState } from "react";
import { IoHeart, IoMusicalNotes, IoPlayBack, IoPlayForward, IoArrowBack } from "react-icons/io5";
import Card from "../components/card/card";
import { getSongsByArtistId, getSongsById } from "../services/MusicApi";
import {
    getFavoriteArtistIds,
    getLikedSongIds,
    getMostPlayedSongIds,
    getRecentlyPlayedSongIds,
    getSongPlayCounts,
    subscribeToLibraryChanges,
} from "../services/libraryStorage";

const SONG_BATCH_SIZE = 20;

const getSongArtist = (songs, artistId) => {
    for (const song of songs) {
        const artists = song?.artists?.all?.length
            ? song.artists.all
            : [...(song?.artists?.primary || []), ...(song?.artists?.featured || [])];
        const match = artists.find((artist) => String(artist.id) === String(artistId));
        if (match) return match;
    }

    return null;
};

const fetchSongsInOrder = async (ids) => {
    const batches = [];

    for (let index = 0; index < ids.length; index += SONG_BATCH_SIZE) {
        batches.push(ids.slice(index, index + SONG_BATCH_SIZE));
    }

    const songs = (await Promise.all(batches.map((batch) => getSongsById(batch)))).flat();
    const songsById = new Map(songs.map((song) => [String(song.id), song]));
    return ids.map((id) => songsById.get(String(id))).filter(Boolean);
};

const categoryCards = [
    { id: "liked", title: "Liked Songs", description: "Songs you saved", icon: IoHeart },
    { id: "artists", title: "Favorite Artists", description: "Artists you follow", icon: IoMusicalNotes },
    { id: "recent", title: "Recently Played", description: "Your latest listens", icon: IoPlayBack },
    { id: "most", title: "Most Played", description: "Your top 20 songs", icon: IoPlayForward },
];

const Library = ({ onSongClick }) => {
    const [activeCategory, setActiveCategory] = useState("liked");
    const [refreshKey, setRefreshKey] = useState(0);
    const [songs, setSongs] = useState([]);
    const [artists, setArtists] = useState([]);
    const [selectedArtistId, setSelectedArtistId] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(
        () => subscribeToLibraryChanges(() => setRefreshKey((key) => key + 1)),
        []
    );

    useEffect(() => {
        let isCurrent = true;

        const loadLibraryCategory = async () => {
            setIsLoading(true);
            setError("");
            setSongs([]);

            try {
                if (activeCategory === "artists") {
                    const artistIds = getFavoriteArtistIds();
                    const results = await Promise.allSettled(
                        artistIds.map(async (id) => {
                            const response = await getSongsByArtistId(id, 0, 20);
                            const artistSongs = response?.songs || [];
                            const artist = getSongArtist(artistSongs, id);

                            return {
                                id,
                                name: artist?.name || `Artist ${id}`,
                                image: artist?.image?.[2]?.url || artistSongs[0]?.image?.[2]?.url,
                                songs: artistSongs,
                            };
                        })
                    );

                    if (isCurrent) {
                        setArtists(results.flatMap((result) => (
                            result.status === "fulfilled" ? [result.value] : []
                        )));
                        if (results.some((result) => result.status === "rejected")) {
                            setError("Some favorite artists could not be loaded.");
                        }
                    }
                    return;
                }

                let ids = [];
                if (activeCategory === "liked") ids = getLikedSongIds();
                if (activeCategory === "recent") ids = getRecentlyPlayedSongIds();
                if (activeCategory === "most") ids = getMostPlayedSongIds(20);

                const loadedSongs = await fetchSongsInOrder(ids);
                if (isCurrent) setSongs(loadedSongs);
            } catch (loadError) {
                console.error("Failed to load library", loadError);
                if (isCurrent) setError("Your library could not be loaded. Please try again.");
            } finally {
                if (isCurrent) setIsLoading(false);
            }
        };

        loadLibraryCategory();
        return () => {
            isCurrent = false;
        };
    }, [activeCategory, refreshKey]);

    const selectedArtist = useMemo(
        () => artists.find((artist) => artist.id === selectedArtistId),
        [artists, selectedArtistId]
    );

    const counts = {
        liked: getLikedSongIds().length,
        artists: getFavoriteArtistIds().length,
        recent: getRecentlyPlayedSongIds().length,
        most: getMostPlayedSongIds(20).length,
    };

    const activeTitle = categoryCards.find((category) => category.id === activeCategory)?.title;
    const displayedSongs = selectedArtist?.songs || songs;

    const handleSongClick = (song) => {
        onSongClick?.(song, displayedSongs);
    };

    return (
        <main className="mx-auto mt-27 flex w-full max-w-7xl flex-1 flex-col gap-8 px-3 py-8 pb-36 sm:px-6 sm:py-12">
            <header>
                <h1 className="text-3xl font-bold text-white sm:text-4xl">Library</h1>
                <p className="mt-2 text-sm text-white/50">Your saved songs, artists, and listening history.</p>
            </header>

            <section aria-label="Library collections" className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
                {categoryCards.map(({ id, title, description, icon }) => (
                    <button
                        key={id}
                        type="button"
                        onClick={() => {
                            setSelectedArtistId(null);
                            setActiveCategory(id);
                        }}
                        aria-pressed={activeCategory === id}
                        className={`flex min-h-32 flex-col items-start justify-between rounded-2xl border p-4 text-left backdrop-blur transition duration-200 sm:min-h-40 sm:p-5 ${
                            activeCategory === id
                                ? "border-white/25 bg-white/15"
                                : "border-white/10 bg-[#4b4949]/[0.427] hover:border-white/20 hover:bg-white/10"
                        }`}
                    >
                        <div className="flex w-full items-center justify-between">
                            {createElement(icon, { className: "text-2xl text-white/80 sm:text-3xl" })}
                            <span className="rounded-full bg-black/20 px-2.5 py-1 text-xs text-white/60">{counts[id]}</span>
                        </div>
                        <div>
                            <h2 className="font-semibold text-white">{title}</h2>
                            <p className="mt-1 text-xs text-white/45">{description}</p>
                        </div>
                    </button>
                ))}
            </section>

            <section className="min-h-64">
                <div className="mb-5 flex items-center gap-3">
                    {selectedArtist && (
                        <button
                            type="button"
                            onClick={() => setSelectedArtistId(null)}
                            aria-label="Back to favorite artists"
                            className="rounded-full border border-white/10 bg-white/5 p-2 text-white/70 transition hover:bg-white/10 hover:text-white"
                        >
                            <IoArrowBack />
                        </button>
                    )}
                    <div>
                        <h2 className="text-xl font-semibold text-white">{selectedArtist?.name || activeTitle}</h2>
                        {activeCategory === "most" && !selectedArtist && (
                            <p className="mt-1 text-xs text-white/45">
                                Sorted by your saved play counts.
                            </p>
                        )}
                    </div>
                </div>

                {isLoading ? (
                    <p className="py-12 text-center text-sm text-white/50">Loading your library…</p>
                ) : error ? (
                    <p role="alert" className="py-8 text-center text-sm text-rose-200">{error}</p>
                ) : activeCategory === "artists" && !selectedArtist ? (
                    artists.length ? (
                        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                            {artists.map((artist) => (
                                <button
                                    key={artist.id}
                                    type="button"
                                    onClick={() => setSelectedArtistId(artist.id)}
                                    className="group flex items-center gap-3 rounded-2xl border border-white/10 bg-[#4b4949]/[0.427] p-3 text-left backdrop-blur transition hover:border-white/20 hover:bg-white/10"
                                >
                                    <img
                                        src={artist.image}
                                        alt=""
                                        className="h-14 w-14 shrink-0 rounded-full bg-white/5 object-cover"
                                    />
                                    <span className="min-w-0">
                                        <span className="block truncate text-sm font-semibold text-white">{artist.name}</span>
                                        <span className="mt-1 block text-xs text-white/45">{artist.songs.length} songs</span>
                                    </span>
                                </button>
                            ))}
                        </div>
                    ) : (
                        <p className="py-12 text-center text-sm text-white/45">Favorite an artist from the expanded player to see them here.</p>
                    )
                ) : displayedSongs.length ? (
                    <div className="flex flex-wrap justify-center gap-4 sm:justify-start sm:gap-7">
                        {displayedSongs.map((song) => (
                            <div key={song.id} className="relative">
                                <Card
                                    name={song.name}
                                    album={song.album?.name}
                                    poster={song.image?.[2]?.url || song.image?.[0]?.url}
                                    onSongClick={() => handleSongClick(song)}
                                />
                                {activeCategory === "most" && (
                                    <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/65 px-2.5 py-1 text-xs text-white">
                                        {getSongPlayCounts()[String(song.id)] || 0} plays
                                    </span>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="py-12 text-center text-sm text-white/45">
                        {activeCategory === "liked" && "Songs you like will appear here."}
                        {activeCategory === "recent" && "Songs you play will appear here."}
                        {activeCategory === "most" && "Play songs to build your most played list."}
                        {activeCategory === "artists" && "This artist has no songs available right now."}
                    </p>
                )}
            </section>
        </main>
    );
};

export default Library;
