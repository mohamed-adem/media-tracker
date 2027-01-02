package com.mediatracker.search;

import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientRequestException;
import org.springframework.web.reactive.function.client.WebClientResponseException;
import reactor.util.retry.Retry;

import java.time.LocalDate;
import java.time.Duration;
import java.util.*;


@Service
public class ExternalSearchService {

    // RAWG often answers after several seconds. One patient attempt beats two that both give up early.
    public static final Duration RAWG_TIMEOUT = Duration.ofSeconds(8);

    private final WebClient tmdb;
    private final WebClient rawg;
    private final WebClient openLibrary;

    public ExternalSearchService(WebClient tmdbClient,
                                 WebClient rawgClient,
                                 WebClient openLibraryClient) {
        this.tmdb = tmdbClient;
        this.rawg = rawgClient;
        this.openLibrary = openLibraryClient;
    }


    @Cacheable(cacheNames = "provider-search", key = "'movie:' + #q.trim().toLowerCase() + ':' + #limit", sync = true)
    public List<SearchItem> searchMovies(String q, int limit) {
        if (q == null || q.isBlank()) return List.of();
        Map<?, ?> body = fetch(tmdb.get()
                .uri(uri -> uri.path("/search/movie")
                        .queryParam("query", q)
                        .queryParam("include_adult", "false")
                        .build()));

        return mapTmdbMovieResults(body, limit);
    }


    @Cacheable(cacheNames = "provider-search", key = "'show:' + #q.trim().toLowerCase() + ':' + #limit", sync = true)
    public List<SearchItem> searchShows(String q, int limit) {
        if (q == null || q.isBlank()) return List.of();
        Map<?, ?> body = fetch(tmdb.get()
                .uri(uri -> uri.path("/search/tv")
                        .queryParam("query", q)
                        .build()));

        return mapTmdbTvResults(body, limit);
    }


    @Cacheable(cacheNames = "provider-search", key = "'game:' + #q.trim().toLowerCase() + ':' + #limit", sync = true)
    public List<SearchItem> searchGames(String q, int limit, String apiKey) {
        if (q == null || q.isBlank()) return List.of();
        Map<?, ?> body = fetch(rawg.get()
                .uri(uri -> uri.path("/games")
                        .queryParam("key", apiKey)
                        .queryParam("search", q)
                        .queryParam("page_size", clamp(limit, 1, 20))
                        .build()), RAWG_TIMEOUT, false);

        return mapRawgGameResults(body, limit);
    }


    @Cacheable(cacheNames = "provider-search", key = "'book:' + #q.trim().toLowerCase() + ':' + #limit", sync = true)
    public List<SearchItem> searchBooks(String q, int limit) {
        if (q == null || q.isBlank()) return List.of();
        Map<?, ?> body = fetch(openLibrary.get()
                .uri(uri -> uri.path("/search.json")
                        .queryParam("q", q)
                        .queryParam("limit", clamp(limit, 1, 20))
                        .build()));

        return mapOpenLibraryResults(body, limit);
    }


    /** Regular seasons in order. Specials and seasons without announced episodes are left out. */
    @Cacheable(cacheNames = "provider-search", key = "'seasons:' + #externalId", sync = true)
    public List<ShowSeason> showSeasons(String externalId) {
        Map<?, ?> body = fetch(tmdb.get().uri("/tv/{id}", externalId));
        List<ShowSeason> out = new ArrayList<>();
        for (Map<String, Object> season : resultList(body, "seasons")) {
            if (season.get("season_number") instanceof Number number && number.intValue() > 0
                && season.get("episode_count") instanceof Number episodes && episodes.intValue() > 0) {
                out.add(new ShowSeason(number.intValue(), getString(season, "name"), episodes.intValue()));
            }
        }
        out.sort(Comparator.comparingInt(ShowSeason::number));
        return out;
    }


    @Cacheable(cacheNames = "provider-search", key = "'pages:' + #workId", sync = true)
    public BookPages bookPages(String workId) {
        Map<?, ?> body = fetch(openLibrary.get()
                .uri(uri -> uri.path("/search.json")
                        .queryParam("q", "key:/works/" + workId)
                        .queryParam("fields", "key,number_of_pages_median")
                        .queryParam("limit", 1)
                        .build()));
        for (Map<String, Object> book : resultList(body, "docs")) {
            if (book.get("number_of_pages_median") instanceof Number pages && pages.intValue() > 0) {
                return new BookPages(pages.intValue());
            }
        }
        return new BookPages(null);
    }


    private List<SearchItem> mapTmdbMovieResults(Map<?, ?> body, int limit) {
        List<SearchItem> out = new ArrayList<>();
        List<Map<String, Object>> results = resultList(body, "results");
        for (Map<String, Object> r : results) {
            String id = String.valueOf(r.get("id"));
            String title = getString(r, "title");
            Integer year = parseYear(getString(r, "release_date"));
            String posterPath = getString(r, "poster_path");
            String posterUrl = (posterPath != null && !posterPath.isBlank())
                    ? "https://image.tmdb.org/t/p/w500" + posterPath
                    : null;

            out.add(new SearchItem("MOVIE", id, title, year, posterUrl));
            if (out.size() >= limit) break;
        }
        return out;
    }

    private List<SearchItem> mapTmdbTvResults(Map<?, ?> body, int limit) {
        List<SearchItem> out = new ArrayList<>();
        List<Map<String, Object>> results = resultList(body, "results");
        for (Map<String, Object> r : results) {
            String id = String.valueOf(r.get("id"));
            String name = getString(r, "name");
            Integer year = parseYear(getString(r, "first_air_date"));
            String posterPath = getString(r, "poster_path");
            String posterUrl = (posterPath != null && !posterPath.isBlank())
                    ? "https://image.tmdb.org/t/p/w500" + posterPath
                    : null;

            out.add(new SearchItem("SHOW", id, name, year, posterUrl));
            if (out.size() >= limit) break;
        }
        return out;
    }

    private List<SearchItem> mapRawgGameResults(Map<?, ?> body, int limit) {
        List<SearchItem> out = new ArrayList<>();
        List<Map<String, Object>> results = resultList(body, "results");
        for (Map<String, Object> r : results) {
            String id = String.valueOf(r.get("id"));
            String name = getString(r, "name");
            Integer year = parseYear(getString(r, "released"));
            String posterUrl = getString(r, "background_image");

            out.add(new SearchItem("GAME", id, name, year, posterUrl));
            if (out.size() >= limit) break;
        }
        return out;
    }

    private List<SearchItem> mapOpenLibraryResults(Map<?, ?> body, int limit) {
        List<SearchItem> out = new ArrayList<>();
        List<Map<String, Object>> docs = resultList(body, "docs");
        for (Map<String, Object> d : docs) {
            String key = getString(d, "key");
            if (key == null || key.isBlank()) continue;

            String title = getString(d, "title");
            Integer year = null;
            Object fp = d.get("first_publish_year");
            if (fp instanceof Number n) year = n.intValue();

            String posterUrl = null;
            Object cover = d.get("cover_i");
            if (cover instanceof Number n) {
                posterUrl = "https://covers.openlibrary.org/b/id/" + n.longValue() + "-M.jpg";
            }

            out.add(new SearchItem("BOOK", key, title, year, posterUrl));
            if (out.size() >= limit) break;
        }
        return out;
    }


    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> resultList(Map<?, ?> body, String key) {
        Object raw = body == null ? null : body.get(key);
        if (!(raw instanceof List<?> items) || items.stream().anyMatch(item -> !(item instanceof Map))) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Invalid search provider response");
        }
        return (List<Map<String, Object>>) raw;
    }

    private String getString(Map<String, Object> map, String k) {
        Object val = map.get(k);
        return (val == null) ? null : String.valueOf(val);
    }

    private Integer parseYear(String yyyyMmDd) {
        try {
            if (yyyyMmDd == null || yyyyMmDd.isBlank()) return null;
            return LocalDate.parse(yyyyMmDd).getYear();
        } catch (Exception ignore) {
            return null;
        }
    }

    private int clamp(int n, int min, int max) {
        return Math.max(min, Math.min(max, n));
    }

    private Map<?, ?> fetch(WebClient.RequestHeadersSpec<?> request) {
        return fetch(request, Duration.ofSeconds(4), true);
    }

    private Map<?, ?> fetch(WebClient.RequestHeadersSpec<?> request, Duration timeout, boolean retryTimeouts) {
        // Fail through the cache proxy so only successful responses, including empty lists, are cached.
        return request.retrieve()
            .bodyToMono(Map.class)
            .timeout(timeout)
            .retryWhen(Retry.backoff(1, Duration.ofMillis(150))
                .maxBackoff(Duration.ofMillis(750))
                .filter(error -> retryable(error) && (retryTimeouts || !timedOut(error))))
            .onErrorMap(error -> new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE, "Search provider temporarily unavailable", error))
            .block();
    }

    private boolean timedOut(Throwable error) {
        return error instanceof java.util.concurrent.TimeoutException
            || error.getCause() instanceof io.netty.handler.timeout.ReadTimeoutException;
    }

    private boolean retryable(Throwable error) {
        if (error instanceof WebClientRequestException) return true;
        if (error instanceof WebClientResponseException response) {
            return response.getStatusCode().is5xxServerError() || response.getStatusCode().value() == 429;
        }
        return error instanceof java.util.concurrent.TimeoutException;
    }
}
