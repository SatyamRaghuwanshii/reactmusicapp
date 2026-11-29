const STORAGE_KEYS = {
    likedSongs: "library.likedSongIds",
    favoriteArtists: "library.favoriteArtistIds",
    recentlyPlayed: "library.recentlyPlayedSongIds",
    playCounts: "library.songPlayCounts",
};

const LIBRARY_CHANGE_EVENT = "library:changed";

const readJson = (key, fallback) => {
    if (typeof window === "undefined") return fallback;

    try {
        const value = window.localStorage.getItem(key);
        return value ? JSON.parse(value) : fallback;
    } catch {
        return fallback;
    }
};

const writeJson = (key, value) => {
    if (typeof window === "undefined") return;

    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event(LIBRARY_CHANGE_EVENT));
};

const normalizeIds = (value) => (
    Array.isArray(value)
        ? [...new Set(value.filter((id) => id !== null && id !== undefined).map(String))]
        : []
);

export const getLikedSongIds = () => normalizeIds(readJson(STORAGE_KEYS.likedSongs, []));
export const getFavoriteArtistIds = () => normalizeIds(readJson(STORAGE_KEYS.favoriteArtists, []));
export const getRecentlyPlayedSongIds = () => normalizeIds(readJson(STORAGE_KEYS.recentlyPlayed, []));

export const getSongPlayCounts = () => {
    const counts = readJson(STORAGE_KEYS.playCounts, {});
    if (!counts || typeof counts !== "object" || Array.isArray(counts)) return {};

    return Object.fromEntries(
        Object.entries(counts)
            .filter(([id, count]) => id && Number.isFinite(Number(count)) && Number(count) > 0)
            .map(([id, count]) => [String(id), Number(count)])
    );
};

export const isSongLiked = (songId) => (
    songId !== null && songId !== undefined && getLikedSongIds().includes(String(songId))
);

export const toggleLikedSong = (songId) => {
    if (songId === null || songId === undefined) return false;

    const id = String(songId);
    const ids = getLikedSongIds();
    const isLiked = ids.includes(id);
    writeJson(
        STORAGE_KEYS.likedSongs,
        isLiked ? ids.filter((savedId) => savedId !== id) : [id, ...ids]
    );
    return !isLiked;
};

export const toggleFavoriteArtist = (artistId) => {
    if (artistId === null || artistId === undefined) return false;

    const id = String(artistId);
    const ids = getFavoriteArtistIds();
    const isFavorite = ids.includes(id);
    writeJson(
        STORAGE_KEYS.favoriteArtists,
        isFavorite ? ids.filter((savedId) => savedId !== id) : [id, ...ids]
    );
    return !isFavorite;
};

export const recordSongPlay = (songId) => {
    if (songId === null || songId === undefined) return;

    const id = String(songId);
    const counts = getSongPlayCounts();
    counts[id] = (counts[id] || 0) + 1;
    const recentIds = getRecentlyPlayedSongIds().filter((savedId) => savedId !== id);
    window.localStorage.setItem(STORAGE_KEYS.playCounts, JSON.stringify(counts));
    window.localStorage.setItem(
        STORAGE_KEYS.recentlyPlayed,
        JSON.stringify([id, ...recentIds].slice(0, 100))
    );
    window.dispatchEvent(new Event(LIBRARY_CHANGE_EVENT));
};

export const getMostPlayedSongIds = (limit = 20) => (
    Object.entries(getSongPlayCounts())
        .sort(([, countA], [, countB]) => countB - countA)
        .slice(0, limit)
        .map(([id]) => id)
);

export const subscribeToLibraryChanges = (callback) => {
    if (typeof window === "undefined") return () => {};

    window.addEventListener(LIBRARY_CHANGE_EVENT, callback);
    window.addEventListener("storage", callback);

    return () => {
        window.removeEventListener(LIBRARY_CHANGE_EVENT, callback);
        window.removeEventListener("storage", callback);
    };
};
