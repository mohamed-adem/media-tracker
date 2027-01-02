package com.mediatracker.search;

import com.mediatracker.config.ExternalApiProps;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.concurrent.CancellationException;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.Executor;
import java.util.concurrent.FutureTask;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.function.Supplier;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.BAD_REQUEST;

@RestController
@RequestMapping("/api/search")
public class SearchController {

    // A mixed search answers with what it has by then. Slower providers finish in the background and fill the cache.
    private static final Duration MIXED_SEARCH_WAIT = Duration.ofSeconds(4);

    private final ExternalSearchService svc;
    private final ExternalApiProps props;
    private final Executor providerSearchExecutor;
    private final Duration mixedSearchWait;

    @Autowired
    public SearchController(
        ExternalSearchService svc,
        ExternalApiProps props,
        @Qualifier("providerSearchExecutor") Executor providerSearchExecutor
    ) {
        this(svc, props, providerSearchExecutor, MIXED_SEARCH_WAIT);
    }

    SearchController(ExternalSearchService svc, ExternalApiProps props, Executor providerSearchExecutor,
                     Duration mixedSearchWait) {
        this.svc = svc;
        this.props = props;
        this.providerSearchExecutor = providerSearchExecutor;
        this.mixedSearchWait = mixedSearchWait;
    }

    // Channels are random per search box, including separate tabs using the shared demo.
    private final ConcurrentHashMap<UUID, List<FutureTask<List<SearchItem>>>> active = new ConcurrentHashMap<>();

    @GetMapping
    public List<SearchItem> search(
            @RequestParam String q,
            @RequestParam(required = false) String kind,
            @RequestParam(defaultValue = "10") int limit,
            @RequestParam(required = false) UUID channel
    ) {
        int lim = Math.min(20, Math.max(1, limit));
        String query = q.trim();
        String k = (kind == null || kind.isBlank()) ? "ALL" : kind.toUpperCase(Locale.ROOT);
        Supplier<List<SearchItem>> movies = () -> svc.searchMovies(query, lim);
        Supplier<List<SearchItem>> shows = () -> svc.searchShows(query, lim);
        Supplier<List<SearchItem>> games = () -> svc.searchGames(query, lim, props.getRawg().getApiKey());
        Supplier<List<SearchItem>> books = () -> svc.searchBooks(query, lim);
        List<Supplier<List<SearchItem>>> providers = switch (k) {
            case "MOVIE" -> List.of(movies);
            case "SHOW" -> List.of(shows);
            case "GAME" -> List.of(games);
            case "BOOK" -> List.of(books);
            case "ALL" -> List.of(movies, shows, games, books);
            default -> throw new ResponseStatusException(BAD_REQUEST, "Unsupported media kind");
        };

        // FutureTask.cancel(true) interrupts a blocked WebClient call and skips queued work.
        var tasks = providers.stream().map(provider -> new FutureTask<>(provider::get)).toList();
        active.values().removeIf(previous -> previous.stream().allMatch(FutureTask::isDone));
        if (channel != null) {
            var previous = active.put(channel, tasks);
            if (previous != null) previous.forEach(task -> task.cancel(true));
        }
        boolean answered = false;
        try {
            tasks.forEach(providerSearchExecutor::execute);
            long deadline = System.nanoTime() + mixedSearchWait.toNanos();
            List<FutureTask<List<SearchItem>>> late = new ArrayList<>();
            List<List<SearchItem>> available = new ArrayList<>();
            for (var task : tasks) {
                try {
                    if (tasks.size() > 1) task.get(Math.max(0, deadline - System.nanoTime()), TimeUnit.NANOSECONDS);
                    collect(task, available);
                } catch (TimeoutException slow) {
                    late.add(task);
                } catch (ExecutionException failed) {
                    collect(task, available);
                }
            }
            // With nothing to show yet, a slow answer is better than an error.
            for (var task : late) {
                if (available.isEmpty()) collect(task, available);
            }
            if (available.isEmpty()) {
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Search temporarily unavailable");
            }
            answered = true;
            return interleave(available, lim);
        } catch (CancellationException superseded) {
            return List.of();
        } catch (InterruptedException interrupted) {
            Thread.currentThread().interrupt();
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Search interrupted");
        } catch (RejectedExecutionException busy) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Search busy, try again");
        } finally {
            // Late providers stay in the active map so a newer query on this channel can still cancel them.
            if (!answered) tasks.forEach(task -> task.cancel(true));
            if (channel != null && tasks.stream().allMatch(FutureTask::isDone)) active.remove(channel, tasks);
        }
    }

    private static void collect(FutureTask<List<SearchItem>> task, List<List<SearchItem>> available)
        throws InterruptedException {
        try {
            available.add(task.get());
        } catch (ExecutionException ex) {
            if (!(ex.getCause() instanceof ResponseStatusException)) {
                throw new IllegalStateException("Search provider failed", ex.getCause());
            }
        }
    }

    private static List<SearchItem> interleave(List<List<SearchItem>> groups, int limit) {
        List<SearchItem> results = new ArrayList<>(limit);
        for (int rank = 0; rank < limit; rank++) {
            for (var group : groups) {
                if (rank < group.size()) results.add(group.get(rank));
                if (results.size() == limit) return results;
            }
        }
        return results;
    }
}
