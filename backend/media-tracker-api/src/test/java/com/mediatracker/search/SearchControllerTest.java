package com.mediatracker.search;

import com.mediatracker.config.CacheConfig;
import com.mediatracker.config.ExternalApiProps;
import org.junit.jupiter.api.Test;
import org.springframework.cache.concurrent.ConcurrentMapCacheManager;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.http.HttpStatus;
import org.springframework.web.reactive.function.client.ClientResponse;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;

import java.time.Duration;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class SearchControllerTest {
    private static SearchItem item(String kind, String id) {
        return new SearchItem(kind, id, "Dune", null, null);
    }

    @Test
    void newerQueryOnSameChannelCancelsPendingProviderRequest() throws Exception {
        var started = new CountDownLatch(1);
        var cancelled = new CountDownLatch(1);
        var client = WebClient.builder().exchangeFunction(request -> Mono.<ClientResponse>never()
            .doOnSubscribe(subscription -> started.countDown())
            .doOnCancel(cancelled::countDown)).build();
        var svc = new ExternalSearchService(client, client, client);
        var channel = UUID.randomUUID();
        try (var workers = Executors.newFixedThreadPool(2)) {
            var controller = new SearchController(svc, new ExternalApiProps(), workers);
            var first = workers.submit(() -> controller.search("Du", "BOOK", 6, channel));
            assertThat(started.await(2, TimeUnit.SECONDS)).isTrue();
            assertThat(controller.search("", "MOVIE", 6, channel)).isEmpty();
            assertThat(first.get(2, TimeUnit.SECONDS)).isEmpty();
            assertThat(cancelled.await(2, TimeUnit.SECONDS)).isTrue();
        }
    }

    @Test
    void showSeasonsAreOrderedWithoutSpecialsOrUnannouncedSeasons() {
        var paths = new java.util.ArrayList<String>();
        var client = WebClient.builder().exchangeFunction(request -> {
            paths.add(request.url().getPath());
            return Mono.just(ClientResponse.create(HttpStatus.OK).header("Content-Type", "application/json").body("""
                {"seasons":[
                  {"season_number":0,"name":"Specials","episode_count":4},
                  {"season_number":2,"name":"Season 2","episode_count":10},
                  {"season_number":1,"name":"Season 1","episode_count":9},
                  {"season_number":3,"name":"Season 3","episode_count":0}]}
                """).build());
        }).build();
        var controller = new ShowSeasonController(new ExternalSearchService(client, client, client));

        assertThat(controller.seasons("95396")).containsExactly(
            new ShowSeason(1, "Season 1", 9), new ShowSeason(2, "Season 2", 10));
        assertThat(paths).containsExactly("/tv/95396");
        assertThatThrownBy(() -> controller.seasons("1/../../movie/2")).isInstanceOf(IllegalArgumentException.class);
        assertThat(paths).hasSize(1);
    }

    @Test
    void bookPagesUseTheTypicalEditionOrNothing() {
        var bodies = new java.util.ArrayDeque<>(List.of(
            "{\"docs\":[{\"key\":\"/works/OL893414W\",\"number_of_pages_median\":605}]}",
            "{\"docs\":[{\"key\":\"/works/OL2W\"}]}", "{\"docs\":[]}"));
        var queries = new java.util.ArrayList<String>();
        var client = WebClient.builder().exchangeFunction(request -> {
            queries.add(request.url().getQuery());
            return Mono.just(ClientResponse.create(HttpStatus.OK)
                .header("Content-Type", "application/json").body(bodies.remove()).build());
        }).build();
        var controller = new BookPagesController(new ExternalSearchService(client, client, client));

        assertThat(controller.pages("OL893414W").pages()).isEqualTo(605);
        assertThat(queries.getFirst()).contains("q=key:/works/OL893414W");
        assertThat(controller.pages("OL2W").pages()).isNull();
        assertThat(controller.pages("OL3W").pages()).isNull();
        assertThatThrownBy(() -> controller.pages("OL1W OR title:x")).isInstanceOf(IllegalArgumentException.class);
        assertThat(queries).hasSize(3);
    }

    @Test
    void sixHeaderSlotsIncludeEveryMatchingKindInProviderRankOrder() {
        var svc = mock(ExternalSearchService.class);
        var controller = new SearchController(svc, new ExternalApiProps(), Runnable::run);
        var movies = List.of(item("MOVIE", "1"), item("MOVIE", "2"));
        var shows = List.of(item("SHOW", "1"), item("SHOW", "2"));
        var games = List.of(item("GAME", "1"), item("GAME", "2"));
        var books = List.of(item("BOOK", "1"), item("BOOK", "2"));
        when(svc.searchMovies("Dune", 6)).thenReturn(movies);
        when(svc.searchShows("Dune", 6)).thenReturn(shows);
        when(svc.searchGames("Dune", 6, null)).thenReturn(games);
        when(svc.searchBooks("Dune", 6)).thenReturn(books);

        assertThat(controller.search("Dune", "ALL", 6, null)).containsExactly(
            movies.getFirst(), shows.getFirst(), games.getFirst(), books.getFirst(), movies.getLast(), shows.getLast());
    }

    @Test
    void healthyProvidersCanFillUnusedSlotsDuringAnOutage() {
        var svc = mock(ExternalSearchService.class);
        var controller = new SearchController(svc, new ExternalApiProps(), Runnable::run);
        when(svc.searchMovies("Dune", 4)).thenThrow(new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE));
        when(svc.searchShows("Dune", 4)).thenReturn(List.of(item("SHOW", "1")));
        when(svc.searchBooks("Dune", 4)).thenReturn(List.of(item("BOOK", "1"), item("BOOK", "2"), item("BOOK", "3")));

        assertThat(controller.search("Dune", "ALL", 4, null)).extracting(SearchItem::kind)
            .containsExactly("SHOW", "BOOK", "BOOK", "BOOK");
    }

    @Test
    void mixedSearchDoesNotWaitForASlowProviderWhichStillFinishes() throws Exception {
        var svc = mock(ExternalSearchService.class);
        var release = new CountDownLatch(1);
        var finished = new CountDownLatch(1);
        when(svc.searchBooks("Dune", 6)).thenReturn(List.of(item("BOOK", "1")));
        when(svc.searchGames("Dune", 6, null)).thenAnswer(call -> {
            release.await();
            finished.countDown();
            return List.of(item("GAME", "1"));
        });
        try (var workers = Executors.newFixedThreadPool(4)) {
            var controller = new SearchController(svc, new ExternalApiProps(), workers, Duration.ofMillis(200));
            assertThat(controller.search("Dune", "ALL", 6, UUID.randomUUID())).containsExactly(item("BOOK", "1"));
            release.countDown();
            assertThat(finished.await(2, TimeUnit.SECONDS)).isTrue();
        }
    }

    @Test
    void newerQueryCancelsAProviderLeftRunningByAnAnsweredSearch() throws Exception {
        var svc = mock(ExternalSearchService.class);
        var cancelled = new CountDownLatch(1);
        when(svc.searchBooks("Dun", 6)).thenReturn(List.of(item("BOOK", "1")));
        when(svc.searchGames("Dun", 6, null)).thenAnswer(call -> {
            try {
                new CountDownLatch(1).await();
            } catch (InterruptedException expected) {
                cancelled.countDown();
            }
            return List.of();
        });
        var channel = UUID.randomUUID();
        try (var workers = Executors.newFixedThreadPool(4)) {
            var controller = new SearchController(svc, new ExternalApiProps(), workers, Duration.ofMillis(200));
            assertThat(controller.search("Dun", "ALL", 6, channel)).hasSize(1);
            controller.search("Dune", "BOOK", 6, channel);
            assertThat(cancelled.await(2, TimeUnit.SECONDS)).isTrue();
        }
    }

    @Test
    void mixedSearchWaitsForASlowProviderWhenNothingElseAnswered() {
        var svc = mock(ExternalSearchService.class);
        var outage = new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
        when(svc.searchMovies("Dune", 6)).thenThrow(outage);
        when(svc.searchShows("Dune", 6)).thenThrow(outage);
        when(svc.searchBooks("Dune", 6)).thenThrow(outage);
        when(svc.searchGames("Dune", 6, null)).thenAnswer(call -> {
            Thread.sleep(300);
            return List.of(item("GAME", "1"));
        });
        try (var workers = Executors.newFixedThreadPool(4)) {
            var controller = new SearchController(svc, new ExternalApiProps(), workers, Duration.ofMillis(50));
            assertThat(controller.search("Dune", "ALL", 6, null)).containsExactly(item("GAME", "1"));
        }
    }

    @Test
    void malformedResponsesFromEveryProviderReportAnOutage() {
        var client = WebClient.builder().exchangeFunction(request -> Mono.just(
            ClientResponse.create(HttpStatus.OK).header("Content-Type", "application/json").body("{}").build()
        )).build();
        var svc = new ExternalSearchService(client, client, client);
        var controller = new SearchController(svc, new ExternalApiProps(), Runnable::run);

        assertThatThrownBy(() -> controller.search("Dune", "ALL", 6, null))
            .isInstanceOfSatisfying(ResponseStatusException.class,
                error -> assertThat(error.getStatusCode()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE));
    }

    @Test
    void timeoutIsRetriedOnNextSearchWhileSuccessfulEmptyResultsStayCached() {
        var requests = new AtomicInteger();
        var client = WebClient.builder().exchangeFunction(request -> {
            int attempt = requests.incrementAndGet();
            if (attempt <= 2) return Mono.error(new TimeoutException());
            String body = attempt == 3 ? """
                {"docs":[{"key":"OL1W","title":"Dune"}]}
                """ : "{\"docs\":[]}";
            return Mono.just(ClientResponse.create(HttpStatus.OK)
                .header("Content-Type", "application/json").body(body).build());
        }).build();

        try (var context = new AnnotationConfigApplicationContext()) {
            context.register(CacheConfig.class);
            context.registerBean(ConcurrentMapCacheManager.class, () -> new ConcurrentMapCacheManager("provider-search"));
            context.registerBean(ExternalSearchService.class, () -> new ExternalSearchService(client, client, client));
            context.refresh();
            var controller = new SearchController(context.getBean(ExternalSearchService.class), new ExternalApiProps(), Runnable::run);

            assertThatThrownBy(() -> controller.search("Dune", "BOOK", 6, null))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                    error -> assertThat(error.getStatusCode()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE));
            assertThat(controller.search("Dune", "BOOK", 6, null)).containsExactly(item("BOOK", "OL1W"));
            assertThat(controller.search("Dune", "BOOK", 6, null)).containsExactly(item("BOOK", "OL1W"));
            assertThat(controller.search("Unknown", "BOOK", 6, null)).isEmpty();
            assertThat(controller.search("Unknown", "BOOK", 6, null)).isEmpty();
            assertThat(requests).hasValue(4);
        }
    }
}
