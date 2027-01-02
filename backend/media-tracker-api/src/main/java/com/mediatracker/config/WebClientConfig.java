package com.mediatracker.config;

import com.mediatracker.search.ExternalSearchService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.web.reactive.function.client.ExchangeStrategies;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.http.client.reactive.ReactorClientHttpConnector;
import reactor.netty.http.client.HttpClient;
import io.netty.channel.ChannelOption;

import java.time.Duration;

@Configuration
public class WebClientConfig {
    @Bean
    public WebClient tmdbClient(@Value("${mediatracker.tmdb.apiKey}") String bearer,
                                @Value("${mediatracker.tmdb.baseUrl}") String baseUrl) {
        return baseBuilder(Duration.ofMillis(3_500))
                .baseUrl(baseUrl)
                .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + bearer)
                .exchangeStrategies(ExchangeStrategies.builder()
                        .codecs(c -> c.defaultCodecs().maxInMemorySize(4 * 1024 * 1024))
                        .build())
                .build();
    }

    @Bean
    public WebClient rawgClient() {
        return baseBuilder(ExternalSearchService.RAWG_TIMEOUT)
                .baseUrl("https://api.rawg.io/api")
                .exchangeStrategies(ExchangeStrategies.builder()
                        .codecs(c -> c.defaultCodecs().maxInMemorySize(4 * 1024 * 1024))
                        .build())
                .build();
    }

    @Bean
    public WebClient openLibraryClient(@Value("${mediatracker.openLibrary.baseUrl}") String baseUrl) {
        return baseBuilder(Duration.ofMillis(3_500))
                .baseUrl(baseUrl)
                .exchangeStrategies(ExchangeStrategies.builder()
                        .codecs(c -> c.defaultCodecs().maxInMemorySize(4 * 1024 * 1024))
                        .build())
                .build();
    }

    private WebClient.Builder baseBuilder(Duration responseTimeout) {
        HttpClient client = HttpClient.create()
            .option(ChannelOption.CONNECT_TIMEOUT_MILLIS, 1_500)
            .responseTimeout(responseTimeout);
        return WebClient.builder().clientConnector(new ReactorClientHttpConnector(client));
    }
}
