package com.mediatracker.search;

import com.mediatracker.config.CacheConfig;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.autoconfigure.cache.CacheAutoConfiguration;
import org.springframework.boot.autoconfigure.data.redis.RedisAutoConfiguration;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.web.reactive.function.client.ClientResponse;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;

import java.net.ServerSocket;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ProviderCacheTest {
    private final AtomicInteger requests = new AtomicInteger();

    private static Mono<ClientResponse> games() {
        return Mono.just(ClientResponse.create(HttpStatus.OK).header("Content-Type", "application/json")
            .body("{\"results\":[{\"id\":1,\"name\":\"Celeste\"}]}").build());
    }

    private ApplicationContextRunner app(String host, int port, WebClient client) {
        return new ApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(RedisAutoConfiguration.class, CacheAutoConfiguration.class))
            .withUserConfiguration(CacheConfig.class)
            .withPropertyValues("spring.cache.type=redis", "spring.data.redis.host=" + host,
                "spring.data.redis.port=" + port, "spring.data.redis.timeout=500ms",
                "spring.data.redis.connect-timeout=500ms")
            .withBean(ExternalSearchService.class, () -> new ExternalSearchService(client, client, client));
    }

    private static int closedPort() throws Exception {
        try (var socket = new ServerSocket(0)) {
            return socket.getLocalPort();
        }
    }

    @Test
    void repeatedSearchesStayCachedWhileRedisIsUnreachable() throws Exception {
        var client = WebClient.builder().exchangeFunction(request -> {
            requests.incrementAndGet();
            return games();
        }).build();
        app("localhost", closedPort(), client).run(context -> {
            var search = context.getBean(ExternalSearchService.class);
            assertThat(search.searchGames("Celeste", 6, "key")).hasSize(1);
            assertThat(search.searchGames(" celeste ", 6, "key")).hasSize(1);
            assertThat(requests).hasValue(1);
        });
    }

    @Test
    void providerFailuresAreNotCachedWhileRedisIsUnreachable() throws Exception {
        var client = WebClient.builder().exchangeFunction(request ->
            requests.incrementAndGet() == 1 ? Mono.error(new TimeoutException()) : games()).build();
        app("localhost", closedPort(), client).run(context -> {
            var search = context.getBean(ExternalSearchService.class);
            assertThatThrownBy(() -> search.searchGames("Celeste", 6, "key"))
                .isInstanceOf(ResponseStatusException.class);
            // A slow game catalog gets one long attempt, so the timeout above used a single request.
            assertThat(requests).hasValue(1);
            assertThat(search.searchGames("Celeste", 6, "key")).hasSize(1);
        });
    }

    @Test
    @EnabledIfEnvironmentVariable(named = "REDIS_TEST_PORT", matches = "\\d+")
    void aSecondServerReusesResultsStoredInRedis() {
        int port = Integer.parseInt(System.getenv("REDIS_TEST_PORT"));
        String query = "Celeste " + UUID.randomUUID();
        var client = WebClient.builder().exchangeFunction(request -> {
            requests.incrementAndGet();
            return games();
        }).build();
        for (int server = 0; server < 2; server++) {
            app("localhost", port, client).run(context -> {
                assertThat(context.getBean(ExternalSearchService.class).searchGames(query, 6, "key")).hasSize(1);
                var redis = context.getBean(StringRedisTemplate.class);
                var key = "media-tracker:provider-search::game:" + query.toLowerCase() + ":6";
                assertThat(redis.getExpire(key, TimeUnit.SECONDS)).isBetween(1L, 900L);
            });
        }
        assertThat(requests).hasValue(1);
    }
}
