package com.mediatracker.search;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/media/shows")
public class ShowSeasonController {
    private final ExternalSearchService svc;

    public ShowSeasonController(ExternalSearchService svc) {
        this.svc = svc;
    }

    @GetMapping("/{externalId}/seasons")
    public List<ShowSeason> seasons(@PathVariable String externalId) {
        // TMDB ids are numeric. Anything else must not reach the provider's URL.
        if (!externalId.matches("\\d{1,10}")) throw new IllegalArgumentException("Invalid show id");
        return svc.showSeasons(externalId);
    }
}
