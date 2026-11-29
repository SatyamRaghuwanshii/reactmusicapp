import React, { useEffect, useState } from "react";
import MusicCard from "../components/Home/MusicCard";
import Section from "../components/Home/Section";
import HeroSection from "../components/Home/HeroSection";
import QuickPickCard from "../components/Home/QuickPickCard";
import { getSongsByArtistId, getAlbumById, getPlaylistById, getSongsById, trending } from "../services/MusicApi";
import { getRecentlyPlayedSongIds, subscribeToLibraryChanges } from "../services/libraryStorage";


const Home = ({ onSongClick, onQueue }) => {

    const [trendingSection, setTrendingSection] = useState([]);
    const [recentlyPlayedSongs, setRecentlyPlayedSongs] = useState([]);


    useEffect(() => {
        const getTrendingSongs = async () => {
            try {
                const response = await trending();
                const items = Array.isArray(response)
                    ? response
                    : Array.isArray(response?.results)
                        ? response.results
                        : Array.isArray(response?.data?.results)
                            ? response.data.results
                            : [];
                setTrendingSection(items);

            } catch (err) {
                console.error("Failed to get trending songs", err);
            }
        };

        getTrendingSongs();
    }, []);

    useEffect(() => {
        let isCurrent = true;

        const loadRecentlyPlayed = async () => {
            const ids = getRecentlyPlayedSongIds();
            if (!ids.length) {
                if (isCurrent) setRecentlyPlayedSongs([]);
                return;
            }

            try {
                const response = await getSongsById(ids);
                const songsById = new Map((response || []).map((song) => [String(song.id), song]));
                const orderedSongs = ids.map((id) => songsById.get(String(id))).filter(Boolean);
                if (isCurrent) setRecentlyPlayedSongs(orderedSongs);
            } catch (error) {
                console.error("Failed to load recently played songs", error);
                if (isCurrent) setRecentlyPlayedSongs([]);
            }
        };

        const unsubscribe = subscribeToLibraryChanges(loadRecentlyPlayed);
        loadRecentlyPlayed();

        return () => {
            isCurrent = false;
            unsubscribe();
        };
    }, []);

    const handleTrendingClick = async (item) => {
        if (!item) return;

        try {
            const itemType = String(item.type).toLowerCase();

            if (itemType === "song") {
                const response = await getSongsById([item.id]);

                const song = response?.[0];
                if (!song) return;

                const getArtistIds = (song) => {
                    const primaryArtists = song.artists?.primary || [];
                    const featuredArtists = song.artists?.featured || [];

                    const artists = [
                        ...primaryArtists,
                        ...featuredArtists
                    ];

                    return [...new Set(
                        artists.map(artist => artist.id)
                    )];
                };

                const createRecommendedQueue = async (song) => {
                    const artistIds = getArtistIds(song);

                    if (!artistIds.length) {
                        return [song];
                    }

                    const responses = await Promise.all(
                        artistIds.map(id => getSongsByArtistId(id))
                    );

                    console.log("Responses:", responses);

                    // Combine songs from all artists
                    const artistSongs = responses.flatMap(response => response.songs);

                    console.log("Artist songs:", artistSongs);

                    // Remove currently playing song
                    const filteredSongs = artistSongs.filter(
                        item => item.id !== song.id
                    );

                    console.log("Filtered songs:", filteredSongs);

                    // Remove duplicate songs
                    const uniqueSongs = [
                        ...new Map(
                            filteredSongs.map(item => [item.id, item])
                        ).values()
                    ];

                    console.log("Unique songs:", uniqueSongs);

                    return [
                        song,
                        ...uniqueSongs
                    ];
                };

                const recommendedQueue = await createRecommendedQueue(song);

                onSongClick(song, recommendedQueue);
            }

            if (itemType === "playlist") {
                const playlist = await getPlaylistById(item.id);

                const songs = playlist?.songs || [];

                if (!songs.length) return;
                onQueue(songs)
                onSongClick(songs[0], songs);
            }

            if (itemType === "album") {
                const album = await getAlbumById(item.id);
                console.log(album)
                const songs = album?.songs || [];

                if (!songs.length) return;
                onQueue(songs)
                onSongClick(songs[0], songs);
            }

        } catch (err) {
            console.error("Failed to play trending item:", err);
        }
    };

    const trendingSongs = trendingSection.filter(
        (item) => String(item?.type).toLowerCase() === "song"
    );


    return (
        <main
            className="
                flex
                flex-col
                gap-10
                w-full
                max-w-7xl
                mx-auto
                px-3
                sm:px-6
                py-8
                mt-27
                pb-32
            "
        >

            <HeroSection
                songs={trendingSongs}
                onPlay={handleTrendingClick}
            />

            <Section title="Quick Picks">
                {recentlyPlayedSongs.length === 0 && (
                    <p className="px-4 py-3 text-sm text-white/45">
                        Songs you play will show up here.
                    </p>
                )}
                {recentlyPlayedSongs.map((song) => (
                    <QuickPickCard
                        key={song.id}
                        song={song}
                        onClick={() => onSongClick?.(song, recentlyPlayedSongs)}
                    />
                ))}
            </Section>


            <Section title="Trending Now">
                {trendingSection.map((item) => (
                    <MusicCard
                        key={item.id}
                        name={item.title}
                        album={item.type}
                        poster={item.image}
                        onSongClick={() => { handleTrendingClick(item) }}
                    />
                ))}
            </Section>

        </main>
    );
};

export default Home;
